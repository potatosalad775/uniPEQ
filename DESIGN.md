# uniPEQ design system

How the app looks and why. This is **version 2** (December 2026): a device sidebar on desktop, a
profile switcher and a docked band editor on the phone, and one meaning per colour. The code
follows it; [Still open](#still-open) lists what is left to settle. When something is missing, add
it to the tokens or an atom first, then use it.

The browsable version, with previews of every token and component in both themes, is the
[uniPEQ design system page](https://claude.ai/artifact/K2SuSKX6uuqaXVxa9LWdy7) (private to the
maintainer).

The rules the tests already enforce are marked **(checked)**.

## Product and voice

A precise tool for people tuning their own audio gear: phone-first, Android (Capacitor) and web,
with a desktop layout at 900 px.

- Calm and exact: neutral surfaces, one blue for action and selection. The EQ curve is the loudest thing on
  screen.
- Say what happened, then what to do: "FiiO KA17 is disconnected. Connect it to edit." Sentence
  case, the device by name.
- Buttons are verbs: Write, Connect, Review and write. No "OK".
- Every string goes through Paraglide (`messages/en.json`); no hard-coded UI text, an `aria-label`
  included.

## Colour

Semantic tokens in OKLCH with a light and a dark value each: `src/lib/styles/theme.css`, mapped to
Tailwind utilities in `src/routes/layout.css`. No palette shade or hex value in a component, as
neither has a dark counterpart **(checked)**.

| role | tokens | Tailwind |
|---|---|---|
| Page | `base-200` | `bg-base-200` (body) |
| Raised surfaces: cards, sheets, menus, bars, the graph | `base-100` | `bg-base-100` |
| Recessed fills: muted Button, neutral Badge | `base-300` | `bg-base-300` |
| Ink | `base-content` | `text-base-content` |
| The one action colour, the EQ curve, **every selected state** | `primary` / `primary-content` | `bg-primary` |
| The focus ring, and nothing else | `accent` | `ring-accent` |
| Status | `success`, `warning`, `error`, `info` (+ `-content`) | |
| Toast | `neutral` / `neutral-content` | |
| Scrim behind sheets and dialogs; switch and slider thumb | `overlay`; `thumb` | `bg-overlay`, `bg-thumb` |
| SVG graph | `graph-grid-major`, `-minor`, `-axis-label`, `-grid-text`, `-baseline` | `fill-graph-grid-text` |

There is no `secondary`: a second emphasis is `outline` or `muted`, not a second hue. Selection
has two strengths. A control you pick one of (chip, segment, band chip, field tab, device
profile) fills with `primary`; a picked field tab whose value the device won't take fills with
`error` instead. A current row in a list or table (a saved profile, a band, an
option, a tab) takes a `primary` wash at 10–12% and keeps its ink.

Every status colour reads as text on `base-100` at 5.3:1 or better in both themes, carries its
`-content` at 5.4:1 or better, and passes 4.5:1 as a Badge on its own 10% tint.

Quieter ink is `base-content` at an opacity, never a grey:

| opacity | for |
|---|---|
| `/80` | secondary emphasis, the neutral Badge |
| `/70` | the quietest text: secondary text, descriptions, captions, trailing values, inactive tabs |
| `/60` | not a text colour (3.9:1 in dark); only the major ticks of the value wheel |
| `/40` | inert dots, minor ruler ticks |
| `/20` | control borders, switch and slider tracks |
| `/15` | chip and popover borders |
| `/10` | hairlines, pressed and highlighted wash |
| `/5` | hover wash |

## Type

Pretendard Variable, then the system stack. Tailwind sizes: `text-xs` 12/16, `text-sm` 14/20,
`text-base` 16/24, `text-lg` 18/28, plus `text-2xl` 24/32 (the value readout), 11 px (badges) and 10 px (graph
labels). Weights 400, 500 (`font-medium`, controls), 600 (`font-semibold`, titles
and values); no bold. Numbers that change in place use `tabular-nums`.

| style | classes | where |
|---|---|---|
| title | `text-lg font-semibold` | profile name, dialog, empty state |
| readout | `text-2xl` 24/32 `font-semibold tabular-nums` | the value being edited: the picked field tab of the phone's band editor |
| sheet title | `text-base font-semibold` | bottom sheets |
| body | `text-sm`, `touch:text-base` | rows, menu items, descriptions, toasts |
| label | `text-sm font-medium` / `text-xs font-medium` | md / sm Buttons, chips, segments, tabs |
| caption | `text-xs text-base-content/70` | row descriptions, hints |
| section heading | `text-xs font-semibold tracking-wide uppercase text-primary` | above a ListSection and each sidebar group |

## Space, size, shape

- 4 px grid. The page gutter is `px-4` on every edge; the default gap is `gap-2`; rows and menu
  items pad `px-3`/`px-4`.
- **Touch is a pointer, not a width.** The `touch:` variant (`pointer: coarse`) grows every control
  to a finger target: 48 px default, 56 px list rows, 40 px secondary, 32 px only inside a larger
  tappable row. Band chips (48 to 56 px) and field tabs (56 to 64 px) follow the screen's height. A mouse keeps the compact sizes.
- A Button's size comes from its `size` prop, never from `class` **(checked:
  `button-sizes.spec.ts`)**. A missing size goes into `Button.svelte`.
- Fixed sizes the layout shares are variables in `layout.css`: `--sidebar-width`, the two column
  minimums (`--editor-column-min`, `--band-column-min`), `--tape-height`, `--band-strip-item` and
  `--graph-min`.
- **A short screen is not a breakpoint.** The phone's EQ screen has to fit a 4.7-inch player
  (375 × 667 with a navigation bar) as well as a large phone, so the sizes that decide it follow
  the screen's height between two limits, with `clamp()` on `dvh`, reaching the larger one at
  about 780 px: `--wheel-height` (88 to 132 px), `--field-tab-height`, `--band-strip-height` and
  `--eq-gap`. No `max-height` media query, no second set of classes.
- Radius: `rounded-md` controls, `rounded-lg` popovers and the toast, `rounded-xl` cards, band
  chips and the value wheel, `rounded-t-2xl` sheets, `rounded-full` chips, badges, switches, the
  profile switcher and every Button under touch.
- Surfaces separate by colour and hairlines, not shadows. Shadows only on what floats: menus and
  popovers `shadow-xl`, dialogs `shadow-2xl`, the toast `shadow-lg`, sheets their own upward
  shadow. The sidebar and the device bar do not float: a hairline only.

## Layout

The app is one working screen, the EQ. Profiles, device settings and app settings are reached
from it; there is no tab bar and no rail.

- One breakpoint, `wide:` (56.25rem). No `sm:`/`md:`/`lg:` or arbitrary widths **(checked)**. Past
  `wide:`, panels arrange themselves by wrapping on their own minimum widths, not by a second
  breakpoint, and nothing caps the width.
- **Phone, top to bottom:** a header with the ProfileSwitcher on the left and undo, redo and ⋮ (app
  settings) on the right; the EqGraph; the BandStrip; the BandEditor docked on the page, not in a
  sheet; the DeviceBar pinned at the bottom, which opens the Device screen (a route, `/device`, as Settings
  is: Back returns to the EQ). The graph takes the height the rest leaves, never under
  `--graph-min` (104 px), so the whole band editor is in view without scrolling: a control under
  the fold is a control people don't find. Only when the graph is down to its least height does
  the part under it scroll. The header, the graph and the DeviceBar hold still.
- A graph under 200 px tall fits its dB range to the EQ (from ±6 dB, with 1 dB of room) instead of
  the device's whole range, so a short graph still shows a change of 1 dB. A taller one keeps the
  steady range.
- **Desktop (`wide:`):** a 320 px Sidebar (app name, device card, Tabs "EQ profiles | Device
  settings", Settings at the foot) and a main area with a header row (profile name, status line,
  undo, redo, ⋮), then the graph over the BandEditor (at least 480 px, grows) beside the BandTable
  (at least 340 px, grows to a third; drops below when there is no room).
- Device things live with the device: the DeviceBar on a phone, the Sidebar on desktop. No device
  controls along a top bar.
- The device card ends with Disconnect, a quiet full-width ghost Button under Read and Write:
  found without being in the way of the name.
- Long device lists are the normal case: design for 32 bands, 8 filter types, 10 device profiles
  and 11 controls with names like "F-8 Minimum Phase Slow Roll-off Low Dispersion" (Fosi DS3,
  Topping DX5 II), then check that 5 bands still looks intended.
- Edge to edge on Android: pad with `--inset-*`, never a raw `env(safe-area-inset-*)`
  **(checked)**.
- The shell never scrolls; each region scrolls itself (`PageBody`, the sidebar body, the
  BandTable). Every scroller gets
  `overscroll-contain` on its axis **(checked)**.
- z-order: `z-10` a focused segment, `z-30` a non-modal sheet, `z-40` the toast, `z-50` scrims,
  dialogs, modal sheets, menus.

## Motion and states

- 150 ms colour transitions on every control (instant while pressed on touch), 150 ms fades,
  sheets rise in 200 ms on `cubic-bezier(0.2, 0, 0, 1)`, the status line cross-fades in 150 ms.
  The value wheel follows the finger 1:1 and coasts briefly on release. The phone's status line is
  one line: a text too long for it slides to its end and back once, then rests. `prefers-reduced-motion` turns it all off; animations pause in the background.
- Hover `bg-base-content/5`, pressed or highlighted `/10`, selected `primary`, focus
  `focus-visible:ring-2 ring-accent` on every control, Input included (inset on rows and the
  wheel), disabled `opacity-50 cursor-not-allowed`, busy `aria-busy="true"`.
- Text selection is off outside inputs.
- Scrollbars: a mouse gets a thin one in the theme's ink; a finger keeps the platform's overlay
  one. A row that scrolls sideways (the band strip, chips) shows none (`scrollbar-none`): its
  items run under the edge, faded, which says there are more.

## Icons

Lucide (`@lucide/svelte`): `size-4` inline and in buttons, `size-5` in the device bar and option checks,
`size-3` in badges. Decorative icons get `aria-hidden="true"`; an icon-only Button names itself in
`title`. The app icon is `resources/icon.svg`, rendered by `npm run icons`; don't redraw it.

## Components

bits-ui primitives styled with Tailwind inside each atom (`src/lib/components/atoms/`). Reach for
one before writing markup.

| need | use | not |
|---|---|---|
| An action | `Button` (one `primary` per surface; `ghost`/`muted` for cancel; `destructive` only to confirm a delete) | a styled `<div>` |
| One of 2–4 short options that sets a value | `SegmentedControl` (selected = `primary`) | tabs |
| Switching between panels in one place | `Tabs` | a SegmentedControl, app navigation |
| One of up to five, short labels | `ChipGroup` (scrolls sideways) | |
| One of many, or long names | `Select`: your trigger, a `SelectMenu` under a mouse, an `OptionList` in a `Sheet` under touch; names wrap, never truncate | a truncated row |
| A device setting | `ControlRows`: switch, segments or select inline; stacked with a full-width select when a value is long (`choiceShape` decides) | |
| On/off | `Switch` in a `ListRow` with `for` | |
| A band value (gain, frequency, Q) | `ValueWheel`: a flat ruler tape, `size="wheel"` (88 to 132 px) on a phone, `size="tape"` (56 px) under a number box on desktop. It snaps to round numbers, the ones the arrow keys step through (`fieldTicks`) | a short slider; steps counted from the minimum, which land on 113 and 131 Hz |
| A coarse number | `Slider` | |
| The selected band | `BandEditor`, docked. Phone: Gain / Frequency / Q as tabs that each show their value, over one wheel; the picked tab is the readout, and a second tap opens it as a number box. The filter type is a select that shows the type's code (LSC), with the names in its list. Desktop: three fields | a sheet over the graph; a selector under the wheel, where it scrolls out of view; a separate readout |
| Picking a band | `BandStrip` (phone), `BandTable` (desktop, scrolls inside its card) | |
| Switching EQ profile | `ProfileSwitcher` in the phone header; the same `ProfileLists` (the device's, then the app's) in the `Sidebar`. The device's EQ on/off is a `Switch` over that section's heading, never a cell: off is no profile, and its presets are disabled (the usual `opacity-50`) with the one it comes back on still marked: the switch is the one way back on | a separate tab; Off as one more preset |
| Editing the device's own presets | Edit in the section heading turns the grid into the editor until Done: a name is renamed in place, a ✕ on each deletes (after a ModalDialog), a last dashed cell adds | a separate manage sheet or screen |
| An action for a section | one icon Button in its heading (`icon-sm`), opening a `Menu` when there are several (the + over the app's profiles: Save current, Import file, each with a `description`). A menu is as wide as its words, so a long translation wraps there | a row of labelled buttons after the list; full-width action rows |
| A link out of the app that isn't worth a line | `MenuItem href` in a ⋮ `Menu` (the device card's eqcaps links) | a row of text links |
| Text | `Input` | |
| A settings list | `ListSection` of `ListRow`s; the whole row is the target | a small button at the end of a pressable row |
| A status pill | `Badge` (not pressable) | |
| More actions | `Menu` + `MenuItem`, destructive last after a `MenuSeparator` | |
| A blocking decision | `ModalDialog`: cancel then action, right-aligned | |
| A panel of controls | `Sheet` (modal; `modal={false}` when the page behind must stay live) | |
| A transient result | `noticeStore` → `Toast` | |
| Device and sync state | `DeviceBar` (phone), the `Sidebar` device card and the header status line (desktop): one status line and live region; the bar's is one line high, and doesn't repeat the profile's name from the header | a toast, a second status line, a top bar |
| Nothing to show yet | the `EqEmptyState` layout: icon disc, title, sentence, a primary and a ghost action | |
| An explanation | `InfoPopover` | |

Every Menu, Sheet and ModalDialog closes on Android back (`onBack`); a new overlay must too.

## Before calling a screen done

Both themes, both pointers (mouse and `touch:`), both layouts (phone and `wide:`), a small and a
large device (5 bands and 32), text at 4.5:1 in each theme, and `npm run check`, `npm run lint`, `npm test`.

## Still open

- The 4.7-inch player's screen (Fiio JM21) is taken as 375 × 667 CSS px with a 48 px navigation
  bar; that wants checking on the device.
- The value wheel's drag and coast have to be tuned on a real phone; they were set in a desktop
  browser.
- The app says "preset" for an EQ saved in the app or on the device, and "EQ profiles" only in
  the headings that list them. One word everywhere is a copy pass of its own.
- No tooltip beyond the native `title` (InfoPopover stays the pattern); no checkbox atom until
  multi-select is needed.
