/**
 * The one status line, as the app's stores have it now: the device's sync state and the
 * modernGraphTool link, ranked by `statusLine`. The phone's device bar and the desktop header show
 * it (and are its live region); the device card repeats its text.
 */
import { devicePeqService } from '#lib/services/device-peq-service.svelte.js';
import { linkStatus, statusLine, type BarStatus } from './link-status';
import { linkStore } from './link-store.svelte';

/** Null before any device and with no link waiting on something. */
export function barStatus(): BarStatus | null {
	return statusLine(devicePeqService.sync, linkStatus(linkStore));
}
