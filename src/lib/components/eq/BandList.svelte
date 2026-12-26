<!--
	Every band as a row, behind the band strip's "All" on a phone: type, frequency, gain, Q, and a
	flag where the device won't take the band as it is. A row picks its band for the docked editor
	(as tapping its node does) and closes the sheet. Adding a band, where the device allows it, is
	here and not in the strip: Add band is the last row. A device with a set band count has no Add
	row; Fit pads a short list (`EqNotes`). On desktop the `BandTable` does this job.
-->
<script lang="ts">
	import { Plus, TriangleAlert } from '@lucide/svelte';
	import { usesGain } from '@potatosalad775/eqcaps-core';
	import { isPastMaxBands, newBand } from '#lib/eq/eq-constraint.js';
	import * as m from '#lib/paraglide/messages.js';
	import { eqConstraintStore } from '#lib/stores/eq-constraint-store.svelte.js';
	import { eqStore } from '#lib/stores/eq-store.svelte.js';
	import { editorTarget } from '#lib/stores/editor-target.svelte.js';
	import EqNotes from './EqNotes.svelte';
	import { formatFreq, formatGain, formatQ } from './type-labels';

	let { onPick }: { /** A row was picked: the sheet closes. */ onPick?: () => void } = $props();

	const profile = $derived(eqConstraintStore.profile);
	const maxBands = $derived(eqConstraintStore.maxBands);

	function add() {
		eqStore.add(newBand(eqStore.filters, profile));
	}

	function flagged(i: number): boolean {
		const v = eqConstraintStore.violations[i];
		return (!!v && (v.type || v.freq || v.q || v.gain)) || isPastMaxBands(i, profile);
	}
</script>

<section aria-labelledby="bands-heading" class="flex flex-col">
	<div class="flex min-h-10 items-center gap-2 px-4 pt-2">
		<h2 id="bands-heading" class="text-xs font-semibold tracking-wide text-primary uppercase">
			{m.bands_label()}
			<span class="ml-1 font-normal text-base-content/70 normal-case">
				{maxBands > 0
					? m.bands_count_of({ count: eqStore.filters.length, max: maxBands })
					: eqStore.filters.length}
			</span>
		</h2>
	</div>

	<EqNotes class="mx-3.5 my-1" />

	{#if eqStore.filters.length === 0}
		<p class="px-4 py-3 text-sm text-base-content/70">{m.bands_empty()}</p>
	{:else}
		<ul class="flex flex-col" aria-label={m.bands_label()}>
			{#each eqStore.filters as filter, i (i)}
				{const isSelected = $derived(eqStore.selected === i)}
				{const off = $derived(isPastMaxBands(i, profile))}
				<li class="group {isSelected ? 'bg-primary/8' : ''}">
					<button
						type="button"
						aria-pressed={isSelected}
						class="flex min-h-12 w-full items-center gap-3 px-4 text-left text-sm tabular-nums group-last:rounded-b-xl hover:bg-base-content/5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none focus-visible:ring-inset active:bg-base-content/10 touch:min-h-14 touch:gap-2 touch:text-base
							{off ? 'text-base-content/50' : ''}"
						onclick={() => {
							editorTarget.selectBand(i);
							onPick?.();
						}}
					>
						<span
							class="flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold
								{isSelected ? 'bg-primary text-primary-content' : 'bg-base-content/10 text-base-content/70'}"
						>
							{i + 1}
						</span>
						<span
							class="w-9 shrink-0 rounded bg-base-300 px-1 text-center text-[11px] font-medium touch:text-xs"
						>
							{filter.type}
						</span>
						<!-- Numbers at full size, units small: one line at 360 dp, columns in step. -->
						<span class="min-w-0 flex-1 truncate">
							{formatFreq(filter.freq)} <span class="text-xs text-base-content/70">Hz</span>
						</span>
						<span class="w-[6.5ch] shrink-0 text-right whitespace-nowrap">
							{#if usesGain(filter.type)}
								{formatGain(filter.gain)} <span class="text-xs text-base-content/70">dB</span>
							{:else}
								—
							{/if}
						</span>
						<span class="w-[6ch] shrink-0 text-right whitespace-nowrap text-base-content/70">
							<span class="text-xs text-base-content/70">Q</span>
							{formatQ(filter.q)}
						</span>
						{#if flagged(i)}
							<TriangleAlert
								class="size-4 shrink-0 text-warning"
								aria-label={m.eq_band_misfit()}
								role="img"
							/>
						{/if}
					</button>
				</li>
			{/each}
		</ul>
	{/if}

	{#if eqConstraintStore.canAdd}
		<button
			type="button"
			title={m.eq_add_band_title()}
			class="flex min-h-12 w-full items-center gap-3 px-4 text-left text-sm font-medium text-primary hover:bg-base-content/5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none focus-visible:ring-inset active:bg-base-content/10 disabled:cursor-not-allowed disabled:opacity-50 touch:min-h-14 touch:text-base"
			onclick={add}
		>
			<Plus class="size-5" aria-hidden="true" />
			{m.eq_add_band_title()}
		</button>
	{/if}
</section>
