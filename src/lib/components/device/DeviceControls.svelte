<!--
	The device's settings besides the EQ (eqcaps `protocol.controls`): volume, gain, DAC filter, USB
	mode and the like, one row each in the profile's order (`ControlRows`), only those the device has
	now. In the sidebar's "Device settings" tab on desktop (the tab is the heading) and under the
	device card on the phone's Device screen (`card`: a headed card on the page). Not the settings of
	one of its EQs (a headroom, a crossfeed): those are with that EQ (`EqSettings`), where their place
	says whose they are. A device with none says so rather than leave the tab blank.
-->
<script lang="ts">
	import * as m from '#lib/paraglide/messages.js';
	import { devicePeqStore } from '#lib/stores/device-peq-store.svelte.js';
	import ControlRows from './ControlRows.svelte';

	let {
		card = false
	}: {
		/** A headed card on the page, not rows in a panel that is already the surface. */
		card?: boolean;
	} = $props();

	const headingId = $props.id();
	const controls = $derived(devicePeqStore.deviceControls);
	const shown = $derived(controls.length > 0 && !devicePeqStore.needsReconnect);
</script>

{#if shown}
	<section aria-labelledby={headingId} class="flex flex-col gap-1.5">
		<h2
			id={headingId}
			class="px-4 text-xs font-semibold tracking-wide text-primary uppercase {card
				? ''
				: 'sr-only'}"
		>
			{m.device_control_section()}
		</h2>
		<div
			class="flex flex-col divide-y divide-base-content/10 {card
				? 'overflow-hidden rounded-xl bg-base-100'
				: ''}"
		>
			<ControlRows {controls} />
		</div>
	</section>
{:else if !card}
	<p class="p-4 text-sm text-base-content/70">
		{devicePeqStore.connection ? m.device_control_none() : m.device_control_no_device()}
	</p>
{/if}
