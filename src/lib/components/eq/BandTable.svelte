<!--
	Every band as a row, beside the graph and the editor on desktop: scan the whole EQ, and pick
	the band to edit. The preamp is the first row, with only its gain filled. The table scrolls
	inside its card under a sticky header, so 32 bands never push the graph off the screen, and the
	card's title says how much is in play. A click picks the row for the docked editor (it is the
	graph's selected node); arrow keys move between rows; a double click on a number, or Enter on
	the row, edits it in place. No per-row buttons: reset and remove are in the editor's ⋮. A band
	at its flat default reads quietly; one the device won't take as it is carries a flag, as does a
	preamp that leaves the bands too little room.
-->
<script lang="ts">
	import { Plus, TriangleAlert, Volume2 } from '@lucide/svelte';
	import { usesGain } from '@potatosalad775/eqcaps-core';
	import Badge from '#lib/components/atoms/Badge.svelte';
	import { editFilter, newBand } from '#lib/eq/eq-constraint.js';
	import type { EqFilter } from '#lib/eq/model.js';
	import { shownField, type BandField } from '#lib/eq/nudge.js';
	import * as m from '#lib/paraglide/messages.js';
	import { editorTarget } from '#lib/stores/editor-target.svelte.js';
	import { eqConstraintStore } from '#lib/stores/eq-constraint-store.svelte.js';
	import { eqStore } from '#lib/stores/eq-store.svelte.js';
	import { isFlagged, isUnused, usedCount } from './band-rows.svelte';
	import { TYPE_LABEL, formatFreq, formatQ, formatSigned } from './type-labels';

	let { class: className = '' }: { class?: string } = $props();

	const target = $derived(editorTarget.current);
	const hasPreamp = $derived(eqConstraintStore.preamp.kind === 'slider');
	const clips = $derived(eqConstraintStore.preampClips);
	const total = $derived(eqStore.filters.length);
	const profile = $derived(eqConstraintStore.profile);

	/** The cell being typed in. */
	let editing = $state<{ row: number; field: BandField } | null>(null);
	let body = $state<HTMLTableSectionElement>();

	// Read-only while the device is away: an open cell closes.
	$effect(() => {
		if (!eqConstraintStore.editable) editing = null;
	});

	const FIELDS: { field: BandField; label: () => string }[] = [
		{ field: 'freq', label: m.device_peq_field_freq },
		{ field: 'gain', label: m.device_peq_field_gain },
		{ field: 'q', label: m.device_peq_field_q }
	];

	function shown(filter: EqFilter, field: BandField): string {
		if (field === 'freq') return `${formatFreq(filter.freq)} Hz`;
		if (field === 'q') return formatQ(filter.q);
		return usesGain(filter.type) ? formatSigned(filter.gain) : '—';
	}

	function editable(row: number, field: BandField): boolean {
		const filter = eqStore.filters[row];
		return eqConstraintStore.editable && !!filter && (field !== 'gain' || usesGain(filter.type));
	}

	function edit(row: number, field: BandField) {
		if (!editable(row, field)) return;
		editorTarget.selectBand(row);
		editing = { row, field };
	}

	function commit(input: HTMLInputElement) {
		const cell = editing;
		editing = null;
		const filter = cell && eqStore.filters[cell.row];
		const parsed = parseFloat(input.value);
		if (!cell || !filter || !Number.isFinite(parsed)) return;
		// Left as it was shown: the device's own value may be finer (Q 0.70703125 shows as 0.71).
		if (parsed === shownField(cell.field, filter[cell.field])) return;
		const slot = eqConstraintStore.slots[cell.row] ?? cell.row;
		eqStore.update(cell.row, editFilter(filter, { [cell.field]: parsed }, profile, slot));
	}

	/** Rows in order, the preamp's first: where the arrow keys go. */
	const rows = $derived([...(hasPreamp ? ['preamp' as const] : []), ...eqStore.filters.keys()]);

	function pick(row: number | 'preamp') {
		if (row === 'preamp') editorTarget.selectPreamp();
		else editorTarget.selectBand(row);
	}

	function onkeydown(e: KeyboardEvent, row: number | 'preamp') {
		if (e.target !== e.currentTarget) return;
		const at = rows.indexOf(row);
		const dir = { ArrowDown: 1, ArrowUp: -1 }[e.key];
		if (dir) {
			const next = rows[at + dir];
			if (next === undefined) return;
			e.preventDefault();
			pick(next);
			body?.querySelectorAll<HTMLElement>('tr')[at + dir]?.focus();
		} else if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			if (row === 'preamp') return pick(row);
			if (e.key === 'Enter' && target === row) edit(row, editable(row, 'gain') ? 'gain' : 'freq');
			else pick(row);
		}
	}

	function add() {
		eqStore.add(newBand(eqStore.filters, profile));
	}

	/** Focus and select a cell's input as it opens. */
	function opened(input: HTMLInputElement) {
		input.focus();
		input.select();
	}

	const rowClass =
		'h-9.5 cursor-pointer border-t border-base-content/10 outline-none hover:bg-base-content/5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset';
	const num = 'px-2 text-right tabular-nums whitespace-nowrap';
</script>

<section
	aria-labelledby="bands-heading"
	class="flex min-h-0 flex-col overflow-hidden rounded-xl bg-base-100 {className}"
>
	<div class="flex min-h-11 shrink-0 items-center gap-2 px-4">
		<h2 id="bands-heading" class="flex-1 text-sm font-semibold">{m.bands_label()}</h2>
		{#if total > 0}
			<p class="text-xs text-base-content/70">
				{m.bands_in_use({ count: usedCount(), total })}
			</p>
		{/if}
	</div>

	<div class="min-h-0 flex-1 overflow-y-auto overscroll-y-contain">
		{#if total === 0 && !hasPreamp}
			<p class="px-4 py-3 text-sm text-base-content/70">{m.bands_empty()}</p>
		{:else}
			<table class="w-full border-collapse text-sm">
				<thead class="sticky top-0 z-10 bg-base-100 text-xs text-base-content/70">
					<tr class="h-8">
						<th scope="col" class="w-12 pl-4 text-left font-medium">#</th>
						<th scope="col" class="px-2 text-left font-medium">{m.device_peq_field_type()}</th>
						{#each FIELDS as column (column.field)}
							<th scope="col" class="px-2 text-right font-medium last:pr-4">{column.label()}</th>
						{/each}
					</tr>
				</thead>
				<tbody bind:this={body}>
					{#if hasPreamp}
						{const on = $derived(target === 'preamp')}
						<tr
							tabindex={on || target === null ? 0 : -1}
							aria-selected={on}
							class="{rowClass} {on ? 'bg-primary/10' : ''}"
							onclick={() => pick('preamp')}
							onkeydown={(e) => onkeydown(e, 'preamp')}
						>
							<th scope="row" class="pl-4 text-left">
								<span
									class="flex size-6 items-center justify-center rounded-full
										{on ? 'bg-primary text-primary-content' : 'bg-base-content/10 text-base-content/70'}"
								>
									<Volume2 class="size-3.5" aria-hidden="true" />
								</span>
							</th>
							<td class="px-2">
								<span class="flex items-center gap-2">
									{m.eq_preamp()}
									{#if eqStore.autoPreamp}<Badge tone="primary">{m.eq_preamp_auto()}</Badge>{/if}
									{#if clips !== null}
										<TriangleAlert
											class="size-4 shrink-0 text-warning"
											aria-label={m.eq_preamp_clips({ needed: clips })}
											role="img"
										/>
									{/if}
								</span>
							</td>
							<td class={num}></td>
							<td class={num}>{formatSigned(eqConstraintStore.preampValue)}</td>
							<td class="{num} pr-4"></td>
						</tr>
					{/if}
					{#each eqStore.filters as filter, i (i)}
						{const on = $derived(target === i)}
						{const quiet = $derived(isUnused(i))}
						<tr
							tabindex={on || (target === null && !hasPreamp && i === 0) ? 0 : -1}
							aria-selected={on}
							class="{rowClass} {on ? 'bg-primary/10' : ''} {quiet ? 'text-base-content/70' : ''}"
							onclick={() => pick(i)}
							onkeydown={(e) => onkeydown(e, i)}
						>
							<th scope="row" class="pl-4 text-left">
								<span
									class="flex size-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums
										{on ? 'bg-primary text-primary-content' : 'bg-base-content/10 text-base-content/70'}"
								>
									{i + 1}
								</span>
							</th>
							<td class="px-2">
								<span class="flex items-center gap-1.5">
									{TYPE_LABEL[filter.type]()}
									{#if isFlagged(i)}
										<TriangleAlert
											class="size-4 shrink-0 text-warning"
											aria-label={m.eq_band_misfit()}
											role="img"
										/>
									{/if}
								</span>
							</td>
							{#each FIELDS as column (column.field)}
								<td class="{num} last:pr-4" ondblclick={() => edit(i, column.field)}>
									{#if editing?.row === i && editing.field === column.field}
										<input
											type="number"
											inputmode="decimal"
											step="any"
											value={shownField(column.field, filter[column.field])}
											aria-label="{m.eq_band_number({ band: i + 1 })} {column.label()}"
											class="-my-1 w-20 [appearance:textfield] rounded-md border border-base-content/20 bg-base-100 px-1.5 py-1 text-right text-sm tabular-nums focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
											onclick={(e) => e.stopPropagation()}
											onblur={(e) => commit(e.currentTarget)}
											onkeydown={(e) => {
												if (e.key === 'Enter') e.currentTarget.blur();
												else if (e.key === 'Escape') editing = null;
											}}
											{@attach opened}
										/>
									{:else}
										{shown(filter, column.field)}
									{/if}
								</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}
		{#if eqConstraintStore.canAdd}
			<button
				type="button"
				title={m.eq_add_band_title()}
				class="flex h-9.5 w-full cursor-pointer items-center gap-3 border-t border-base-content/10 px-4 text-left text-sm font-medium text-primary hover:bg-base-content/5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none focus-visible:ring-inset active:bg-base-content/10"
				onclick={add}
			>
				<Plus class="size-4" aria-hidden="true" />
				{m.eq_add_band_title()}
			</button>
		{/if}
	</div>
</section>
