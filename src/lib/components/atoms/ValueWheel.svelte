<!--
	A flat ruler tape dragged sideways to set one number (a band's gain, frequency or Q): precise
	where a short slider is not, and it never needs the keyboard on a phone. The tape moves and the
	needle holds still, so dragging left raises the value. One minor tick is one `step` (a linear
	scale snaps to it; a `log` one, where a step is a fraction of an octave, moves smoothly); a
	flick coasts briefly and stops at the limits, where the ticks end. The value itself is shown by
	the caller (a readout, a number box): this only moves it.
	`role="slider"`: arrow keys step once, Page Up and Down ten times, Home and End jump to the
	limits. `touch-action: none` on the tape only, so the page still scrolls from anywhere else.
-->
<script lang="ts" module>
	/**
	 * What made a change: the start of a drag (the caller records one undo step; sent until `value`
	 * takes one, as the caller may round the first away), the rest of that drag and its coast, or a
	 * key.
	 */
	export type WheelChange = 'start' | 'move' | 'key';
</script>

<script lang="ts">
	import { reducedMotion } from '#lib/platform/media.svelte.js';

	let {
		value,
		min,
		max,
		step,
		scale = 'linear',
		values,
		size = 'wheel',
		format = String,
		valueText,
		label,
		disabled = false,
		onChange,
		onStep,
		class: className = ''
	}: {
		value: number;
		min: number;
		max: number;
		/** One minor tick: a value step when `linear`, a fraction of an octave when `log`. */
		step: number;
		scale?: 'linear' | 'log';
		/** A value list in place of a range: one tick each. */
		values?: readonly number[];
		/** `wheel`: 88 to 132 px with the screen's height, on a phone. `tape`: 56 px, under a number box. */
		size?: 'wheel' | 'tape';
		/** A tick's label. */
		format?: (value: number) => string;
		/** The value in words for a screen reader ("-2.5 dB"); `format` without it. */
		valueText?: string;
		/** The accessible name. */
		label: string;
		disabled?: boolean;
		onChange: (value: number, change: WheelChange) => void;
		/** Arrow and Page keys, where the caller steps its own way; else one tick, or ten. */
		onStep?: (dir: 1 | -1, coarse: boolean) => void;
		class?: string;
	} = $props();

	/** Pixels per minor tick, and minor ticks per labelled major one. */
	const TICK = 8;
	const MAJOR = 5;
	/** A drag starts past this many pixels, so a tap changes nothing. */
	const SLOP = 3;
	/** How fast a flick's speed dies away, and the speed (ticks per ms) under which it stops. */
	const COAST_MS = 160;
	const COAST_STOP = 0.004;

	const clean = (v: number) => Math.round(v * 1e10) / 1e10;
	/** The tape's length in ticks. */
	const count = $derived(
		values
			? values.length - 1
			: scale === 'log'
				? Math.log2(max / min) / step
				: clean((max - min) / step)
	);

	function positionOf(v: number): number {
		if (values) {
			let best = 0;
			values.forEach((x, i) => {
				if (Math.abs(x - v) < Math.abs(values[best] - v)) best = i;
			});
			return best;
		}
		const inside = Math.min(Math.max(v, min), max);
		return scale === 'log' ? Math.log2(inside / min) / step : (inside - min) / step;
	}

	function valueAt(position: number): number {
		const p = Math.min(Math.max(position, 0), count);
		if (values) return values[Math.round(p)];
		if (scale === 'log') return Math.min(max, min * 2 ** (p * step));
		// The last tick of a range that isn't a whole number of steps is the limit itself.
		return Math.min(max, clean(min + Math.round(p) * step));
	}

	/** The tape's own position while a finger or a coast holds it; the value's otherwise. */
	let held = $state<number | null>(null);
	const position = $derived(held ?? positionOf(value));

	let width = $state(0);
	const ticks = $derived.by(() => {
		const half = width / 2 / TICK;
		const first = Math.max(0, Math.ceil(position - half));
		const last = Math.min(Math.floor(count + 1e-9), Math.floor(position + half));
		const out: { i: number; x: number; major: boolean }[] = [];
		for (let i = first; i <= last; i++) {
			out.push({ i, x: width / 2 + (i - position) * TICK, major: i % MAJOR === 0 });
		}
		return out;
	});

	let sent: number | null = null;
	/** The value this drag found, and whether a change has moved it: the undo step is recorded then. */
	let origin = 0;
	let started = false;
	function send(next: number) {
		if (next === sent || (sent === null && next === value)) return;
		if (sent === null) origin = value;
		else started ||= value !== origin;
		sent = next;
		onChange(next, started ? 'move' : 'start');
	}

	/** `id`: the finger that drags; any other on the tape is ignored. */
	let drag: { id: number; x: number; from: number; moved: boolean } | null = null;
	/** The last few pointer samples, for the release speed. */
	let trail: { t: number; p: number }[] = [];
	let frame = 0;

	function stop() {
		cancelAnimationFrame(frame);
		frame = 0;
		held = null;
		sent = null;
		started = false;
	}

	function onpointerdown(e: PointerEvent & { currentTarget: HTMLElement }) {
		if (disabled || drag || e.button !== 0) return;
		cancelAnimationFrame(frame);
		e.currentTarget.setPointerCapture(e.pointerId);
		drag = { id: e.pointerId, x: e.clientX, from: position, moved: held !== null };
		trail = [];
	}

	function onpointermove(e: PointerEvent) {
		if (drag?.id !== e.pointerId) return;
		const dx = e.clientX - drag.x;
		if (!drag.moved && Math.abs(dx) < SLOP) return;
		const next = Math.min(Math.max(drag.from - dx / TICK, 0), count);
		held = next;
		send(valueAt(next));
		drag.moved = true;
		trail.push({ t: e.timeStamp, p: next });
		if (trail.length > 5) trail.shift();
	}

	function onpointerup(e: PointerEvent) {
		if (drag?.id !== e.pointerId) return;
		const moved = drag.moved;
		drag = null;
		if (!moved || held === null) return stop();
		const a = trail[0];
		const b = trail[trail.length - 1];
		// A finger that rested before lifting has no speed left to coast on.
		const rested = e.timeStamp - (b?.t ?? 0) > 60;
		let speed = a && b && b.t > a.t && !rested ? (b.p - a.p) / (b.t - a.t) : 0;
		if (reducedMotion.current || Math.abs(speed) < COAST_STOP * 4) return stop();
		let last = performance.now();
		const coast = (now: number) => {
			const dt = Math.min(now - last, 50);
			last = now;
			const next = Math.min(Math.max((held ?? 0) + speed * dt, 0), count);
			speed *= Math.exp(-dt / COAST_MS);
			held = next;
			send(valueAt(next));
			if (Math.abs(speed) < COAST_STOP || next <= 0 || next >= count) return stop();
			frame = requestAnimationFrame(coast);
		};
		frame = requestAnimationFrame(coast);
	}

	const KEYS: Record<string, [dir: 1 | -1, coarse: boolean]> = {
		ArrowUp: [1, false],
		ArrowRight: [1, false],
		PageUp: [1, true],
		ArrowDown: [-1, false],
		ArrowLeft: [-1, false],
		PageDown: [-1, true]
	};

	function onkeydown(e: KeyboardEvent) {
		if (disabled) return;
		const limit = e.key === 'Home' ? 0 : e.key === 'End' ? count : null;
		const key = KEYS[e.key];
		if (limit === null && !key) return;
		e.preventDefault();
		stop();
		if (limit !== null) return onChange(valueAt(limit), 'key');
		const [dir, coarse] = [key[0], key[1] || e.shiftKey];
		if (onStep) return onStep(dir, coarse);
		const from = scale === 'log' && !values ? position : Math.round(position);
		onChange(valueAt(from + dir * (coarse ? 10 : 1)), 'key');
	}

	$effect(() => () => cancelAnimationFrame(frame));

	const tape = $derived(size === 'tape');
</script>

<div
	role="slider"
	tabindex={disabled ? -1 : 0}
	aria-label={label}
	aria-valuemin={min}
	aria-valuemax={max}
	aria-valuenow={value}
	aria-valuetext={valueText ?? format(value)}
	aria-disabled={disabled || undefined}
	aria-orientation="horizontal"
	bind:clientWidth={width}
	class="relative w-full touch-none overflow-hidden rounded-xl bg-base-200 select-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none focus-visible:ring-inset
		{tape ? 'h-(--tape-height)' : 'h-(--wheel-height)'}
		{disabled ? 'cursor-not-allowed opacity-50' : 'cursor-ew-resize'} {className}"
	{onpointerdown}
	{onpointermove}
	{onpointerup}
	onpointercancel={onpointerup}
	{onkeydown}
>
	{#if width > 0}
		<svg {width} height="100%" class="absolute inset-0 h-full" aria-hidden="true">
			{#each ticks as tick (tick.i)}
				<line
					x1={tick.x}
					x2={tick.x}
					y1={tick.major ? (tape ? '50%' : '45%') : tape ? '68%' : '62%'}
					y2={tape ? '86%' : '84%'}
					stroke-width={tick.major ? 1.5 : 1}
					class={tick.major ? 'stroke-base-content/60' : 'stroke-base-content/40'}
				/>
				{#if tick.major}
					<text
						x={tick.x}
						y={tape ? '36%' : '32%'}
						text-anchor="middle"
						class="fill-base-content/70 tabular-nums {tape ? 'text-[10px]' : 'text-xs'}"
					>
						{format(valueAt(tick.i))}
					</text>
				{/if}
			{/each}
		</svg>
	{/if}
	<!-- Both ends fade out, and the needle holds the centre. -->
	<span
		class="pointer-events-none absolute inset-y-0 left-0 w-10 bg-linear-to-r from-base-200 to-transparent"
		aria-hidden="true"
	></span>
	<span
		class="pointer-events-none absolute inset-y-0 right-0 w-10 bg-linear-to-l from-base-200 to-transparent"
		aria-hidden="true"
	></span>
	<span
		class="pointer-events-none absolute top-2/5 left-1/2 w-0.75 -translate-x-1/2 rounded-full bg-primary
			{tape ? 'bottom-1.5' : 'bottom-3'}"
		aria-hidden="true"
	></span>
</div>
