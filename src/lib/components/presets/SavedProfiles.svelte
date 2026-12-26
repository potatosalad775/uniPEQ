<!--
	The EQ profiles saved in the app, as a list: in the sidebar on desktop, in the profile
	switcher's sheet on a phone. A row loads its profile into the EQ (one tap; the last one loaded
	stays marked until the EQ is edited) and its ⋮ renames and tags it, duplicates it, exports it
	as a file, or deletes it, which asks first. With a device connected, each says how it fits the
	device (eqcaps' `fit`). Search shows once the list is long. "Save current" and "Import file"
	are the menu of the + in the heading, each with a line saying what it takes. Results go to the
	toast, as every transient result does; a sheet this is in covers it, so a failure closes the
	sheet.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { Copy, EllipsisVertical, FileUp, Plus, Search, SquarePen, Trash } from '@lucide/svelte';
	import Badge from '#lib/components/atoms/Badge.svelte';
	import Button from '#lib/components/atoms/Button.svelte';
	import Input from '#lib/components/atoms/Input.svelte';
	import Menu from '#lib/components/atoms/Menu.svelte';
	import MenuItem from '#lib/components/atoms/MenuItem.svelte';
	import MenuSeparator from '#lib/components/atoms/MenuSeparator.svelte';
	import ModalDialog from '#lib/components/atoms/ModalDialog.svelte';
	import type { PresetFit } from '#lib/device-peq/preset-fit.js';
	import * as m from '#lib/paraglide/messages.js';
	import { saveTextFile } from '#lib/platform/save-file.js';
	import type { PresetIndexEntry } from '#lib/services/preset-storage.js';
	import { logger } from '#lib/services/logger.js';
	import { devicePeqStore } from '#lib/stores/device-peq-store.svelte.js';
	import { eqConstraintStore } from '#lib/stores/eq-constraint-store.svelte.js';
	import { eqStore } from '#lib/stores/eq-store.svelte.js';
	import { noticeStore } from '#lib/stores/notice-store.svelte.js';
	import { searchPresets } from '#lib/services/preset-storage.js';
	import { presetStore } from '#lib/stores/preset-store.svelte.js';
	import EditPresetDialog from './EditPresetDialog.svelte';
	import SavePresetDialog from './SavePresetDialog.svelte';
	import { describePresetError, fitBadge, withWarnings } from './preset-messages';

	let {
		onPick
	}: {
		/** A profile was loaded, or something failed: the sheet this is in closes. */
		onPick?: () => void;
	} = $props();

	/** Past this many, the list gets a search box. */
	const SEARCH_FROM = 8;

	const headingId = $props.id();
	let query = $state('');
	/** The profile whose Delete was picked, while its dialog asks. */
	let deleting = $state<PresetIndexEntry | null>(null);
	let editing = $state<PresetIndexEntry | null>(null);
	let saveOpen = $state(false);
	let fits = $state.raw<Record<string, PresetFit>>({});
	let fileInput: HTMLInputElement | undefined = $state();

	const searchable = $derived(presetStore.index.length > SEARCH_FROM);
	const shown = $derived(searchPresets(presetStore.index, searchable ? query : ''));

	onMount(() => {
		void presetStore.refresh();
	});

	$effect(() => {
		const profile = devicePeqStore.profile;
		const caps = devicePeqStore.capabilities;
		void presetStore.index;
		if (!profile || !caps) {
			fits = {};
			return;
		}
		let stale = false;
		void presetStore.fits(profile, caps).then((next) => {
			if (!stale) fits = next;
		});
		return () => (stale = true);
	});

	async function run(op: string, action: () => Promise<string | null>) {
		try {
			const text = await action();
			if (text) noticeStore.say(text);
		} catch (e) {
			logger.error(`preset ${op} failed:`, e instanceof Error ? e.message : String(e));
			noticeStore.say(describePresetError(e), true);
			onPick?.();
		}
	}

	const apply = (id: string) =>
		run('load', async () => {
			const parsed = await presetStore.apply(id);
			onPick?.();
			return withWarnings(m.presets_loaded({ name: parsed.preset.name }), parsed);
		});

	const exportAs = (id: string, format: 'json' | 'apo') =>
		run('export', async () => {
			const file = await presetStore.exportFile(id, format);
			const outcome = await saveTextFile(file.name, file.text, file.type);
			if (outcome === 'cancelled') return null;
			return outcome === 'shared'
				? m.presets_exported_shared({ name: file.name })
				: m.presets_exported({ name: file.name });
		});

	const duplicate = (entry: PresetIndexEntry) =>
		run('duplicate', async () => {
			const copy = await presetStore.duplicate(entry.id, m.presets_copy_name({ name: entry.name }));
			return m.presets_duplicated({ name: copy.name });
		});

	function saveEdit(id: string, changes: { name: string; tags: string[] }) {
		editing = null;
		void run('edit', async () => {
			const preset = await presetStore.edit(id, changes);
			return m.presets_edited({ name: preset.name });
		});
	}

	function remove() {
		const entry = deleting;
		deleting = null;
		if (!entry) return;
		void run('delete', async () => {
			await presetStore.remove(entry.id);
			return m.presets_deleted({ name: entry.name });
		});
	}

	async function importFile(e: Event & { currentTarget: HTMLInputElement }) {
		const input = e.currentTarget;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		await run('import', async () => {
			const imported = await presetStore.importText(await file.text(), file.name);
			return withWarnings(m.presets_imported({ name: imported.preset.name }), imported);
		});
	}

	const dateOf = (iso: string) => new Date(iso).toLocaleDateString();
</script>

<section aria-labelledby={headingId} class="flex flex-col gap-2">
	<div class="flex min-h-8 items-center gap-2">
		<h2
			id={headingId}
			class="min-w-0 flex-1 text-xs font-semibold tracking-wide wrap-anywhere text-primary uppercase"
		>
			{m.profiles_saved()}
		</h2>
		<!-- One mark for both ways in: a menu is as wide as its words, in any language. -->
		<Menu class="w-72">
			{#snippet trigger(props)}
				<Button
					{...props}
					title={m.profiles_add()}
					size="icon-sm"
					variant="ghost"
					class="shrink-0 bg-primary/10 text-primary hover:bg-primary/20"
					activeOnOpen
				>
					<Plus class="size-4" aria-hidden="true" />
				</Button>
			{/snippet}
			<MenuItem
				description={m.presets_save_title()}
				disabled={eqStore.filters.length === 0}
				onSelect={() => (saveOpen = true)}
			>
				{#snippet icon()}<Plus class="size-4 shrink-0" aria-hidden="true" />{/snippet}
				{m.profiles_save_current()}
			</MenuItem>
			<MenuItem description={m.presets_import_title()} onSelect={() => fileInput?.click()}>
				{#snippet icon()}<FileUp class="size-4 shrink-0" aria-hidden="true" />{/snippet}
				{m.presets_import()}
			</MenuItem>
		</Menu>
		<input
			bind:this={fileInput}
			type="file"
			accept=".json,.txt,application/json,text/plain"
			class="hidden"
			onchange={importFile}
		/>
	</div>

	{#if searchable}
		<Input
			bind:value={query}
			type="search"
			placeholder={m.presets_search_placeholder()}
			aria-label={m.presets_search_placeholder()}
		>
			{#snippet icon()}<Search class="size-4 text-base-content/70" />{/snippet}
		</Input>
	{/if}

	{#if presetStore.index.length === 0}
		<p class="text-sm text-base-content/70">{m.presets_empty()}</p>
	{:else if shown.length === 0}
		<p class="text-sm text-base-content/70">{m.presets_no_match()}</p>
	{:else}
		<ul class="-mx-2 flex flex-col" aria-label={m.presets_list_label()}>
			{#each shown as entry (entry.id)}
				{const fit = $derived(fits[entry.id])}
				{const current = $derived(presetStore.current === entry.id)}
				<li
					class="relative flex items-center rounded-lg pr-1 has-[[data-row]:enabled:active]:bg-base-content/10 [@media(hover:hover)]:has-[[data-row]:enabled:hover]:bg-base-content/5
						{current ? 'bg-primary/10' : ''}"
				>
					<!-- The row's target covers the whole row (its ::after), under the ⋮. -->
					<button
						type="button"
						data-row
						aria-current={current || undefined}
						title={eqConstraintStore.editable
							? m.presets_apply_title({ name: entry.name })
							: m.presets_apply_needs_device()}
						disabled={!eqConstraintStore.editable}
						class="flex min-h-12 min-w-0 flex-1 cursor-pointer flex-col justify-center gap-0.5 rounded-lg px-2 py-1.5 text-left outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-accent focus-visible:after:ring-inset disabled:cursor-not-allowed touch:min-h-14"
						onclick={() => apply(entry.id)}
					>
						<span
							class="text-sm font-medium wrap-anywhere touch:text-base {current
								? 'text-primary'
								: ''}"
						>
							{entry.name}
						</span>
						<span class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-base-content/70">
							<span>{dateOf(entry.updatedAt)}</span>
							{#each entry.tags as tag (tag)}
								<Badge>{tag}</Badge>
							{/each}
							{#if fit}
								{const badge = $derived(fitBadge(fit))}
								<Badge tone={badge.tone}>{badge.text}</Badge>
							{/if}
						</span>
					</button>
					<Menu class="min-w-44">
						{#snippet trigger(props)}
							<Button
								{...props}
								title={m.presets_more({ name: entry.name })}
								size="icon-sm"
								variant="ghost"
								class="relative shrink-0"
								activeOnOpen
							>
								<EllipsisVertical class="size-4" aria-hidden="true" />
							</Button>
						{/snippet}
						<MenuItem onSelect={() => (editing = entry)}>
							{#snippet icon()}<SquarePen class="size-4" aria-hidden="true" />{/snippet}
							{m.presets_edit()}
						</MenuItem>
						<MenuItem onSelect={() => duplicate(entry)}>
							{#snippet icon()}<Copy class="size-4" aria-hidden="true" />{/snippet}
							{m.presets_duplicate()}
						</MenuItem>
						<MenuSeparator />
						<MenuItem onSelect={() => exportAs(entry.id, 'json')}>
							{m.presets_export_json()}
						</MenuItem>
						<MenuItem onSelect={() => exportAs(entry.id, 'apo')}>
							{m.presets_export_apo()}
						</MenuItem>
						<MenuSeparator />
						<MenuItem destructive onSelect={() => (deleting = entry)}>
							{#snippet icon()}<Trash class="size-4" aria-hidden="true" />{/snippet}
							{m.presets_delete()}
						</MenuItem>
					</Menu>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<SavePresetDialog bind:open={saveOpen} onFail={onPick} />
<EditPresetDialog entry={editing} onSave={saveEdit} onClose={() => (editing = null)} />

<ModalDialog
	bind:open={
		() => deleting !== null,
		(next) => {
			if (!next) deleting = null;
		}
	}
	title={m.presets_delete_confirm_title({ name: deleting?.name ?? '' })}
	description={m.profiles_delete_body()}
>
	{#snippet footer()}
		<Button title={m.device_peq_push_cancel()} variant="ghost" onclick={() => (deleting = null)}>
			{m.device_peq_push_cancel()}
		</Button>
		<Button title={m.profiles_delete_confirm()} variant="destructive" onclick={remove}>
			{m.profiles_delete_confirm()}
		</Button>
	{/snippet}
</ModalDialog>
