/**
 * What the band strip and the band table both say about each band beyond its numbers: whether the
 * device won't take it as it is, and whether it is in use (off its flat default).
 */
import { flatBand, isPastMaxBands, sameFilters } from '#lib/eq/eq-constraint.js';
import { eqConstraintStore } from '#lib/stores/eq-constraint-store.svelte.js';
import { eqStore } from '#lib/stores/eq-store.svelte.js';

/** The device won't take band `i` as it is: a field off its limits, or a band past its count. */
export function isFlagged(i: number): boolean {
	const v = eqConstraintStore.violations[i];
	return (
		(!!v && (v.type || v.freq || v.q || v.gain)) || isPastMaxBands(i, eqConstraintStore.profile)
	);
}

/** Band `i` sits at its flat default: there, and doing nothing. */
export function isUnused(i: number): boolean {
	const filter = eqStore.filters[i];
	if (!filter) return false;
	const { profile, slots } = eqConstraintStore;
	return sameFilters([filter], [flatBand(filter, profile, slots[i] ?? i)]);
}

/** How many bands are in use. */
export function usedCount(): number {
	return eqStore.filters.filter((_, i) => !isUnused(i)).length;
}
