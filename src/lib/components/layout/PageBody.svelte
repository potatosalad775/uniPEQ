<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		fit = false,
		class: className = '',
		children
	}: {
		/** As tall as its content, and scrolling only once that no longer fits; else it fills. */
		fit?: boolean;
		class?: string;
		children: Snippet;
	} = $props();

	let el: HTMLDivElement;
	/** One gutter's width: a classic scrollbar's (Chrome's `thin` is 11 px), 0 for an overlay one. */
	let gutter = $state(0);

	$effect(() => {
		// Both gutters are always reserved, so the difference is two of them, scrolling or not. A
		// zoom changes it, and resizes the box.
		const measure = () => (gutter = (el.offsetWidth - el.clientWidth) / 2);
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(el);
		return () => observer.disconnect();
	});
</script>

<!--
	A tab's scrolling area, below its pinned PageHeader. The shell's <main> doesn't scroll (the EQ tab
	scrolls its own panes), so a page that scrolls says so here. Gutters on both edges keep a classic
	scrollbar from shifting the content when it appears, and the padding gives their width back, so
	the content sits 16 px in on both sides, in line with the header, scrolling or not.
	`overscroll-y-contain` (as on every scroller) keeps a pull that starts at an end on this box, so
	Android WebView stretches it; with `auto` the gesture passes on to the root, which can't move.
	`fit`: the area is only as tall as what is in it, so a neighbour that grows (the phone's graph)
	gets the rest of the screen, and it scrolls once the neighbour is down to its least height.
-->
<div
	bind:this={el}
	class="min-h-0 {fit
		? 'shrink'
		: 'flex-1'} scrollbar-gutter-both overflow-y-auto overscroll-y-contain"
	style:--gutter="{gutter}px"
>
	<div class="px-[max(0px,calc(--spacing(4)-var(--gutter)))] {className}">
		{@render children()}
	</div>
</div>
