import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';
import { fakeConnection } from '#lib/device-peq/__fixtures__/connection.js';
import { hardwareProfile } from '#lib/eq/__fixtures__/profiles.js';
import { devicePeqStore } from '#lib/stores/device-peq-store.svelte.js';
import { editorTarget } from '#lib/stores/editor-target.svelte.js';
import { eqStore } from '#lib/stores/eq-store.svelte.js';
import BandStrip from './BandStrip.svelte';
import BandTable from './BandTable.svelte';

function twoBands() {
	devicePeqStore.setConnected(fakeConnection(hardwareProfile('dac', { bandCount: 4 })), null);
	eqStore.replace(
		[
			{ type: 'PK', freq: 100, q: 1, gain: 3 },
			{ type: 'PK', freq: 1000, q: 1, gain: -2 }
		],
		-3
	);
}

const rowOf = (name: string | RegExp) => page.getByRole('row', { name });

describe('BandTable', () => {
	beforeEach(() => {
		eqStore.reset();
		editorTarget.clear();
		twoBands();
	});
	afterEach(() => devicePeqStore.forget());

	it('puts the row picked into the editor, the preamp first', async () => {
		render(BandTable);
		await rowOf(/1000 Hz/).click();
		expect(editorTarget.current).toBe(1);
		await expect.element(rowOf(/1000 Hz/)).toHaveAttribute('aria-selected', 'true');
		await rowOf(/Preamp/).click();
		expect(editorTarget.current).toBe('preamp');
	});

	it('moves through the rows with the arrow keys', async () => {
		render(BandTable);
		await rowOf(/100 Hz/).click();
		(rowOf(/100 Hz/).element() as HTMLElement).focus();
		await userEvent.keyboard('{ArrowDown}');
		expect(editorTarget.current).toBe(1);
		await userEvent.keyboard('{ArrowUp}{ArrowUp}');
		expect(editorTarget.current).toBe('preamp');
	});

	it("edits a number in place, onto the slot's range, and Escape leaves it", async () => {
		render(BandTable);
		await rowOf(/100 Hz/).click();
		(rowOf(/100 Hz/).element() as HTMLElement).focus();
		await userEvent.keyboard('{Enter}');
		const gain = page.getByRole('spinbutton', { name: 'Band 1 Gain' });
		await gain.fill('40');
		await userEvent.keyboard('{Enter}');
		expect(eqStore.filters[0].gain).toBe(12);

		await page.getByText('100 Hz', { exact: true }).dblClick();
		await page.getByRole('spinbutton', { name: 'Band 1 Frequency' }).fill('500');
		await userEvent.keyboard('{Escape}');
		expect(eqStore.filters[0].freq).toBe(100);
	});

	it('changes nothing when a cell is opened and left as it was', async () => {
		const band = { types: ['PK' as const], freq: { min: 20, max: 20000, step: 1 } };
		const grid = { min: 0.1, max: 10, step: 1 / 256 };
		devicePeqStore.setConnected(
			fakeConnection(
				hardwareProfile('grid', {
					bandCount: 4,
					band: { ...band, q: grid, gain: { min: -12, max: 12, step: 0.1 } }
				})
			),
			null
		);
		eqStore.replace([{ type: 'PK', freq: 100, q: 181 / 256, gain: 3 }], -3);
		eqStore.history.clear();
		render(BandTable);
		await page.getByText('0.71', { exact: true }).dblClick();
		await expect.element(page.getByRole('spinbutton', { name: 'Band 1 Q' })).toHaveValue(0.71);
		await userEvent.keyboard('{Enter}');
		await expect.element(page.getByRole('spinbutton')).not.toBeInTheDocument();
		expect(eqStore.filters[0].q).toBe(181 / 256);
		expect(eqStore.canUndo).toBe(false);
	});

	it('flags a preamp that leaves the bands too little room, whatever is picked', async () => {
		render(BandTable);
		const flag = rowOf(/Preamp/).getByRole('img', { name: /it may clip/ });
		await expect.element(flag).not.toBeInTheDocument();
		eqStore.update(0, { gain: 8 });
		await expect.element(flag).toBeVisible();
	});
});

describe('BandStrip', () => {
	beforeEach(() => {
		eqStore.reset();
		editorTarget.clear();
		twoBands();
	});
	afterEach(() => devicePeqStore.forget());

	it('picks a band or the preamp for the editor', async () => {
		render(BandStrip);
		await page.getByRole('button', { name: /^Band 2:/ }).click();
		expect(editorTarget.current).toBe(1);
		await expect
			.element(page.getByRole('button', { name: /^Band 2:/ }))
			.toHaveAttribute('aria-pressed', 'true');
		await page.getByRole('button', { name: /^Preamp/ }).click();
		expect(editorTarget.current).toBe('preamp');
	});

	it('flags a preamp that leaves the bands too little room, whatever is picked', async () => {
		render(BandStrip);
		const flag = page.getByRole('button', { name: /^Preamp/ }).getByTitle(/it may clip/);
		await expect.element(flag).not.toBeInTheDocument();
		eqStore.update(0, { gain: 8 });
		await expect.element(flag).toBeInTheDocument();
	});

	it('opens every band as a list, and a row picked there closes it', async () => {
		render(BandStrip);
		await page.getByRole('button', { name: 'All bands as a list' }).click();
		const sheet = page.getByRole('dialog', { name: 'All bands as a list' });
		await sheet.getByRole('button', { name: /^2/ }).click();
		expect(editorTarget.current).toBe(1);
		await expect.element(sheet).not.toBeInTheDocument();
	});
});
