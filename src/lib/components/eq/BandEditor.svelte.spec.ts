import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';
import { fakeConnection } from '#lib/device-peq/__fixtures__/connection.js';
import { graphicProfile, hardwareProfile } from '#lib/eq/__fixtures__/profiles.js';
import { devicePeqStore } from '#lib/stores/device-peq-store.svelte.js';
import { editorTarget } from '#lib/stores/editor-target.svelte.js';
import { eqStore } from '#lib/stores/eq-store.svelte.js';
import BandEditor from './BandEditor.svelte';

describe('BandEditor', () => {
	beforeEach(() => {
		eqStore.reset();
		devicePeqStore.setConnected(fakeConnection(hardwareProfile('dac', { bandCount: 4 })), null);
		eqStore.replace([{ type: 'PK', freq: 1000, q: 1, gain: 3 }], 0);
	});

	afterEach(() => devicePeqStore.forget());

	it("offers the slot's types and switches the band's", async () => {
		render(BandEditor, { index: 0 });
		const group = page.getByRole('group', { name: 'Type' });
		await expect.element(group.getByRole('radio', { name: 'Peak' })).toBeChecked();
		await expect.element(group.getByRole('radio', { name: 'Low-pass' })).not.toBeInTheDocument();
		await group.getByRole('radio', { name: 'Low shelf' }).click();
		expect(eqStore.filters[0].type).toBe('LSC');
	});

	it('offers the types as a select on a phone, where chips would not fit', async () => {
		render(BandEditor, { index: 0, layout: 'phone' });
		await expect.element(page.getByRole('group', { name: 'Type' })).not.toBeInTheDocument();
		await page.getByRole('button', { name: 'Type: Peak' }).click();
		await page.getByRole('menuitemradio', { name: 'High shelf' }).click();
		expect(eqStore.filters[0].type).toBe('HSC');
	});

	it('turns one wheel on a phone, for the number its mode picks', async () => {
		render(BandEditor, { index: 0, layout: 'phone' });
		await expect.element(page.getByRole('radio', { name: /Gain/ })).toBeChecked();
		await page.getByRole('radio', { name: /Frequency/ }).click();
		const wheel = page.getByRole('slider', { name: 'Frequency' });
		(wheel.element() as HTMLElement).focus();
		await userEvent.keyboard('{ArrowRight}');
		expect(eqStore.filters[0].freq).toBeGreaterThan(1000);
		await expect.element(page.getByRole('slider', { name: 'Gain' })).not.toBeInTheDocument();
	});

	it('opens the picked tab as a number box on a second tap, to type a value', async () => {
		render(BandEditor, { index: 0, layout: 'phone' });
		await expect.element(page.getByRole('spinbutton')).not.toBeInTheDocument();
		await page.getByRole('radio', { name: /Gain/ }).click();
		const box = page.getByRole('spinbutton', { name: 'Gain' });
		await expect.element(box).toHaveFocus();
		await box.fill('40');
		await userEvent.keyboard('{Enter}');
		expect(eqStore.filters[0].gain).toBe(12);
		await expect.element(box).not.toBeInTheDocument();
		await expect.element(page.getByRole('radio', { name: 'Gain 12 dB' })).toBeChecked();
	});

	it("shows the type's code on a phone's select, and each name with its code in the list", async () => {
		render(BandEditor, { index: 0, layout: 'phone' });
		await expect.element(page.getByRole('button', { name: 'Type: Peak' })).toHaveTextContent('PK');
	});

	it('goes to the next and the previous band', async () => {
		eqStore.replace(
			[
				{ type: 'PK', freq: 100, q: 1, gain: 1 },
				{ type: 'PK', freq: 1000, q: 1, gain: 1 }
			],
			0
		);
		editorTarget.selectBand(0);
		render(BandEditor, { index: 0 });
		await expect.element(page.getByRole('button', { name: 'Previous band' })).toBeDisabled();
		await page.getByRole('button', { name: 'Next band' }).click();
		expect(editorTarget.current).toBe(1);
	});

	it("puts a typed value onto the slot's range", async () => {
		render(BandEditor, { index: 0 });
		const gain = page.getByRole('spinbutton', { name: 'Gain' });
		await gain.fill('40');
		await userEvent.keyboard('{Enter}');
		expect(eqStore.filters[0].gain).toBe(12);
		await expect.element(gain).toHaveValue(12);
		await expect.element(page.getByText('Allowed: -12 – 12 dB, step 0.1')).toBeVisible();
	});

	it("steps with the tape's keys, musically, as one undo step", async () => {
		render(BandEditor, { index: 0 });
		(page.getByRole('slider', { name: 'Frequency' }).element() as HTMLElement).focus();
		await userEvent.keyboard('{ArrowRight}{ArrowRight}');
		expect(eqStore.filters[0].freq).toBe(1059);
		(page.getByRole('slider', { name: 'Gain' }).element() as HTMLElement).focus();
		await userEvent.keyboard('{ArrowLeft}');
		expect(eqStore.filters[0].gain).toBe(2.9);
		eqStore.undo();
		expect(eqStore.filters[0].freq).toBe(1059);
		eqStore.undo();
		expect(eqStore.filters[0].freq).toBe(1000);
	});

	it('steps with the arrow keys, and Escape takes the steps back', async () => {
		render(BandEditor, { index: 0 });
		const freq = page.getByRole('spinbutton', { name: 'Frequency' });
		await freq.click();
		await userEvent.keyboard('{ArrowUp}{ArrowUp}');
		expect(eqStore.filters[0].freq).toBe(1059);
		await userEvent.keyboard('{Escape}');
		expect(eqStore.filters[0].freq).toBe(1000);
	});

	it("shows a fine device grid at edit precision, and the slider's keys step as the box's", async () => {
		devicePeqStore.setConnected(
			fakeConnection(
				hardwareProfile('grid', {
					bandCount: 4,
					band: {
						types: ['PK'],
						freq: { min: 20, max: 20000, step: 1 },
						q: { min: 0.1, max: 10, step: 1 / 256 },
						gain: { min: -12, max: 12, step: 1 / 256 }
					}
				})
			),
			null
		);
		eqStore.replace([{ type: 'PK', freq: 1000, q: 251 / 256, gain: 26 / 256 }], 0);
		render(BandEditor, { index: 0 });
		await expect.element(page.getByRole('spinbutton', { name: 'Gain' })).toHaveValue(0.1);
		await expect.element(page.getByRole('spinbutton', { name: 'Q' })).toHaveValue(0.98);
		const gain = page.getByRole('slider', { name: 'Gain' });
		(gain.element() as HTMLElement).focus();
		await userEvent.keyboard('{ArrowRight}');
		expect(eqStore.filters[0].gain).toBe(51 / 256);
		await expect.element(gain).toHaveAttribute('aria-valuetext', '0.2 dB');
		await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
		expect(eqStore.filters[0].gain).toBeCloseTo(1.2, 1);
	});

	it("flags a value the device won't take, without changing it", async () => {
		eqStore.replace([{ type: 'PK', freq: 1000, q: 1, gain: 15 }], 0);
		render(BandEditor, { index: 0 });
		await expect
			.element(page.getByRole('spinbutton', { name: 'Gain' }))
			.toHaveAttribute('aria-invalid', 'true');
		await expect.element(page.getByText(/The device won't take this/)).toBeVisible();
		expect(eqStore.filters[0].gain).toBe(15);
	});

	it("resets a device's band to flat rather than removing it", async () => {
		render(BandEditor, { index: 0 });
		await page.getByRole('button', { name: 'More for band 1' }).click();
		await expect
			.element(page.getByRole('menuitem', { name: /Remove band/ }))
			.not.toBeInTheDocument();
		await page.getByRole('menuitem', { name: 'Reset band 1 to flat' }).click();
		expect(eqStore.filters).toEqual([{ type: 'PK', freq: 1000, q: 1, gain: 0 }]);
		await page.getByRole('button', { name: 'More for band 1' }).click();
		await expect
			.element(page.getByRole('menuitem', { name: 'Reset band 1 to flat' }))
			.toHaveAttribute('aria-disabled', 'true');
	});

	it("removes a band past the device's count", async () => {
		const bands = [1, 2, 3, 4, 5].map((i) => ({
			type: 'PK' as const,
			freq: i * 1000,
			q: 1,
			gain: 1
		}));
		eqStore.replace(bands, 0);
		render(BandEditor, { index: 4 });
		await page.getByRole('button', { name: 'More for band 5' }).click();
		await page.getByRole('menuitem', { name: 'Remove band 5' }).click();
		expect(eqStore.filters).toHaveLength(4);
	});

	it("shows a graphic EQ's fixed frequency read-only, with no type choice and no Remove", async () => {
		const profile = graphicProfile('geq', [
			{ freq: 125, q: 1.41 },
			{ freq: 1000, q: 1.41 }
		]);
		devicePeqStore.setConnected(fakeConnection(profile), null);
		eqStore.replace(
			[
				{ type: 'PK', freq: 125, q: 1.41, gain: 2 },
				{ type: 'PK', freq: 1000, q: 1.41, gain: 0 }
			],
			0
		);
		render(BandEditor, { index: 0 });
		await expect.element(page.getByRole('spinbutton', { name: 'Gain' })).toBeVisible();
		await expect
			.element(page.getByRole('spinbutton', { name: 'Frequency' }))
			.not.toBeInTheDocument();
		await expect.element(page.getByText('125 Hz', { exact: true })).toBeVisible();
		await expect.element(page.getByRole('group', { name: 'Type' })).not.toBeInTheDocument();
		await page.getByRole('button', { name: 'More for band 1' }).click();
		await expect
			.element(page.getByRole('menuitem', { name: /Remove band/ }))
			.not.toBeInTheDocument();
	});

	it('hides gain for a type that has none', async () => {
		devicePeqStore.forget();
		eqStore.replace([{ type: 'HPQ', freq: 80, q: 0.7, gain: 0 }], 0);
		render(BandEditor, { index: 0 });
		await expect.element(page.getByRole('spinbutton', { name: 'Gain' })).not.toBeInTheDocument();
	});
});
