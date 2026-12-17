<!--
	One of many, or of a few with long names, opened from a trigger that shows the current choice:
	a `SelectMenu` anchored to the trigger under a mouse, an `OptionList` in a `Sheet` under touch,
	where a menu's rows would be too narrow for a finger and for a name like "F-8 Minimum Phase Slow
	Roll-off Low Dispersion". Either way the names show whole. The trigger is the caller's (a
	`ListRow` with `buttonProps`, a select field): it gets the props to spread on its button.
-->
<script lang="ts" generics="T extends string">
	import type { Snippet } from 'svelte';
	import { coarse } from '#lib/platform/media.svelte.js';
	import OptionList from './OptionList.svelte';
	import SelectMenu from './SelectMenu.svelte';
	import Sheet from './Sheet.svelte';

	let {
		value,
		options,
		onValueChange,
		label,
		trigger
	}: {
		value: T;
		/** `description`: a second line under the name, in the touch list only. */
		options: readonly { value: T; label: string; description?: string }[];
		onValueChange: (value: T) => void;
		/** Accessible name for the choices, and the sheet's title. */
		label: string;
		/** The element that opens the choices, given the props to spread on it. */
		trigger: Snippet<[Record<string, unknown>]>;
	} = $props();

	let open = $state(false);

	function pick(next: T) {
		open = false;
		if (next !== value) onValueChange(next);
	}
</script>

{#if coarse.current}
	{@render trigger({
		'aria-haspopup': 'dialog',
		'aria-expanded': open,
		onclick: () => (open = true)
	})}
	<Sheet bind:open title={label}>
		<OptionList {value} {options} {label} onValueChange={pick} class="-mx-4" />
	</Sheet>
{:else}
	<SelectMenu {value} {options} {label} {onValueChange} {trigger} />
{/if}
