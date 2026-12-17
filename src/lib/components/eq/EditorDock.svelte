<!--
	The docked editor: a card on the page (never a sheet over the graph) that holds whatever the
	graph, the band strip or the band table has picked: a band, or the preamp. With nothing picked
	it says so, in the place the editor will be.
-->
<script lang="ts">
	import * as m from '#lib/paraglide/messages.js';
	import { editorTarget } from '#lib/stores/editor-target.svelte.js';
	import { eqStore } from '#lib/stores/eq-store.svelte.js';
	import BandEditor from './BandEditor.svelte';
	import PreampEditor from './PreampEditor.svelte';

	let { layout = 'wide' }: { layout?: 'phone' | 'wide' } = $props();

	const target = $derived(editorTarget.current);
</script>

<section aria-label={m.eq_band_editor()} class="rounded-xl bg-base-100 p-4">
	{#if target === 'preamp'}
		<PreampEditor {layout} />
	{:else if target !== null && eqStore.filters[target]}
		<BandEditor index={target} {layout} />
	{:else}
		<p class="flex min-h-24 items-center justify-center text-center text-sm text-base-content/70">
			{eqStore.filters.length === 0 ? m.bands_empty() : m.eq_editor_empty()}
		</p>
	{/if}
</section>
