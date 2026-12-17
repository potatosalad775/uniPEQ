<!--
	One of the docked editor's numbers on desktop (a band's frequency, gain or Q, the preamp): a
	label, a number box with its unit, and a tape `ValueWheel` under it, all bounded by the slot's
	domain. A locked domain shows a read-only value, a value list turns along its values, Escape
	reverts what arrow keys already committed, and the hint says what the device takes (while the
	number is being typed, or the value is one the device won't take). Arrow keys step musically
	(`nudge`), as on the graph, in the number box and on the tape alike. Values show at edit
	precision (`shownField`), not as the device grid's 0.98046875. A field the filter type doesn't
	use stays in its place, off, so the row doesn't jump.
-->
<script lang="ts">
	import { domainBounds } from '@potatosalad775/eqcaps-core';
	import ValueWheel from '#lib/components/atoms/ValueWheel.svelte';
	import { domainHint } from '#lib/eq/eq-domain-hint.js';
	import { applyWheel, tickLabel, valueText, type FieldSpec } from '#lib/eq/field-spec.js';
	import { EDIT_STEP, nudge, shownField } from '#lib/eq/nudge.js';
	import { wheelScale } from '#lib/eq/wheel-scale.js';
	import * as m from '#lib/paraglide/messages.js';
	import { eqConstraintStore } from '#lib/stores/eq-constraint-store.svelte.js';

	let { spec, class: className = '' }: { spec: FieldSpec; class?: string } = $props();

	const id = $props.id();
	const { field } = $derived(spec);
	const bounds = $derived(domainBounds(spec.domain));
	const hint = $derived(domainHint(spec.domain, spec.unit, EDIT_STEP[field]));
	const shown = $derived(String(shownField(field, spec.value)));
	const scale = $derived(wheelScale(spec.domain, field));
	/** The editor's disabled fieldset doesn't reach the tape, which is no form control. */
	const off = $derived(!!spec.unused || !!spec.disabled || !eqConstraintStore.editable);

	let focusValue: number | null = null;
	let editing = $state(false);

	function commit(input: HTMLInputElement) {
		const parsed = parseFloat(input.value);
		if (Number.isFinite(parsed)) spec.onChange(parsed, true);
		// Show what landed (the store projects it onto the domain), or put back what was there.
		queueMicrotask(() => (input.value = shown));
	}

	function onkeydown(e: KeyboardEvent & { currentTarget: HTMLInputElement }) {
		const input = e.currentTarget;
		if (e.key === 'Enter') {
			input.blur();
		} else if (e.key === 'Escape') {
			if (focusValue !== null && focusValue !== spec.value) spec.onChange(focusValue, true);
			input.value = String(shownField(field, focusValue ?? spec.value));
			input.blur();
		} else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
			e.preventDefault();
			const dir = e.key === 'ArrowUp' ? 1 : -1;
			const next = nudge(spec.domain, field, spec.value, dir, e.shiftKey);
			spec.onChange(next, `key-${field}`);
			input.value = String(shownField(field, next));
		}
	}
</script>

<div class="flex min-w-44 flex-1 flex-col gap-1.5 {className}">
	<div class="flex min-h-8 items-center gap-2">
		<label for="{id}-num" class="min-w-0 flex-1 truncate text-sm text-base-content/70">
			{spec.label}
		</label>
		{#if spec.unused}
			<span id="{id}-num" class="px-2 text-sm text-base-content/70">—</span>
		{:else if spec.locked || !scale}
			<span
				id="{id}-num"
				class="rounded bg-base-300 px-2 py-1 text-sm text-base-content/80 tabular-nums"
				title={m.eq_field_locked()}
			>
				{shown}{spec.unit ? ` ${spec.unit}` : ''}
			</span>
		{:else}
			<input
				id="{id}-num"
				type="number"
				inputmode="decimal"
				value={shown}
				min={bounds.min}
				max={bounds.max}
				step="any"
				disabled={spec.disabled}
				aria-invalid={spec.violation}
				aria-describedby="{id}-hint"
				onfocus={() => {
					focusValue = spec.value;
					editing = true;
				}}
				onblur={() => {
					focusValue = null;
					editing = false;
				}}
				onchange={(e) => commit(e.currentTarget)}
				{onkeydown}
				class="w-20 [appearance:textfield] rounded-md border bg-transparent px-2 py-1 text-right text-sm tabular-nums focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:opacity-50 touch:h-10 touch:text-base [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none
					{spec.violation ? 'border-error text-error' : 'border-base-content/20'}"
			/>
			{#if spec.unit}
				<span class="w-5 text-xs text-base-content/70">{spec.unit}</span>
			{/if}
		{/if}
	</div>
	{#if scale && !spec.locked}
		{#key spec.target}
			<ValueWheel
				size="tape"
				value={spec.value}
				{...scale}
				label={spec.label}
				valueText={valueText(spec)}
				format={(v) => tickLabel(field, v)}
				disabled={off}
				onChange={(value, change) => applyWheel(spec, scale, value, change)}
				onStep={(dir, coarse) =>
					spec.onChange(nudge(spec.domain, field, spec.value, dir, coarse), `key-${field}`)}
			/>
		{/key}
	{/if}
	{#if !spec.unused && !spec.locked}
		<p
			id="{id}-hint"
			class="text-xs {spec.violation ? 'text-error' : 'text-base-content/70'} {spec.violation ||
			editing
				? ''
				: 'sr-only'}"
		>
			{spec.violation
				? m.eq_field_violation({ allowed: hint })
				: m.eq_field_allowed({ allowed: hint })}
		</p>
	{/if}
</div>
