<!--
	The EQ profiles the device holds, as a grid: three columns of its presets in its own order and
	spelling. A built-in one (JAZZ, ROCK: it can be looked at, not written) is filled without a
	border, a writable one is outlined, and the one the device is on is `primary`. Picking one
	switches the device to it and reads it. Where the device can turn its EQ off, Off is a
	full-width row apart from the grid, under a hairline, dashed while it isn't on: it is no
	profile. Where the device is somewhere that can't be picked (a preset it doesn't list, an EQ on
	no preset), a line says so. A device that edits its own presets has Manage, which opens
	`DevicePresetsSheet` to add, rename and delete them. A device with one memory has no grid: its
	EQ is the profile, and its on/off switch is in the device card.
-->
<script lang="ts">
	import { Power, Settings2 } from '@lucide/svelte';
	import Button from '#lib/components/atoms/Button.svelte';
	import { deviceEqChoices } from '#lib/device-peq/eq-choices.svelte.js';
	import * as m from '#lib/paraglide/messages.js';
	import { devicePeqService } from '#lib/services/device-peq-service.svelte.js';
	import { devicePeqStore } from '#lib/stores/device-peq-store.svelte.js';
	import DevicePresetsSheet from './DevicePresetsSheet.svelte';

	let {
		onPick
	}: { /** A profile was picked: the sheet this is in closes. */ onPick?: () => void } = $props();

	const headingId = $props.id();
	const choices = $derived(deviceEqChoices.choices);
	/** The device's presets, in the grid; Off sits apart under it, since it is no profile. */
	const presets = $derived(choices.filter((c) => c.value !== 'off'));
	const off = $derived(choices.find((c) => c.value === 'off'));
	const value = $derived(deviceEqChoices.value);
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
	let presetsOpen = $state(false);

	function pick(next: string) {
		onPick?.();
		if (next !== value) void devicePeqService.switchTo(next);
	}
</script>

{#if shown}
	<section aria-labelledby={headingId} class="flex flex-col gap-2">
		<div class="flex min-h-6 items-center gap-2">
			<h2
				id={headingId}
				class="min-w-0 flex-1 text-xs font-semibold tracking-wide wrap-anywhere text-primary uppercase"
				title={deviceEqChoices.hint}
			>
				{m.profiles_on_device({ device: devicePeqStore.deviceName ?? '' })}
			</h2>
			{#if devicePeqStore.canEditPresets}
				<Button
					title={m.device_peq_presets_manage()}
					size="sm"
					variant="ghost"
					class="shrink-0 gap-1.5"
					disabled={devicePeqStore.isBusy}
					onclick={() => (presetsOpen = true)}
				>
					<Settings2 class="size-4" aria-hidden="true" />
					{m.profiles_manage()}
				</Button>
			{/if}
		</div>
		{#if elsewhere}
			<p class="text-xs text-base-content/70">{m.profiles_device_on({ state: elsewhere })}</p>
		{/if}
		<div role="group" aria-label={deviceEqChoices.label} class="flex flex-col gap-1.5">
			<div class="grid grid-cols-3 gap-1.5">
				{#each presets as choice (choice.value)}
					{@const on = choice.value === value}
					{@const readOnly = !!choice.preset && !writable.has(choice.preset.id)}
					<button
						type="button"
						aria-pressed={on}
						title={choice.label}
						disabled={devicePeqStore.isBusy}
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
				{/each}
			</div>
			{#if off}
				{@const on = value === 'off'}
				<!-- Off is no profile: apart from the grid, under a hairline, so it isn't taken for one. -->
				<div class="mt-1 border-t border-base-content/10 pt-3">
					<button
						type="button"
						aria-pressed={on}
						title={m.device_peq_eq_switch_hint()}
						disabled={devicePeqStore.isBusy}
						class="flex min-h-11 w-full min-w-0 cursor-pointer items-center gap-2 rounded-md border px-3 py-1 text-left text-xs font-medium focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 touch:text-sm
						{on
							? 'border-primary bg-primary text-primary-content'
							: 'border-dashed border-base-content/20 text-base-content/70 hover:bg-base-content/5 active:bg-base-content/10'}"
						onclick={() => pick(off.value)}
					>
						<Power class="size-4 shrink-0" aria-hidden="true" />
						<span class="min-w-0 wrap-anywhere">{off.label}</span>
					</button>
				</div>
			{/if}
		</div>
	</section>
{/if}

<!-- Outside the block: it closes itself when the device goes, so it has to outlive the grid. -->
<DevicePresetsSheet bind:open={presetsOpen} {choices} {value} />
