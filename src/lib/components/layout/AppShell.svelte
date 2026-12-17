<script lang="ts">
	import type { Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { onBack } from '#lib/platform/back-button.js';
	import { wide } from '#lib/platform/media.svelte.js';
	import LinkApprovalDialog from '#lib/components/link/LinkApprovalDialog.svelte';
	import LinkBatteryDialog from '#lib/components/link/LinkBatteryDialog.svelte';
	import ReviewDialog from '#lib/components/device/ReviewDialog.svelte';
	import VolumeWarningDialog from '#lib/components/device/VolumeWarningDialog.svelte';
	import IntroDialog from '#lib/components/intro/IntroDialog.svelte';
	import Sidebar from './Sidebar.svelte';
	import Toast from './Toast.svelte';

	let { children }: { children: Snippet } = $props();

	// The route id, not the URL path: it leaves out the base path (GitHub Pages serves under /uniPEQ).
	const home = $derived((page.route.id ?? '/') === '/');

	// Lowest back handler: from Settings or the Device screen, back goes to the EQ. On the EQ it
	// declines, and native.ts backgrounds the app. Those screens replace history, so there is none
	// to walk.
	$effect(() =>
		onBack(() => {
			if (home) return false;
			void goto(resolve('/'), { replace: true });
			return true;
		})
	);
</script>

<!--
	The app is one working screen, the EQ; Settings and the phone's Device screen are reached from
	it. There is no tab bar and no rail. `wide:` and up: the device sidebar beside the content. On a
	phone the content is the whole screen, and the EQ pins its own device bar at the bottom, so
	nothing here pads the bottom inset: each screen does.
-->
<div class="flex h-dvh">
	{#if wide.current}
		<Sidebar />
	{/if}
	<main
		class="flex min-h-0 min-w-0 flex-1 flex-col pt-(--inset-top) pr-(--inset-right) max-wide:pl-(--inset-left)"
	>
		{@render children()}
	</main>
</div>

<Toast />
<LinkApprovalDialog />
<LinkBatteryDialog />
<VolumeWarningDialog />
<ReviewDialog />
<IntroDialog />
