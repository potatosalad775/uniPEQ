import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';

// The Presets tab is gone: EQ profiles are switched from the EQ itself (the profile switcher on a
// phone, the sidebar on desktop). An old link or an installed shortcut still lands on the EQ.
export function load(): never {
	redirect(307, resolve('/'));
}
