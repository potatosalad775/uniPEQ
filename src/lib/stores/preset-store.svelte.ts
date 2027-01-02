/**
 * Saved presets: the list, and moving presets between storage, the EQ and files. Every preset
 * read back goes through `parsePreset`, so a prototype install's schemaVersion 1 presets load as
 * v2; they are stored as v2 the next time they are saved.
 */
import { presetFit, type PresetFit } from '#lib/device-peq/preset-fit.js';
import type { PeqCapabilities } from '#lib/device-peq/types.js';
import { formatApo } from '#lib/eq/eq-apo.js';
import { padToBandCount } from '#lib/eq/eq-constraint.js';
import { derivePreamp, pregainOf } from '#lib/eq/eq-preamp.js';
import type { EqFilter, PeqPreset } from '#lib/eq/model.js';
import {
	createPreset,
	editedPreset,
	importPreset,
	parsePreset,
	PresetError,
	presetJson,
	type ImportedPreset,
	type ParsedPreset
} from '#lib/eq/preset-file.js';
import {
	presetStorage,
	type PresetIndexEntry,
	type PresetStorage
} from '#lib/services/preset-storage.js';
import type { Profile } from '@potatosalad775/eqcaps-core';
import { devicePeqStore } from './device-peq-store.svelte';
import { eqStore } from './eq-store.svelte';

export class PresetStore {
	index = $state.raw<PresetIndexEntry[]>([]);
	/** The preset last loaded into the EQ, and the undo step it left the list on. */
	#applied = $state.raw<{ id: string; step: number; epoch: number } | null>(null);

	/** The saved preset the EQ still is: the one last loaded or saved, until the next edit. */
	get current(): string | null {
		const a = this.#applied;
		return a && a.step === eqStore.step && a.epoch === eqStore.epoch ? a.id : null;
	}

	#mark(id: string): void {
		this.#applied = { id, step: eqStore.step, epoch: eqStore.epoch };
	}

	constructor(private readonly storage: PresetStorage = presetStorage) {}

	async refresh(): Promise<void> {
		this.index = await this.storage.list();
	}

	/** A stored preset, migrated to v2. Throws a `PresetError` for a damaged one. */
	async load(id: string): Promise<ParsedPreset> {
		return parsePreset(await this.storage.load(id));
	}

	/**
	 * Save the EQ as it is now under `name`, naming the connected device's profile; with the
	 * channels apart, both of them.
	 */
	async saveCurrent(name: string, tags: string[] = []): Promise<PeqPreset> {
		const { left, right } = eqStore.channels;
		const preset = createPreset({
			name,
			filters: left.filters,
			pregain: pregainOf(left),
			...(eqStore.linked ? {} : { right: { filters: right.filters, pregain: pregainOf(right) } }),
			deviceId: devicePeqStore.connection?.profileId ?? undefined,
			tags
		});
		await this.storage.save(preset);
		await this.refresh();
		return preset;
	}

	/**
	 * Replace the EQ with a stored preset, as one undoable step. With auto-write on, the device
	 * follows (after a review when it can't hold the preset as it is). A preset's right channel
	 * loads apart only onto a device that holds its channels apart; any other gets the left one for
	 * both, and `leftOnly` says so; with no bands on the left, it throws and the EQ stays.
	 */
	async apply(id: string): Promise<ParsedPreset & { leftOnly: boolean }> {
		const parsed = await this.load(id);
		const { filters, pregain, right } = parsed.preset;
		// A device's bands are a set number: a shorter preset is padded with flat
		// bands, which sound the same. What doesn't fit is still only flagged; Fit is the user's.
		const profile = devicePeqStore.knownDevice?.profile;
		const pad = (list: EqFilter[]) => (profile ? padToBandCount(list, profile) : list);
		const apart = !!right && devicePeqStore.perChannel;
		if (right?.filters.length && !filters.length && !apart) {
			throw new PresetError('left-empty', 'the left channel has no bands');
		}
		eqStore.load({
			filters: pad(filters),
			preamp: pregain,
			...(right && apart ? { right: { filters: pad(right.filters), preamp: right.pregain } } : {})
		});
		this.#mark(id);
		return { ...parsed, leftOnly: !!right && !apart };
	}

	/** Store a preset from a file's text. Throws a `PresetError` when the text is no preset. */
	async importText(text: string, fileName: string): Promise<ImportedPreset> {
		const imported = importPreset(text, fileName);
		await this.storage.save(imported.preset);
		await this.refresh();
		return imported;
	}

	/** Rename a stored preset or change its tags. */
	async edit(id: string, changes: { name?: string; tags?: string[] }): Promise<PeqPreset> {
		const next = editedPreset((await this.load(id)).preset, changes);
		await this.storage.save(next);
		await this.refresh();
		return next;
	}

	/** Store a copy of a preset under a fresh id, named `name`. */
	async duplicate(id: string, name: string): Promise<PeqPreset> {
		const { preset } = await this.load(id);
		const copy = createPreset({
			name,
			filters: preset.filters,
			pregain: preset.pregain,
			right: preset.right,
			deviceId: preset.source?.deviceId,
			tags: preset.tags
		});
		await this.storage.save(copy);
		await this.refresh();
		return copy;
	}

	async remove(id: string): Promise<void> {
		await this.storage.remove(id);
		await this.refresh();
	}

	/** How each listed preset fits a device, by id. A damaged preset is left out. */
	async fits(
		profile: Profile,
		capabilities: Pick<PeqCapabilities, 'writesPreamp' | 'perChannel'>
	): Promise<Record<string, PresetFit>> {
		const out: Record<string, PresetFit> = {};
		for (const entry of this.index) {
			try {
				out[entry.id] = presetFit((await this.load(entry.id)).preset, profile, capabilities);
			} catch {
				// Loading it reports the damage; the list just shows no badge.
			}
		}
		return out;
	}

	/**
	 * A stored preset as a file: uniPEQ JSON, or Equalizer APO text, where a right channel apart
	 * goes under its own `Channel:` line (APO's preamp lines follow the channel too).
	 */
	async exportFile(
		id: string,
		format: 'json' | 'apo'
	): Promise<{ name: string; text: string; type: string }> {
		const { preset } = await this.load(id);
		const base = preset.name.replace(/[\\/:*?"<>|]+/g, '_').trim() || 'preset';
		if (format === 'json') {
			return { name: `${base}.json`, text: presetJson(preset), type: 'application/json' };
		}
		const apo = (filters: EqFilter[], pregain: number | 'auto') =>
			formatApo(filters, pregain === 'auto' ? derivePreamp(filters) : pregain);
		const { right } = preset;
		const text = right
			? `Channel: L\n${apo(preset.filters, preset.pregain)}Channel: R\n${apo(right.filters, right.pregain)}`
			: apo(preset.filters, preset.pregain);
		return { name: `${base}.txt`, text, type: 'text/plain' };
	}
}

export const presetStore = new PresetStore();
