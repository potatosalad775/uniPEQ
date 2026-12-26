<!--
	The docked editor's numbers on a phone: a tab for each field (Gain, Frequency, Q) that shows its
	own value, over one `ValueWheel`. The picked tab is the readout, larger than the others, and
	decides which number the wheel turns, so the choice sits above the wheel where it can't scroll
	out of view and all three numbers stay on screen. Tapping the picked tab again opens it as a
	number box, to type an exact value. A field the filter type doesn't use keeps its tab, off. A
	value the device won't take turns its tab `error`, with what the device takes said beneath.
-->
<script lang="ts">
	import { domainBounds } from '@potatosalad775/eqcaps-core';
	import ValueWheel from '#lib/components/atoms/ValueWheel.svelte';
	import { domainHint } from '#lib/eq/eq-domain-hint.js';
	import { applyWheel, tickLabel, valueText, type FieldSpec } from '#lib/eq/field-spec.js';
	import { EDIT_STEP, nudge, shownField, type BandField } from '#lib/eq/nudge.js';
	import { wheelScale } from '#lib/eq/wheel-scale.js';
	import * as m from '#lib/paraglide/messages.js';
	import { eqConstraintStore } from '#lib/stores/eq-constraint-store.svelte.js';

	let {
		fields,
		label
	}: {
		fields: FieldSpec[];
		/** Accessible name for the tabs. */
		label: string;
	} = $props();

	const id = $props.id();
	/** The tab picked; the editor stays on it from band to band. */
	let mode = $state<BandField>('gain');
	/** The field in use: the picked mode's, or the first the filter type uses. */
	const spec = $derived(
		fields.find((f) => f.field === mode && !f.unused) ?? fields.find((f) => !f.unused) ?? fields[0]
	);
	const scale = $derived(wheelScale(spec.domain, spec.field));
	const bounds = $derived(domainBounds(spec.domain));
	const shown = $derived(String(shownField(spec.field, spec.value)));
	const hint = $derived(domainHint(spec.domain, spec.unit, EDIT_STEP[spec.field]));
	const fixed = $derived(!!spec.locked || !scale);

	/** The picked tab is open as a number box. */
	let editing = $state(false);

	function commit(input: HTMLInputElement) {
		const parsed = parseFloat(input.value);
		if (Number.isFinite(parsed) && String(parsed) !== shown) spec.onChange(parsed, true);
	}

	/** Escape leaves the box as it was; Enter takes what was typed. */
	function onkeydown(e: KeyboardEvent & { currentTarget: HTMLInputElement }) {
		if (e.key === 'Escape') e.currentTarget.value = shown;
		if (e.key === 'Escape' || e.key === 'Enter') e.currentTarget.blur();
	}

	const tab =
		'flex h-(--field-tab-height) min-w-0 flex-col items-center justify-center rounded-xl px-1';
</script>

<div class="flex flex-col gap-2">
	<div role="radiogroup" aria-label={label} class="flex gap-1.5">
		{#each fields as f (f.field)}
			{const on = $derived(f === spec)}
			{#if on && editing}
				<div class="{tab} flex-[1.5] bg-base-200">
					<label for="{id}-box" class="max-w-full truncate text-xs text-base-content/70">
						{f.label}
					</label>
					<div class="flex max-w-full items-baseline justify-center gap-1">
						<input
							{@attach (input) => {
								input.focus();
								input.select();
							}}
							id="{id}-box"
							type="number"
							inputmode="decimal"
							value={shown}
							min={bounds.min}
							max={bounds.max}
							step="any"
							aria-invalid={f.violation}
							aria-describedby="{id}-hint"
							onblur={(e) => {
								commit(e.currentTarget);
								editing = false;
							}}
							{onkeydown}
							class="w-20 min-w-0 [appearance:textfield] rounded-md bg-transparent text-center text-2xl leading-8 font-semibold tabular-nums focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
						/>
						{#if f.unit}
							<span class="text-sm text-base-content/70">{f.unit}</span>
						{/if}
					</div>
				</div>
			{:else}
				<button
					type="button"
					role="radio"
					aria-checked={on}
					aria-describedby={on ? `${id}-hint` : undefined}
					disabled={f.unused || f.disabled}
					title={on ? (fixed ? m.eq_field_locked() : m.eq_field_type_value()) : undefined}
					class="{tab} cursor-pointer focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50
						{on
						? `flex-[1.5] ${f.violation ? 'bg-error text-error-content' : 'bg-primary text-primary-content'}`
						: 'flex-1 bg-base-200 hover:bg-base-content/10 active:bg-base-content/15'}"
					onclick={() => {
						if (!on) mode = f.field;
						else if (!fixed) editing = true;
					}}
				>
					<span class="max-w-full truncate text-xs {on ? '' : 'text-base-content/70'}">
						{f.label}
					</span>
					<span
						class="max-w-full truncate font-semibold tabular-nums
							{on ? 'text-2xl leading-8' : 'text-base'}
							{f.violation && !on ? 'text-error' : ''}"
					>
						{f.unused ? '—' : valueText(f)}
					</span>
				</button>
			{/if}
		{/each}
	</div>
	{#if !fixed}
		<p
			id="{id}-hint"
			class="text-center text-xs {spec.violation
				? 'text-error'
				: 'text-base-content/70'} {spec.violation || editing ? '' : 'sr-only'}"
		>
			{spec.violation
				? m.eq_field_violation({ allowed: hint })
				: m.eq_field_allowed({ allowed: hint })}
		</p>
	{/if}

	{#if scale && !spec.locked}
		{#key `${spec.target}-${spec.field}`}
			<!-- The editor's disabled fieldset doesn't reach the wheel, which is no form control. -->
			<ValueWheel
				value={spec.value}
				{...scale}
				label={spec.label}
				valueText={valueText(spec)}
				format={(v) => tickLabel(spec.field, v)}
				disabled={spec.disabled || !eqConstraintStore.editable}
				onChange={(value, change) => applyWheel(spec, value, change)}
				onStep={(dir, coarse) =>
					spec.onChange(
						nudge(spec.domain, spec.field, spec.value, dir, coarse),
						`key-${spec.field}`
					)}
			/>
		{/key}
	{:else}
		<p
			class="flex h-(--wheel-height) items-center justify-center rounded-xl bg-base-200 px-4 text-center text-sm text-base-content/70"
		>
			{m.eq_field_locked()}
		</p>
	{/if}
</div>
