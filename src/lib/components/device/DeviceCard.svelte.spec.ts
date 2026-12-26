import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import { page, userEvent } from 'vitest/browser';
import type { Profile } from '@potatosalad775/eqcaps-core';
import type { Slot } from '@potatosalad775/eqcaps-device-bridge';
import { fakeConnection } from '#lib/device-peq/__fixtures__/connection.js';
import { twoEqDevice } from '#lib/device-peq/__fixtures__/two-eq.js';
import { resetDemoDac } from '#lib/device-peq/demo.js';
import type { DeviceConnection, PeqCapabilities, PeqDevice } from '#lib/device-peq/types.js';
import { hardwareProfile } from '#lib/eq/__fixtures__/profiles.js';
import { settingsStore } from '#lib/stores/settings-store.svelte.js';
import { devicePeqStore } from '#lib/stores/device-peq-store.svelte.js';
import { eqStore } from '#lib/stores/eq-store.svelte.js';
import BandList from '#lib/components/eq/BandList.svelte';
import DeviceCard from './DeviceCard.svelte';
import DeviceProfiles from './DeviceProfiles.svelte';
import ReviewDialog from './ReviewDialog.svelte';
import { devicePeqService } from '#lib/services/device-peq-service.svelte.js';

// The volume warning has its own specs (device-peq-service); here writes go straight out.
beforeEach(() => {
	settingsStore.writeWarning = false;
});
afterEach(() => {
	settingsStore.writeWarning = true;
});

/** The card as the sidebar has it: the device's profiles under it, its review in the dialog. */
function renderPanel() {
	render(DeviceCard);
	render(DeviceProfiles);
	render(ReviewDialog);
}

/** A cell of the device profiles grid. */
const profile = (name: string, group = 'Device EQ') =>
	page.getByRole('group', { name: group }).getByRole('button', { name, exact: true });
/** The EQ's switch over the grid. */
const eqSwitch = () => page.getByRole('switch', { name: 'Device EQ' });

function ka17(): DeviceConnection & { device: { [k: string]: ReturnType<typeof vi.fn> } } {
	const capabilities: PeqCapabilities = {
		canRead: true,
		canWrite: true,
		readsPreamp: true,
		readsSlot: false,
		writesPreamp: true,
		writesSlot: false,
		readsCurrentSlot: true,
		readsEnabled: false,
		canEnable: true,
		slots: [
			{ id: 0, name: 'Jazz' },
			{ id: 4, name: 'USER1', writable: true },
			{ id: 10, name: 'BYPASS', bypass: true }
		],
		disconnectOnSave: false,
		experimental: false,
		readsFirmware: false,
		readsBandCount: false,
		controls: [],
		perChannel: false,
		eqs: []
	};
	return {
		device: {
			capabilities,
			pull: vi.fn(async () => ({
				filters: [
					{ type: 'LSC', freq: 105, q: 0.7, gain: 4 },
					{ type: 'PK', freq: 3000, q: 2, gain: -3.5 },
					null
				],
				preamp: -4
			})),
			push: vi.fn(),
			currentSlot: vi.fn(),
			eqEnabled: vi.fn(),
			setEnabled: vi.fn(async () => {}),
			firmware: vi.fn(async () => null),
			readControls: vi.fn(async () => ({})),
			writeControl: vi.fn(async () => ({ reconnect: false })),
			close: vi.fn(async () => {})
		},
		connectionType: 'hid',
		name: 'FiiO KA17',
		profile: {
			schemaVersion: '1.0',
			id: 'fiio-ka17',
			kind: 'hardware',
			device: { brand: 'FiiO', model: 'KA17' },
			bandCount: 10,
			band: {
				types: ['PK'],
				freq: { min: 20, max: 20000 },
				q: { min: 0.1, max: 10 },
				gain: { min: -12, max: 12 }
			},
			preamp: { mode: 'manual', gain: { min: -12, max: 0 } },
			meta: { status: 'draft', sources: [] }
		} as Profile,
		profileSource: 'device',
		profileId: 'fiio-ka17',
		identity: {}
	} as never;
}

describe('DeviceCard', () => {
	afterEach(() => devicePeqStore.forget());

	it('offers to connect a USB device when nothing is connected', async () => {
		renderPanel();
		await expect.element(page.getByRole('button', { name: 'Connect USB device' })).toBeVisible();
	});

	it('shows the device, its limits and Device EQ, and reads its bands', async () => {
		const conn = ka17();
		devicePeqStore.setConnected(conn, 4);
		renderPanel();
		render(BandList);

		await expect.element(page.getByText('FiiO KA17')).toBeVisible();
		await expect.element(page.getByText('10 bands · -12 to 12 dB')).toBeVisible();
		await expect.element(profile('USER1')).toHaveAttribute('aria-pressed', 'true');

		await page.getByRole('button', { name: "Replace the band list with the device's EQ" }).click();
		await expect.element(page.getByText('Read 2 band(s) from the device')).toBeVisible();
		expect(conn.device.pull).toHaveBeenCalledWith({});
		expect(eqStore.filters.map((f) => f.type)).toEqual(['LSC', 'PK']);
		expect(eqStore.preamp).toBe(-4);
		await expect.element(page.getByText('3000 Hz')).toBeVisible();
	});

	it('switches the device when Device EQ changes', async () => {
		const conn = ka17();
		devicePeqStore.setConnected(conn, 4);
		renderPanel();

		await expect.element(profile('Off (EQ bypassed)')).not.toBeInTheDocument();
		await eqSwitch().click();
		await vi.waitFor(() => expect(conn.device.setEnabled).toHaveBeenCalledWith(false));
		expect(devicePeqStore.selection).toBe('off');
		// Off, the grid names the preset the EQ comes back on, and the switch goes back to it.
		await expect.element(page.getByText(/Turning it on goes back to USER1/)).toBeVisible();
		await expect.element(profile('USER1')).toHaveAttribute('aria-pressed', 'false');
		// Off, no preset is picked: the switch is the one way back on.
		await expect.element(profile('USER1')).toBeDisabled();
		await eqSwitch().click();
		await vi.waitFor(() => expect(conn.device.setEnabled).toHaveBeenCalledWith(true, 4));
		await expect.element(profile('USER1')).toHaveAttribute('aria-pressed', 'true');
	});

	it('has Disconnect under Read and Write, and the eqcaps links in the ⋮', async () => {
		devicePeqStore.setConnected(ka17(), 4);
		renderPanel();

		await page.getByRole('button', { name: 'More about this device' }).click();
		const view = page.getByRole('menuitem', { name: 'View in the eqcaps inspector' });
		await expect.element(view).toHaveAttribute('href', expect.stringContaining('/eqcaps/p/'));
		await expect.element(view).toHaveAttribute('target', '_blank');
		// A draft profile's report link stays in its notice, not doubled in the menu.
		await expect
			.element(page.getByRole('menuitem', { name: 'Report wrong limits' }))
			.not.toBeInTheDocument();
	});

	it('disconnects', async () => {
		const conn = ka17();
		devicePeqStore.setConnected(conn, 4);
		renderPanel();

		await page.getByRole('button', { name: 'Disconnect' }).click();
		await expect.element(page.getByRole('button', { name: 'Connect USB device' })).toBeVisible();
		expect(conn.device.close).toHaveBeenCalled();
	});

	it('says a built-in preset is not written, and keeps Write off', async () => {
		const conn = ka17();
		devicePeqStore.setConnected(conn, 0);
		renderPanel();

		await expect.element(page.getByText(/built-in device preset/)).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: /built-in device preset/ }))
			.toBeDisabled();
	});
});

describe('DeviceCard writing', () => {
	/** A KA17 whose profile takes peaks only, so a shelf needs a review. */
	function peaksOnly() {
		const conn = ka17();
		conn.profile = hardwareProfile('fiio-ka17', {
			bandCount: 10,
			band: {
				types: ['PK'],
				freq: { min: 20, max: 20000, step: 1 },
				q: { min: 0.1, max: 10, step: 0.01 },
				gain: { min: -12, max: 12, step: 0.1 }
			}
		});
		const push = vi.fn<PeqDevice['push']>(async () => ({ reconnect: false }));
		conn.device.push = push;
		return { conn, push };
	}

	beforeEach(() => {
		settingsStore.autoPushEnabled = false;
	});

	afterEach(() => {
		devicePeqStore.forget();
		settingsStore.autoPushEnabled = true;
	});

	it('writes straight away when the device holds the list exactly', async () => {
		const { conn, push } = peaksOnly();
		devicePeqStore.setConnected(conn, 4);
		eqStore.replace([{ type: 'PK', freq: 1000, q: 1, gain: 3 }], -3);
		renderPanel();

		await page.getByRole('button', { name: 'Send the band list to the device' }).click();
		await vi.waitFor(() => expect(push).toHaveBeenCalled());
		const sent = push.mock.calls[0][0];
		expect(sent.filters).toHaveLength(10);
		expect(sent.filters[0]).toEqual({ type: 'PK', freq: 1000, q: 1, gain: 3 });
		expect(sent.preamp).toBe(-3);
		await expect.element(page.getByText('Wrote 1 band(s) to the device')).toBeVisible();
	});

	it('shows what fit changed and writes only once confirmed', async () => {
		const { conn, push } = peaksOnly();
		devicePeqStore.setConnected(conn, 4);
		eqStore.replace([{ type: 'LSC', freq: 105, q: 0.707, gain: 4 }], -4);
		renderPanel();

		await page.getByRole('button', { name: 'Send the band list to the device' }).click();
		const dialog = page.getByRole('dialog');
		await expect.element(dialog.getByText('Band 1 · Type: LSC → PK')).toBeVisible();
		await expect.element(dialog.getByText('Band 1 · Q: 0.707 → 0.71')).toBeVisible();
		expect(push).not.toHaveBeenCalled();

		await dialog.getByRole('button', { name: 'Write' }).click();
		await vi.waitFor(() => expect(push).toHaveBeenCalled());
		expect(push.mock.calls[0][0].filters[0]).toEqual({
			type: 'PK',
			freq: 105,
			q: 0.71,
			gain: 4
		});
	});

	it('offers no auto-write to a device that restarts to save, and reconnects after a write', async () => {
		const { conn, push } = peaksOnly();
		(conn.device.capabilities as { disconnectOnSave: boolean }).disconnectOnSave = true;
		push.mockResolvedValue({ reconnect: true });
		devicePeqStore.setConnected(conn, 4);
		eqStore.replace([{ type: 'PK', freq: 1000, q: 1, gain: 3 }], -3);
		renderPanel();

		await expect.element(page.getByText('Write changes automatically')).not.toBeInTheDocument();
		await page.getByRole('button', { name: 'Send the band list to the device' }).click();
		await expect
			.element(page.getByText('Saved. The device restarts after saving; reconnect to carry on.'))
			.toBeVisible();
		expect(conn.device.close).toHaveBeenCalled();
		await expect.element(page.getByRole('button', { name: 'Reconnect' }).first()).toBeVisible();
	});

	it('writes nothing when the review is cancelled', async () => {
		const { conn, push } = peaksOnly();
		devicePeqStore.setConnected(conn, 4);
		eqStore.replace([{ type: 'LSC', freq: 105, q: 0.7, gain: 4 }], -4);
		renderPanel();

		await page.getByRole('button', { name: 'Send the band list to the device' }).click();
		await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		expect(push).not.toHaveBeenCalled();
	});
});

describe('DeviceCard with an EQ on no stored preset', () => {
	/** A Qudelix-like device whose EQ is on no preset, opened as connecting opens one. */
	async function connectUnsaved() {
		const device = twoEqDevice({ preset: null });
		// A reopen opens it as a connect does, without the browser's chooser.
		devicePeqStore.setConnected({ ...device.conn, reopen: async () => device.conn }, null);
		await devicePeqService.reconnect();
		return device;
	}

	afterEach(async () => {
		await devicePeqService.disconnect();
		devicePeqStore.forget();
	});

	it('says the device is on it, read and written where it is', async () => {
		await connectUnsaved();
		renderPanel();

		await expect.element(page.getByText('The device is on: Unsaved EQ')).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: "Replace the band list with the device's EQ" }))
			.toBeEnabled();
		await expect
			.element(page.getByRole('button', { name: 'Send the band list to the device' }))
			.toBeEnabled();
		await expect.element(profile('Custom #1')).toHaveAttribute('aria-pressed', 'false');
		await expect.element(profile('Unsaved EQ')).not.toBeInTheDocument();
	});

	it('turns the EQ off, and back on without loading a preset over it', async () => {
		const { state } = await connectUnsaved();
		renderPanel();

		await eqSwitch().click();
		await expect.element(eqSwitch()).toHaveAttribute('aria-checked', 'false');
		expect(state.enabled.usr).toBe(false);
		await expect.element(page.getByText(/goes back to Unsaved EQ/)).toBeVisible();

		await eqSwitch().click();
		await expect.element(page.getByText('The device is on: Unsaved EQ')).toBeVisible();
		expect(state.enabled.usr).toBe(true);
		expect(state.preset.usr).toBeNull();
	});
});

describe('DeviceCard with the demo device', () => {
	beforeEach(() => {
		resetDemoDac();
		settingsStore.autoPushEnabled = false;
	});

	afterEach(async () => {
		await devicePeqService.disconnect();
		settingsStore.autoPushEnabled = true;
	});

	it('connects the demo device and reads its preset', async () => {
		renderPanel();
		render(BandList);

		await page.getByRole('button', { name: /simulated DAC/ }).click();
		await expect.element(page.getByText('uniPEQ Demo DAC')).toBeVisible();
		await expect.element(profile('USER1')).toHaveAttribute('aria-pressed', 'true');
		await expect.element(page.getByText('Simulated device')).toBeVisible();
		await expect.element(page.getByText('Community verified')).not.toBeInTheDocument();
		await expect
			.element(page.getByRole('button', { name: 'More about this device' }))
			.not.toBeInTheDocument();

		await page.getByRole('button', { name: "Replace the band list with the device's EQ" }).click();
		await expect.element(page.getByText('Read 10 band(s) from the device')).toBeVisible();
		await expect.element(page.getByRole('region', { name: /Bands 10/ })).toBeVisible();
		expect(eqStore.preamp).toBe(-4.5);
	});
});

describe('DeviceCard with a device that edits its presets', () => {
	type Device = Required<PeqDevice>;

	/**
	 * A DAC that keeps its own list of presets, with room for four, as a Topping does: it holds
	 * `names` and plays the first. A new preset is played; a delete moves the later ones down and
	 * leaves the device on the preset it played, or on its first.
	 */
	function listing(names = ['Bass', 'Airy', 'Warm']) {
		const held = [...names];
		let current = 0;
		const listed = (): Slot[] => held.map((name, id) => ({ id, name, writable: true }));
		const conn = fakeConnection(hardwareProfile('dac', { bandCount: 8 }), {
			canEnable: true,
			readsSlot: true,
			writesSlot: true,
			readsCurrentSlot: true,
			listsSlots: true,
			editsSlots: true,
			slots: [0, 1, 2, 3].map((id) => ({ id, name: `Config ${id + 1}`, writable: true }))
		});
		const device = conn.device as Device;
		device.currentSlot = async () => current;
		device.slots = async () => listed();
		const setEnabled = vi.fn<Device['setEnabled']>(async (_on, slot) => {
			current = slot ?? current;
		});
		const createSlot = vi.fn<Device['createSlot']>(async () => {
			held.push(`Config ${held.length + 1}`);
			current = held.length - 1;
			return listed()[current];
		});
		const renameSlot = vi.fn<Device['renameSlot']>(async (slot, name) => {
			held[slot] = name;
		});
		const deleteSlot = vi.fn<Device['deleteSlot']>(async (slot) => {
			held.splice(slot, 1);
			current = slot === current ? 0 : current - Number(slot < current);
		});
		Object.assign(device, { setEnabled, createSlot, renameSlot, deleteSlot });
		devicePeqStore.setConnected(conn, 0, true, listed());
		return { setEnabled, createSlot, renameSlot, deleteSlot };
	}

	const grid = () => page.getByRole('group', { name: 'Device EQ' });
	const edit = () => page.getByRole('button', { name: 'Edit the presets on the device' });
	const done = () => page.getByRole('button', { name: 'Done' });
	const renameOf = (name: string) => grid().getByRole('button', { name: `Rename “${name}”…` });
	const deleteOf = (name: string) => grid().getByRole('button', { name: `Delete “${name}”…` });
	const add = () => grid().getByRole('button', { name: /New preset|no room/ });

	afterEach(() => devicePeqStore.forget());

	it('turns the grid into the editor from Edit, and back from Done', async () => {
		const { setEnabled } = listing();
		renderPanel();

		await expect.element(profile('Bass')).toHaveAttribute('aria-pressed', 'true');
		await expect.element(eqSwitch()).toBeVisible();
		await edit().click();
		await expect.element(page.getByText('3 of 4 used. Pick a name to rename it.')).toBeVisible();
		// Each preset has its rename and its ✕, and a last cell adds one.
		for (const name of ['Bass', 'Airy', 'Warm']) {
			await expect.element(renameOf(name)).toBeVisible();
			await expect.element(deleteOf(name)).toBeVisible();
		}
		await expect.element(add()).toBeEnabled();
		// Nothing is picked while editing.
		await renameOf('Airy').click();
		expect(setEnabled).not.toHaveBeenCalled();
		await done().click();
		await expect.element(profile('Airy')).toHaveAttribute('aria-pressed', 'false');
		await expect.element(eqSwitch()).toBeVisible();
	});

	it('leaves editing when the device is unplugged, and stays out when it comes back', async () => {
		listing();
		renderPanel();
		await edit().click();
		devicePeqStore.setDisconnected();
		await expect.element(done()).not.toBeInTheDocument();
		listing();
		await expect.element(profile('Bass')).toBeVisible();
		await expect.element(done()).not.toBeInTheDocument();
	});

	it('renames a preset where it stands, and deletes the one whose ✕ was used', async () => {
		const { renameSlot, deleteSlot, setEnabled } = listing();
		renderPanel();

		await edit().click();
		await renameOf('Airy').click();
		const name = grid().getByRole('textbox', { name: 'Name' });
		await expect.element(name).toHaveValue('Airy');
		await name.fill('Mids');
		await userEvent.keyboard('{Enter}');
		await vi.waitFor(() => expect(renameSlot).toHaveBeenCalledWith(1, 'Mids'));
		await expect.element(renameOf('Mids')).toBeVisible();
		await expect.element(name).not.toBeInTheDocument();
		await expect.element(page.getByText('Renamed the preset to “Mids”.')).toBeVisible();

		await deleteOf('Warm').click();
		await page
			.getByRole('dialog', { name: 'Delete “Warm”?' })
			.getByRole('button', { name: 'Delete' })
			.click();
		await vi.waitFor(() => expect(deleteSlot).toHaveBeenCalledWith(2));
		await expect.element(renameOf('Warm')).not.toBeInTheDocument();
		await expect.element(page.getByText('Deleted “Warm” from the device.')).toBeVisible();
		expect(setEnabled).not.toHaveBeenCalled();
		await expect.element(done()).toBeVisible();
	});

	it('sends no rename for the same name or Escape', async () => {
		const { renameSlot } = listing();
		renderPanel();

		await edit().click();
		await renameOf('Bass').click();
		await userEvent.keyboard('{Enter}');
		await expect.element(renameOf('Bass')).toBeVisible();
		await renameOf('Bass').click();
		await grid().getByRole('textbox', { name: 'Name' }).fill('Other');
		await userEvent.keyboard('{Escape}');
		await expect.element(renameOf('Bass')).toBeVisible();
		expect(renameSlot).not.toHaveBeenCalled();
	});

	it('keeps the name field open and says why when the device refuses the name', async () => {
		const { renameSlot } = listing();
		renameSlot.mockRejectedValueOnce(
			Object.assign(new Error('too long'), { name: 'BridgeError', code: 'invalid-request' })
		);
		renderPanel();

		await edit().click();
		await renameOf('Bass').click();
		const name = grid().getByRole('textbox', { name: 'Name' });
		await name.fill('a name far too long');
		await userEvent.keyboard('{Enter}');
		await expect.element(page.getByRole('alert')).toMatchTextContent(/store that name/);
		await expect.element(name).toHaveValue('a name far too long');
		expect(devicePeqStore.slots.map((s) => s.name)).toEqual(['Bass', 'Airy', 'Warm']);

		// Leaving the field neither sends the name again nor throws it away.
		(name.element() as HTMLInputElement).blur();
		await expect.element(name).toHaveValue('a name far too long');
		expect(renameSlot).toHaveBeenCalledOnce();
	});

	it('opens the next name with the tap that leaves a changed one', async () => {
		const { renameSlot } = listing();
		// A device takes a moment over a rename: the tap is done before the answer.
		renameSlot.mockImplementationOnce(() => new Promise((done) => setTimeout(done, 100)));
		renderPanel();

		await edit().click();
		await renameOf('Bass').click();
		const name = grid().getByRole('textbox', { name: 'Name' });
		await name.fill('Deep');
		// A tap, as the browser takes it: the field loses the focus, then the cell is clicked.
		(name.element() as HTMLInputElement).blur();
		await tick();
		(renameOf('Airy').element() as HTMLButtonElement).click();
		await vi.waitFor(() => expect(renameSlot).toHaveBeenCalledWith(0, 'Deep'));
		await expect.element(grid().getByRole('textbox', { name: 'Name' })).toHaveValue('Airy');
		// The rename ends here, not in the next test, where it would clear that one's busy state.
		await vi.waitFor(() => expect(devicePeqStore.isBusy).toBe(false));
	});

	it('keeps a name typed while the device is busy, and calls nothing refused', async () => {
		const { renameSlot } = listing();
		renderPanel();

		await edit().click();
		await renameOf('Bass').click();
		const name = grid().getByRole('textbox', { name: 'Name' });
		await name.fill('Deep');
		devicePeqStore.operation = 'read';
		await userEvent.keyboard('{Enter}');
		(name.element() as HTMLInputElement).blur();
		await expect.element(name).toHaveValue('Deep');
		expect(renameSlot).not.toHaveBeenCalled();
		// Not a refused name: another operation's error is not said under the grid as its reason.
		devicePeqStore.setStatus('The read failed.', true);
		await expect.element(page.getByRole('alert')).not.toBeInTheDocument();

		devicePeqStore.operation = null;
		(name.element() as HTMLInputElement).focus();
		await userEvent.keyboard('{Enter}');
		await vi.waitFor(() => expect(renameSlot).toHaveBeenCalledWith(0, 'Deep'));
	});

	it('adds no preset to a full device', async () => {
		listing(['A', 'B', 'C', 'D']);
		renderPanel();
		await edit().click();
		await expect.element(add()).toBeDisabled();
		await expect.element(page.getByText('The device has no room for another.')).toBeVisible();
	});

	it("keeps the device's only preset", async () => {
		listing(['Only']);
		renderPanel();
		await edit().click();
		await expect.element(renameOf('Only')).toBeVisible();
		await expect.element(deleteOf('Only')).not.toBeInTheDocument();
	});

	it('adds a preset, with every cell off while the device is busy', async () => {
		const { createSlot } = listing();
		let finish = () => {};
		const made = createSlot.getMockImplementation()!;
		createSlot.mockImplementationOnce(
			() => new Promise((resolve) => (finish = () => resolve(made())))
		);
		renderPanel();

		await edit().click();
		await add().click();
		for (const button of [renameOf('Bass'), deleteOf('Bass'), add()]) {
			await expect.element(button).toBeDisabled();
		}
		finish();
		await expect.element(renameOf('Config 4')).toBeEnabled();
		await done().click();
		await expect.element(profile('Config 4')).toHaveAttribute('aria-pressed', 'true');
	});

	it('leaves a device that cannot edit its presets with its grid, and no Edit', async () => {
		devicePeqStore.setConnected(
			fakeConnection(hardwareProfile('dac', { bandCount: 8 }), {
				readsSlot: true,
				writesSlot: true,
				slots: [
					{ id: 1, name: 'USER1' },
					{ id: 2, name: 'USER2' }
				]
			}),
			null
		);
		renderPanel();

		await expect.element(profile('USER1', 'Device preset')).toBeVisible();
		await expect.element(profile('USER2', 'Device preset')).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Edit the presets on the device' }))
			.not.toBeInTheDocument();
		await expect.element(page.getByRole('switch', { name: 'Device EQ' })).not.toBeInTheDocument();
	});
});
