/**
 * How a band field's domain lies along the value wheel's tape: a value list one tick each,
 * frequency and Q along the round numbers the arrow keys step through, gain in the device's own
 * step.
 */
import type { Domain } from '@potatosalad775/eqcaps-core';
import { EDIT_STEP, MAJOR, fieldTicks, type BandField, type FieldTick } from './nudge';

export interface WheelScale {
	min: number;
	max: number;
	/** One tick, where they are even. */
	step?: number;
	/** Every tick, where they are not. */
	ticks?: readonly FieldTick[];
}

/** Null for a domain of one value: there is nothing to turn. */
export function wheelScale(domain: Domain, field: BandField): WheelScale | null {
	if ('value' in domain) return null;
	if ('values' in domain) {
		const values = domain.values;
		if (values.length < 2) return null;
		const ticks = values.map((value, i) => ({ value, major: i % MAJOR === 0 }));
		return { min: values[0], max: values[values.length - 1], ticks };
	}
	const { min, max } = domain;
	if (max <= min) return null;
	if (field !== 'gain') return { min, max, ticks: fieldTicks(domain, field) };
	// A grid finer than an edit keeps (1/256 dB) isn't worth a tick of its own.
	const grid = 'step' in domain ? domain.step : 0;
	return { min, max, step: Math.max(grid, EDIT_STEP.gain) };
}
