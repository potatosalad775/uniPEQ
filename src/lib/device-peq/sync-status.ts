/**
 * What the EQ tab's sync bar and the device chip's dot say: whether the device has
 * the EQ on screen, and the one action that would change that.
 *
 * `panelStatus` still ranks the device's own messages; this adds what happens around it: the
 * write under way, an auto-write waiting to fire, a device that needs reconnecting, and the
 * Write button for manual mode.
 */
import * as m from '#lib/paraglide/messages.js';
import { panelStatus, type PanelStatusInput } from './panel-status';
import type { DeviceOperation } from './types';

/** `busy`: a read or write is under way; `pending`: an auto-write is waiting to fire. */
export type SyncTone = 'muted' | 'success' | 'warning' | 'error' | 'busy' | 'pending';

export type SyncAction = 'read' | 'write' | 'review' | 'reconnect' | 'connect';

export interface SyncStatus {
	tone: SyncTone;
	text: string;
	/** The bar's buttons, the main one last. */
	actions?: SyncAction[];
	/** While `pending`: when the auto-write fires (`Date.now()` ms). */
	dueAt?: number;
}

export interface SyncInput extends PanelStatusInput {
	connected: boolean;
	/** The device the EQ is edited for, still named after it disconnected; null before any. */
	knownDevice: string | null;
	/** The operation under way, or null. */
	operation: DeviceOperation | null;
	needsReconnect: boolean;
	/** The device is being opened again (after it restarted to save, or the Reconnect press). */
	reconnecting: boolean;
	/** When the waiting auto-write fires, or null. */
	autoDueAt: number | null;
	/** Write would reach a writable preset now. */
	canWrite: boolean;
	/** Read would reach the target preset now. */
	canRead: boolean;
	/** The list holds changes the device never got, from before a disconnect or a preset change. */
	unwritten: boolean;
	/** Writes wait for the volume warning to be answered: auto-write counts nothing down. */
	consentPending?: boolean;
}

/** What the bar says while an operation runs: every operation has its line. */
const BUSY: Record<DeviceOperation, () => string> = {
	read: m.device_peq_reading,
	write: m.device_peq_writing,
	switch: m.device_peq_switching,
	control: m.device_control_setting,
	preset: m.device_peq_presets_updating,
	eq: m.device_peq_eq_switching
};

/**
 * Null before any device: the bar hides, and the chip offers to connect. After a disconnect the
 * list stays on screen, read-only, so the bar says so and offers to connect.
 */
export function syncStatus(s: SyncInput): SyncStatus | null {
	if (!s.connected) {
		if (s.knownDevice === null) return null;
		const text = m.sync_disconnected({ device: s.knownDevice });
		return { tone: 'warning', text, actions: ['connect'] };
	}
	if (s.needsReconnect) {
		// The write's own message says why ("Saved. The device restarts…"), or what broke.
		if (s.reconnecting) return { tone: 'busy', text: s.message ?? m.device_peq_reconnecting() };
		const text = s.message ?? m.device_peq_reconnect_prompt();
		return { tone: s.messageIsError ? 'error' : 'warning', text, actions: ['reconnect'] };
	}
	if (s.operation) return { tone: 'busy', text: BUSY[s.operation]() };
	const failed = !!s.message && s.messageIsError;
	if (s.autoDueAt !== null && !failed) {
		return { tone: 'pending', text: m.sync_pending(), dueAt: s.autoDueAt };
	}
	// Auto-write sends whatever differs. Between an edit and its countdown (the countdown starts
	// in an effect, a frame after the edit shows) and while a write is planned, that is still
	// "shortly", not "changed": said for one frame, the line would flash at each step of a drag.
	// A notice that stops the write (paused, built in, out of reach, the EQ off, clipping, the
	// volume warning) still comes first.
	const writes =
		s.autoWriting &&
		s.inSync === false &&
		!failed &&
		!s.autoPaused &&
		!s.autoClipRisk &&
		!s.builtIn &&
		!s.unreachable &&
		!s.eqOffBy &&
		!s.consentPending;
	if (writes) return { tone: 'pending', text: m.sync_pending() };
	const status = panelStatus(s);
	const out: SyncStatus = status ?? { tone: 'muted', text: '' };
	if (status?.action === 'review') return { ...out, actions: ['review'] };
	const urgent = status?.tone === 'error' || status?.tone === 'warning';
	// Nothing read or written since connecting: the device's own EQ is one press away, and in
	// manual mode so is sending this one. A notice about where the device is (a built-in preset,
	// one out of reach) still comes first.
	const notice = urgent || s.builtIn || s.unreachable;
	// Changes from before a disconnect or a preset change weren't read over: send
	// them, or take the device's. Auto-write doesn't decide this for the user.
	if (s.inSync === null && s.unwritten && !notice && (s.canRead || s.canWrite)) {
		const actions: SyncAction[] = [];
		if (s.canRead) actions.push('read');
		if (s.canWrite) actions.push('write');
		return { tone: 'warning', text: m.sync_unwritten_kept(), actions };
	}
	if (s.inSync === null && !notice && (s.canRead || s.canWrite)) {
		const actions: SyncAction[] = [];
		if (s.canRead) actions.push('read');
		if (!s.autoWriting && s.canWrite) actions.push('write');
		// What was just done (a control set) is said over the hint; the buttons stay.
		const hint = s.autoWriting
			? m.sync_auto_on()
			: s.canRead
				? m.sync_not_read()
				: m.sync_unwritten();
		return { tone: 'muted', text: s.message ?? hint, actions };
	}
	// Manual mode: whatever the device doesn't have yet is one press away.
	if (!s.autoWriting && s.canWrite && s.inSync === false) {
		return { ...out, text: urgent ? out.text : m.sync_unwritten(), actions: ['write'] };
	}
	return out;
}
