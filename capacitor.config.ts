import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
	appId: 'kr.potatosalad775.unipeq',
	appName: 'uniPEQ',
	webDir: 'dist',
	plugins: {
		// layout.css reads the injected `--safe-area-inset-*`; Capacitor 9 defaults to 'native'.
		SystemBars: { insetsHandling: 'css' }
	}
};

export default config;
