import { describe, expect, it } from 'vitest';
import { fieldTicks } from './nudge';
import { wheelScale } from './wheel-scale';

describe('wheelScale', () => {
	it('has nothing to turn for a locked value', () => {
		expect(wheelScale({ value: 1000 }, 'freq')).toBeNull();
		expect(wheelScale({ values: [0.7] }, 'q')).toBeNull();
	});

	it('gives a value list one tick each', () => {
		const scale = wheelScale({ values: [31, 62, 125, 250, 500, 1000] }, 'freq');
		expect(scale).toMatchObject({ min: 31, max: 1000 });
		expect(scale?.ticks?.map((t) => t.value)).toEqual([31, 62, 125, 250, 500, 1000]);
		expect(scale?.ticks?.filter((t) => t.major).map((t) => t.value)).toEqual([31, 1000]);
	});

	it('lays frequency and Q along the round numbers the keys step through', () => {
		const freq = { min: 20, max: 20000 };
		expect(wheelScale(freq, 'freq')).toEqual({ ...freq, ticks: fieldTicks(freq, 'freq') });
		expect(wheelScale({ min: 0, max: 10, step: 0.1 }, 'q')?.ticks?.[0].value).toBe(0);
	});

	it("steps gain by the device's grid, and no finer than an edit keeps", () => {
		expect(wheelScale({ min: -12, max: 12, step: 0.5 }, 'gain')).toEqual({
			min: -12,
			max: 12,
			step: 0.5
		});
		expect(wheelScale({ min: -12, max: 12, step: 1 / 256 }, 'gain')?.step).toBe(0.1);
		expect(wheelScale({ min: -12, max: 12 }, 'gain')?.step).toBe(0.1);
	});
});
