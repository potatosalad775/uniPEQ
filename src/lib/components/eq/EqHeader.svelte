<!--
	The EQ screen's header. On a phone: the profile switcher on the left. On desktop: the profile's
	name and the status line (the one live region there; on a phone it is the device bar's). Then,
	on both: undo and redo (also Ctrl+Z, Ctrl+Shift+Z / Ctrl+Y outside text boxes) and ⋮ with Save
	as profile, Fit, Link with modernGraphTool (Unlink while linked, with the link's state under it)
	and, on a phone, Settings (the sidebar has it on desktop). A dot on ⋮ says a link is on, pulsing
	while it connects, dim while modernGraphTool is quiet. Nothing about the device sits here: that
	is the device bar's and the sidebar's.
-->
<script lang="ts">
	import {
		EllipsisVertical,
		Link2,
		Redo2,
		Save,
		Settings,
		Undo2,
		Unlink2,
		WandSparkles
	} from '@lucide/svelte';
	import { fade } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Button from '#lib/components/atoms/Button.svelte';
	import Menu from '#lib/components/atoms/Menu.svelte';
	import MenuItem from '#lib/components/atoms/MenuItem.svelte';
	import MenuSeparator from '#lib/components/atoms/MenuSeparator.svelte';
	import StatusMark from '#lib/components/device/StatusMark.svelte';
	import BuildBadge from '#lib/components/layout/BuildBadge.svelte';
	import LinkSheet from '#lib/components/link/LinkSheet.svelte';
	import ProfileSwitcher from '#lib/components/presets/ProfileSwitcher.svelte';
	import SavePresetDialog from '#lib/components/presets/SavePresetDialog.svelte';
	import { deviceEqChoices } from '#lib/device-peq/eq-choices.svelte.js';
	import { barStatus } from '#lib/link/bar-status.svelte.js';
	import { linkLabel } from '#lib/link/link-status.js';
	import { linkStore, loadLinkService } from '#lib/link/link-store.svelte.js';
	import * as m from '#lib/paraglide/messages.js';
	import { eqConstraintStore } from '#lib/stores/eq-constraint-store.svelte.js';
	import { eqStore } from '#lib/stores/eq-store.svelte.js';
	import { wide } from '#lib/platform/media.svelte.js';

	let saveOpen = $state(false);
	let linkOpen = $state(false);

	/** The one status line: here on desktop, in the device bar on a phone. */
	const status = $derived(barStatus());
	const linkState = $derived(linkLabel(linkStore.state, linkStore.host));
	const linkDot = $derived(
		linkStore.state === 'linked'
			? 'bg-primary'
			: linkStore.state === 'waiting'
				? 'bg-base-content/40'
				: 'animate-pulse bg-primary'
	);

	function fit() {
		const next = eqConstraintStore.fitted;
		if (next) eqStore.replace(next);
	}

	function onkeydown(e: KeyboardEvent) {
		if (!(e.ctrlKey || e.metaKey) || e.altKey || !eqConstraintStore.editable) return;
		const target = e.target as HTMLElement | null;
		if (target?.closest('input, textarea, select, [contenteditable]')) return;
		const key = e.key.toLowerCase();
		if (key === 'z' && !e.shiftKey) eqStore.undo();
		else if ((key === 'z' && e.shiftKey) || key === 'y') eqStore.redo();
		else return;
		e.preventDefault();
	}
</script>

<svelte:window {onkeydown} />

<header
	class="flex min-h-14 shrink-0 items-center gap-1 pr-1 pl-4 wide:pr-2"
	role="toolbar"
	aria-label={m.eq_toolbar()}
>
	<h1 class="sr-only">{m.app_name()}</h1>
	{#if wide.current}
		<p class="max-w-[40%] shrink-0 truncate text-lg font-semibold">
			{deviceEqChoices.profileName ?? m.nav_main()}
		</p>
		<div class="flex min-w-0 flex-1 items-center gap-2 pl-3 text-sm">
			{#if status}
				<StatusMark {status} class="size-4" />
				<!-- Each line is added to the live region as its own node: announced once, as it lands. -->
				<p class="grid min-w-0 flex-1" role="status">
					{#key status.text}
						<span
							class="col-start-1 row-start-1 truncate {status.tone === 'error'
								? 'text-error'
								: 'text-base-content/70'}"
							title={status.text}
							in:fade={{ duration: 150 }}
							out:fade={{ duration: 150 }}
						>
							{status.text}
						</span>
					{/key}
				</p>
			{/if}
		</div>
	{:else}
		<div class="-ml-1 min-w-0 flex-1">
			<ProfileSwitcher />
		</div>
	{/if}
	<BuildBadge />
	<Button
		title={m.eq_undo()}
		size="icon-sm"
		variant="ghost"
		disabled={!eqConstraintStore.editable || !eqStore.canUndo}
		onclick={() => eqStore.undo()}
	>
		<Undo2 class="-mt-0.5 size-5" aria-hidden="true" />
	</Button>
	<Button
		title={m.eq_redo()}
		size="icon-sm"
		variant="ghost"
		disabled={!eqConstraintStore.editable || !eqStore.canRedo}
		onclick={() => eqStore.redo()}
	>
		<Redo2 class="-mt-0.5 size-5" aria-hidden="true" />
	</Button>
	<Menu>
		{#snippet trigger(props)}
			<Button
				{...props}
				title={linkStore.active && linkState ? `${m.eq_more()} · ${linkState}` : m.eq_more()}
				size="icon-sm"
				class="relative"
				variant="ghost"
				activeOnOpen
			>
				<EllipsisVertical class="size-5" aria-hidden="true" />
				{#if linkStore.active}
					<span
						class="absolute top-1 right-1 size-2.5 rounded-full ring-2 ring-base-200 {linkDot}"
						aria-hidden="true"
					></span>
				{/if}
			</Button>
		{/snippet}
		<MenuItem disabled={eqStore.filters.length === 0} onSelect={() => (saveOpen = true)}>
			{#snippet icon()}<Save class="size-4" aria-hidden="true" />{/snippet}
			{m.eq_save_preset()}
		</MenuItem>
		{#if eqConstraintStore.editable}
			<MenuItem disabled={!eqConstraintStore.fitted} description={m.eq_fit_title()} onSelect={fit}>
				{#snippet icon()}<WandSparkles class="size-4" aria-hidden="true" />{/snippet}
				{m.eq_fit()}
			</MenuItem>
		{/if}
		<MenuSeparator />
		{#if linkStore.active}
			<MenuItem
				description={linkState ?? undefined}
				onSelect={() => void loadLinkService().then((service) => service.unlink())}
			>
				{#snippet icon()}<Unlink2 class="size-4" aria-hidden="true" />{/snippet}
				{m.link_unlink()}
			</MenuItem>
		{:else}
			<MenuItem onSelect={() => (linkOpen = true)}>
				{#snippet icon()}<Link2 class="size-4" aria-hidden="true" />{/snippet}
				{m.link_menu()}
			</MenuItem>
		{/if}
		{#if !wide.current}
			<MenuSeparator />
			<MenuItem onSelect={() => void goto(resolve('/settings'), { replace: true })}>
				{#snippet icon()}<Settings class="size-4" aria-hidden="true" />{/snippet}
				{m.nav_settings()}
			</MenuItem>
		{/if}
	</Menu>
</header>

<SavePresetDialog bind:open={saveOpen} />
<LinkSheet bind:open={linkOpen} />
