import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tick } from 'svelte';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { fakeConnection } from '#lib/device-peq/__fixtures__/connection.js';
import { hardwareProfile } from '#lib/eq/__fixtures__/profiles.js';
import { devicePeqService } from '#lib/services/device-peq-service.svelte.js';
import { devicePeqStore } from '#lib/stores/device-peq-store.svelte.js';
// The bar's height and its line's slide are its styles.
import '../../../routes/layout.css';
import DeviceBar from './DeviceBar.svelte';

const goto = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock('$app/navigation', () => ({ goto }));

/** A connect attempt that ends as `end` leaves it. */
async function attempt(end: () => void) {
	devicePeqService.notFound = null;
	devicePeqService.choice = null;
	devicePeqStore.setStatus(null);
	await tick();
	end();
	await tick();
}

describe('DeviceBar', () => {
	const reset = () => {
		devicePeqStore.forget();
		devicePeqService.notFound = null;
		devicePeqService.choice = null;
		goto.mockClear();
	};
	beforeEach(reset);
	afterEach(reset);

	it.each([
		['found nothing', () => (devicePeqService.notFound = 'no-device')],
		['failed', () => devicePeqStore.setStatus('No answer', true)],
		['asks for a pick', () => (devicePeqService.choice = { candidates: [] })]
	])('opens the Device screen once for a connect that %s', async (_, end) => {
		const bar = await render(DeviceBar);
		await attempt(end);
		expect(goto).toHaveBeenCalledTimes(1);
		expect(goto).toHaveBeenCalledWith('/device', { replace: true });

		// Back on the EQ, with that outcome still standing.
		bar.unmount();
		goto.mockClear();
		render(DeviceBar);
		await expect.element(page.getByRole('status')).toBeVisible();
		await tick();
		expect(goto).not.toHaveBeenCalled();

		// The next attempt opens it again, even if it ends the same way.
		await attempt(end);
		expect(goto).toHaveBeenCalledTimes(1);
	});

	it('stays as tall whatever the status line says, and slides a line that is cut off', async () => {
		devicePeqStore.setConnected(fakeConnection(hardwareProfile('dac', { bandCount: 4 })), null);
		const { container } = await render(DeviceBar);
		container.style.width = '360px';
		const bar = container.firstElementChild as HTMLElement;
		const line = () => page.getByRole('status').element().lastElementChild!;
		/** How far the line has moved at the end of its way there, px. */
		const slid = async () => {
			await tick();
			// Beside the cross-fade's own.
			const slide = line()
				.getAnimations()
				.find((a) => a instanceof CSSAnimation)!;
			slide.pause();
			slide.currentTime = Number(slide.effect!.getTiming().duration) - 1;
			return new DOMMatrix(getComputedStyle(line()).transform).m41;
		};

		devicePeqStore.setStatus('Short', true);
		expect(await slid()).toBe(0);
		const height = bar.offsetHeight;

		devicePeqStore.setStatus(
			'The device did not answer. Unplug it, plug it in and try again.',
			true
		);
		expect(await slid()).toBeLessThan(-50);
		// Its end is in view, clear of the faded edge.
		const view = line().parentElement!.getBoundingClientRect();
		expect(line().getBoundingClientRect().right).toBeCloseTo(view.right, 0);
		expect(bar.offsetHeight).toBe(height);

		devicePeqStore.setStatus(null);
		await tick();
		expect(bar.offsetHeight).toBe(height);
	});
});
