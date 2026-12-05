import type { DataBundle, Profile } from '@potatosalad775/eqcaps-core';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BUNDLE_PATH, README_PATH, renderDevices, withDevices } from './readme-devices.ts';

const HID = 'fiio-usb-hid';
const SERIAL = 'jds-labs-usb-serial';

function profile(
	brand: string,
	model: string,
	handler: string | undefined,
	{ group, status = 'draft' }: { group?: true; status?: Profile['meta']['status'] } = {}
): Profile {
	return {
		schemaVersion: '1.0',
		id: `${brand}-${model}`.toLowerCase().replaceAll(' ', '-'),
		kind: 'hardware',
		device: { brand, model, group },
		bandCount: 5,
		band: {},
		preamp: { mode: 'none' },
		protocol: handler ? { handler } : undefined,
		meta: { status, sources: [] }
	};
}

const bundle = (...profiles: Profile[]): DataBundle => ({
	schemaVersion: '1.0',
	dataVersion: '2026.01.02-test',
	generatedAt: '2026-01-02T03:04:05.000Z',
	profiles
});

const FIIO = profile('FiiO', 'KA17', HID);
const TOPPING = profile('Topping', 'DX5 II', 'topping-usb-hid');

const lines = (block: string, prefix: string) =>
	block.split('\n').filter((line) => line.startsWith(prefix));
/** The table's rows, header left out. */
const rows = (block: string) => lines(block, '| ').slice(2);
const summary = (block: string) => lines(block, 'uniPEQ works with')[0];

describe('renderDevices', () => {
	it('renders the devices the app connects to, by brand', () => {
		expect(renderDevices(bundle(TOPPING, FIIO))).toBe(
			`<!-- Generated from src/lib/data/eqcaps-bundle.json by \`npm run data:snapshot\`. Edit scripts/readme-devices.ts, not this block. -->

uniPEQ works with **2 USB devices from 2 brands**.

<details>
<summary>All supported devices</summary>

| Brand | Models |
| --- | --- |
| FiiO | KA17 |
| Topping | DX5 II |

</details>

<sub>Device list from eqcaps data of 2026-01-02.</sub>`
		);
	});

	it('counts a brand and model once when firmware variants share it', () => {
		const ds3 = profile('Fosi Audio', 'DS3', 'fosi-audio-usb-hid');
		const block = renderDevices(bundle(FIIO, ds3, { ...ds3, id: 'fosi-audio-ds3-8-band' }));
		expect(summary(block)).toBe('uniPEQ works with **2 USB devices from 2 brands**.');
		expect(rows(block)).toEqual(['| FiiO | KA17 |', '| Fosi Audio | DS3 |']);
	});

	it('leaves out a device with no HID protocol', () => {
		const block = renderDevices(
			bundle(
				FIIO,
				TOPPING,
				profile('JDS Labs', 'Element IV', SERIAL),
				profile('RME', 'ADI-2 DAC FS', undefined),
				// The KA17 has an HID profile too, so it's supported.
				profile('FiiO', 'KA17', SERIAL)
			)
		);
		expect(summary(block)).toBe('uniPEQ works with **2 USB devices from 2 brands**.');
		expect(rows(block)).toEqual(['| FiiO | KA17 |', '| Topping | DX5 II |']);
	});

	it('leaves out a deprecated profile', () => {
		const block = renderDevices(
			bundle(
				FIIO,
				TOPPING,
				profile('Moondrop', 'Dawn', HID, { status: 'deprecated' }),
				profile('Moondrop', 'Edge', SERIAL, { status: 'deprecated' })
			)
		);
		expect(summary(block)).toBe('uniPEQ works with **2 USB devices from 2 brands**.');
		expect(block).not.toContain('Moondrop');
	});

	it('counts and lists device groups apart, after the named brands', () => {
		const block = renderDevices(
			bundle(
				profile('Walkplay', 'SchemeNo10 devices', 'walkplay-hid', { group: true }),
				FIIO,
				profile('Walkplay', 'ES9039', 'walkplay-hid', { group: true }),
				profile('Acme', 'AC100', 'walkplay-hid', { group: true }),
				TOPPING
			)
		);
		expect(summary(block)).toBe(
			'uniPEQ works with **2 USB devices from 2 brands**, plus 3 Acme and Walkplay device groups that each cover many dongles sold under other names.'
		);
		expect(rows(block)).toEqual([
			'| FiiO | KA17 |',
			'| Topping | DX5 II |',
			'| Acme (device groups) | AC100 |',
			'| Walkplay (device groups) | ES9039, SchemeNo10 devices |'
		]);
	});

	it('sorts brands without case and models by number, and escapes | in a name', () => {
		const block = renderDevices(
			bundle(
				FIIO,
				profile('FiiO', 'KA5', HID),
				profile('ddHiFi', 'TC44C', HID),
				profile('BGVP', 'MX1', HID),
				profile('Topping', 'L|R', HID)
			)
		);
		expect(rows(block)).toEqual([
			'| BGVP | MX1 |',
			'| ddHiFi | TC44C |',
			'| FiiO | KA5, KA17 |',
			'| Topping | L\\|R |'
		]);
	});
});

describe('withDevices', () => {
	it('replaces only the text between the markers', () => {
		const devices = bundle(FIIO, TOPPING);
		const readme = '# App\n\n<!-- devices:start -->\nold list\n<!-- devices:end -->\n\nMore.\n';
		expect(withDevices(readme, devices)).toBe(
			`# App\n\n<!-- devices:start -->\n\n${renderDevices(devices)}\n\n<!-- devices:end -->\n\nMore.\n`
		);
	});

	it('throws when a marker is missing', () => {
		expect(() => withDevices('<!-- devices:start -->\n', bundle(FIIO))).toThrow();
		expect(() => withDevices('<!-- devices:end -->\n', bundle(FIIO))).toThrow();
		expect(() =>
			withDevices('<!-- devices:end -->\n<!-- devices:start -->\n', bundle(FIIO))
		).toThrow();
	});
});

describe('README.md', () => {
	it('lists the devices of the bundled eqcaps snapshot', () => {
		const readme = readFileSync(README_PATH, 'utf8');
		const snapshot = JSON.parse(readFileSync(BUNDLE_PATH, 'utf8')) as DataBundle;
		expect(
			readme,
			"README.md's device list differs from what scripts/readme-devices.ts renders from src/lib/data/eqcaps-bundle.json. Change the script, not the block, then run `node scripts/readme-devices.ts`"
		).toBe(withDevices(readme, snapshot));
	});
});
