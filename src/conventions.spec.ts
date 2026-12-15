// The source rules neither the compiler nor ESLint sees. Each failure says the rule and its reason.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..');

const read = (file: string): string => readFileSync(join(ROOT, file), 'utf8');

/** Our own source: not Paraglide's output, not the downloaded eqcaps snapshot. */
const SOURCES = readdirSync(join(ROOT, 'src'), { recursive: true, encoding: 'utf8' })
	.map((f) => `src/${f.replaceAll('\\', '/')}`)
	.filter((f) => /\.(svelte|ts|js|css)$/.test(f))
	.filter((f) => !f.startsWith('src/lib/paraglide/') && !f.startsWith('src/lib/data/'));

const SVELTE = SOURCES.filter((f) => f.endsWith('.svelte'));

/** `file:line: match` for every match of `pattern` in `files`. */
function matches(files: string[], pattern: RegExp): string[] {
	return files.flatMap((file) =>
		read(file)
			.split('\n')
			.flatMap((line, i) =>
				[...line.matchAll(pattern)].map((match) => `${file}:${i + 1}: ${match[0].trim()}`)
			)
	);
}

describe('source conventions', () => {
	it('finds the source', () => {
		expect(SVELTE.length).toBeGreaterThan(20);
	});

	it('has one layout breakpoint, wide:', () => {
		// Touch sizing is `touch:` (the pointer), so a second width would be a third layout.
		const width = /(?<![\w-])(?:(?:max-|min-)?(?:sm|md|lg|xl|2xl)|(?:max|min)-\[[^\]]*\]):[\w[-]+/g;
		expect(matches(SVELTE, width)).toEqual([]);
	});

	it('takes colours from the semantic tokens in theme.css', () => {
		// A palette shade or a hex value has no dark counterpart.
		const shade =
			/(?<![\w-])(?:[\w-]+:)*(?:[a-z]+-)+(slate|gray|zinc|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/g;
		expect(matches(SVELTE, shade)).toEqual([]);
		expect(matches(SVELTE, /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g)).toEqual([]);
	});

	it('takes scrims, thumbs and quiet text from the tokens too', () => {
		// Black and white don't change with the theme: a scrim is `bg-overlay`, a thumb `bg-thumb`.
		expect(matches(SVELTE, /(?<![\w-])(?:[\w-]+:)*bg-(?:black|white)(?:\/\d+)?(?![\w-])/g)).toEqual(
			[]
		);
		// `base-content/60` is 3.9:1 on the dark surfaces: the quietest text is `/70`.
		expect(matches(SVELTE, /(?<![\w-])(?:[\w-]+:)*text-base-content\/60(?![\w-])/g)).toEqual([]);
	});

	it('pads for system bars with --inset-*, never a raw env()', () => {
		// layout.css turns env() into --inset-*, with the fallbacks an old WebView needs.
		const files = SOURCES.filter((f) => f !== 'src/routes/layout.css' && !f.endsWith('.spec.ts'));
		expect(matches(files, /\benv\(\s*(safe-area|keyboard)[\w-]*/g)).toEqual([]);
	});

	it('gives every scroller overscroll containment on the axis it scrolls', () => {
		// Android WebView stretches an inner scroller at its edge only then; with `auto` the pull
		// passes to the root, which can't move. Only its own axis, so a chip row doesn't swallow
		// vertical swipes.
		const bare = SVELTE.flatMap((file) =>
			[
				...read(file).matchAll(
					/(["'`])((?:(?!\1)[^\\])*?\boverflow-(x-|y-)?(?:auto|scroll)\b(?:(?!\1)[^\\])*)\1/g
				)
			]
				.filter(([, , classes, axis = '']) =>
					axis
						? !classes.includes(`overscroll-${axis}contain`) &&
							!classes.includes('overscroll-contain')
						: // No axis: it scrolls both ways.
							!classes.includes('overscroll-contain') &&
							!['x-', 'y-'].every((both) => classes.includes(`overscroll-${both}contain`))
				)
				.map(([, , classes]) => `${file}: ${classes}`)
		);
		expect(bare).toEqual([]);
	});

	it('names components PascalCase and every other file kebab-case', () => {
		const odd = SOURCES.filter((file) => {
			const name = file.split('/').pop()!;
			if (name.startsWith('+')) return false;
			if (/^[A-Z][A-Za-z0-9]*\.svelte(\.spec\.ts)?$/.test(name)) return false;
			if (name.endsWith('.svelte')) return true;
			return !/^[a-z0-9]+(-[a-z0-9]+)*(\.[a-z]+)+$/.test(name);
		});
		expect(odd).toEqual([]);
	});

	it('keeps a comment whole without the docs', () => {
		// A comment states the rule and its reason in place: a section number or a decision's
		// number goes stale when the doc is edited.
		const files = SOURCES.filter((f) => f !== 'src/conventions.spec.ts');
		expect(matches(files, /ARCHITECTURE|AGENTS\.md|CLAUDE\.md|\b[Dd]ecision #?\d+/g)).toEqual([]);
	});
});

describe('package.json', () => {
	it('takes eqcaps from npm, never a file: link', () => {
		// What is committed installs on a fresh clone and in CI. An unreleased eqcaps is tried with
		// `npm run dev:eqcaps`, or with packed tarballs left uncommitted.
		const { dependencies, devDependencies } = JSON.parse(read('package.json'));
		const linked = Object.entries({ ...dependencies, ...devDependencies }).filter(
			([name, range]) => name.startsWith('@potatosalad775/') && !/^[\^~]?\d/.test(String(range))
		);
		expect(linked).toEqual([]);
	});
});

/** Value imports and re-exports that load with the importing module. `import type` is erased. */
function staticImports(source: string): string[] {
	const pattern =
		/(?:^|[\n;>])\s*(?:import|export)\s+(?!type\b)(?:[^;=()]*?\sfrom\s*)?['"]([^'"]+)['"]/g;
	return [...source.matchAll(pattern)].map((match) => match[1]);
}

/** The repo file `specifier` names from `importer`, or the specifier itself for a package. */
function resolve(specifier: string, importer: string): string {
	const bare = specifier.replace(/\?.*$/, '');
	let path: string;
	if (bare.startsWith('#lib/') || bare.startsWith('$lib/')) path = `src/lib/${bare.slice(5)}`;
	else if (bare.startsWith('.')) path = join(dirname(importer), bare).replaceAll('\\', '/');
	else return bare;
	const candidates = [path, path.replace(/\.js$/, '.ts'), `${path}.ts`, `${path}/index.ts`];
	const found = candidates.find(
		(c) => existsSync(join(ROOT, c)) && statSync(join(ROOT, c)).isFile()
	);
	if (!found) throw new Error(`${importer} imports ${specifier}, which is no file`);
	return found;
}

describe('boot bundle', () => {
	// The first paint needs none of these: the bridge and its handlers, the eqcaps client with the
	// embedded snapshot, the connect flows and the link client load on first use.
	const LAZY = [
		/^@potatosalad775\/eqcaps-(?!core(\/|$))/,
		/^peq-link/,
		/^src\/lib\/data\/eqcaps-bundle\.json$/,
		/^src\/lib\/device-peq\/connect\.ts$/,
		/^src\/lib\/link\/link-service\.svelte\.ts$/
	];

	it('reaches the bridge, the client, the snapshot and the link only through import()', () => {
		const routes = SOURCES.filter(
			(f) => f.startsWith('src/routes/') && !/\.(css|spec\.ts)$/.test(f)
		);
		const via = new Map<string, string | null>(routes.map((route) => [route, null]));
		const queue = [...routes];
		const reached: string[] = [];
		while (queue.length) {
			const file = queue.pop()!;
			if (LAZY.some((lazy) => lazy.test(file))) {
				const chain = [file];
				for (let at = via.get(file); at; at = via.get(at)) chain.push(at);
				reached.push(chain.reverse().join(' → '));
				continue;
			}
			if (!/\.(svelte|ts|js)$/.test(file) || !file.startsWith('src/')) continue;
			for (const specifier of staticImports(read(file))) {
				const target = resolve(specifier, file);
				if (via.has(target)) continue;
				via.set(target, file);
				queue.push(target);
			}
		}
		expect(via.size).toBeGreaterThan(routes.length + 20);
		expect(reached).toEqual([]);
	});
});

describe('DeviceIo typings', () => {
	// The plugin is Kotlin and the app calls it by name: a call the typings have and the plugin
	// lacks rejects only on a device.
	const kotlin = read(
		'native/device-io/android/src/main/java/kr/potatosalad775/unipeq/deviceio/DeviceIoPlugin.kt'
	);
	const typings = read('src/lib/transports/native/device-io.ts');
	const declared = typings.slice(typings.indexOf('export interface DeviceIoPlugin'));

	it('declare the calls the plugin has', () => {
		const methods = [...kotlin.matchAll(/@PluginMethod[^\n]*\s+(?:@[^\n]*\s+)*fun (\w+)/g)].map(
			(m) => m[1]
		);
		const calls = [...declared.matchAll(/^\t(\w+)\(/gm)].map((m) => m[1]);
		expect(methods.length).toBeGreaterThan(0);
		expect(calls.filter((name) => name !== 'addListener').sort()).toEqual(methods.sort());
	});

	it('declare the events the plugin sends', () => {
		// A set: the plugin may send one event from several places.
		const sent = [...new Set([...kotlin.matchAll(/notifyListeners\("(\w+)"/g)].map((m) => m[1]))];
		const heard = [...declared.matchAll(/event: '(\w+)'/g)].map((m) => m[1]);
		expect(sent.length).toBeGreaterThan(0);
		expect(heard.sort()).toEqual(sent.sort());
	});
});
