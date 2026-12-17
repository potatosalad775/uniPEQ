<!--
	Switches between panels that share one place (the sidebar's "EQ profiles | Device settings"), on
	bits-ui's Tabs: arrow keys move between the tabs, and each panel is a `tabpanel` labelled by its
	tab. Tabs change what is shown; a choice that writes a value is a SegmentedControl. Two to four
	tabs with short labels: equal widths, no icons, no scrolling strip. Not app navigation.
-->
<script lang="ts" generics="T extends string">
	import { Tabs } from 'bits-ui';
	import type { Snippet } from 'svelte';

	let {
		value = $bindable(),
		items,
		label,
		panel,
		class: className = '',
		listClass = '',
		panelClass = ''
	}: {
		/** The open panel. */
		value: T;
		items: readonly { value: T; label: string; disabled?: boolean }[];
		/** The tablist's accessible name. */
		label: string;
		/** A panel's content, given its tab's value. Only the open one is rendered. */
		panel: Snippet<[T]>;
		class?: string;
		/** On the strip's wrapper: the hairlines around it. */
		listClass?: string;
		/** On each panel: its padding, and its scrolling where it scrolls. */
		panelClass?: string;
	} = $props();
</script>

<Tabs.Root bind:value={() => value, (next) => (value = next as T)} class={className}>
	<div class="shrink-0 p-1.5 {listClass}">
		<Tabs.List aria-label={label} class="flex gap-1">
			{#each items as item (item.value)}
				<Tabs.Trigger
					value={item.value}
					disabled={item.disabled}
					class="h-8 min-w-0 flex-1 cursor-pointer truncate rounded-md px-2 text-xs font-medium text-base-content/70 hover:bg-base-content/5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 data-[state=active]:bg-primary/12 data-[state=active]:text-primary touch:h-10 touch:text-sm"
				>
					{item.label}
				</Tabs.Trigger>
			{/each}
		</Tabs.List>
	</div>
	{#each items as item (item.value)}
		<Tabs.Content value={item.value} class="outline-none {panelClass}">
			{@render panel(item.value)}
		</Tabs.Content>
	{/each}
</Tabs.Root>
