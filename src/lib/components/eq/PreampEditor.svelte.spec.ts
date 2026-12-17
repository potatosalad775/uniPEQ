import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';
import { fakeConnection } from '#lib/device-peq/__fixtures__/connection.js';
import { hardwareProfile } from '#lib/eq/__fixtures__/profiles.js';
import { devicePeqStore } from '#lib/stores/device-peq-store.svelte.js';
import { eqStore } from '#lib/stores/eq-store.svelte.js';
import EqNotes from './EqNotes.svelte';
import PreampEditor from './PreampEditor.svelte';

describe('PreampEditor', () => {
	beforeEach(() => {
		eqStore.reset();
		eqStore.replace([{ type: 'PK', freq: 1000, q: 1, gain: 6 }], -6);
	});

	afterEach(() => devicePeqStore.forget());

	it("turns a tape over a manual preamp's range, with Auto", async () => {
		devicePeqStore.setConnected(fakeConnection(hardwareProfile('dac', { bandCount: 4 })), null);
		render(PreampEditor);
		await expect.element(page.getByRole('spinbutton', { name: 'Preamp' })).toHaveValue(-6);

		const tape = page.getByRole('slider', { name: 'Preamp' });
		(tape.element() as HTMLElement).focus();
		await userEvent.keyboard('{ArrowRight}');
		// One step of the device's 0.5 dB grid.
		expect(eqStore.preamp).toBe(-5.5);

		await page.getByRole('switch').click();
		expect(eqStore.autoPreamp).toBe(true);
		// Auto follows the bands: the level is shown, held, until Auto is off again.
		await expect.element(tape).toHaveAttribute('aria-disabled', 'true');
		await expect.element(page.getByRole('spinbutton', { name: 'Preamp' })).toBeDisabled();
	});

	it('is one wheel on a phone', async () => {
		devicePeqStore.setConnected(fakeConnection(hardwareProfile('dac', { bandCount: 4 })), null);
		render(PreampEditor, { layout: 'phone' });
		await expect.element(page.getByRole('slider', { name: 'Preamp' })).toBeVisible();
	});

	it('is read-only while the device is disconnected', async () => {
		devicePeqStore.setConnected(fakeConnection(hardwareProfile('dac', { bandCount: 4 })), null);
		devicePeqStore.setDisconnected();
		render(PreampEditor);
		await expect.element(page.getByRole('switch')).toBeDisabled();
	});

	it('warns when the preamp leaves too little room for the boost', async () => {
		eqStore.setPreamp(-2);
		render(PreampEditor);
		await expect.element(page.getByText(/it may clip/)).toBeVisible();
	});

	it('shows nothing where the device sets its own preamp', async () => {
		const profile = hardwareProfile('dac', { bandCount: 4, preamp: { mode: 'auto' } });
		devicePeqStore.setConnected(fakeConnection(profile), null);
		render(PreampEditor);
		await expect.element(page.getByRole('slider')).not.toBeInTheDocument();
		await expect.element(page.getByText(/no preamp/)).not.toBeInTheDocument();
	});

	it('leaves the warning about a boost on a device with no preamp to the notes', async () => {
		const profile = hardwareProfile('dac', { bandCount: 4, preamp: { mode: 'none' } });
		devicePeqStore.setConnected(fakeConnection(profile), null);
		render(EqNotes);
		await expect
			.element(page.getByText(/This device has no preamp, and the EQ boosts by up to 6/))
			.toBeVisible();
	});
});
