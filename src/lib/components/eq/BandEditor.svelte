<!--
	The selected band, every field, docked on the page beside the graph so the curve stays in view
	while a value changes. Adapted from modernGraphTool
	src/lib/components/equalizer/EqFilterCard.svelte @ 23ddc4dd: no channel scope, every eqcaps type
	the slot takes. Domains come from the band's slot (`resolveSlot`): bounds, steps, value lists,
	locked fields read-only; flags from `validateList`. Edits are projected onto the slot as they are
	made; other fields are left alone (Fit folds those in).
	Head: the band, its filter type, previous and next, and ⋮ for what acts on the whole band. A
	device's bands are reset to flat, not removed; only a band past its count (or any, with no device
	count) has Remove. The type shows the way its count allows: up to five as chips on desktop, more
	(or on a phone) as a select. On a phone the select's button shows the type's code ("LSC"), the
	one thing short enough to sit beside the band's name at 360 px; the list it opens gives each
	name with its code. Body: `FieldModes` on a phone (a tab for each number, over one
	wheel), three `BandField`s side by side on desktop.
-->
<script lang="ts">
	import {
		ChevronDown,
		ChevronLeft,
		ChevronRight,
		EllipsisVertical,
		RotateCcw,
		Trash2
	} from '@lucide/svelte';
	import { usesGain } from '@potatosalad775/eqcaps-core';
	import Button from '#lib/components/atoms/Button.svelte';
	import ChipGroup from '#lib/components/atoms/ChipGroup.svelte';
	import Menu from '#lib/components/atoms/Menu.svelte';
	import MenuItem from '#lib/components/atoms/MenuItem.svelte';
	import Select from '#lib/components/atoms/Select.svelte';
	import {
		appTypesOf,
		editFilter,
		flatBand,
		isPastMaxBands,
		sameFilters,
		slotOf
	} from '#lib/eq/eq-constraint.js';
	import type { FieldSpec } from '#lib/eq/field-spec.js';
	import type { EqFilter, FilterType } from '#lib/eq/model.js';
	import * as m from '#lib/paraglide/messages.js';
	import { editorTarget } from '#lib/stores/editor-target.svelte.js';
	import { eqConstraintStore } from '#lib/stores/eq-constraint-store.svelte.js';
	import { eqStore } from '#lib/stores/eq-store.svelte.js';
	import BandField from './BandField.svelte';
	import FieldModes from './FieldModes.svelte';
	import { TYPE_LABEL } from './type-labels';

	let {
		index,
		layout = 'wide'
	}: {
		index: number;
		/** `phone`: a tab for each number, over one wheel. `wide`: a field for each number. */
		layout?: 'phone' | 'wide';
	} = $props();

	/** Past this many types, chips would run off the card: a select instead. */
	const MAX_CHIPS = 5;

	const filter = $derived(eqStore.filters[index]);
	const count = $derived(eqStore.filters.length);
	const profile = $derived(eqConstraintStore.profile);
	const slotIndex = $derived(eqConstraintStore.slots[index] ?? index);
	const slot = $derived(filter ? slotOf(profile, slotIndex, filter) : null);
	const violation = $derived(eqConstraintStore.violations[index]);
	const pastCap = $derived(isPastMaxBands(index, profile));
	/** The slot's types, plus the band's own when it isn't one, so the flag has something to show. */
	const types = $derived.by(() => {
		if (!slot || !filter) return [];
		const allowed = appTypesOf(slot.types);
		return allowed.includes(filter.type) ? allowed : [...allowed, filter.type];
	});
	/** On a phone the name sits over its code, which is all the trigger there has room for. */
	const typeOptions = $derived(
		types.map((t) => ({
			value: t,
			label: TYPE_LABEL[t](),
			description: layout === 'phone' ? t : undefined
		}))
	);
	const asSelect = $derived(layout === 'phone' || types.length > MAX_CHIPS);

	/** Where Reset takes the band (a device's bands are reset, not removed). */
	const flat = $derived(filter ? flatBand(filter, profile, slotIndex) : null);
	const isFlat = $derived(!!filter && !!flat && sameFilters([filter], [flat]));
	const removable = $derived(eqConstraintStore.canRemove(index));

	function set(patch: Partial<EqFilter>, history: boolean | string = true) {
		if (!filter) return;
		eqStore.update(index, editFilter(filter, patch, profile, slotIndex), history);
	}

	/** A field's coalesce keys are per field; make them per band too. */
	const keyed = (history: boolean | string) =>
		typeof history === 'string' ? `${history}-${index}` : history;

	const fields = $derived.by((): FieldSpec[] => {
		if (!filter || !slot) return [];
		const target = `${eqStore.editing}-${index}`;
		return [
			{
				field: 'gain',
				target,
				label: m.device_peq_field_gain(),
				unit: 'dB',
				value: filter.gain,
				domain: slot.gain,
				locked: slot.locked.gain,
				violation: violation?.gain,
				unused: !usesGain(filter.type),
				onChange: (gain, history) => set({ gain }, keyed(history))
			},
			{
				field: 'freq',
				target,
				label: m.device_peq_field_freq(),
				unit: 'Hz',
				value: filter.freq,
				domain: slot.freq,
				locked: slot.locked.freq,
				violation: violation?.freq,
				onChange: (freq, history) => set({ freq }, keyed(history))
			},
			{
				field: 'q',
				target,
				label: m.device_peq_field_q(),
				unit: '',
				value: filter.q,
				domain: slot.q,
				locked: slot.locked.q,
				violation: violation?.q,
				onChange: (q, history) => set({ q }, keyed(history))
			}
		];
	});
</script>

{#if filter && slot}
	<!-- Read-only while the device is away: every control in it is off. -->
	<fieldset
		disabled={!eqConstraintStore.editable}
		class="flex min-w-0 flex-col gap-3 disabled:opacity-60"
		aria-label={m.eq_band_number({ band: index + 1 })}
	>
		<div class="flex min-h-10 items-center gap-1">
			<h3 class="min-w-0 flex-1 truncate text-base font-semibold">
				{m.eq_band_number({ band: index + 1 })}
				{#if slot.label}
					<span class="font-normal text-base-content/70">· {slot.label}</span>
				{/if}
			</h3>
			{#if types.length > 1 && asSelect}
				<Select
					value={filter.type}
					options={typeOptions}
					label={m.device_peq_field_type()}
					onValueChange={(type: FilterType) => set({ type })}
				>
					{#snippet trigger(props)}
						<button
							type="button"
							{...props}
							aria-label="{m.device_peq_field_type()}: {TYPE_LABEL[filter.type]()}"
							class="mr-1 flex h-8 min-w-0 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-sm font-medium hover:bg-base-content/5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none active:bg-base-content/10 disabled:cursor-not-allowed touch:h-10 touch:rounded-full touch:px-4
								{violation?.type ? 'border-error text-error' : 'border-base-content/20'}"
						>
							<span class="truncate">
								{layout === 'phone' ? filter.type : TYPE_LABEL[filter.type]()}
							</span>
							<ChevronDown class="size-4 shrink-0 text-base-content/70" aria-hidden="true" />
						</button>
					{/snippet}
				</Select>
			{:else if types.length <= 1}
				<span class="mr-2 text-sm text-base-content/70" title={m.eq_field_locked()}>
					{TYPE_LABEL[filter.type]()}
				</span>
			{/if}
			<Button
				title={m.eq_band_previous()}
				size="icon-sm"
				variant="ghost"
				disabled={index === 0}
				onclick={() => editorTarget.selectBand(index - 1)}
			>
				<ChevronLeft class="size-4" aria-hidden="true" />
			</Button>
			<Button
				title={m.eq_band_next()}
				size="icon-sm"
				variant="ghost"
				disabled={index >= count - 1}
				onclick={() => editorTarget.selectBand(index + 1)}
			>
				<ChevronRight class="size-4" aria-hidden="true" />
			</Button>
			<Menu>
				{#snippet trigger(props)}
					<Button
						{...props}
						title={m.eq_band_more({ band: index + 1 })}
						size="icon-sm"
						variant="ghost"
						activeOnOpen
					>
						<EllipsisVertical class="size-4" aria-hidden="true" />
					</Button>
				{/snippet}
				<MenuItem disabled={isFlat} onSelect={() => flat && eqStore.update(index, flat)}>
					{#snippet icon()}<RotateCcw class="size-4" aria-hidden="true" />{/snippet}
					{m.eq_band_reset({ band: index + 1 })}
				</MenuItem>
				{#if removable}
					<MenuItem destructive onSelect={() => eqStore.remove(index)}>
						{#snippet icon()}<Trash2 class="size-4" aria-hidden="true" />{/snippet}
						{m.eq_band_remove({ band: index + 1 })}
					</MenuItem>
				{/if}
			</Menu>
		</div>

		{#if types.length > 1 && !asSelect}
			<ChipGroup
				value={filter.type}
				options={typeOptions}
				label={m.device_peq_field_type()}
				invalid={violation?.type}
				onValueChange={(type: FilterType) => set({ type })}
			/>
		{/if}
		{#if violation?.type}
			<p class="text-xs text-error">{m.eq_type_violation()}</p>
		{/if}
		{#if pastCap}
			<p class="text-xs text-warning">
				{m.eq_band_past_cap({ max: eqConstraintStore.maxBands })}
			</p>
		{/if}

		{#if layout === 'phone'}
			<FieldModes {fields} label={m.eq_band_editor()} />
		{:else}
			<div class="flex flex-wrap items-start gap-x-4 gap-y-3">
				{#each fields as spec (spec.field)}
					<BandField {spec} />
				{/each}
			</div>
		{/if}
	</fieldset>
{/if}
