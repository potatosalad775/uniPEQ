<!--
	The phone's Device screen, opened from the device bar: the device card, then the device's
	settings as control rows. On desktop both are in the sidebar, always in view, so this screen
	gives way to the EQ. It also closes once a connect attempt made from it has connected, so the EQ
	is in view again.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import DeviceCard from '#lib/components/device/DeviceCard.svelte';
	import DeviceControls from '#lib/components/device/DeviceControls.svelte';
	import PageBody from '#lib/components/layout/PageBody.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import * as m from '#lib/paraglide/messages.js';
	import { wide } from '#lib/platform/media.svelte.js';
	import { devicePeqStore } from '#lib/stores/device-peq-store.svelte.js';

	const toEq = () => goto(resolve('/'), { replace: true });

	let wasConnected = devicePeqStore.isConnected;
	$effect(() => {
		const connected = devicePeqStore.isConnected;
		if (wide.current || (connected && !wasConnected)) void toEq();
		wasConnected = connected;
	});
</script>

<PageHeader title={m.device_peq_label()} />
<PageBody class="flex flex-col gap-5 pb-[calc(1.5rem+var(--inset-bottom))]">
	<div class="rounded-xl bg-base-100 p-4">
		<DeviceCard />
	</div>
	<DeviceControls card />
</PageBody>
