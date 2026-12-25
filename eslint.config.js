import prettier from 'eslint-config-prettier';
import path from 'node:path';
import { includeIgnoreFile } from '@eslint/compat';
import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';
import { loadConfig } from '@sveltejs/load-config';

// Without the build version: it is a timestamp taken at each load, and ESLint hashes the whole
// config into its cache key, so with it no Svelte file would ever hit the cache.
const { version: _version, ...svelteConfig } =
	(await loadConfig('./', { traverse: false }))?.config ?? {};

const gitignorePath = path.resolve(import.meta.dirname, '.gitignore');

const capacitorMessage =
	'Capacitor stays in src/lib/platform and src/lib/transports/native. Export a function from there that is a no-op on the web, so callers never branch on the platform.';

/** Writes to eqStore or into what it holds: `=`, `++`, and a Svelte `bind:`. */
const eqStoreWrites = [
	"AssignmentExpression[left.object.name='eqStore']",
	"AssignmentExpression[left.object.object.name='eqStore']",
	"AssignmentExpression[left.object.object.object.name='eqStore']",
	"UpdateExpression[argument.object.name='eqStore']",
	"SvelteDirective[kind='Binding'] > MemberExpression[object.name='eqStore']"
].map((selector) => ({
	selector,
	message:
		'Edit the EQ through an eqStore method (update, add, remove, replace, load, open, …): each is an undo step. An assignment skips the history.'
}));

export default defineConfig(
	includeIgnoreFile(gitignorePath),
	{
		// Native projects aren't JS.
		ignores: ['android/**', 'native/**']
	},
	js.configs.recommended,
	ts.configs.recommended,
	svelte.configs.recommended,
	prettier,
	svelte.configs.prettier,
	{
		languageOptions: {
			globals: { ...globals.browser, ...globals.node },
			parserOptions: { tsconfigRootDir: import.meta.dirname }
		},
		rules: {
			// typescript-eslint recommends against no-undef on TypeScript projects.
			'no-undef': 'off',
			'@typescript-eslint/no-unused-vars': [
				'warn',
				{ argsIgnorePattern: '^_', varsIgnorePattern: '^_' }
			]
		}
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
		languageOptions: {
			parserOptions: {
				projectService: true,
				tsconfigRootDir: import.meta.dirname,
				extraFileExtensions: ['.svelte'],
				parser: ts.parser,
				svelteConfig
			}
		},
		rules: {
			// `let { open = $bindable(false) } = $props()` reads as a dead initializer to this rule.
			'no-useless-assignment': 'off'
		}
	},
	{
		files: ['src/**'],
		ignores: ['src/lib/stores/eq-store.svelte.ts'],
		rules: { 'no-restricted-syntax': ['error', ...eqStoreWrites] }
	},
	{
		files: ['src/**'],
		ignores: ['src/lib/platform/**', 'src/lib/transports/native/**', '**/*.spec.ts'],
		rules: {
			'no-restricted-imports': [
				'error',
				{ patterns: [{ group: ['@capacitor/*', 'uni-peq-device-io'], message: capacitorMessage }] }
			],
			// no-restricted-imports doesn't see import(). This replaces the block above for these
			// files, so it repeats the eqStore selectors.
			'no-restricted-syntax': [
				'error',
				...eqStoreWrites,
				{
					selector: 'ImportExpression[source.value=/^(@capacitor\\u002F|uni-peq-device-io$)/]',
					message: capacitorMessage
				}
			]
		}
	}
);
