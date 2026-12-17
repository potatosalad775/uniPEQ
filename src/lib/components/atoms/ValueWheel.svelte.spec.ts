import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';
import ValueWheel from './ValueWheel.svelte';

describe('ValueWheel', () => {
	it('is a slider that steps with the keys, ten at a time with Shift, and to its ends', async () => {
		const onChange = vi.fn();
		render(ValueWheel, { value: 0, min: -12, max: 12, step: 0.5, label: 'Gain', onChange });
		const wheel = page.getByRole('slider', { name: 'Gain' });
		await expect.element(wheel).toHaveAttribute('aria-valuenow', '0');
		(wheel.element() as HTMLElement).focus();

		await userEvent.keyboard('{ArrowRight}');
		expect(onChange).toHaveBeenLastCalledWith(0.5, 'key');
		await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}');
		expect(onChange).toHaveBeenLastCalledWith(-5, 'key');
		await userEvent.keyboard('{End}');
		expect(onChange).toHaveBeenLastCalledWith(12, 'key');
		await userEvent.keyboard('{Home}');
		expect(onChange).toHaveBeenLastCalledWith(-12, 'key');
	});

	it('turns along ticks of its own, and hands its steps over when asked', async () => {
		const onChange = vi.fn();
		const onStep = vi.fn();
		const list = render(ValueWheel, {
			value: 100,
			min: 100,
			max: 1000,
			ticks: [100, 250, 1000].map((value) => ({ value, major: true })),
			label: 'Frequency',
			onChange
		});
		(page.getByRole('slider').element() as HTMLElement).focus();
		await userEvent.keyboard('{ArrowRight}');
		expect(onChange).toHaveBeenLastCalledWith(250, 'key');
		(await list).unmount();

		render(ValueWheel, { value: 1, min: 0, max: 2, step: 0.1, label: 'Q', onChange, onStep });
		(page.getByRole('slider').element() as HTMLElement).focus();
		await userEvent.keyboard('{ArrowUp}');
		expect(onStep).toHaveBeenCalledWith(1, false);
	});

	it('labels the major ticks, and keeps a value between two where it is', async () => {
		const onChange = vi.fn();
		render(ValueWheel, {
			value: 175,
			min: 100,
			max: 1000,
			ticks: [
				{ value: 100, major: true },
				{ value: 250, major: false },
				{ value: 1000, major: true }
			],
			label: 'Frequency',
			onChange
		});
		const wheel = page.getByRole('slider').element();
		await expect.poll(() => wheel.querySelectorAll('text').length).toBe(2);
		expect([...wheel.querySelectorAll('text')].map((t) => t.textContent?.trim())).toEqual([
			'100',
			'1000'
		]);
		// Halfway from 100 to 250: the needle is at the centre, half a tick (4 px) from each.
		const [a, b] = [...wheel.querySelectorAll('line')].map((l) => Number(l.getAttribute('x1')));
		expect(a).toBeCloseTo(wheel.clientWidth / 2 - 4);
		expect(b).toBeCloseTo(wheel.clientWidth / 2 + 4);
		expect(onChange).not.toHaveBeenCalled();
	});

	it('labels even steps from 0, wherever the range starts', async () => {
		render(ValueWheel, {
			value: -4,
			min: -16,
			max: 6,
			step: 1,
			label: 'Gain',
			onChange: vi.fn()
		});
		const wheel = page.getByRole('slider').element();
		await expect.poll(() => wheel.querySelectorAll('text').length).toBeGreaterThan(0);
		expect([...wheel.querySelectorAll('text')].map((t) => t.textContent?.trim())).toEqual([
			'-15',
			'-10',
			'-5',
			'0',
			'5'
		]);
	});

	it('does nothing while disabled', async () => {
		const onChange = vi.fn();
		render(ValueWheel, {
			value: 0,
			min: -12,
			max: 12,
			step: 0.5,
			label: 'Gain',
			disabled: true,
			onChange
		});
		const wheel = page.getByRole('slider', { name: 'Gain' });
		await expect.element(wheel).toHaveAttribute('aria-disabled', 'true');
		wheel
			.element()
			.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
		expect(onChange).not.toHaveBeenCalled();
	});
});
