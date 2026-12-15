import { describe, expect, it } from 'vitest';
import { wheelScale } from './wheel-scale';

describe('wheelScale', () => {
	it('has nothing to turn for a locked value', () => {
		expect(wheelScale({ value: 1000 }, 'freq')).toBeNull();
		expect(wheelScale({ values: [0.7] }, 'q')).toBeNull();
	});

	it('gives a value list one tick each', () => {
		const values = [31, 62, 125, 250];
		expect(wheelScale({ values }, 'freq')).toEqual({
			min: 31,
			max: 250,
			step: 1,
			scale: 'linear',
			values
		});
	});

	it('lays frequency and Q along octaves, as the key steps are', () => {
		expect(wheelScale({ min: 20, max: 20000 }, 'freq')).toMatchObject({
			scale: 'log',
			step: 1 / 24
		});
		expect(wheelScale({ min: 0.1, max: 10, step: 0.01 }, 'q')).toMatchObject({
			scale: 'log',
			step: 1 / 12
		});
	});

	it("steps gain by the device's grid, and no finer than an edit keeps", () => {
		expect(wheelScale({ min: -12, max: 12, step: 0.5 }, 'gain')).toMatchObject({
			scale: 'linear',
			step: 0.5
		});
		expect(wheelScale({ min: -12, max: 12, step: 1 / 256 }, 'gain')?.step).toBe(0.1);
		expect(wheelScale({ min: -12, max: 12 }, 'gain')?.step).toBe(0.1);
	});

	it('falls back to a linear tape where a log one has no start', () => {
		expect(wheelScale({ min: 0, max: 10, step: 0.1 }, 'q')?.scale).toBe('linear');
	});
});
