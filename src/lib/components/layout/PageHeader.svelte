<!--
	The header of a screen reached from the EQ (Settings, the phone's Device screen): Back to the
	EQ, the title, and the screen's own actions.
-->
<script lang="ts">
	import { ArrowLeft } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import Button from '#lib/components/atoms/Button.svelte';
	import * as m from '#lib/paraglide/messages.js';
	import BuildBadge from './BuildBadge.svelte';

	let { title, actions }: { title: string; actions?: Snippet } = $props();
</script>

<header class="flex min-h-14 shrink-0 items-center gap-2 pr-4 pl-2">
	<Button
		title={m.nav_back()}
		href={resolve('/')}
		data-sveltekit-replacestate
		size="icon-sm"
		variant="ghost"
	>
		<ArrowLeft class="size-5" aria-hidden="true" />
	</Button>
	<h1 class="min-w-0 flex-1 truncate text-lg font-semibold">{title}</h1>
	<BuildBadge />
	{@render actions?.()}
</header>
