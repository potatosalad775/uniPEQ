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

	it('turns along a list of values, and hands its steps over when asked', async () => {
		const onChange = vi.fn();
		const onStep = vi.fn();
		const list = render(ValueWheel, {
			value: 100,
			min: 100,
			max: 1000,
			step: 1,
			values: [100, 250, 1000],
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
