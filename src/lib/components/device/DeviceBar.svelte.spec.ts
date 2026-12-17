import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tick } from 'svelte';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { devicePeqService } from '#lib/services/device-peq-service.svelte.js';
import { devicePeqStore } from '#lib/stores/device-peq-store.svelte.js';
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
});
