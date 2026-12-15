<!--
	The mark beside the status line: what the device bar's dot, the device card's and the desktop
	header's icon say at a glance. In sync is `success`; an auto-write waiting to fire is a `primary`
	ring that runs out with the delay; a read or write under way spins; not written yet, or no
	device, is a quiet dot; disconnected is `warning`, a failure `error`. The link's lines carry the
	link icon. `dot` keeps the settled states to a dot (beside a device's name), where the header
	draws a check or a triangle.
-->
<script lang="ts">
	import { Check, CircleAlert, Link2, LoaderCircle, TriangleAlert } from '@lucide/svelte';
	import type { BarStatus } from '#lib/link/link-status.js';
	import { settingsStore } from '#lib/stores/settings-store.svelte.js';

	let {
		status,
		dot = false,
		class: className = 'size-5'
	}: {
		status: BarStatus | null;
		dot?: boolean;
		/** The mark's box: `size-5` in the device bar, `size-4` inline. */
		class?: string;
	} = $props();

	/** The ring's run, from now to the due time, restarted for each new edit. */
	const ringMs = $derived(
		status?.dueAt ? Math.max(0, status.dueAt - Date.now()) : settingsStore.autoPushDelayMs
	);

	const DOT = {
		muted: 'bg-base-content/40',
		success: 'bg-success',
		warning: 'bg-warning',
		error: 'bg-error',
		busy: 'bg-primary',
		pending: 'bg-primary'
	} as const;
</script>

<span class="flex shrink-0 items-center justify-center {className}" aria-hidden="true">
	{#if status?.link}
		<Link2
			class="size-full {status.tone === 'muted'
				? 'text-base-content/40'
				: status.tone === 'warning'
					? 'text-warning'
					: 'animate-pulse text-primary'}"
		/>
	{:else if status?.tone === 'busy'}
		<LoaderCircle class="size-full animate-spin text-primary" />
	{:else if status?.tone === 'pending'}
		{#key status.dueAt}
			<svg viewBox="0 0 20 20" class="size-full -rotate-90">
				<circle cx="10" cy="10" r="8" class="fill-none stroke-base-content/15" stroke-width="2.5" />
				<circle
					cx="10"
					cy="10"
					r="8"
					pathLength="100"
					stroke-dasharray="100"
					class="sync-ring fill-none stroke-primary"
					stroke-width="2.5"
					style:animation-duration="{ringMs}ms"
				/>
			</svg>
		{/key}
	{:else if dot || !status || status.tone === 'muted'}
		<span class="size-2.5 rounded-full {DOT[status?.tone ?? 'muted']}"></span>
	{:else if status.tone === 'success'}
		<Check class="size-full text-success" />
	{:else if status.tone === 'error'}
		<CircleAlert class="size-full text-error" />
	{:else}
		<TriangleAlert class="size-full text-warning" />
	{/if}
</span>

<style>
	/* The ring drains from full to empty over the auto-write delay. */
	.sync-ring {
		animation-name: drain;
		animation-timing-function: linear;
		animation-fill-mode: forwards;
	}

	@keyframes drain {
		from {
			stroke-dashoffset: 0;
		}
		to {
			stroke-dashoffset: 100;
		}
	}
</style>
