/** MOCK ONLY: which wheel-selector variant to render (?v=a|b|c), `base` is today's. */
export const mockVariant: string =
	(typeof location !== 'undefined' && new URLSearchParams(location.search).get('v')) || 'base';
const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
/** MOCK ONLY: a short screen (a 4.7-inch player) gets the compact density. */
export const mockShort = typeof innerHeight !== 'undefined' && innerHeight <= 700 && mockVariant !== 'base';
/** MOCK ONLY: ?ch=0 hides the per-channel row, as on a device without one. */
export const mockNoChannels = q?.get('ch') === '0';
