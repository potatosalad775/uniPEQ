# uniPEQ design system

How the app should look and why. This is **version 2, the redesign target** (December 2026): a
device sidebar on desktop, a profile switcher and a docked band editor on the phone, and one
meaning per colour. It leads the code: v1.4.7 still ships the old shell and token values, and
[Redesign: decided, not yet in code](#redesign-decided-not-yet-in-code) lists what is left. New
work follows this document; a screen that has not been redesigned yet keeps working as it is until
its step lands. When something is missing, add it to the tokens or an atom first, then use it.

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
has two strengths. A control you pick one of (chip, segment, band chip, mode button, device
profile) fills with `primary`. A current row in a list or table (a saved profile, a band, an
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
`text-base` 16/24, `text-lg` 18/28, plus 36/44 (the value readout), 11 px (badges) and 10 px (graph
labels, the xs Button). Weights 400, 500 (`font-medium`, controls), 600 (`font-semibold`, titles
and values); no bold. Numbers that change in place use `tabular-nums`.

| style | classes | where |
|---|---|---|
| title | `text-lg font-semibold` | profile name, dialog, empty state |
| readout | 36/44 `font-semibold tabular-nums` | the value being edited in the band editor |
| sheet title | `text-base font-semibold` | bottom sheets |
| body | `text-sm`, `touch:text-base` | rows, menu items, descriptions, toasts |
| label | `text-sm font-medium` / `text-xs font-medium` | md / sm Buttons, chips, segments, tabs |
| caption | `text-xs text-base-content/70` | row descriptions, hints |
| section heading | `text-xs font-semibold tracking-wide uppercase text-primary` | above a ListSection and each sidebar group |

## Space, size, shape

- 4 px grid. The page gutter is `px-4` on every edge; the default gap is `gap-2`; rows and menu
  items pad `px-3`/`px-4`.
- **Touch is a pointer, not a width.** The `touch:` variant (`pointer: coarse`) grows every control
  to a finger target: 48 px default, 56 px list rows, band chips and mode buttons, 40 px secondary, 32 px only inside a larger
  tappable row. A mouse keeps the compact sizes.
- A Button's size comes from its `size` prop, never from `class` **(checked:
  `button-sizes.spec.ts`)**. A missing size goes into `Button.svelte`.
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
  sheet; the DeviceBar pinned at the bottom, which opens the Device screen. Only the header and the
  DeviceBar are pinned.
- **Desktop (`wide:`):** a 320 px Sidebar (app name, device card, Tabs "EQ profiles | Device
  settings", Settings at the foot) and a main area with a header row (profile name, status line,
  undo, redo, ⋮), then the graph over the BandEditor (at least 480 px, grows) beside the BandTable
  (at least 340 px, grows to a third; drops below when there is no room).
- Device things live with the device: the DeviceBar on a phone, the Sidebar on desktop. No device
  controls along a top bar.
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
  The value wheel follows the finger 1:1 and coasts briefly on release. `prefers-reduced-motion` turns it all off; animations pause in the background.
- Hover `bg-base-content/5`, pressed or highlighted `/10`, selected `primary`, focus
  `focus-visible:ring-2 ring-accent` on every control, Input included (inset on rows and the
  wheel), disabled `opacity-50 cursor-not-allowed`, busy `aria-busy="true"`.
- Text selection is off outside inputs.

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
| One of many, or long names | a select that opens a `SelectMenu` (mouse) or an `OptionList` in a `Sheet` (touch); names wrap, never truncate | a truncated row |
| A device setting | `ControlRow`: switch, segments or select inline; stacked with a full-width select when a value is long | |
| On/off | `Switch` in a `ListRow` with `for` | |
| A band value (gain, frequency, Q) | `ValueWheel`: a flat ruler tape, 132 px on a phone, 56 px beside a number box on desktop | a short slider |
| A coarse number | `Slider` | |
| The selected band | `BandEditor`, docked: readout, wheel and Gain / Frequency / Q modes (phone); three fields (desktop) | a sheet over the graph |
| Picking a band | `BandStrip` (phone), `BandTable` (desktop, scrolls inside its card) | |
| Switching EQ profile | `ProfileSwitcher` in the phone header; the profile lists in the `Sidebar` | a separate tab |
| Text | `Input` | |
| A settings list | `ListSection` of `ListRow`s; the whole row is the target | a small button at the end of a pressable row |
| A status pill | `Badge` (not pressable) | |
| More actions | `Menu` + `MenuItem`, destructive last after a `MenuSeparator` | |
| A blocking decision | `ModalDialog`: cancel then action, right-aligned | |
| A panel of controls | `Sheet` (modal; `modal={false}` when the page behind must stay live) | |
| A transient result | `noticeStore` → `Toast` | |
| Device and sync state | `DeviceBar` (phone), the `Sidebar` device card and the header status line (desktop): one status line and live region | a toast, a second status line, a top bar |
| Nothing to show yet | the `EqEmptyState` layout: icon disc, title, sentence, a primary and a ghost action | |
| An explanation | `InfoPopover` | |

Every Menu, Sheet and ModalDialog closes on Android back (`onBack`); a new overlay must too.

## Before calling a screen done

Both themes, both pointers (mouse and `touch:`), both layouts (phone and `wide:`), a small and a
large device (5 bands and 32), text at 4.5:1 in each theme, and `npm run check`, `npm run lint`, `npm test`.

## Redesign: decided, not yet in code

What v1.4.7 still has to change to match this document, in the order that keeps each step small.
The design system page has a card and rules for every new component.

1. **Tokens** (`theme.css`, `layout.css`):
   - light `success` `oklch(48% 0.15 145)`, `warning` `oklch(51% 0.12 70)`, `info`
     `oklch(48% 0.14 240)`, `error` `oklch(52% 0.21 20)`; dark `error` `oklch(75% 0.17 13.428)`;
   - remove `secondary` and `secondary-content`;
   - add `overlay` (`rgb(0 0 0 / 0.4)` light, `0.55` dark) and `thumb` (`#ffffff`).
2. **Atoms:**
   - Button: drop the `secondary` and `accent` variants; `activeOnOpen` becomes the pressed wash.
   - SegmentedControl: selected is `primary`.
   - Input: 2 px focus ring.
   - Badge: tint at 10%.
   - Switch and Slider thumbs `bg-thumb`; Sheet and ModalDialog scrims `bg-overlay`.
   - EqGraph: draw with the `graph-*` tokens.
   - Skeleton: translate `aria-label="Loading"`.
   - Move text at `base-content/60` to `/70`.
   - Extend `conventions.spec.ts` to fail `bg-black/*`, `bg-white` and `text-base-content/60`.
3. **New atoms and components:** Tabs, OptionList, ValueWheel, the stacked ControlRow; then
   BandStrip, BandEditor, BandTable, ProfileSwitcher, DeviceBar, Sidebar.
4. **Screens:** replace `AppShell`'s tab bar and rail with the phone shell and the desktop
   sidebar; move profiles, device settings and app settings to their new homes; dock the band
   editor; remove the `max-w-6xl` cap.

Still open: no tooltip beyond the native `title` (InfoPopover stays the pattern); no checkbox atom
until multi-select is needed; the value wheel's drag feel has to be tuned on a real phone.
