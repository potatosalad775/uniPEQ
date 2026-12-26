<!--
	The EQ profiles the device holds, as a grid: three columns of its presets in its own order and
	spelling. A built-in one (JAZZ, ROCK: it can be looked at, not written) is filled without a
	border, a writable one is outlined, and the one the device is on is `primary`. Picking one
	switches the device to it and reads it.

	Where the device can turn its EQ off, that is a switch over the section's heading, not one more
	cell: off is no profile, and the heading stays right on its grid. While it is off the grid is
	disabled (the switch is the one way back on), with the preset the EQ comes back on still marked,
	and a line names it. Where the device is somewhere that
	can't be picked (a preset it doesn't list, an EQ on no preset), a line says so.

	A device that edits its own presets has Edit in the heading, which turns the grid itself into
	the editor until Done: a name is renamed where it stands, each preset has a ✕ that deletes it
	(after asking), and a last cell adds one. Nothing is picked while editing. A device with one
	memory has no grid: its EQ is the profile, and its on/off switch is in the device card.
-->
<script lang="ts">
	import { Plus, Power, X } from '@lucide/svelte';
	import type { Slot } from '@potatosalad775/eqcaps-device-bridge';
	import Button from '#lib/components/atoms/Button.svelte';
	import ModalDialog from '#lib/components/atoms/ModalDialog.svelte';
	import Switch from '#lib/components/atoms/Switch.svelte';
	import { deviceEqChoices } from '#lib/device-peq/eq-choices.svelte.js';
	import * as m from '#lib/paraglide/messages.js';
	import { devicePeqService } from '#lib/services/device-peq-service.svelte.js';
	import { devicePeqStore } from '#lib/stores/device-peq-store.svelte.js';

	let {
		onPick
	}: { /** A profile was picked: the sheet this is in closes. */ onPick?: () => void } = $props();

	const id = $props.id();
	/** The device's presets: the cells. Off is the switch, and no other state can be picked. */
	const presets = $derived(deviceEqChoices.choices.filter((c) => c.preset));
	const value = $derived(deviceEqChoices.value);
	const busy = $derived(devicePeqStore.isBusy);
	/** Where the device is when that is none of the cells. */
	const elsewhere = $derived(
		deviceEqChoices.current?.disabled ? deviceEqChoices.current.label : null
	);
	const shown = $derived(
		!devicePeqStore.needsReconnect &&
			!!devicePeqStore.connection &&
			(deviceEqChoices.hasPresets || devicePeqStore.canEditPresets)
	);
	/** The presets a write may reach; the rest are the device's built-in curves. */
	const writable = $derived(new Set(devicePeqStore.writableSlots.map((s) => s.id)));

	// ── The EQ's switch ───────────────────────────────────────────────────────

	/** The switch is here unless the device card has it (a device with one memory). */
	const hasSwitch = $derived(
		!!devicePeqStore.connection?.device.capabilities.canEnable && !deviceEqChoices.hasOnOff
	);
	const off = $derived(devicePeqStore.eqEnabled === false);
	const resume = $derived(deviceEqChoices.resume);
	/** The cell shown as current: the preset played, or with the EQ off the one it comes back on. */
	const marked = $derived(off ? resume?.value : value);

	function pick(next: string) {
		onPick?.();
		if (next !== value) void devicePeqService.switchTo(next);
	}

	// ── Editing the device's own list ─────────────────────────────────────────

	let editing = $state(false);
	/** The preset whose name is a field, and the one whose ✕ was picked while its dialog asks. */
	let renaming = $state<Slot | null>(null);
	let deleting = $state<Slot | null>(null);
	let newName = $state('');
	/** The name the device refused: said under the grid, and not sent again by leaving the field. */
	let refused = $state<string | null>(null);
	/**
	 * A rename on its way to the device. Leaving the field sends it, and the tap that left it is for
	 * another cell: the editor stays live meanwhile, and what that tap asks waits for the rename.
	 */
	let sending = $state<Promise<void> | null>(null);
	const locked = $derived(busy && sending === null);
	const afterRename = async (act: () => unknown) => {
		await sending;
		act();
	};

	const room = $derived(devicePeqStore.slotRoom);
	const count = $derived(devicePeqStore.slots.length);
	const full = $derived(room !== null && count >= room);

	// Nothing here reaches the device once its list or the connection is gone.
	$effect(() => {
		if (devicePeqStore.canEditPresets && devicePeqStore.canEdit) return;
		editing = false;
		renaming = null;
		deleting = null;
	});

	function toggleEditing() {
		editing = !editing;
		renaming = null;
		refused = null;
	}

	function startRename(preset: Slot) {
		newName = preset.name;
		refused = null;
		renaming = preset;
	}

	/** Enter, or leaving the field: a new name goes to the device, the same or none changes nothing. */
	async function rename(leaving = false) {
		const preset = renaming;
		if (!preset || sending) return;
		const name = newName.trim();
		// A refused name stays in its field with the reason, to be put right: leaving doesn't send it again.
		if (leaving && name === refused) return;
		if (!name || name === preset.name) {
			renaming = null;
			return;
		}
		// The device is busy with something else: the name waits in its field, it isn't refused.
		if (devicePeqStore.isBusy) return;
		const sent = devicePeqService.renamePreset(preset.id, name);
		sending = sent.then(() => {});
		const taken = await sent;
		sending = null;
		refused = taken ? null : name;
		if (taken) {
			if (renaming === preset) renaming = null;
		} else if (renaming !== preset) {
			// Another name was opened meanwhile: the refused one is back in its field with the reason.
			renaming = preset;
			newName = name;
		}
	}

	function remove() {
		if (!deleting) return;
		const { id: slot } = deleting;
		deleting = null;
		void afterRename(() => devicePeqService.deletePreset(slot));
	}

	/** The field takes the focus with its name selected, as a rename does anywhere. */
	function focused(node: HTMLInputElement) {
		node.focus();
		node.select();
	}
</script>

{#if shown}
	<section aria-labelledby="{id}-heading" class="flex flex-col gap-2">
		{#if hasSwitch}
			<label
				for="{id}-eq"
				title={m.device_peq_eq_switch_hint()}
				class="flex min-h-8 cursor-pointer items-center gap-2.5 text-sm font-medium touch:min-h-12 touch:text-base"
			>
				<Power
					class="size-4 shrink-0 {off ? 'text-base-content/70' : 'text-primary'}"
					aria-hidden="true"
				/>
				<span class="min-w-0 flex-1">{m.device_peq_eq_label()}</span>
				<Switch
					id="{id}-eq"
					size="sm"
					bind:checked={
						() => !off, (on) => void afterRename(() => devicePeqService.switchTo(on ? 'on' : 'off'))
					}
					disabled={locked}
				/>
			</label>
			{#if off && resume}
				<p class="text-xs text-base-content/70 touch:text-sm">
					{m.device_peq_eq_off_note({ profile: resume.label })}
				</p>
			{/if}
		{/if}
		<div class="flex min-h-8 items-center gap-2">
			<h2
				id="{id}-heading"
				class="min-w-0 flex-1 text-xs font-semibold tracking-wide wrap-anywhere text-primary uppercase"
				title={deviceEqChoices.hint}
			>
				{m.profiles_on_device({ device: devicePeqStore.deviceName ?? '' })}
			</h2>
			{#if devicePeqStore.canEditPresets}
				<Button
					title={editing ? m.profiles_edit_done() : m.device_peq_presets_edit()}
					size="sm"
					variant="ghost"
					class="shrink-0 text-primary {editing ? 'font-semibold' : ''}"
					aria-pressed={editing}
					onclick={toggleEditing}
				>
					{editing ? m.profiles_edit_done() : m.profiles_edit()}
				</Button>
			{/if}
		</div>

		{#if editing}
			<p class="text-xs text-base-content/70 touch:text-sm">
				{#if room !== null}{m.device_peq_presets_count({ count, max: room })}.{/if}
				{m.device_peq_presets_edit_hint()}
			</p>
		{/if}
		{#if elsewhere}
			<p class="text-xs text-base-content/70 touch:text-sm">
				{m.profiles_device_on({ state: elsewhere })}
			</p>
		{/if}

		<div role="group" aria-label={deviceEqChoices.label} class="grid grid-cols-3 gap-1.5">
			{#each presets as choice (choice.value)}
				{const preset = $derived(choice.preset!)}
				{const on = $derived(choice.value === marked)}
				{#if !editing}
					{const readOnly = $derived(!writable.has(preset.id))}
					<button
						type="button"
						aria-pressed={on && !off}
						title={choice.label}
						disabled={busy || (off && hasSwitch)}
						class="flex min-h-11 min-w-0 cursor-pointer items-center justify-center rounded-md border px-1.5 py-1 text-center text-xs font-medium focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 touch:text-sm
						{on
							? 'border-primary bg-primary text-primary-content'
							: readOnly
								? 'border-transparent bg-base-200 hover:bg-base-300 active:bg-base-300'
								: 'border-base-content/20 hover:bg-base-content/5 active:bg-base-content/10'}"
						onclick={() => pick(choice.value)}
					>
						<span class="line-clamp-2 wrap-anywhere">{choice.label}</span>
					</button>
				{:else if renaming?.id === preset.id}
					<form
						class="flex min-w-0"
						onsubmit={(event) => {
							event.preventDefault();
							void rename();
						}}
					>
						<input
							{@attach focused}
							bind:value={newName}
							aria-label={m.presets_name_label()}
							autocomplete="off"
							enterkeyhint="done"
							class="min-h-11 w-full min-w-0 rounded-md border border-primary bg-base-100 px-1.5 py-1 text-center text-xs font-medium focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none touch:text-base"
							onblur={() => void rename(true)}
							onkeydown={(event) => {
								if (event.key !== 'Escape') return;
								event.preventDefault();
								event.stopPropagation();
								renaming = null;
							}}
						/>
					</form>
				{:else}
					<div class="relative flex min-w-0">
						<button
							type="button"
							title={m.device_peq_presets_rename({ name: preset.name })}
							aria-label={m.device_peq_presets_rename({ name: preset.name })}
							disabled={locked}
							class="flex min-h-11 w-full min-w-0 cursor-text items-center justify-center rounded-md border border-dashed px-1.5 py-1 text-center text-xs font-medium hover:bg-base-content/5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none active:bg-base-content/10 disabled:cursor-not-allowed disabled:opacity-50 touch:text-sm
							{on ? 'border-primary text-primary' : 'border-base-content/40'}"
							onclick={() => startRename(preset)}
						>
							<span class="line-clamp-2 wrap-anywhere">{choice.label}</span>
						</button>
						{#if count > 1}
							<!-- A small mark with a finger-sized target around it (its ::after). -->
							<button
								type="button"
								title={m.device_peq_presets_delete({ name: preset.name })}
								aria-label={m.device_peq_presets_delete({ name: preset.name })}
								disabled={locked}
								class="absolute -top-1.5 -right-1.5 flex size-5 cursor-pointer items-center justify-center rounded-full bg-error text-error-content after:absolute after:-inset-1 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 touch:size-6 touch:after:-inset-2"
								onclick={() => (deleting = preset)}
							>
								<X class="size-3 touch:size-3.5" aria-hidden="true" />
							</button>
						{/if}
					</div>
				{/if}
			{/each}
			{#if editing}
				<button
					type="button"
					title={full ? m.device_peq_presets_full() : m.device_peq_presets_new()}
					disabled={locked || full}
					class="flex min-h-11 min-w-0 cursor-pointer items-center justify-center gap-1 rounded-md border border-dashed border-primary/60 px-1.5 py-1 text-center text-xs font-medium text-primary hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none active:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-50 touch:text-sm"
					onclick={() => void afterRename(() => devicePeqService.createPreset())}
				>
					<Plus class="size-4 shrink-0" aria-hidden="true" />
					<span class="line-clamp-2 wrap-anywhere">{m.device_peq_presets_new()}</span>
				</button>
			{/if}
		</div>

		{#if editing && full}
			<p class="text-xs text-base-content/70 touch:text-sm">{m.device_peq_presets_full()}</p>
		{/if}
		{#if editing && refused !== null && devicePeqStore.statusIsError}
			<p class="text-xs text-error touch:text-sm" role="alert">{devicePeqStore.statusMessage}</p>
		{/if}
	</section>
{/if}

<!-- Outside the block: the delete it confirms may be the last thing the grid shows. -->
<ModalDialog
	bind:open={
		() => deleting !== null,
		(next) => {
			if (!next) deleting = null;
		}
	}
	title={m.device_peq_presets_delete_title({ name: deleting?.name ?? '' })}
	description={m.device_peq_presets_delete_body({ device: devicePeqStore.deviceName ?? '' })}
>
	{#snippet footer()}
		<Button title={m.device_peq_presets_cancel()} variant="ghost" onclick={() => (deleting = null)}>
			{m.device_peq_presets_cancel()}
		</Button>
		<Button title={m.device_peq_presets_delete_confirm()} variant="destructive" onclick={remove}>
			{m.device_peq_presets_delete_confirm()}
		</Button>
	{/snippet}
</ModalDialog>
