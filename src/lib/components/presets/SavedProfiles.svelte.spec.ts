import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { fakeConnection } from '#lib/device-peq/__fixtures__/connection.js';
import { hardwareProfile } from '#lib/eq/__fixtures__/profiles.js';
import { devicePeqStore } from '#lib/stores/device-peq-store.svelte.js';
import { eqStore } from '#lib/stores/eq-store.svelte.js';
import { noticeStore } from '#lib/stores/notice-store.svelte.js';
import { presetStore } from '#lib/stores/preset-store.svelte.js';
import SavedProfiles from './SavedProfiles.svelte';

function clearPresets() {
	for (const key of Object.keys(localStorage)) {
		if (key.startsWith('unipeq.preset')) localStorage.removeItem(key);
	}
}

describe('SavedProfiles', () => {
	beforeEach(async () => {
		clearPresets();
		await presetStore.refresh();
		eqStore.replace([{ type: 'PK', freq: 1000, q: 1, gain: 3 }], -3);
	});

	afterEach(() => {
		clearPresets();
		noticeStore.clear();
		devicePeqStore.forget();
	});

	it('loads a preset only once a device is known', async () => {
		await presetStore.saveCurrent('Bright');
		render(SavedProfiles);
		const load = page.getByRole('button', { name: /^Bright/ });
		await expect.element(load).toBeDisabled();
	});

	it('saves the EQ, then loads it back after it changed', async () => {
		devicePeqStore.setConnected(fakeConnection(hardwareProfile('dac', { bandCount: 1 })), null);
		render(SavedProfiles);
		await page.getByRole('button', { name: 'Add a profile' }).click();
		await expect.element(page.getByRole('menuitem', { name: /^Import file/ })).toBeVisible();
		await page.getByRole('menuitem', { name: /^Save current/ }).click();
		const dialog = page.getByRole('dialog');
		await dialog.getByRole('textbox', { name: 'Name' }).fill('Bright');
		await dialog.getByRole('button', { name: 'Save the current EQ as a preset' }).click();
		await expect.poll(() => noticeStore.text).toBe('Saved “Bright”.');

		eqStore.replace([], 0);
		await page.getByRole('button', { name: /^Bright/ }).click();
		await expect.poll(() => noticeStore.text).toBe('Loaded “Bright” into the EQ.');
		expect(eqStore.filters).toHaveLength(1);
		expect(eqStore.preamp).toBe(-3);
	});

	it('says why a right-only preset did not load on a device with one EQ', async () => {
		devicePeqStore.setConnected(fakeConnection(hardwareProfile('dac', { bandCount: 1 })), null);
		await presetStore.importText('Channel: R\nFilter: ON PK Fc 100 Hz Gain 3 dB Q 1', 'Right.txt');
		render(SavedProfiles);
		await page.getByRole('button', { name: /^Right/ }).click();
		await expect.poll(() => noticeStore.text).toMatch(/left channel has no bands/);
		expect(eqStore.filters).toHaveLength(1);
	});

	it('deletes only once confirmed', async () => {
		await presetStore.saveCurrent('Doomed');
		render(SavedProfiles);

		await page.getByRole('button', { name: 'More actions for Doomed' }).click();
		await page.getByRole('menuitem', { name: 'Delete' }).click();
		expect(presetStore.index).toHaveLength(1);
		const dialog = page.getByRole('dialog', { name: 'Delete Doomed for good' });
		await dialog.getByRole('button', { name: 'Delete' }).click();
		await expect.poll(() => noticeStore.text).toBe('Deleted “Doomed”.');
		expect(presetStore.index).toHaveLength(0);
	});

	it('says why an unreadable stored preset did not load', async () => {
		localStorage.setItem(
			'unipeq.presets.index',
			JSON.stringify([{ id: 'bad', name: 'Broken', tags: [], updatedAt: '2026-01-01' }])
		);
		localStorage.setItem('unipeq.preset.bad', JSON.stringify({ schemaVersion: 7 }));
		await presetStore.refresh();
		devicePeqStore.setConnected(fakeConnection(hardwareProfile('dac', { bandCount: 1 })), null);
		render(SavedProfiles);

		await page.getByRole('button', { name: /^Broken/ }).click();
		await expect
			.poll(() => noticeStore.text)
			.toBe('This preset was made by a newer version of uniPEQ.');
		expect(noticeStore.isError).toBe(true);
	});

	it('finds presets by name or tag, once there are enough to search', async () => {
		await presetStore.saveCurrent('Bass boost', ['warm']);
		await presetStore.saveCurrent('Vocal', ['IEM']);
		const few = await render(SavedProfiles);
		await expect.element(page.getByRole('searchbox')).not.toBeInTheDocument();
		few.unmount();

		for (let i = 0; i < 7; i++) await presetStore.saveCurrent(`Filler ${i}`);
		render(SavedProfiles);
		await page.getByRole('searchbox', { name: 'Search names and tags' }).fill('iem');
		await expect.element(page.getByText('Vocal')).toBeVisible();
		await expect.element(page.getByText('Bass boost')).not.toBeInTheDocument();
		await page.getByRole('searchbox', { name: 'Search names and tags' }).fill('nothing');
		await expect.element(page.getByText('No preset matches.')).toBeVisible();
	});

	it('marks the preset the EQ was loaded from', async () => {
		devicePeqStore.setConnected(fakeConnection(hardwareProfile('dac', { bandCount: 1 })), null);
		await presetStore.saveCurrent('Bright');
		await presetStore.saveCurrent('Dark');
		render(SavedProfiles);
		await page.getByRole('button', { name: /^Bright/ }).click();
		await expect
			.element(page.getByRole('button', { name: /^Bright/ }))
			.toHaveAttribute('aria-current', 'true');
	});

	it('renames and retags a preset', async () => {
		await presetStore.saveCurrent('Old name');
		render(SavedProfiles);

		await page.getByRole('button', { name: 'More actions for Old name' }).click();
		await page.getByRole('menuitem', { name: 'Rename and tags…' }).click();
		const dialog = page.getByRole('dialog');
		await dialog.getByRole('textbox', { name: 'Name' }).fill('New name');
		await dialog.getByRole('textbox', { name: 'Tags' }).fill('a, b');
		await dialog.getByRole('button', { name: 'Save' }).click();

		await expect.poll(() => noticeStore.text).toBe('Saved “New name”.');
		expect(presetStore.index).toEqual([
			expect.objectContaining({ name: 'New name', tags: ['a', 'b'] })
		]);
	});

	it('duplicates a preset', async () => {
		await presetStore.saveCurrent('Base');
		render(SavedProfiles);

		await page.getByRole('button', { name: 'More actions for Base' }).click();
		await page.getByRole('menuitem', { name: 'Duplicate' }).click();
		await expect.poll(() => noticeStore.text).toBe('Saved a copy as “Base (copy)”.');
		expect(presetStore.index).toHaveLength(2);
	});

	it('says how each preset fits the connected device', async () => {
		await presetStore.saveCurrent('Peaks');
		eqStore.replace([{ type: 'NO', freq: 1000, q: 1, gain: 0 }], 0);
		await presetStore.saveCurrent('Notch');
		devicePeqStore.setConnected(fakeConnection(hardwareProfile('dac', { bandCount: 4 })), null);
		render(SavedProfiles);

		await expect.element(page.getByText('Compatible', { exact: true })).toBeVisible();
		await expect.element(page.getByText('1 adjustment(s)')).toBeVisible();
	});
});
