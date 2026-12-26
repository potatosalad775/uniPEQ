<!--
	The radio list: one option per row, its name whole (it wraps, never truncates), the chosen row
	washed with `primary` and checked at its end. For a one-of-many with more than four options or
	long names (a device's DAC filters), in a Sheet under touch (`Select`), and wherever a radio
	button would have been wanted. Arrow keys move between the rows; Enter, Space or a tap chooses.
-->
<script lang="ts" generics="T extends string">
	import { Check } from '@lucide/svelte';

	let {
		value,
		options,
		onValueChange,
		label,
		disabled = false,
		class: className = ''
	}: {
		/** The chosen option; one that isn't listed leaves every row unchecked. */
		value: T | null;
		options: readonly { value: T; label: string; description?: string; disabled?: boolean }[];
		onValueChange: (value: T) => void;
		/** Accessible name for the group. */
		label: string;
		disabled?: boolean;
		class?: string;
	} = $props();

	let group: HTMLDivElement;
	/** The row Tab lands on: the chosen one, or the first while none is. */
	const tabStop = $derived(
		Math.max(
			0,
			options.findIndex((o) => o.value === value)
		)
	);

	function onkeydown(e: KeyboardEvent) {
		const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
		if (!dir) return;
		const rows = [...group.querySelectorAll<HTMLButtonElement>('[role=radio]:not(:disabled)')];
		const at = rows.indexOf(document.activeElement as HTMLButtonElement);
		if (at < 0 || rows.length === 0) return;
		e.preventDefault();
		rows[(at + dir + rows.length) % rows.length].focus();
	}
</script>

<!-- The rows are the controls; the group only moves focus between them. -->
<!-- svelte-ignore a11y_interactive_supports_focus -->
<div
	bind:this={group}
	role="radiogroup"
	aria-label={label}
	aria-disabled={disabled || undefined}
	class="flex flex-col {className}"
	{onkeydown}
>
	{#each options as option, i (option.value)}
		{const checked = $derived(option.value === value)}
		<button
			type="button"
			role="radio"
			aria-checked={checked}
			tabindex={i === tabStop ? 0 : -1}
			disabled={disabled || option.disabled}
			class="flex min-h-12 w-full cursor-pointer items-center gap-3 px-4 py-2 text-left text-sm hover:bg-base-content/5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none focus-visible:ring-inset active:bg-base-content/10 disabled:cursor-not-allowed disabled:opacity-50 touch:min-h-14 touch:text-base
				{checked ? 'bg-primary/10' : ''}"
			onclick={() => onValueChange(option.value)}
		>
			<span class="flex min-w-0 flex-1 flex-col gap-0.5">
				<span class="wrap-anywhere">{option.label}</span>
				{#if option.description}
					<span class="text-xs text-base-content/70 touch:text-sm">{option.description}</span>
				{/if}
			</span>
			<Check class="size-5 shrink-0 text-primary {checked ? '' : 'invisible'}" aria-hidden="true" />
		</button>
	{/each}
</div>
