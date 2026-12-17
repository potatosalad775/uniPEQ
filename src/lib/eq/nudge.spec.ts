import { describe, expect, it } from 'vitest';
import { fieldTicks, nudge, roundField, shownField } from './nudge';

const majors = (...args: Parameters<typeof fieldTicks>) =>
	fieldTicks(...args)
		.filter((t) => t.major)
		.map((t) => shownField(args[1], t.value));

describe('fieldTicks', () => {
	it('are round numbers, from one end to the other', () => {
		const freq = fieldTicks({ min: 20, max: 20000, step: 1 }, 'freq').map((t) => t.value);
		expect(freq.slice(0, 3)).toEqual([20, 21, 22]);
		expect(freq.slice(freq.indexOf(100), freq.indexOf(115))).toEqual([100, 105, 110]);
		expect(freq.slice(freq.indexOf(1000), freq.indexOf(1150))).toEqual([1000, 1050, 1100]);
		expect(freq.at(-1)).toBe(20000);
		expect(majors({ min: 80, max: 1500 }, 'freq')).toEqual([
			80, 90, 100, 125, 150, 175, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 900, 1000, 1250,
			1500
		]);
	});

	it('have Q 0.71, and wider steps above 1', () => {
		const d = { min: 0.5, max: 10, step: 0.01 };
		expect(fieldTicks(d, 'q').map((t) => t.value)).toContain(0.71);
		expect(majors(d, 'q')).toEqual([
			0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4,
			4.5, 5, 6, 7, 8, 9, 10
		]);
	});

	it("lie on the device's grid, ends that aren't round included", () => {
		const fine = fieldTicks({ min: 26 / 256, max: 10, step: 1 / 256 }, 'q');
		expect(fine[0]).toEqual({ value: 26 / 256, major: true });
		expect(fine.every((t) => Number.isInteger(t.value * 256))).toBe(true);
		expect(majors({ min: 0.1, max: 3, step: 0.1 }, 'q')).toEqual([0.5, 1, 1.5, 2, 2.5, 3]);
		// 125 is no multiple of 2: 4 Hz steps in place of 5.
		expect(majors({ min: 100, max: 250, step: 2 }, 'freq')).toEqual([
			100, 120, 140, 160, 180, 200, 250
		]);
		expect(fieldTicks({ min: 19000, max: 22050 }, 'freq').at(-1)).toEqual({
			value: 22050,
			major: false
		});
	});
});

describe('nudge', () => {
	it('steps frequency and Q to the next round number, and the next major one coarse', () => {
		const freq = { min: 20, max: 20000 };
		expect(nudge(freq, 'freq', 1000, 1)).toBe(1050);
		expect(nudge(freq, 'freq', 1000, -1)).toBe(980);
		expect(nudge(freq, 'freq', 1000, 1, true)).toBe(1250);
		expect(nudge(freq, 'freq', 1043, 1)).toBe(1050);
		expect(nudge(freq, 'freq', 1043, -1)).toBe(1000);
		expect(nudge({ min: 0.1, max: 10 }, 'q', 0.707, 1)).toBe(0.71);
		expect(nudge({ min: 0.1, max: 10 }, 'q', 1, 1)).toBe(1.05);
	});

	it('steps past a grid value that shows as the current one', () => {
		const q = { min: 26 / 256, max: 10, step: 1 / 256 };
		expect(shownField('q', nudge(q, 'q', 0.98, 1))).toBe(0.99);
		expect(shownField('q', nudge(q, 'q', 251 / 256, -1))).toBe(0.97);
	});

	it('steps gain by 0.1 dB or the grid, and 1 dB coarse', () => {
		expect(nudge({ min: -12, max: 12 }, 'gain', 3, 1)).toBe(3.1);
		expect(nudge({ min: -12, max: 12, step: 0.5 }, 'gain', 3, -1)).toBe(2.5);
		expect(nudge({ min: -12, max: 12 }, 'gain', 3, 1, true)).toBe(4);
	});

	it('stays inside the domain', () => {
		expect(nudge({ min: -12, max: 12 }, 'gain', 12, 1)).toBe(12);
		expect(nudge({ min: 20, max: 20000 }, 'freq', 20, -1)).toBe(20);
		expect(nudge({ min: 20, max: 22000 }, 'freq', 20000, 1, true)).toBe(22000);
	});

	it('moves along a value list, one value at a time', () => {
		const d = { values: [31, 62, 125, 250, 500] };
		expect(nudge(d, 'freq', 125, 1)).toBe(250);
		expect(nudge(d, 'freq', 125, -1)).toBe(62);
		expect(nudge(d, 'freq', 100, 1)).toBe(125);
		expect(nudge(d, 'freq', 500, 1)).toBe(500);
		expect(nudge(d, 'freq', 31, 1, true)).toBe(250);
	});

	it('takes a full grid step when the grid is coarser than a fine step', () => {
		expect(nudge({ min: 20, max: 20000, step: 100 }, 'freq', 1000, 1)).toBe(1100);
	});

	it('keeps a locked value', () => {
		expect(nudge({ value: 1.41 }, 'q', 1.41, 1)).toBe(1.41);
	});
});

describe('roundField', () => {
	it('rounds to what an edit should produce', () => {
		expect(roundField('freq', 1234.56)).toBe(1235);
		expect(roundField('freq', 44.44)).toBe(44.4);
		expect(roundField('gain', -0.04)).toBe(0);
		expect(roundField('q', 0.001)).toBe(0.01);
	});
});

describe('shownField', () => {
	it("shows a device grid's value at edit precision", () => {
		expect(shownField('gain', 0.1015625)).toBe(0.1);
		expect(shownField('q', 0.98046875)).toBe(0.98);
		expect(shownField('gain', -0.00390625)).toBe(0);
	});

	it('keeps one finer decimal when that is the exact value', () => {
		expect(shownField('gain', -12.25)).toBe(-12.25);
		expect(shownField('q', 0.707)).toBe(0.707);
		expect(shownField('freq', 84.53)).toBe(84.53);
		expect(shownField('freq', 1000.4)).toBe(1000.4);
	});
});
