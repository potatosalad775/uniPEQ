<!--
	The phone header's title: the EQ profile on screen, and the way to another. Tapping it opens the
	two profile lists in a sheet, so changing profile is one tap and one choice from the EQ, never a
	trip to another screen. A neutral badge says where the profile lives (on the device, or in the
	app); a dot after the name says it holds edits the device doesn't have yet. The name truncates
	here; the sheet shows it whole.
-->
<script lang="ts">
	import { ChevronDown } from '@lucide/svelte';
	import Badge from '#lib/components/atoms/Badge.svelte';
	import Sheet from '#lib/components/atoms/Sheet.svelte';
	import { deviceEqChoices } from '#lib/device-peq/eq-choices.svelte.js';
	import * as m from '#lib/paraglide/messages.js';
	import { devicePeqStore } from '#lib/stores/device-peq-store.svelte.js';
	import ProfileLists from './ProfileLists.svelte';

	let open = $state(false);

	const name = $derived(deviceEqChoices.profileName);
	const edited = $derived(devicePeqStore.inSync === false);
</script>

<button
	type="button"
	aria-haspopup="dialog"
	title={m.profiles_title()}
	class="flex h-11 max-w-full min-w-0 cursor-pointer items-center gap-2 rounded-full border border-base-content/15 bg-base-100 pr-3 pl-4 text-base font-semibold hover:bg-base-content/5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none active:bg-base-content/10"
	onclick={() => (open = true)}
>
	<span class="min-w-0 truncate">{name ?? m.profiles_title()}</span>
	{#if name && edited}
		<span
			class="size-1.5 shrink-0 rounded-full bg-primary"
			title={m.sync_unwritten()}
			role="img"
			aria-label={m.sync_unwritten()}
		></span>
	{/if}
	{#if name}
		<Badge>{m.profiles_where_device()}</Badge>
	{/if}
	<ChevronDown class="size-4 shrink-0 text-base-content/70" aria-hidden="true" />
</button>

<Sheet bind:open title={m.profiles_title()}>
	<div class="pb-2"><ProfileLists onPick={() => (open = false)} /></div>
</Sheet>
