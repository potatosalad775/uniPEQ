<!--
	The desktop home of everything about the device: which one, its sync state, its profiles and
	its settings. Shown at `wide:` only; on a phone the same content is the device bar, the profile
	switcher's sheet and the Device screen. Top to bottom: the app's name; the device card; the tabs
	"EQ profiles | Device settings" between two hairlines; their content, the only part that
	scrolls; Settings pinned at the foot. Device controls never leave it for a top bar. It does not
	collapse, and it does not float: a hairline at its edge, no shadow.
-->
<script lang="ts">
	import { Settings } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Tabs from '#lib/components/atoms/Tabs.svelte';
	import DeviceCard from '#lib/components/device/DeviceCard.svelte';
	import DeviceControls from '#lib/components/device/DeviceControls.svelte';
	import ProfileLists from '#lib/components/presets/ProfileLists.svelte';
	import * as m from '#lib/paraglide/messages.js';
	import BuildBadge from './BuildBadge.svelte';

	type Panel = 'profiles' | 'settings';
	let shown = $state<Panel>('profiles');

	const items = $derived([
		{ value: 'profiles' as const, label: m.profiles_title() },
		{ value: 'settings' as const, label: m.device_control_section() }
	]);
	const onSettings = $derived(page.route.id === '/settings');
</script>

<aside
	aria-label={m.device_peq_label()}
	class="flex w-(--sidebar-width) shrink-0 flex-col border-r border-base-content/10 bg-base-100 pt-(--inset-top) pb-(--inset-bottom) pl-(--inset-left)"
>
	<div class="flex shrink-0 flex-col gap-3 p-4">
		<div class="flex min-h-8 items-center gap-2">
			<a
				href={resolve('/')}
				data-sveltekit-replacestate
				class="rounded-md text-lg font-semibold focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
			>
				{m.app_name()}
			</a>
			<BuildBadge />
		</div>
		<div class="rounded-xl bg-base-200 p-3">
			<DeviceCard />
		</div>
	</div>

	<Tabs
		bind:value={shown}
		{items}
		label={m.sidebar_tabs()}
		class="flex min-h-0 flex-1 flex-col"
		listClass="border-y border-base-content/10"
		panelClass="min-h-0 flex-1 overflow-y-auto overscroll-y-contain"
	>
		{#snippet panel(value)}
			{#if value === 'profiles'}
				<div class="p-4"><ProfileLists /></div>
			{:else}
				<div class="py-1"><DeviceControls /></div>
			{/if}
		{/snippet}
	</Tabs>

	<a
		href={resolve('/settings')}
		data-sveltekit-replacestate
		aria-current={onSettings ? 'page' : undefined}
		class="flex h-11 shrink-0 items-center gap-3 border-t border-base-content/10 px-4 text-sm font-medium hover:bg-base-content/5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none focus-visible:ring-inset active:bg-base-content/10
			{onSettings ? 'bg-primary/10 text-primary' : ''}"
	>
		<Settings class="size-4" aria-hidden="true" />
		{m.nav_settings()}
	</a>
</aside>
