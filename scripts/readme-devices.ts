/**
 * Writes README.md's device list, between `<!-- devices:start -->` and `<!-- devices:end -->`, from
 * the embedded eqcaps snapshot (src/lib/data/eqcaps-bundle.json). `npm run data:snapshot` runs it
 * after each refresh, and readme-devices.spec.ts fails when README.md falls behind the snapshot.
 *
 * A device is listed as supported when the app can connect to it: a hardware profile, not
 * deprecated, whose protocol runs over the one transport the device panel connects with.
 *
 * Usage:
 *   node scripts/readme-devices.ts    rewrites README.md's device list and prints its counts
 */
import type { DataBundle, Profile } from '@potatosalad775/eqcaps-core';
import {
	HANDLERS,
	protocolOf,
	transportsOf,
	type Transport
} from '@potatosalad775/eqcaps-device-bridge';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const README_PATH = fileURLToPath(new URL('../README.md', import.meta.url));
export const BUNDLE_PATH = fileURLToPath(
	new URL('../src/lib/data/eqcaps-bundle.json', import.meta.url)
);

/**
 * Mirrors the device panel's connect buttons, which call `connect('hid')` (and the demo). The
 * serial and Bluetooth connects exist, but no button reaches them.
 */
const TRANSPORT: Transport['kind'] = 'hid';

const START = '<!-- devices:start -->';
const END = '<!-- devices:end -->';

/** Case-blind (ddHiFi sorts with D) and numeric (KA5 before KA17). */
const byName = new Intl.Collator('en', { numeric: true, sensitivity: 'base' }).compare;

/** What the README says about the snapshot's devices. */
interface DeviceList {
	/** Brand → the models the app connects to, each once. */
	devices: Map<string, string[]>;
	/** Brand → its device groups, profiles that each stand for many products. */
	groups: Map<string, string[]>;
	/** The snapshot's `generatedAt`, YYYY-MM-DD. */
	date: string;
}

/** `drivable()` in src/lib/device-peq/connect.ts, which pulls in Paraglide and Capacitor. */
function connects(profile: Profile): boolean {
	const protocol = protocolOf(profile);
	return !!protocol && transportsOf(HANDLERS[protocol.handler]).includes(TRANSPORT);
}

/** Models by brand, each once (firmware variants share a brand and model), sorted. */
function byBrand(profiles: Profile[]): Map<string, string[]> {
	const models = new Map<string, Set<string>>();
	for (const { device } of profiles) {
		models.set(device.brand, (models.get(device.brand) ?? new Set()).add(device.model));
	}
	return new Map(
		[...models]
			.sort(([a], [b]) => byName(a, b))
			.map(([brand, names]) => [brand, [...names].sort(byName)])
	);
}

function parse(bundle: DataBundle): DeviceList {
	const drivable = bundle.profiles.filter(
		(p) => p.kind === 'hardware' && p.meta.status !== 'deprecated' && connects(p)
	);
	return {
		devices: byBrand(drivable.filter((p) => !p.device.group)),
		groups: byBrand(drivable.filter((p) => p.device.group)),
		date: bundle.generatedAt.slice(0, 10)
	};
}

const count = (list: Map<string, string[]>) =>
	[...list.values()].reduce((n, models) => n + models.length, 0);

/** A table cell: a bare `|` would end it. */
const cell = (text: string) => text.replaceAll('|', '\\|');

const rows = (list: Map<string, string[]>, label: (brand: string) => string) =>
	[...list].map(([brand, models]) => `| ${cell(label(brand))} | ${models.map(cell).join(', ')} |`);

/** The device list README.md holds between its markers. */
export function renderDevices(bundle: DataBundle): string {
	const { devices, groups, date } = parse(bundle);
	const plusGroups =
		groups.size > 0
			? `, plus ${count(groups)} ${[...groups.keys()].join(' and ')} device groups that each cover many dongles sold under other names`
			: '';
	return [
		'<!-- Generated from src/lib/data/eqcaps-bundle.json by `npm run data:snapshot`. Edit scripts/readme-devices.ts, not this block. -->',
		'',
		`uniPEQ works with **${count(devices)} USB devices from ${devices.size} brands**${plusGroups}.`,
		'',
		'<details>',
		'<summary>All supported devices</summary>',
		'',
		'| Brand | Models |',
		'| --- | --- |',
		...rows(devices, (brand) => brand),
		...rows(groups, (brand) => `${brand} (device groups)`),
		'',
		'</details>',
		'',
		`<sub>Device list from eqcaps data of ${date}.</sub>`
	].join('\n');
}

/** `readme` with the text between its device markers replaced. Throws when a marker is missing. */
export function withDevices(readme: string, bundle: DataBundle): string {
	const start = readme.indexOf(START);
	const end = start === -1 ? -1 : readme.indexOf(END, start);
	if (end === -1) throw new Error(`README.md needs a ${START} line and a ${END} line after it`);
	return `${readme.slice(0, start + START.length)}\n\n${renderDevices(bundle)}\n\n${readme.slice(end)}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const bundle = JSON.parse(readFileSync(BUNDLE_PATH, 'utf8')) as DataBundle;
	writeFileSync(README_PATH, withDevices(readFileSync(README_PATH, 'utf8'), bundle));
	const { devices, groups } = parse(bundle);
	console.log(
		`Wrote README.md's device list (data ${bundle.dataVersion}): ${count(devices)} devices from ${devices.size} brands, ${count(groups)} device groups`
	);
}
