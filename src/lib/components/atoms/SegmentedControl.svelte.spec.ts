import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
// What it checks is the layout, so it needs the app's styles.
import '../../../routes/layout.css';
import SegmentedControl from './SegmentedControl.svelte';

describe('SegmentedControl', () => {
	it('keeps each label on one line where the control is as wide as its labels', async () => {
		const { container } = await render(SegmentedControl, {
			value: 'a',
			label: 'USB mode',
			options: [
				{ value: 'a', label: 'UAC 2.0 mode' },
				{ value: 'b', label: 'UAC 1' }
			]
		});
		// As at a row's end: no wider than it has to be.
		container.style.width = 'max-content';
		const lines = page
			.getByRole('radio')
			.elements()
			.map((el) => {
				const range = document.createRange();
				range.selectNodeContents(el);
				return range.getClientRects().length;
			});
		expect(lines).toEqual([1, 1]);
	});
});
