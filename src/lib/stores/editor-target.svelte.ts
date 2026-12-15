/**
 * What the docked editor is on: a band (the graph's selected node, `eqStore.selected`), the preamp,
 * or nothing. The preamp is no band, so its turn is kept here; a band picked anywhere (a node, the
 * band strip, the band table) takes the editor back.
 */
import { eqConstraintStore } from './eq-constraint-store.svelte';
import { eqStore } from './eq-store.svelte';

class EditorTarget {
	#preamp = $state(false);

	/** A band's index, `'preamp'` where the device takes one by hand or by Auto, or null. */
	get current(): number | 'preamp' | null {
		if (eqStore.selected !== null) return eqStore.selected;
		return this.#preamp && eqConstraintStore.preamp.kind === 'slider' ? 'preamp' : null;
	}

	selectBand(index: number): void {
		this.#preamp = false;
		eqStore.select(index);
	}

	selectPreamp(): void {
		eqStore.select(null);
		this.#preamp = true;
	}

	clear(): void {
		this.#preamp = false;
		eqStore.select(null);
	}
}

export const editorTarget = new EditorTarget();
