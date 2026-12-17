/**
 * Steps for a band's fields, shared by the graph's nodes, the band editor and its wheel: round
 * numbers for frequency and Q, spaced wider as the value grows (so a step sounds about the same at
 * 50 Hz and 5 kHz), linear for gain, and always onto the slot's domain.
 */
import { near, project, type Domain } from '@potatosalad775/eqcaps-core';

export type BandField = 'freq' | 'q' | 'gain';

/** Decimals edits keep: whole Hz (0.1 Hz below 100), 0.1 dB, Q to 0.01. */
function decimals(field: BandField, v: number): number {
	if (field === 'freq') return v < 100 ? 1 : 0;
	return field === 'gain' ? 1 : 2;
}

function round(v: number, d: number): number {
	return Math.round(v * 10 ** d) / 10 ** d || 0;
}

/** The finest step an edit takes: a device grid finer than this isn't worth showing. */
export const EDIT_STEP: Record<BandField, number> = { freq: 0.1, gain: 0.1, q: 0.01 };

/** Values as edits produce them: whole Hz (0.1 Hz below 100), 0.1 dB, Q to 0.01. */
export function roundField(field: BandField, v: number): number {
	const r = round(v, decimals(field, v));
	return field === 'q' ? Math.max(0.01, r) : r;
}

/**
 * A value as screens show it: at edit precision, or one decimal finer when that is exact (a
 * 0.25 dB grid, Q 0.707). A device's binary grid (1/256 dB) lands next to what was asked, and
 * 0.1015625 would only be noise: the difference can't be heard.
 */
export function shownField(field: BandField, v: number): number {
	const d = decimals(field, v);
	const fine = round(v, d + 1);
	return Math.abs(fine - v) < 1e-9 ? fine : round(v, d);
}

/** One stop of a field's steps; a `major` one is a rounder number, which the wheel labels. */
export interface FieldTick {
	value: number;
	major: boolean;
}

/** Ticks per major one. */
export const MAJOR = 5;

/** Each decade's steps, as parts of it: 100, 105 … 200, 210 … 500, 520 … 1000. */
const DECADE = [
	{ from: 1, to: 2, step: 0.05 },
	{ from: 2, to: 5, step: 0.1 },
	{ from: 5, to: 10, step: 0.2 }
];

/**
 * The round numbers frequency or Q steps along within `d`, ends included; every fifth is major
 * (100, 125, 150). Q goes by 0.01 below 1, so that 0.71 is one of them. A grid too coarse for a
 * step takes its place, or the nearest whole number of grid steps under it (4 Hz for 5 on a 2 Hz
 * grid); one finer than an edit keeps (1/256) only moves each number onto it.
 */
export function fieldTicks(
	d: Extract<Domain, { min: number }>,
	field: Exclude<BandField, 'gain'>
): FieldTick[] {
	const { min, max } = d;
	const grid = 'step' in d ? d.step : 0;
	const fine = EDIT_STEP[field];
	// A number this close outside an end is the end as shown: 0.1 for a device's 0.1015625.
	const reach = fine / 2;
	const out: FieldTick[] = [];
	for (let exp = -2; 10 ** exp <= max + reach; exp++) {
		const decade = 10 ** exp;
		for (const { from, to, step: part } of DECADE) {
			let step = field === 'q' && exp < 0 ? fine : Math.max(fine, part * decade);
			if (grid > fine - 1e-9) step = Math.max(1, Math.floor(step / grid + 1e-9)) * grid;
			const end = (to * decade) / step - 1e-9;
			for (let n = Math.ceil((from * decade) / step - 1e-9); n < end; n++) {
				const value = round(n * step, 9);
				if (value < min - reach || value > max + reach) continue;
				out.push({ value: project(value, d, field), major: n % MAJOR === 0 });
			}
		}
	}
	const [first, last] = [project(min, d, field), project(max, d, field)];
	if (!out.length || !near(out[0].value, first)) out.unshift({ value: first, major: false });
	if (!near(out[out.length - 1].value, last)) out.push({ value: last, major: false });
	return out;
}

/**
 * `current` moved one step up (`dir` 1) or down (-1) within `d`; `coarse` (Shift) takes a bigger
 * one. Fine / coarse: frequency and Q the next of their `fieldTicks` / the next major one, gain 0.1
 * (or the grid step) / 1 dB. A value list moves one listed value (three when coarse).
 */
export function nudge(
	d: Domain,
	field: BandField,
	current: number,
	dir: 1 | -1,
	coarse = false
): number {
	if ('value' in d) return d.value;
	if ('values' in d) {
		const values = d.values;
		const eps = 1e-9 * Math.max(1, Math.abs(current));
		const n = coarse ? 3 : 1;
		let i: number;
		if (dir > 0) {
			i = values.findIndex((v) => v > current + eps);
			i = i < 0 ? values.length - 1 : i + n - 1;
		} else {
			i = values.findLastIndex((v) => v < current - eps);
			i = i < 0 ? 0 : i - n + 1;
		}
		return values[Math.min(values.length - 1, Math.max(0, i))];
	}
	if (field !== 'gain') {
		const all = fieldTicks(d, field);
		const ticks = coarse ? all.filter((t) => t.major) : all;
		// As shown: from 0.98, the device's 0.98046875 would look like no step at all.
		const from = shownField(field, current);
		const next =
			dir > 0
				? (ticks.find((t) => shownField(field, t.value) > from) ?? all[all.length - 1])
				: (ticks.findLast((t) => shownField(field, t.value) < from) ?? all[0]);
		return next.value;
	}
	const grid = 'step' in d ? d.step : 0;
	const v = current + dir * (coarse ? Math.max(1, grid) : Math.max(0.1, grid));
	const next = project(roundField(field, v), d, field);
	// A coarse grid can round a small step back onto where it started: take one grid step instead.
	if (grid > 0 && near(next, current)) return project(current + dir * grid, d, field);
	return next;
}
