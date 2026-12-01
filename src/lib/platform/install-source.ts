/**
 * Which app installed this one (the app module's `InstallSource` plugin,
 * InstallSourcePlugin.java). F-Droid ships the same APK as GitHub, byte for byte, so only this
 * tells a copy a store keeps up to date from one nobody updates.
 */
import { registerPlugin } from '@capacitor/core';
import { isNative } from './native';

interface InstallSourcePlugin {
	get(): Promise<{ installer: string | null }>;
}

const InstallSource = registerPlugin<InstallSourcePlugin>('InstallSource');

/**
 * Store clients that update what they install: F-Droid and its privileged extension, F-Droid
 * Basic, Droid-ify, Neo Store, and Obtainium (which follows GitHub releases itself).
 */
const STORES = new Set([
	'org.fdroid.fdroid',
	'org.fdroid.fdroid.privileged',
	'org.fdroid.basic',
	'com.looker.droidify',
	'com.machiav3lli.fdroid',
	'dev.imranr.obtainium',
	'dev.imranr.obtainium.fdroid'
]);

/**
 * A store installed this copy and will update it. Anything else counts as sideloaded: the system
 * installer (an APK opened from a browser or a file manager), adb, or a store not listed here,
 * which then gets the update notice it doesn't need rather than a sideloader missing theirs.
 */
export function isStoreInstaller(installer: string | null): boolean {
	return installer !== null && STORES.has(installer);
}

/** The installing app's package; null on the web, from adb, or when the system doesn't say. */
export async function installerPackage(): Promise<string | null> {
	if (!isNative) return null;
	try {
		return (await InstallSource.get()).installer ?? null;
	} catch {
		return null;
	}
}
