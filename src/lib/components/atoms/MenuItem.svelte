<!--
	One action in a `Menu`: an optional icon, the label, and an optional line of supporting text.
	48 px on touch, 40 px with a mouse. `destructive` colours it as the error tone (Delete). With
	`href` it is a link out of the app, opened in a new tab (the system browser on Android): a real
	`<a>`, so it opens as every other link in the app does.
-->
<script lang="ts">
	import { DropdownMenu } from 'bits-ui';
	import type { Snippet } from 'svelte';

	let {
		onSelect,
		href,
		disabled = false,
		destructive = false,
		description,
		icon,
		children
	}: {
		onSelect?: () => void;
		/** An address outside the app: the item is a link to it. */
		href?: string;
		disabled?: boolean;
		destructive?: boolean;
		description?: string;
		icon?: Snippet;
		children: Snippet;
	} = $props();
</script>

{#snippet content()}
	{@render icon?.()}
	{#if description}
		<span class="flex flex-col">
			{@render children()}
			<span class="text-xs text-base-content/70">{description}</span>
		</span>
	{:else}
		{@render children()}
	{/if}
{/snippet}

<DropdownMenu.Item
	{disabled}
	onSelect={() => onSelect?.()}
	class="flex min-h-10 cursor-pointer items-center gap-3 rounded-md px-3 py-1.5 text-sm outline-none select-none data-disabled:cursor-not-allowed data-disabled:opacity-50 data-highlighted:bg-base-content/10 touch:min-h-12 touch:text-base
		{destructive ? 'text-error' : ''}"
>
	{#snippet child({ props })}
		{#if href}
			<!-- External: `resolve()` is for app routes. -->
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a {...props} {href} target="_blank" rel="noopener noreferrer">{@render content()}</a>
		{:else}
			<div {...props}>{@render content()}</div>
		{/if}
	{/snippet}
</DropdownMenu.Item>
