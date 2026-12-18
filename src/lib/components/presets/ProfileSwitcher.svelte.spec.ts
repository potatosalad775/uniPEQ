import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { fakeConnection } from '#lib/device-peq/__fixtures__/connection.js';
import { hardwareProfile } from '#lib/eq/__fixtures__/profiles.js';
import { devicePeqStore } from '#lib/stores/device-peq-store.svelte.js';
import { eqStore } from '#lib/stores/eq-store.svelte.js';
import { noticeStore } from '#lib/stores/notice-store.svelte.js';
import { presetStore } from '#lib/stores/preset-store.svelte.js';
import ProfileSwitcher from './ProfileSwitcher.svelte';

describe('ProfileSwitcher', () => {
	const sheet = () => page.getByRole('dialog', { name: 'EQ profiles' });

	beforeEach(async () => {
		localStorage.setItem(
			'unipeq.presets.index',
			JSON.stringify([{ id: 'bad', name: 'Broken', tags: [], updatedAt: '2026-01-01' }])
		);
		localStorage.setItem('unipeq.preset.bad', JSON.stringify({ schemaVersion: 7 }));
		await presetStore.refresh();
		devicePeqStore.setConnected(fakeConnection(hardwareProfile('dac', { bandCount: 1 })), null);
		eqStore.replace([{ type: 'PK', freq: 1000, q: 1, gain: 3 }], -3);
		render(ProfileSwitcher);
		await page.getByTitle('EQ profiles').click();
		await expect.element(sheet()).toBeVisible();
	});

	afterEach(async () => {
		vi.restoreAllMocks();
		localStorage.removeItem('unipeq.presets.index');
		localStorage.removeItem('unipeq.preset.bad');
		await presetStore.refresh();
		noticeStore.clear();
		devicePeqStore.forget();
		eqStore.reset();
	});

	// The toast is under a modal sheet, at the bottom of the screen as the sheet is.
	it('closes when a profile fails to load, so the toast that says why is in view', async () => {
		await sheet()
			.getByRole('button', { name: /^Broken/ })
			.click();
		await expect.poll(() => noticeStore.isError).toBe(true);
		await expect.element(sheet()).not.toBeInTheDocument();
	});

	it('closes when saving the EQ fails', async () => {
		vi.spyOn(presetStore, 'saveCurrent').mockRejectedValue(new Error('full'));
		await sheet().getByRole('button', { name: 'Add a profile' }).click();
		await page.getByRole('menuitem', { name: /^Save current/ }).click();
		const dialog = page.getByRole('dialog', { name: 'Save the current EQ as a preset' });
		await dialog.getByRole('textbox', { name: 'Name' }).fill('Bright');
		await dialog.getByRole('button', { name: 'Save the current EQ as a preset' }).click();
		await expect.poll(() => noticeStore.isError).toBe(true);
		await expect.element(sheet()).not.toBeInTheDocument();
	});
});
