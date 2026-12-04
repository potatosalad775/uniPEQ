import prettier from 'eslint-config-prettier';
import path from 'node:path';
import { includeIgnoreFile } from '@eslint/compat';
import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';
import { loadConfig } from '@sveltejs/load-config';

const svelteConfig = (await loadConfig('./', { traverse: false }))?.config;

const gitignorePath = path.resolve(import.meta.dirname, '.gitignore');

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
		ignores: ['src/lib/platform/**', 'src/lib/transports/native/**', '**/*.spec.ts'],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							group: ['@capacitor/*', 'uni-peq-device-io'],
							message:
								'Capacitor stays in src/lib/platform and src/lib/transports/native. Export a function from there that is a no-op on the web, so callers never branch on the platform.'
						}
					]
				}
			]
		}
	},
	{
		files: ['src/**'],
		ignores: ['src/lib/stores/eq-store.svelte.ts'],
		rules: {
			'no-restricted-syntax': [
				'error',
				{
					selector: "AssignmentExpression[left.object.name='eqStore']",
					message:
						'Edit the EQ through an eqStore method (update, add, remove, replace, load, open, …): each is an undo step. An assignment skips the history.'
				}
			]
		}
	}
);
