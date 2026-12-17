<!--
	The phone's bottom bar: which device, whether it has the EQ on screen, and the one action that
	would change that (Write, Review, Reconnect, Connect). Pinned, and it never changes height: the
	status line cross-fades and the button appears in place, so nothing moves under a finger. The
	whole bar except the button opens the Device screen. Its second line is the one status line
	(device-peq invariant 6) and the live region screen readers hear; the modernGraphTool link shares
	it while it waits on something (`link-status.ts` ranks the two). A second action (Read beside
	Write) belongs on the Device screen. The device's name truncates here only.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { ChevronRight } from '@lucide/svelte';
	import { fade } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Button from '#lib/components/atoms/Button.svelte';
	import { deviceEqChoices } from '#lib/device-peq/eq-choices.svelte.js';
	import type { SyncAction } from '#lib/device-peq/sync-status.js';
	import { barStatus } from '#lib/link/bar-status.svelte.js';
	import * as m from '#lib/paraglide/messages.js';
	import { canConnectUsb, devicePeqService } from '#lib/services/device-peq-service.svelte.js';
	import { devicePeqStore } from '#lib/stores/device-peq-store.svelte.js';
	import StatusMark from './StatusMark.svelte';

	const status = $derived(barStatus());
	/** The connected device, or the one the EQ is still for after a disconnect. */
	const name = $derived(devicePeqStore.knownDevice?.name ?? null);
	/** The bar's one button: the status line's main action, or Connect before any device. */
	const action = $derived<SyncAction | null>(
		status?.actions?.at(-1) ?? (name === null ? 'connect' : null)
	);
	/** The profile leads the line while there is only routine news to follow it. */
	const profile = $derived(
		devicePeqStore.connection &&
			deviceEqChoices.hasPresets &&
			status &&
			!status.link &&
			status.tone !== 'error' &&
			status.tone !== 'warning'
			? deviceEqChoices.current?.label
			: undefined
	);
	const text = $derived.by(() => {
		if (name === null && !status) return m.device_bar_none();
		const line = status?.text ?? '';
		return profile && line ? `${profile} · ${line}` : profile || line;
	});

	const ACTION_LABEL = {
		read: m.sync_read,
		write: m.sync_write,
		review: m.device_peq_auto_review,
		reconnect: m.device_peq_reconnect,
		connect: m.sync_connect
	} as const;

	const openDevice = () => goto(resolve('/device'), { replace: true });

	/**
	 * Before a connection the Device screen would hold only the USB button, so Connect connects
	 * straight away; the screen opens when the attempt has something to ask or say (below).
	 */
	function connect() {
		if (devicePeqStore.connection || !canConnectUsb) void openDevice();
		else if (!devicePeqStore.isConnecting) void devicePeqService.connect('hid');
	}

	function act(next: SyncAction) {
		if (next === 'connect') connect();
		else if (next === 'reconnect') void devicePeqService.reconnect({ choose: true });
		else if (next === 'read') void devicePeqService.read();
		else void devicePeqService.requestWrite();
	}

	// A connect that needs a pick (several devices or profiles), found nothing to drive, or failed
	// before there is a device to say so about: the Device screen shows it. Once, as it happens: the
	// outcome stands until the next attempt, and coming back to the EQ with it must not reopen it.
	const asks = $derived(
		!devicePeqStore.connection &&
			(!!devicePeqService.choice ||
				!!devicePeqService.notFound ||
				(devicePeqStore.statusIsError && devicePeqService.sync === null))
	);
	let asked = untrack(() => asks);
	$effect(() => {
		if (asks && !asked) void openDevice();
		asked = asks;
	});
</script>

<div
	class="relative flex min-h-16 shrink-0 items-center gap-3 border-t border-base-content/10 bg-base-100 pt-2.5 pr-[calc(1rem+var(--inset-right))] pb-[calc(0.625rem+var(--inset-bottom))] pl-[calc(1rem+var(--inset-left))]"
>
	<StatusMark {status} dot />
	<div class="flex min-w-0 flex-1 flex-col">
		<!-- The whole bar is this button's target (its ::after covers it); the action sits above. -->
		<button
			type="button"
			aria-haspopup="dialog"
			title={name ? m.device_chip_title({ device: name }) : m.device_peq_label()}
			class="truncate text-left text-sm font-medium outline-none after:absolute after:inset-0 hover:after:bg-base-content/5 focus-visible:after:ring-2 focus-visible:after:ring-accent focus-visible:after:ring-inset active:after:bg-base-content/10 touch:text-base"
			onpointerenter={() => devicePeqService.warmUp()}
			onclick={openDevice}
		>
			{name ?? m.device_peq_label()}
		</button>
		<p class="grid text-xs text-base-content/70" role="status">
			{#key text}
				<span
					class="col-start-1 row-start-1 line-clamp-2 {status?.tone === 'error'
						? 'text-error'
						: ''}"
					in:fade={{ duration: 150 }}
					out:fade={{ duration: 150 }}
				>
					{text}
				</span>
			{/key}
		</p>
	</div>
	<ChevronRight class="size-5 shrink-0 text-base-content/70" aria-hidden="true" />
	{#if action}
		<span class="relative shrink-0" in:fade={{ duration: 150 }}>
			<Button
				title={ACTION_LABEL[action]()}
				size="sm"
				variant={action === 'write' || name === null ? 'primary' : 'outline'}
				disabled={devicePeqStore.isBusy || devicePeqStore.isConnecting}
				onclick={() => act(action)}
			>
				{action === 'connect' && devicePeqStore.isConnecting
					? m.device_peq_connecting()
					: ACTION_LABEL[action]()}
			</Button>
		</span>
	{/if}
</div>
