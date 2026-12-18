/**
 * Device EQ's choices: what the device plays, and what Read and Write reach. Shared by the device
 * profiles grid (the sidebar, the profile switcher's sheet) and the profile name in the header.
 */
import type { Slot } from '@potatosalad775/eqcaps-device-bridge';
import * as m from '#lib/paraglide/messages.js';
import { devicePeqStore } from '#lib/stores/device-peq-store.svelte.js';

export interface EqChoice {
	/** What `devicePeqService.switchTo` takes: `p<id>`, `unsaved`, `off`. */
	value: string;
	label: string;
	/** Shown as where the device is, not offered. */
	disabled?: boolean;
	/** Set on the device's own presets. */
	preset?: Slot;
}

class DeviceEqChoices {
	#caps = $derived(devicePeqStore.connection?.device.capabilities);

	/** Every state Device EQ can show, in its order. */
	options = $derived.by((): EqChoice[] => {
		const caps = this.#caps;
		if (!caps) return [];
		const out: EqChoice[] = [];
		const selection = devicePeqStore.selection;
		if (selection === null && caps.canEnable) {
			out.push({ value: 'unknown', label: m.device_peq_eq_unknown(), disabled: true });
		}
		if (selection === 'other') {
			out.push({ value: 'other', label: m.device_peq_eq_other(), disabled: true });
		}
		// The EQ the device holds on no preset. With the EQ off, picking it turns the EQ back on as
		// it was: any preset picked would be loaded over it.
		if (devicePeqStore.unsaved) {
			const disabled = selection !== 'off';
			out.push({ value: 'unsaved', label: m.device_peq_eq_unsaved(), disabled });
		}
		for (const slot of devicePeqStore.slots) {
			out.push({ value: `p${slot.id}`, label: slot.name, preset: slot });
		}
		if (caps.canEnable) out.push({ value: 'off', label: m.device_peq_eq_off() });
		return out;
	});

	/** The choices that can be picked: the listed presets, and off where it can be. */
	choices = $derived(this.options.filter((o) => !o.disabled));

	/** Where the device is, as one of `options`' values; '' where it has nothing to say. */
	value = $derived.by(() => {
		const selection = devicePeqStore.selection;
		if (selection === null) return this.#caps?.canEnable ? 'unknown' : '';
		if (typeof selection === 'string') return selection;
		return `p${selection}`;
	});

	current = $derived(this.options.find((o) => o.value === this.value) ?? null);

	/**
	 * Where the EQ comes back, turned on again (`devicePeqStore.resumeSlot`), as one of `options`:
	 * the grid keeps it marked while the EQ is off, and the line under the switch names it.
	 */
	resume = $derived.by((): EqChoice | null => {
		if (!this.#caps?.canEnable) return null;
		if (devicePeqStore.unsaved) return { value: 'unsaved', label: m.device_peq_eq_unsaved() };
		const at = devicePeqStore.resumeSlot;
		// On a preset it doesn't list, the EQ comes back there.
		if (at === undefined) return { value: 'other', label: m.device_peq_eq_other() };
		const slot = devicePeqStore.slots.find((s) => s.id === at);
		return slot ? { value: `p${slot.id}`, label: slot.name, preset: slot } : null;
	});

	/**
	 * Several memories: a grid of them, under the EQ's switch where it has one. One or none (a
	 * walkplay dongle): the switch alone, in the device card.
	 */
	hasPresets = $derived(
		!!this.#caps &&
			devicePeqStore.slots.length > 1 &&
			(this.#caps.canEnable || this.#caps.readsSlot || this.#caps.writesSlot)
	);
	hasOnOff = $derived(!!this.#caps?.canEnable && devicePeqStore.slots.length <= 1);

	/** "Device EQ" where picking changes what plays; "Device preset" where it only aims Read and Write. */
	label = $derived(this.#caps?.canEnable ? m.device_peq_eq_label() : m.device_peq_preset());
	hint = $derived(this.#caps?.canEnable ? m.device_peq_eq_hint() : m.device_peq_preset_hint());

	/**
	 * The profile on screen by name, for the header: the device's preset, or "Device EQ" on a device
	 * with one memory. Null before any device.
	 */
	profileName = $derived.by(() => {
		if (!devicePeqStore.knownDevice) return null;
		if ((this.hasPresets || devicePeqStore.canEditPresets) && this.current) {
			return this.current.label;
		}
		return m.device_peq_eq_label();
	});
}

export const deviceEqChoices = new DeviceEqChoices();
