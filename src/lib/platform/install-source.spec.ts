import { describe, expect, it } from 'vitest';
import { isStoreInstaller } from './install-source';

describe('isStoreInstaller', () => {
	it('knows the F-Droid clients and Obtainium', () => {
		expect(isStoreInstaller('org.fdroid.fdroid')).toBe(true);
		expect(isStoreInstaller('org.fdroid.fdroid.privileged')).toBe(true);
		expect(isStoreInstaller('com.machiav3lli.fdroid')).toBe(true);
		expect(isStoreInstaller('dev.imranr.obtainium')).toBe(true);
	});

	it('takes the system installer, adb and unknown apps for a sideload', () => {
		expect(isStoreInstaller('com.google.android.packageinstaller')).toBe(false);
		expect(isStoreInstaller('com.android.chrome')).toBe(false);
		expect(isStoreInstaller(null)).toBe(false);
	});
});
