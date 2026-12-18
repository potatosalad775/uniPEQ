<!--
	The device, as a card: in the sidebar on desktop, at the top of the Device screen on a phone.
	Adapted from modernGraphTool src/lib/components/features/DevicePeq.svelte @ 23ddc4dd.
	Before a connection: why this environment can't reach a device (if it can't), Connect, the demo
	device (offered in every build), and a pick where a connect found several.
	Connected: the device by name (whole: it wraps, never cut) with its sync dot and a ⋮ that holds
	the links to the profile in the eqcaps inspector and to its wrong-constraint form; its limits and
	firmware; the profile's status and experimental badges, and what is worth knowing about the
	profile as text; the sync line; the EQ's on/off switch on a device with one memory; "Write
	automatically"; Read and Write, equal widths; and Disconnect last, quiet and full width, where it
	is found without being in the way. Write is the screen's one primary action, off (not hidden)
	while there is nothing it could reach. The device's presets, and the EQ's switch where there are
	several, are in `DeviceProfiles`; its settings in `DeviceControls`. The demo device shows as
	simulated, without a status or the ⋮: eqcaps doesn't list its profile.
-->
<script lang="ts">
	import {
		EllipsisVertical,
		ExternalLink,
		Flag,
		FlaskConical,
		TriangleAlert,
		Unplug,
		Usb
	} from '@lucide/svelte';
	import { domainBounds } from '@potatosalad775/eqcaps-core';
	import Badge from '#lib/components/atoms/Badge.svelte';
	import Button from '#lib/components/atoms/Button.svelte';
	import Menu from '#lib/components/atoms/Menu.svelte';
	import MenuItem from '#lib/components/atoms/MenuItem.svelte';
	import OptionList from '#lib/components/atoms/OptionList.svelte';
	import Switch from '#lib/components/atoms/Switch.svelte';
	import StatusMark from './StatusMark.svelte';
	import * as m from '#lib/paraglide/messages.js';
	import { environmentCopy } from '#lib/components/intro/environment-copy.js';
	import { ANDROID_DOWNLOAD_URL, environment } from '#lib/platform/environment.js';
	import { isNative } from '#lib/platform/native.js';
	import {
		canConnectUsb as canConnect,
		devicePeqService
	} from '#lib/services/device-peq-service.svelte.js';
	import { devicePeqStore } from '#lib/stores/device-peq-store.svelte.js';
	import { deviceEqChoices } from '#lib/device-peq/eq-choices.svelte.js';
	import { barStatus } from '#lib/link/bar-status.svelte.js';

	const INSPECTOR_URL = 'https://potatosalad775.github.io/eqcaps/connect';
	const PROFILE_URL = 'https://potatosalad775.github.io/eqcaps/p/';
	const ISSUES_URL = 'https://github.com/potatosalad775/eqcaps/issues/new';

	/** Why this environment can't reach a device, if it can't. */
	const notice = environmentCopy(environment);
	const connection = $derived(devicePeqStore.connection);
	const caps = $derived(connection?.device.capabilities);
	/** The picked candidate; each new choice starts on its first one. */
	let chosenId = $derived(devicePeqService.choice?.candidates[0]?.id ?? '');

	const limitsSummary = $derived.by(() => {
		const profile = connection?.profile;
		if (!profile) return '';
		const bands = profile.bandCount ?? profile.bands?.length ?? 0;
		const gain = profile.band.gain;
		if (!gain) return m.device_peq_limits_bands({ bands });
		const { min, max } = domainBounds(gain);
		return m.device_peq_limits({ bands, min, max });
	});

	// ── What's worth knowing about the profile: one popover in the device row ──

	/** The simulated demo device: no eqcaps status or links, a "simulated" note instead. */
	const isDemo = $derived(connection?.profileSource === 'demo');
	const isDraft = $derived(
		connection?.profileSource !== 'guess' && connection?.profile.meta.status === 'draft'
	);
	const isExperimental = $derived(!!caps?.experimental && connection?.profileSource !== 'guess');
	const isWriteOnly = $derived(!!caps && !caps.canRead);
	const noticesWarn = $derived(connection?.profileSource === 'guess' || isDraft || isExperimental);
	const profileUrl = $derived(
		connection?.profileId && !isDemo ? PROFILE_URL + encodeURIComponent(connection.profileId) : null
	);
	const hasNotices = $derived(
		isDemo || noticesWarn || connection?.profileSource === 'group' || isWriteOnly
	);

	/** How far the profile's limits are confirmed (eqcaps `meta.status`), as a badge. */
	const statusBadge = $derived.by(() => {
		if (!connection) return null;
		if (isDemo) return { text: m.device_peq_status_simulated(), tone: 'info' as const };
		if (connection.profileSource === 'guess') {
			return { text: m.device_peq_status_guessed(), tone: 'warning' as const };
		}
		const status = connection.profile.meta.status;
		if (status === 'draft') return { text: m.device_peq_status_draft(), tone: 'warning' as const };
		if (status === 'deprecated') {
			return { text: m.device_peq_status_deprecated(), tone: 'error' as const };
		}
		if (status === 'maintainer-verified') {
			return { text: m.device_peq_status_maintainer(), tone: 'success' as const };
		}
		return { text: m.device_peq_status_community(), tone: 'info' as const };
	});
	const reportUrl = $derived.by(() => {
		if (!connection?.profileId || isDemo) return null;
		const url = new URL(ISSUES_URL);
		url.searchParams.set('template', 'wrong-constraint.yml');
		url.searchParams.set('title', `Wrong constraint: ${connection.profileId}`);
		url.searchParams.set('profile', connection.profileId);
		url.searchParams.set('app', 'uniPEQ');
		return url.href;
	});

	const readTarget = $derived(devicePeqStore.readTarget);
	const writeTarget = $derived(devicePeqStore.writeTarget);
	/** Device EQ shows a built-in preset: Write is off by design, not because of where it is. */
	const builtIn = $derived(!!caps?.canWrite && !devicePeqStore.targetWritable);
	/** Why Read or Write can't reach the preset: with the EQ off, the switch brings it back. */
	const unreachable = $derived(
		devicePeqStore.selection === 'off' ? m.device_peq_unreachable_off() : m.device_peq_unreachable()
	);
	/** Auto-write needs a device that can be written without restarting after each save. */
	const canAutoWrite = $derived(!!caps?.canWrite && !caps.disconnectOnSave);

	/** The one status line, repeated here as text: the live region is the header's or the bar's. */
	const status = $derived(barStatus());
	const id = $props.id();
</script>

{#snippet link(href: string, text: string)}
	<!-- External: `resolve()` is for app routes. -->
	<!-- eslint-disable svelte/no-navigation-without-resolve -->
	<a
		{href}
		target="_blank"
		rel="noopener noreferrer"
		class="text-primary underline-offset-4 hover:underline"
	>
		{text}
	</a>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
{/snippet}

<section aria-label={m.device_peq_label()} class="flex min-w-0 flex-col gap-3">
	{#if !connection}
		{#if devicePeqService.choice}
			<div class="flex flex-col gap-2">
				<p id="{id}-choice" class="text-sm text-base-content/70">
					{isNative ? m.device_peq_choose_device_prompt() : m.device_peq_choose_prompt()}
				</p>
				<OptionList
					value={chosenId}
					options={devicePeqService.choice.candidates.map((c) => ({ value: c.id, label: c.label }))}
					label={isNative ? m.device_peq_choose_device_prompt() : m.device_peq_choose_prompt()}
					onValueChange={(next) => (chosenId = next)}
					class="-mx-3 overflow-hidden rounded-lg"
				/>
				<div class="flex gap-2">
					<Button
						title={m.device_peq_choose_cancel()}
						variant="ghost"
						class="flex-1"
						onclick={() => devicePeqService.cancelChoice()}
					>
						{m.device_peq_choose_cancel()}
					</Button>
					<Button
						title={m.device_peq_choose_confirm()}
						class="flex-1"
						disabled={!chosenId || devicePeqStore.isConnecting}
						onclick={() => devicePeqService.choose(chosenId)}
					>
						{m.device_peq_choose_confirm()}
					</Button>
				</div>
			</div>
		{:else}
			<p class="text-sm text-base-content/70">{notice?.body ?? m.eq_empty_body()}</p>
			<div class="flex flex-col gap-2">
				{#if environment === 'android'}
					<Button
						title={m.env_download()}
						href={ANDROID_DOWNLOAD_URL}
						target="_blank"
						rel="noopener noreferrer"
					>
						{m.env_download()}
					</Button>
				{/if}
				{#if canConnect}
					<Button
						title={m.device_peq_connect_usb()}
						class="gap-2"
						disabled={devicePeqStore.isConnecting}
						onpointerenter={() => devicePeqService.warmUp()}
						onfocus={() => devicePeqService.warmUp()}
						onclick={() => devicePeqService.connect('hid')}
					>
						<Usb class="size-4" aria-hidden="true" />
						{devicePeqStore.isConnecting ? m.device_peq_connecting() : m.device_peq_connect_usb()}
					</Button>
				{/if}
				<Button
					title={m.device_peq_connect_demo_title()}
					variant="ghost"
					class="gap-2"
					disabled={devicePeqStore.isConnecting}
					onclick={() => devicePeqService.connect('demo')}
				>
					<FlaskConical class="size-4" aria-hidden="true" />
					{m.device_peq_connect_demo()}
				</Button>
			</div>
		{/if}

		{#if devicePeqService.notFound === 'unsupported'}
			<p class="text-sm text-base-content/70">
				{m.device_peq_unsupported()}
				{@render link(INSPECTOR_URL, m.device_peq_help_add())}
			</p>
		{:else if devicePeqService.notFound === 'no-device'}
			<p class="text-sm text-base-content/70">{m.device_peq_no_device()}</p>
		{/if}

		{#if devicePeqStore.statusMessage}
			<p
				class="text-sm {devicePeqStore.statusIsError ? 'text-error' : 'text-base-content/70'}"
				role="status"
			>
				{devicePeqStore.statusMessage}
			</p>
		{/if}
	{:else}
		<div class="flex flex-col gap-1">
			<div class="flex items-start gap-2">
				<span class="flex h-6 shrink-0 items-center"><StatusMark {status} dot /></span>
				<p class="min-w-0 flex-1 font-medium wrap-anywhere">{connection.name}</p>
				{#if profileUrl}
					<Menu class="min-w-56">
						{#snippet trigger(props)}
							<Button
								{...props}
								title={m.device_peq_more()}
								size="icon-sm"
								variant="ghost"
								class="-my-0.5 -mr-1 shrink-0"
								activeOnOpen
							>
								<EllipsisVertical class="size-4" aria-hidden="true" />
							</Button>
						{/snippet}
						<MenuItem href={profileUrl}>
							{#snippet icon()}<ExternalLink class="size-4 shrink-0" aria-hidden="true" />{/snippet}
							{m.device_peq_view_profile()}
						</MenuItem>
						{#if reportUrl && !isDraft}
							<MenuItem href={reportUrl}>
								{#snippet icon()}<Flag class="size-4 shrink-0" aria-hidden="true" />{/snippet}
								{m.device_peq_report_limits()}
							</MenuItem>
						{/if}
					</Menu>
				{/if}
			</div>
			<p class="text-xs text-base-content/70 touch:text-sm">
				{limitsSummary}{#if devicePeqStore.firmware}
					· {m.device_peq_firmware({ version: devicePeqStore.firmware })}{/if}
			</p>
			{#if status?.text}
				<p
					class="text-xs touch:text-sm {status.tone === 'error'
						? 'text-error'
						: 'text-base-content/70'}"
				>
					{status.text}
				</p>
			{/if}
		</div>

		<div class="flex flex-wrap items-center gap-1">
			{#if statusBadge}
				<Badge tone={statusBadge.tone}>{statusBadge.text}</Badge>
			{/if}
			{#if isExperimental}
				<Badge tone="warning">
					<FlaskConical class="size-3" aria-hidden="true" />
					{m.device_peq_experimental_badge()}
				</Badge>
			{/if}
		</div>

		<!-- What's worth knowing about the profile, as text rather than behind a popover. -->
		{#if hasNotices}
			<div
				class="flex flex-row gap-2.5 rounded-lg px-3 py-2 text-xs touch:text-sm {noticesWarn
					? 'bg-warning/10'
					: 'bg-base-content/5'}"
				aria-label={m.device_peq_facts()}
				role="group"
			>
				{#if noticesWarn}
					<TriangleAlert class="size-4 shrink-0 text-warning" aria-hidden="true" />
				{/if}
				<div class="flex min-w-0 flex-col gap-1">
					{#if isDemo}
						<p>{m.device_peq_demo_notice()}</p>
					{:else if connection.profileSource === 'guess'}
						<p>
							{m.device_peq_guess_notice()}
							{@render link(INSPECTOR_URL, m.device_peq_help_add())}
						</p>
					{:else if connection.profileSource === 'group'}
						<p>{m.device_peq_group_notice()}</p>
					{/if}
					{#if isDraft}
						<p>
							{m.device_peq_draft_notice()}
							{#if reportUrl}{@render link(reportUrl, m.device_peq_report_limits())}{/if}
						</p>
					{/if}
					{#if isExperimental}
						<p>{m.device_peq_experimental()}</p>
					{/if}
					{#if isWriteOnly}
						<p>{m.device_peq_write_only()}</p>
					{/if}
				</div>
			</div>
		{/if}

		{#if devicePeqStore.needsReconnect}
			<div class="flex items-center justify-between gap-2">
				<p class="text-sm text-base-content/70">
					{devicePeqStore.isConnecting
						? m.device_peq_reconnecting()
						: m.device_peq_reconnect_prompt()}
				</p>
				<Button
					title={m.device_peq_reconnect()}
					size="sm"
					variant="outline"
					disabled={devicePeqStore.isConnecting}
					onclick={() => devicePeqService.reconnect({ choose: true })}
				>
					{m.device_peq_reconnect()}
				</Button>
			</div>
		{:else}
			{#if deviceEqChoices.hasOnOff}
				<label
					for="device-eq-on"
					class="flex min-h-8 cursor-pointer items-center gap-3 text-sm touch:min-h-12 touch:text-base"
				>
					<span class="min-w-0 flex-1">{m.device_peq_eq_label()}</span>
					<Switch
						id="device-eq-on"
						size="sm"
						bind:checked={
							() => devicePeqStore.eqEnabled !== false,
							(on) => void devicePeqService.switchTo(on ? 'on' : 'off')
						}
						disabled={devicePeqStore.isBusy}
					/>
				</label>
			{/if}
			{#if canAutoWrite}
				<label
					for="device-auto-write"
					title={m.settings_auto_write_hint()}
					class="flex min-h-8 cursor-pointer items-center gap-3 text-sm touch:min-h-12 touch:text-base"
				>
					<span class="min-w-0 flex-1">{m.device_peq_auto_write()}</span>
					<Switch
						id="device-auto-write"
						size="sm"
						bind:checked={
							() => devicePeqService.autoWriteOn, (on) => devicePeqService.setAutoWrite(on)
						}
					/>
				</label>
			{/if}

			{#if caps?.canRead || caps?.canWrite}
				<div class="flex gap-2">
					{#if caps?.canRead}
						<Button
							title={readTarget ? m.device_peq_read_title() : unreachable}
							variant="outline"
							size="sm"
							class="flex-1"
							disabled={!readTarget || devicePeqStore.isBusy}
							onclick={() => devicePeqService.read()}
						>
							{devicePeqStore.operation === 'read' ? m.device_peq_reading() : m.device_peq_read()}
						</Button>
					{/if}
					{#if caps?.canWrite}
						<Button
							title={writeTarget
								? m.device_peq_write_title()
								: builtIn
									? m.device_peq_builtin()
									: unreachable}
							size="sm"
							class="flex-1"
							disabled={!writeTarget || devicePeqStore.isBusy}
							onclick={() => devicePeqService.requestWrite()}
						>
							{devicePeqStore.operation === 'write' ? m.device_peq_writing() : m.device_peq_write()}
						</Button>
					{/if}
				</div>
			{/if}
		{/if}

		<Button
			title={m.device_peq_disconnect()}
			variant="ghost"
			size="sm"
			class="gap-1.5"
			onclick={() => devicePeqService.disconnect()}
		>
			<Unplug class="size-4" aria-hidden="true" />
			{m.device_peq_disconnect()}
		</Button>
	{/if}
</section>
