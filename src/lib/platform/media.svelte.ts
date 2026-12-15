/**
 * The two questions a component may ask about the screen. Layout switches on `wide` (the one
 * breakpoint, `wide:` in layout.css); what a control is sized and opened for switches on `coarse`
 * (a finger, the `touch:` variant). Prefer the CSS variants: these are for the places where the
 * two layouts are different components, not different classes.
 */
import { MediaQuery } from 'svelte/reactivity';

/** At or past the `wide:` breakpoint: the sidebar layout. */
export const wide = new MediaQuery('min-width: 56.25rem');

/** A coarse pointer, as `touch:` matches it. */
export const coarse = new MediaQuery('pointer: coarse');

/** The user asked for less motion. */
export const reducedMotion = new MediaQuery('prefers-reduced-motion: reduce');
