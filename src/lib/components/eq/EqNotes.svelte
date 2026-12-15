<!--
	What stands between the list and the device, said where the bands are: Fit, once a device is
	known and the list has no bands yet, bands it won't take, or fewer than it has (nothing refits
	the list on its own: Fit is the user's call); a built-in preset, which holds what it holds, so
	the list is read-only there; and a boost on a device with no preamp to make room for it.
-->
<script lang="ts">
	import { TriangleAlert } from '@lucide/svelte';
	import Button from '#lib/components/atoms/Button.svelte';
	import { derivePreamp } from '#lib/eq/eq-preamp.js';
	import * as m from '#lib/paraglide/messages.js';
	import { devicePeqStore } from '#lib/stores/device-peq-store.svelte.js';
	import { eqConstraintStore } from '#lib/stores/eq-constraint-store.svelte.js';
	import { eqStore } from '#lib/stores/eq-store.svelte.js';

	let { class: className = '' }: { class?: string } = $props();

	function fit() {
		const next = eqConstraintStore.fitted;
		if (next) eqStore.replace(next);
	}

	/**
	 * The device is on a built-in preset, which holds what it holds (the DS3's hold 8 bands): the
	 * list is read-only there, and the note says why.
	 */
	const builtIn = $derived(
		!devicePeqStore.needsReconnect &&
			!!devicePeqStore.connection?.device.capabilities.canWrite &&
			!devicePeqStore.targetWritable
	);

	/**
	 * Why Fit is offered, once a device is known: no bands yet (start from its count, flat), bands
	 * it won't take, or fewer bands than it has. Never while the list is read-only.
	 */
	const fitNote = $derived.by(() => {
		const device = devicePeqStore.knownDevice?.name ?? '';
		if (!eqConstraintStore.editable || !eqConstraintStore.fitted) return null;
		if (eqStore.filters.length === 0) {
			return m.eq_empty_fixed({ device, count: eqConstraintStore.maxBands });
		}
		const { misfits, missing } = eqConstraintStore;
		if (misfits > 0) return m.eq_misfits({ count: misfits, device });
		if (missing > 0) return m.eq_short({ count: missing, device });
		return null;
	});

	/** What the bands need to stay clear of clipping (≤ 0), where no preamp reaches the device. */
	const needed = $derived(derivePreamp(eqStore.filters));
	const noPreamp = $derived(eqConstraintStore.preamp.kind === 'none' && needed < 0);
</script>

{#if fitNote || builtIn || noPreamp}
	<div class="flex flex-col gap-2 {className}">
		{#if fitNote}
			<div class="flex items-center gap-2 rounded-lg bg-warning/10 px-3 py-2">
				<p class="min-w-0 flex-1 text-xs touch:text-sm">{fitNote}</p>
				<Button title={m.eq_fit_title()} size="sm" variant="outline" class="shrink-0" onclick={fit}>
					{eqStore.filters.length === 0 ? m.eq_start_flat() : m.eq_fit()}
				</Button>
			</div>
		{/if}
		{#if builtIn}
			<p class="rounded-lg bg-base-content/5 px-3 py-2 text-xs touch:text-sm">
				{m.eq_builtin({ device: devicePeqStore.knownDevice?.name ?? '' })}
			</p>
		{/if}
		{#if noPreamp}
			<p
				class="flex items-start gap-2 rounded-lg bg-warning/10 px-3 py-2 text-xs touch:text-sm"
				role="status"
			>
				<TriangleAlert class="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden="true" />
				{m.eq_preamp_none_boost({ boost: -needed })}
			</p>
		{/if}
	</div>
{/if}
