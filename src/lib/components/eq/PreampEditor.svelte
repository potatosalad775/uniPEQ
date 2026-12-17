<!--
	The preamp in the docked editor, in the band editor's shape with the gain alone: picked from the
	band strip's "Pre" chip on a phone, the band table's first row on desktop. Auto (follow the
	bands: −largest boost) is a switch in the head; while it is on the level is shown, held. The
	guessed-range note and the clipping warning sit under it. Only for a `slider` preamp control
	(eqcaps SPEC §9, `preampControl`): a device that sets its own headroom has no preamp to pick.
-->
<script lang="ts">
	import { TriangleAlert } from '@lucide/svelte';
	import { project } from '@potatosalad775/eqcaps-core';
	import Switch from '#lib/components/atoms/Switch.svelte';
	import { derivePreamp } from '#lib/eq/eq-preamp.js';
	import type { FieldSpec } from '#lib/eq/field-spec.js';
	import * as m from '#lib/paraglide/messages.js';
	import { eqConstraintStore } from '#lib/stores/eq-constraint-store.svelte.js';
	import { eqStore } from '#lib/stores/eq-store.svelte.js';
	import BandField from './BandField.svelte';
	import FieldModes from './FieldModes.svelte';

	let { layout = 'wide' }: { layout?: 'phone' | 'wide' } = $props();

	const control = $derived(eqConstraintStore.preamp);
	const needed = $derived(derivePreamp(eqStore.filters));
	const clips = $derived(control.kind === 'slider' && eqStore.preamp > needed + 0.05);
	const shown = $derived(Math.round(eqConstraintStore.preampValue * 10) / 10 || 0);
	const id = $props.id();

	function set(value: number, history: boolean | string) {
		if (control.kind !== 'slider') return;
		const db = project(Math.round(value * 10) / 10, control.domain, 'preamp');
		// Its own coalesce keys, so a held preamp key never joins a band's gain step.
		eqStore.setPreamp(db, typeof history === 'string' ? `preamp-${history}` : history);
	}

	const fields = $derived.by((): FieldSpec[] => {
		if (control.kind !== 'slider') return [];
		return [
			{
				field: 'gain',
				label: m.eq_preamp(),
				unit: 'dB',
				value: shown,
				domain: control.domain,
				disabled: eqStore.autoPreamp,
				onChange: set
			}
		];
	});
</script>

{#if control.kind === 'slider'}
	<fieldset
		disabled={!eqConstraintStore.editable}
		class="flex min-w-0 flex-col gap-3 disabled:opacity-60"
		aria-label={m.eq_preamp()}
	>
		<div class="flex min-h-10 items-center gap-3">
			<h3 class="min-w-0 flex-1 truncate text-base font-semibold">{m.eq_preamp()}</h3>
			<label
				for="{id}-auto"
				class="cursor-pointer text-sm text-base-content/70"
				title={m.eq_preamp_auto_hint()}
			>
				{m.eq_preamp_auto()}
			</label>
			<Switch
				id="{id}-auto"
				size="sm"
				checked={eqStore.autoPreamp}
				onCheckedChange={(on) => eqStore.setAutoPreamp(on)}
			/>
		</div>

		{#if layout === 'phone'}
			<FieldModes {fields} label={m.eq_preamp()} />
		{:else}
			<div class="flex flex-wrap items-start gap-x-4 gap-y-3">
				<BandField spec={fields[0]} class="max-w-96" />
			</div>
		{/if}

		{#if eqStore.autoPreamp}
			<p class="text-xs text-base-content/70">{m.eq_preamp_auto_hint()}</p>
		{/if}
		{#if control.unknown}
			<p class="text-xs text-base-content/70">{m.eq_preamp_unknown()}</p>
		{/if}
		{#if clips}
			<p class="flex items-start gap-1.5 text-xs text-warning" role="status">
				<TriangleAlert class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
				{m.eq_preamp_clips({ needed })}
			</p>
		{/if}
	</fieldset>
{/if}
