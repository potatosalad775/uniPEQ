<script lang="ts">
	import { untrack } from 'svelte';
	import DeviceBar from '#lib/components/device/DeviceBar.svelte';
	import ReviewDialog from '#lib/components/device/ReviewDialog.svelte';
	import BandStrip from '#lib/components/eq/BandStrip.svelte';
	import BandTable from '#lib/components/eq/BandTable.svelte';
	import ChannelControl from '#lib/components/eq/ChannelControl.svelte';
	import EditorDock from '#lib/components/eq/EditorDock.svelte';
	import EqControl from '#lib/components/eq/EqControl.svelte';
	import EqEmptyState from '#lib/components/eq/EqEmptyState.svelte';
	import EqGraph from '#lib/components/eq/EqGraph.svelte';
	import EqHeader from '#lib/components/eq/EqHeader.svelte';
	import EqNotes from '#lib/components/eq/EqNotes.svelte';
	import EqSettings from '#lib/components/eq/EqSettings.svelte';
	import PageBody from '#lib/components/layout/PageBody.svelte';
	import { mockNoChannels, mockShort, mockVariant } from '#lib/mock.js';
	import { wide } from '#lib/platform/media.svelte.js';
	import { canConnectUsb, devicePeqService } from '#lib/services/device-peq-service.svelte.js';
	import { devicePeqStore } from '#lib/stores/device-peq-store.svelte.js';
	import { editorTarget } from '#lib/stores/editor-target.svelte.js';
	import { eqConstraintStore } from '#lib/stores/eq-constraint-store.svelte.js';
	import { eqStore } from '#lib/stores/eq-store.svelte.js';

	const hasDevice = $derived(eqConstraintStore.hasDevice);
	/** The device has several EQs, or one per channel: the rows that say which the bands are. */
	const scoped = $derived(
		!mockNoChannels &&
			(devicePeqStore.eqs.length > 1 || devicePeqStore.perChannel || !eqStore.linked)
	);
	const hasEqSettings = $derived(devicePeqStore.eqControls.length > 0);

	// Each EQ that opens (a connect, another preset) starts with its first band in the editor: the
	// editor is docked, so it should never open on nothing while there is a band to show.
	$effect(() => {
		void eqStore.epoch;
		if (!hasDevice) return;
		untrack(() => {
			if (editorTarget.current === null && eqStore.filters.length > 0) editorTarget.selectBand(0);
		});
	});

	/** The empty state's Connect (phone): straight to the device where there is one way to. */
	function connect() {
		if (canConnectUsb && !devicePeqStore.isConnecting) void devicePeqService.connect('hid');
	}
</script>

<!--
	The EQ, the app's one working screen.
	Phone, top to bottom: the header (the profile switcher, undo, redo, ⋮), the graph edge to edge,
	the band strip, the band editor docked on the page, and the device bar. Only the header, the
	graph and the device bar hold still; the rest scrolls.
	Wide: the header (the profile's name, the status line, undo, redo, ⋮), then the graph over the
	docked editor beside the band table. The two columns wrap on their own minimum widths, not on a
	breakpoint: a narrow window drops the table under the editor, a large one stretches both, and
	nothing caps the width.
	A device with several EQs, or one per channel, says which the bands are in rows above them; that
	EQ's own settings follow it.
	Before any device there is nothing to edit, so all of it gives way to a prompt to connect one.
-->
<div class="flex h-full min-h-0 flex-col">
	<EqHeader />
	{#if !hasDevice}
		<div
			class="min-h-0 flex-1 overflow-y-auto overscroll-y-contain wide:mx-4 wide:mb-4 wide:rounded-xl wide:bg-base-100"
		>
			<EqEmptyState onConnect={wide.current || !canConnectUsb ? undefined : connect} />
		</div>
	{:else if wide.current}
		<div
			class="flex min-h-0 flex-1 flex-wrap content-start gap-4 overflow-y-auto overscroll-y-contain px-4 pb-4"
		>
			<div class="flex min-h-full min-w-0 grow-2 basis-(--editor-column-min) flex-col gap-4">
				<div class="min-h-56 flex-1 overflow-hidden rounded-xl">
					<EqGraph />
				</div>
				<EqNotes />
				<EditorDock layout="wide" />
			</div>
			<div class="flex h-full min-w-0 grow basis-(--band-column-min) flex-col gap-4">
				{#if scoped || hasEqSettings}
					<div class="shrink-0 divide-y divide-base-content/10 rounded-xl bg-base-100">
						<EqControl />
						<EqSettings />
						<ChannelControl />
					</div>
				{:else}
					<EqControl />
				{/if}
				<BandTable class="flex-1" />
			</div>
		</div>
	{:else if mockVariant !== 'base'}
		<div class="{mockShort ? 'min-h-[6.5rem]' : 'min-h-[7.5rem]'} flex-[1_1_0] border-b border-base-content/10" style:--graph-min="0px">
			<EqGraph />
		</div>
		<div class="{mockShort ? 'mock-short' : ''} flex min-h-0 shrink flex-col gap-2.5 overflow-y-auto overscroll-y-contain px-4 py-2.5">
			<EqNotes />
			{#if scoped}
				<div class="divide-y divide-base-content/10 rounded-xl bg-base-100">
					<EqControl />
					<ChannelControl />
				</div>
			{:else}
				<EqControl />
			{/if}
			<BandStrip />
			<EditorDock layout="phone" />
			{#if hasEqSettings}
				<div class="divide-y divide-base-content/10 rounded-xl bg-base-100">
					<EqSettings />
				</div>
			{/if}
		</div>
	{:else}
		<div class="h-[30dvh] min-h-44 shrink-0 border-b border-base-content/10">
			<EqGraph />
		</div>
		<PageBody class="flex flex-col gap-3 py-3">
			<EqNotes />
			{#if scoped}
				<div class="divide-y divide-base-content/10 rounded-xl bg-base-100">
					<EqControl />
					<ChannelControl />
				</div>
			{:else}
				<EqControl />
			{/if}
			<BandStrip />
			<EditorDock layout="phone" />
			{#if hasEqSettings}
				<div class="divide-y divide-base-content/10 rounded-xl bg-base-100">
					<EqSettings />
				</div>
			{/if}
		</PageBody>
	{/if}
	{#if !wide.current}
		<DeviceBar />
	{/if}
</div>

<ReviewDialog />

<style>
	.mock-short {
		gap: 0.5rem;
		padding-block: 0.5rem;
		--tape-height: 3rem;
	}
	.mock-short :global(.min-h-12) {
		min-height: 2.5rem;
		padding-block: 0.125rem;
	}
	.mock-short :global(section.p-4) {
		padding: 0.625rem 0.75rem;
	}
	.mock-short :global(.h-14) {
		height: 3rem;
	}
	.mock-short :global(.h-16) {
		height: 3.5rem;
	}
</style>
