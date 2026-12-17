/**
 * One number the docked editor edits (a band's frequency, gain or Q, the preamp's level), as its
 * two layouts take it: the phone's tabs and wheel (`FieldModes`) and the desktop's
 * field with a number box and a tape (`BandField`).
 */
import type { Domain } from '@potatosalad775/eqcaps-core';
import type { WheelChange } from '#lib/components/atoms/ValueWheel.svelte';
import { roundField, shownField, type BandField } from './nudge';
import type { WheelScale } from './wheel-scale';

export interface FieldSpec {
	field: BandField;
	/** Whose number it is (a band, on a channel): another gets a new wheel, so no coast reaches it. */
	target: string;
	label: string;
	unit: string;
	value: number;
	domain: Domain;
	/** The device fixes the value: shown, not edited. */
	locked?: boolean;
	/** The value is outside what the device takes. */
	violation?: boolean;
	/** The filter type doesn't use this field (gain on a low pass): shown off, not hidden. */
	unused?: boolean;
	/** Shown but held (the preamp while it follows the bands). */
	disabled?: boolean;
	/** `history` as `eqStore.update` takes it: true is one undo step, a string a coalesce key. */
	onChange: (value: number, history: boolean | string) => void;
}

/** A wheel's change as an edit: a whole drag is one undo step, held keys another. */
export function applyWheel(
	spec: FieldSpec,
	scale: WheelScale,
	value: number,
	change: WheelChange
): void {
	const next = scale.scale === 'log' ? roundField(spec.field, value) : value;
	const history = change === 'start' ? true : change === 'move' ? false : `key-${spec.field}`;
	spec.onChange(next, history);
}

/** A tick's label on the wheel: short, as the graph's axis writes them. */
export function tickLabel(field: BandField, value: number): string {
	if (field === 'freq') {
		return value < 1000 ? String(Math.round(value)) : `${Math.round(value / 10) / 100}k`;
	}
	const shown = shownField(field, roundField(field, value));
	return field === 'gain' && shown > 0 ? `+${shown}` : String(shown);
}

/** The value as a screen reader says it: "-2.5 dB". */
export function valueText(spec: Pick<FieldSpec, 'field' | 'value' | 'unit'>): string {
	const shown = shownField(spec.field, spec.value);
	return spec.unit ? `${shown} ${spec.unit}` : String(shown);
}
