import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page as browserPage } from 'vitest/browser';
import { createRawSnippet } from 'svelte';
import { fakeConnection } from '#lib/device-peq/__fixtures__/connection.js';
import { hardwareProfile } from '#lib/eq/__fixtures__/profiles.js';
import { dispatchBack } from '#lib/platform/back-button.js';
import { devicePeqService } from '#lib/services/device-peq-service.svelte.js';
import { devicePeqStore } from '#lib/stores/device-peq-store.svelte.js';
import { eqStore } from '#lib/stores/eq-store.svelte.js';
import AppShell from './AppShell.svelte';

const location = vi.hoisted(() => ({ route: { id: '/presets' as string | null } }));
const goto = vi.hoisted(() => vi.fn(async () => undefined));

vi.mock('$app/state', () => ({ page: location }));
vi.mock('$app/navigation', () => ({ goto }));

// The sidebar isn't asserted here: it shows from the `wide` width up, and the spec's frame is a phone's.

const body = createRawSnippet(() => ({ render: () => '<p>Page body</p>' }));

describe('AppShell', () => {
	beforeEach(() => {
		goto.mockClear();
	});

	it('has no tab bar: the page is the whole screen', async () => {
		location.route.id = '/';
		render(AppShell, { children: body });

		await expect.element(browserPage.getByText('Page body')).toBeVisible();
		await expect
			.element(browserPage.getByRole('navigation', { name: 'Sections' }))
			.not.toBeInTheDocument();
	});

	it('sends back to the EQ from another screen, replacing history', async () => {
		location.route.id = '/settings';
		const { unmount } = await render(AppShell, { children: body });

		expect(dispatchBack()).toBe(true);
		expect(goto).toHaveBeenCalledWith('/', { replace: true });
		unmount();
	});

	it('asks to review a write from any screen', async () => {
		location.route.id = '/settings';
		devicePeqStore.setConnected(fakeConnection(hardwareProfile('dac', { bandCount: 1 })), null);
		devicePeqStore.writeConsent = true;
		eqStore.replace([{ type: 'PK', freq: 1000, q: 1, gain: 30 }], 0);
		const { unmount } = await render(AppShell, { children: body });

		await devicePeqService.requestWrite();
		const dialog = browserPage.getByRole('dialog');
		await expect.element(dialog).toBeVisible();
		await devicePeqService.confirmReview(false);
		await expect.element(dialog).not.toBeInTheDocument();
		unmount();
		devicePeqStore.forget();
		eqStore.reset();
	});

	it('declines back on the EQ, so the app goes to the background', async () => {
		location.route.id = '/';
		const { unmount } = await render(AppShell, { children: body });

		expect(dispatchBack()).toBe(false);
		expect(goto).not.toHaveBeenCalled();
		unmount();
	});
});
