<!--
	The row of band chips under the graph on a phone: pick the band the docked editor works on.
	The preamp first ("Pre" and its level, where the device takes one), then a chip per band (its
	number over its gain), then "All", which stays put at the end with the count and opens every
	band as a list (`BandList`), where bands are added. The selected chip is the graph's selected
	node: picking either moves both, and the strip scrolls to keep it in view. The strip shows no
	scrollbar; the chips fade out where they run under "All", which is what says there are more. A band at its flat
	default shows its gain quietly, so the ones in use stand out; one the device won't take as it
	is carries a warning dot, as does a preamp that leaves the bands too little room.
-->
<script lang="ts">
	import { usesGain } from '@potatosalad775/eqcaps-core';
	import Sheet from '#lib/components/atoms/Sheet.svelte';
	import * as m from '#lib/paraglide/messages.js';
	import { editorTarget } from '#lib/stores/editor-target.svelte.js';
	import { eqConstraintStore } from '#lib/stores/eq-constraint-store.svelte.js';
	import { eqStore } from '#lib/stores/eq-store.svelte.js';
	import { isFlagged, isUnused } from './band-rows.svelte';
	import BandList from './BandList.svelte';
	import { formatSigned } from './type-labels';

	const target = $derived(editorTarget.current);
	const hasPreamp = $derived(eqConstraintStore.preamp.kind === 'slider');
	const clips = $derived(eqConstraintStore.preampClips);

	let allOpen = $state(false);
	let strip: HTMLDivElement;

	// The picked chip stays in view, whoever picked it (a node on the graph, previous and next).
	$effect(() => {
		void target;
		strip
			.querySelector('[aria-pressed=true]')
			?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	});

	const chip =
		'relative flex h-(--band-strip-height) w-(--band-strip-item) shrink-0 cursor-pointer flex-col items-center justify-center rounded-xl focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none';
	const rest = 'bg-base-100 hover:bg-base-content/5 active:bg-base-content/10';
	const picked = 'bg-primary text-primary-content';
</script>

<div class="flex items-stretch gap-2">
	<div
		bind:this={strip}
		role="group"
		aria-label={m.bands_label()}
		class="-ml-4 flex min-w-0 flex-1 scroll-pr-4 scrollbar-none gap-1.5 overflow-x-auto overscroll-x-contain mask-r-from-[calc(100%-1rem)] py-0.5 pr-4 pl-4"
	>
		{#if hasPreamp}
			{const on = $derived(target === 'preamp')}
			<button
				type="button"
				aria-pressed={on}
				aria-label="{m.eq_preamp()}: {formatSigned(eqConstraintStore.preampValue)} dB"
				class="{chip} {on ? picked : rest}"
				onclick={() => editorTarget.selectPreamp()}
			>
				<span class="text-sm font-semibold">{m.eq_preamp_short()}</span>
				<span class="text-[11px] tabular-nums {on ? '' : 'text-base-content/70'}">
					{formatSigned(eqConstraintStore.preampValue)}
				</span>
				{#if clips !== null}
					<span
						class="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-warning"
						title={m.eq_preamp_clips({ needed: clips })}
					></span>
				{/if}
			</button>
		{/if}
		{#each eqStore.filters as filter, i (i)}
			{const on = $derived(target === i)}
			{const gain = $derived(usesGain(filter.type) ? formatSigned(filter.gain) : filter.type)}
			<button
				type="button"
				aria-pressed={on}
				aria-label="{m.eq_band_number({ band: i + 1 })}: {gain}"
				class="{chip} {on ? picked : rest}"
				onclick={() => editorTarget.selectBand(i)}
			>
				<span class="text-base leading-5 font-semibold tabular-nums">{i + 1}</span>
				<span
					class="text-[11px] tabular-nums {on
						? ''
						: isUnused(i)
							? 'text-base-content/70'
							: 'text-base-content'}"
				>
					{gain}
				</span>
				{#if isFlagged(i)}
					<span
						class="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-warning"
						title={m.eq_band_misfit()}
					></span>
				{/if}
			</button>
		{/each}
	</div>
	<button
		type="button"
		aria-haspopup="dialog"
		title={m.bands_all_title()}
		aria-label={m.bands_all_title()}
		class="{chip} {rest} my-0.5 border border-base-content/15"
		onclick={() => (allOpen = true)}
	>
		<span class="text-sm font-semibold">{m.bands_all()}</span>
		<span class="text-[11px] text-base-content/70 tabular-nums">{eqStore.filters.length}</span>
	</button>
</div>

<Sheet bind:open={allOpen} title={m.bands_all_title()}>
	<div class="-mx-4"><BandList onPick={() => (allOpen = false)} /></div>
</Sheet>
