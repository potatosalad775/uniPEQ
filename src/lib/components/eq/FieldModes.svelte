<!--
	The docked editor's numbers on a phone: one readout and one `ValueWheel`, and a mode button for
	each field (Gain, Frequency, Q) that shows its own value, so all three numbers stay on screen and
	the selected mode decides which one the wheel and the readout edit. The readout is a number box:
	tap it to type an exact value. A field the filter type doesn't use keeps its button, off. A value
	the device won't take turns the readout `error`, with what it takes said beneath.
-->
<script lang="ts">
	import { domainBounds } from '@potatosalad775/eqcaps-core';
	import ValueWheel from '#lib/components/atoms/ValueWheel.svelte';
	import { domainHint } from '#lib/eq/eq-domain-hint.js';
	import { applyWheel, tickLabel, valueText, type FieldSpec } from '#lib/eq/field-spec.js';
	import { EDIT_STEP, nudge, shownField, type BandField } from '#lib/eq/nudge.js';
	import { wheelScale } from '#lib/eq/wheel-scale.js';
	import { mockVariant } from '#lib/mock.js';
	import * as m from '#lib/paraglide/messages.js';

	let {
		fields,
		label
	}: {
		fields: FieldSpec[];
		/** Accessible name for the mode buttons. */
		label: string;
	} = $props();

	const id = $props.id();
	/** The mode picked; the editor stays on it from band to band. */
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

	let editing = $state(false);

	function commit(input: HTMLInputElement) {
		const parsed = parseFloat(input.value);
		if (Number.isFinite(parsed)) spec.onChange(parsed, true);
		queueMicrotask(() => (input.value = shown));
	}
</script>

{#if mockVariant === 'a'}
<div class="flex flex-col gap-2" style:--wheel-height="clamp(5.5rem, calc(30dvh - 7rem), 8.25rem)">
	<div role="radiogroup" aria-label={label} class="flex gap-1.5">
		{#each fields as f (f.field)}
			{@const on = f === spec}
			<button
				type="button"
				role="radio"
				aria-checked={on}
				disabled={f.unused}
				class="flex h-16 min-w-0 cursor-pointer flex-col items-center justify-center rounded-xl px-1 disabled:opacity-50
					{on ? 'flex-[1.5] bg-primary text-primary-content' : 'flex-1 bg-base-200'}"
				onclick={() => (mode = f.field)}
			>
				<span class="max-w-full truncate text-xs {on ? '' : 'text-base-content/70'}">{f.label}</span>
				<span class="max-w-full truncate font-semibold tabular-nums {on ? 'text-2xl leading-8' : 'text-base leading-8'}">
					{f.unused ? '—' : valueText(f)}
				</span>
			</button>
		{/each}
	</div>
	{#if scale && !spec.locked}
		<ValueWheel
			value={spec.value}
			{...scale}
			label={spec.label}
			valueText={valueText(spec)}
			format={(v) => tickLabel(spec.field, v)}
			disabled={spec.disabled}
			onChange={(value, change) => applyWheel(spec, scale, value, change)}
			onStep={(dir, coarse) =>
				spec.onChange(nudge(spec.domain, spec.field, spec.value, dir, coarse), `key-${spec.field}`)}
		/>
	{:else}
		<p
			class="flex h-(--wheel-height) items-center justify-center rounded-xl bg-base-200 px-4 text-center text-sm text-base-content/70"
		>
			{m.eq_field_locked()}
		</p>
	{/if}

</div>
{:else if mockVariant === 'b'}
<div class="flex flex-col gap-2.5" style:--wheel-height="clamp(5.5rem, calc(30dvh - 7rem), 8.25rem)">
	<div class="flex flex-col items-center">
		<div class="flex items-baseline justify-center gap-1.5">
			{#if fixed}
				<span class="text-4xl leading-11 font-semibold tabular-nums" title={m.eq_field_locked()}>
					{shown}
				</span>
			{:else}
				<input
					type="number"
					inputmode="decimal"
					value={shown}
					min={bounds.min}
					max={bounds.max}
					step="any"
					disabled={spec.disabled}
					aria-label={spec.label}
					aria-invalid={spec.violation}
					aria-describedby="{id}-hint"
					onfocus={() => (editing = true)}
					onblur={() => (editing = false)}
					onchange={(e) => commit(e.currentTarget)}
					onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
					class="w-40 [appearance:textfield] rounded-md bg-transparent text-right text-4xl leading-11 font-semibold tabular-nums focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none supports-[field-sizing:content]:field-sizing-content supports-[field-sizing:content]:w-auto supports-[field-sizing:content]:min-w-12 supports-[field-sizing:content]:px-1 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none
						{spec.violation ? 'text-error' : ''}"
				/>
			{/if}
			{#if spec.unit}
				<span class="text-base text-base-content/70">{spec.unit}</span>
			{/if}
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
	</div>

	{#if scale && !spec.locked}
		<ValueWheel
			value={spec.value}
			{...scale}
			label={spec.label}
			valueText={valueText(spec)}
			format={(v) => tickLabel(spec.field, v)}
			disabled={spec.disabled}
			onChange={(value, change) => applyWheel(spec, scale, value, change)}
			onStep={(dir, coarse) =>
				spec.onChange(nudge(spec.domain, spec.field, spec.value, dir, coarse), `key-${spec.field}`)}
		/>
	{:else}
		<p
			class="flex h-(--wheel-height) items-center justify-center rounded-xl bg-base-200 px-4 text-center text-sm text-base-content/70"
		>
			{m.eq_field_locked()}
		</p>
	{/if}

	<div role="radiogroup" aria-label={label} class="flex gap-2">
		{#each fields as f (f.field)}
			{@const on = f === spec}
			<button
				type="button"
				role="radio"
				aria-checked={on}
				disabled={f.unused}
				class="flex h-14 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center rounded-xl px-1 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50
					{on
					? 'bg-primary text-primary-content'
					: 'bg-base-200 hover:bg-base-content/10 active:bg-base-content/15'}"
				onclick={() => (mode = f.field)}
			>
				<span class="max-w-full truncate text-xs {on ? '' : 'text-base-content/70'}">
					{f.label}
				</span>
				<span class="max-w-full truncate text-sm font-semibold tabular-nums">
					{f.unused ? '—' : valueText(f)}
				</span>
			</button>
		{/each}
	</div>
</div>
{:else if mockVariant === 'c'}
<div class="flex flex-col gap-2">
	{#each fields as f (f.field)}
		{@const sc = wheelScale(f.domain, f.field)}
		<div class="flex items-center gap-3 {f.unused ? 'opacity-50' : ''}">
			<div class="flex w-20 shrink-0 flex-col">
				<span class="text-xs text-base-content/70">{f.label}</span>
				<span class="truncate text-lg leading-6 font-semibold tabular-nums">
					{f.unused ? '—' : valueText(f)}
				</span>
			</div>
			{#if sc && !f.locked}
				<ValueWheel
					size="tape"
					value={f.value}
					{...sc}
					label={f.label}
					valueText={valueText(f)}
					format={(v) => tickLabel(f.field, v)}
					disabled={f.disabled || f.unused}
					onChange={(value, change) => applyWheel(f, sc, value, change)}
					class="min-w-0 flex-1"
				/>
			{:else}
				<p class="flex h-(--tape-height) flex-1 items-center justify-center rounded-xl bg-base-200 text-sm text-base-content/70">{m.eq_field_locked()}</p>
			{/if}
		</div>
	{/each}
</div>
{:else}
<div class="flex flex-col gap-3">
	<div class="flex flex-col items-center">
		<div class="flex items-baseline justify-center gap-1.5">
			{#if fixed}
				<span class="text-4xl leading-11 font-semibold tabular-nums" title={m.eq_field_locked()}>
					{shown}
				</span>
			{:else}
				<input
					type="number"
					inputmode="decimal"
					value={shown}
					min={bounds.min}
					max={bounds.max}
					step="any"
					disabled={spec.disabled}
					aria-label={spec.label}
					aria-invalid={spec.violation}
					aria-describedby="{id}-hint"
					onfocus={() => (editing = true)}
					onblur={() => (editing = false)}
					onchange={(e) => commit(e.currentTarget)}
					onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
					class="w-40 [appearance:textfield] rounded-md bg-transparent text-right text-4xl leading-11 font-semibold tabular-nums focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none supports-[field-sizing:content]:field-sizing-content supports-[field-sizing:content]:w-auto supports-[field-sizing:content]:min-w-12 supports-[field-sizing:content]:px-1 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none
						{spec.violation ? 'text-error' : ''}"
				/>
			{/if}
			{#if spec.unit}
				<span class="text-base text-base-content/70">{spec.unit}</span>
			{/if}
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
	</div>

	{#if scale && !spec.locked}
		<ValueWheel
			value={spec.value}
			{...scale}
			label={spec.label}
			valueText={valueText(spec)}
			format={(v) => tickLabel(spec.field, v)}
			disabled={spec.disabled}
			onChange={(value, change) => applyWheel(spec, scale, value, change)}
			onStep={(dir, coarse) =>
				spec.onChange(nudge(spec.domain, spec.field, spec.value, dir, coarse), `key-${spec.field}`)}
		/>
	{:else}
		<p
			class="flex h-(--wheel-height) items-center justify-center rounded-xl bg-base-200 px-4 text-center text-sm text-base-content/70"
		>
			{m.eq_field_locked()}
		</p>
	{/if}

	<div role="radiogroup" aria-label={label} class="flex gap-2">
		{#each fields as f (f.field)}
			{@const on = f === spec}
			<button
				type="button"
				role="radio"
				aria-checked={on}
				disabled={f.unused}
				class="flex h-14 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center rounded-xl px-1 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50
					{on
					? 'bg-primary text-primary-content'
					: 'bg-base-200 hover:bg-base-content/10 active:bg-base-content/15'}"
				onclick={() => (mode = f.field)}
			>
				<span class="max-w-full truncate text-xs {on ? '' : 'text-base-content/70'}">
					{f.label}
				</span>
				<span class="max-w-full truncate text-sm font-semibold tabular-nums">
					{f.unused ? '—' : valueText(f)}
				</span>
			</button>
		{/each}
	</div>
</div>
{/if}
