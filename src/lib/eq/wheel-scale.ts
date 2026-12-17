/**
 * How a band field's domain lies along the value wheel's tape: a value list one tick each,
 * frequency and Q in fractions of an octave (so a tick means the same at 50 Hz and 5 kHz, as the
 * arrow keys' steps do), gain in the device's own step.
 */
import type { Domain } from '@potatosalad775/eqcaps-core';
import { EDIT_STEP, type BandField } from './nudge';

export interface WheelScale {
	min: number;
	max: number;
	/** One tick: a value step when `linear`, a fraction of an octave when `log`. */
	step: number;
	scale: 'linear' | 'log';
	values?: readonly number[];
}

/** Ticks per octave: frequency as the fine key step (1/24 octave), Q as its (1/12). */
const OCTAVE_TICKS: Record<BandField, number> = { freq: 24, q: 12, gain: 0 };

/** Null for a domain of one value: there is nothing to turn. */
export function wheelScale(domain: Domain, field: BandField): WheelScale | null {
	if ('value' in domain) return null;
	if ('values' in domain) {
		const values = domain.values;
		if (values.length < 2) return null;
		return { min: values[0], max: values[values.length - 1], step: 1, scale: 'linear', values };
	}
	const { min, max } = domain;
	if (max <= min) return null;
	if (field !== 'gain' && min > 0) {
		return { min, max, step: 1 / OCTAVE_TICKS[field], scale: 'log' };
	}
	// A grid finer than an edit keeps (1/256 dB) isn't worth a tick of its own.
	const grid = 'step' in domain ? domain.step : 0;
	return { min, max, step: Math.max(grid, EDIT_STEP[field]), scale: 'linear' };
}
