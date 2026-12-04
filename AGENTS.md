# uniPEQ — agent notes

Parametric-EQ control app for USB/BT audio devices: SvelteKit + Svelte 5 + Tailwind 4 + bits-ui in
Capacitor 8, on the eqcaps packages. Run `npm run check`, `npm run lint` and `npm test` before a
commit: the lints and `src/conventions.spec.ts` name a broken source rule and its reason.
Why the app behaves as it does: [ARCHITECTURE.md](ARCHITECTURE.md). Builds, Android, releases:
[CONTRIBUTING.md](CONTRIBUTING.md).

## Devices and the EQ

- Protocols, limits and device data are eqcaps' job (`../eqcaps`): a protocol bug or a missing
  device is fixed there, not worked around here. `native/device-io` moves bytes and knows no vendor.
- `src/lib/device-peq/` keeps four invariants: fit before every write; never retarget a read or
  write to another preset; the device's EQ is the document; one status line, the sync bar.
- A new device operation goes into `DeviceOperation` and runs through the service's `#operate`,
  which keeps them one at a time and names the one under way in the bar; it says its result with
  `setStatus`.
- EQ edits go through `eqStore` methods: each is an undo step, or joins one through a coalesce key
  (slider drags, held keys) or `record()` at a gesture's start. Project an edit onto the band's
  slot with `editFilter` first; only Fit (`fitFilters`) folds the whole list onto the device. Limits
  and `editable` come from `eq-constraint-store`.
- The demo device ships in release builds, so the app can be tried (and Play-reviewed) without
  hardware. Only dev-only UI checks `isDebugBuild`.

## UI

- Reach for `src/lib/components/atoms/` before raw elements. On phones follow Android patterns:
  `ListRow`/`ListSection` with the control trailing, `SelectMenu` for one-of-N, `Menu` for
  overflow, `Sheet` for panels, supporting text not popovers. Settings are `ListRow`s with a
  trailing control, not buttons.
- Touch sizing is the `touch:` variant (`pointer: coarse`), not a width.
- Button sizes go by role: `md` for dialog footer and panel actions, `sm` for actions inline in a
  row, bar or list, `icon-sm` for app-bar and sheet-header icons, `icon-xs` for a dismiss ✕ in a
  toast. A raw `<button>` is only for a row-shaped hit area.
- UI strings go in both `messages/en.json` and `messages/ko.json`.
- An overlay that should close on Android back registers with `onBack()` and removes the handler
  when it closes.

## Code

- Comments state the rule and its reason in place.
- A file copied from modernGraphTool starts with a comment naming its source path and commit.
- Component specs load no Tailwind: assert roles, text and behaviour, not layout.
- A spec that hides WebHID deletes `hid` from `Navigator.prototype`: detection is `'hid' in navigator`.
- `src/lib/data/eqcaps-bundle.json` is downloaded (`npm run data:snapshot`), never edited.
- A native dependency change means rechecking the hand-written Android list in
  `scripts/third-party-licenses.ts`.
