# uniPEQ design system

How the app looks and why, taken from the code as of v1.4.6. Build new screens from what is here;
when something is missing, add it to the tokens or an atom first, then use it. The browsable
version, with live previews of every token and component in both themes, is the
[uniPEQ design system page](https://claude.ai/artifact/K2SuSKX6uuqaXVxa9LWdy7) (private to the
maintainer). What the code says wins over both.

The rules the tests already enforce are marked **(checked)**.

## Product and voice

A precise tool for people tuning their own audio gear: phone-first, Android (Capacitor) and web,
with a desktop layout at 900 px.

- Calm and exact: neutral surfaces, one blue for action. The EQ curve is the loudest thing on
  screen.
- Say what happened, then what to do: "FiiO KA17 is disconnected. Connect it to edit." Sentence
  case, the device by name.
- Buttons are verbs: Write, Connect, Review and write. No "OK".
- Every string goes through Paraglide (`messages/en.json`); no hard-coded UI text.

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
| The one action colour, the EQ curve, checked states | `primary` / `primary-content` | `bg-primary` |
| Focus rings, the selected segment | `accent` / `accent-content` | `ring-accent` |
| Status | `success`, `warning`, `error`, `info` (+ `-content`) | |
| Toast | `neutral` / `neutral-content` | |
| SVG graph | `graph-grid-major`, `-minor`, `-axis-label`, `-grid-text`, `-baseline` | `fill-graph-grid-text` |

Quieter ink is `base-content` at an opacity, never a grey:

| opacity | for |
|---|---|
| `/80` | secondary emphasis, the neutral Badge |
| `/70` | secondary text, trailing values: the lowest that passes 4.5:1 in both themes |
| `/60` | descriptions, inactive tabs: 4.7:1 light but 3.9:1 dark, so only for text that repeats something said elsewhere |
| `/40` | inert dots |
| `/20` | control borders, switch and slider tracks |
| `/15` | chip and popover borders |
| `/10` | hairlines, pressed and highlighted wash |
| `/5` | hover wash |

## Type

Pretendard Variable, then the system stack. Tailwind sizes: `text-xs` 12/16, `text-sm` 14/20,
`text-base` 16/24, `text-lg` 18/28, plus 11 px (badges) and 10 px (graph labels, the xs Button).
Weights 400, 500 (`font-medium`, controls), 600 (`font-semibold`, titles); no bold.

| style | classes | where |
|---|---|---|
| title | `text-lg font-semibold` | page header, dialog, empty state |
| sheet title | `text-base font-semibold` | bottom sheets |
| body | `text-sm`, `touch:text-base` | rows, menu items, descriptions, toasts |
| label | `text-sm font-medium` / `text-xs font-medium` | md / sm Buttons, chips, segments, tabs |
| caption | `text-xs text-base-content/60`–`/70` | row descriptions, hints |
| section heading | `text-xs font-semibold tracking-wide uppercase text-primary` | above a ListSection only |

## Space, size, shape

- 4 px grid. The page gutter is `px-4` on every edge; the default gap is `gap-2`; rows and menu
  items pad `px-3`/`px-4`.
- **Touch is a pointer, not a width.** The `touch:` variant (`pointer: coarse`) grows every control
  to a finger target: 48 px default, 56 px list rows, 40 px secondary, 32 px only inside a larger
  tappable row. A mouse keeps the compact sizes.
- A Button's size comes from its `size` prop, never from `class` **(checked:
  `button-sizes.spec.ts`)**. A missing size goes into `Button.svelte`.
- Radius: `rounded-md` controls, `rounded-lg` popovers and the toast, `rounded-xl` cards,
  `rounded-t-2xl` sheets, `rounded-full` chips, badges, switches, nav pills and every Button under
  touch.
- Surfaces separate by colour and hairlines, not shadows. Shadows only on what floats: menus and
  popovers `shadow-xl`, dialogs `shadow-2xl`, the toast `shadow-lg`, sheets their own upward
  shadow.

## Layout

- One breakpoint, `wide:` (56.25rem): a bottom tab bar and stacked panels below, a 96 px side rail
  and the graph beside the editor above. No `sm:`/`md:`/`lg:` or arbitrary widths **(checked)**.
- Edge to edge on Android: pad with `--inset-*`, never a raw `env(safe-area-inset-*)`
  **(checked)**.
- The shell never scrolls; each page scrolls its own `PageBody`. Every scroller gets
  `overscroll-contain` on its axis **(checked)**.
- z-order: `z-10` a focused segment, `z-30` a non-modal sheet, `z-40` the toast, `z-50` scrims,
  dialogs, modal sheets, menus.

## Motion and states

- 150 ms colour transitions on every control (instant while pressed on touch), 150 ms fades,
  sheets rise in 200 ms on `cubic-bezier(0.2, 0, 0, 1)`, the sync bar opens in 300 ms.
  `prefers-reduced-motion` turns it all off; animations pause in the background.
- Hover `bg-base-content/5`, pressed or highlighted `/10`, focus `focus-visible:ring-2 ring-accent`
  (inset on rows), disabled `opacity-50 cursor-not-allowed`, busy `aria-busy="true"`.
- Text selection is off outside inputs.

## Icons

Lucide (`@lucide/svelte`): `size-4` inline and in buttons, `size-5` in the nav and the sync bar,
`size-3` in badges. Decorative icons get `aria-hidden="true"`; an icon-only Button names itself in
`title`. The app icon is `resources/icon.svg`, rendered by `npm run icons`; don't redraw it.

## Components

bits-ui primitives styled with Tailwind inside each atom (`src/lib/components/atoms/`). Reach for
one before writing markup.

| need | use | not |
|---|---|---|
| An action | `Button` (one `primary` per surface; `ghost`/`muted` for cancel; `destructive` only to confirm a delete) | a styled `<div>` |
| One of 2–4 short options | `SegmentedControl` | tabs |
| One of many, or long labels | `ChipGroup` (scrolls sideways) | |
| One of N inside a list | `ListRow` + `SelectMenu` | a radio dialog on a sheet |
| On/off | `Switch` in a `ListRow` with `for` | |
| A number | `Slider` (+ number box and steppers: `BandField`) | |
| Text | `Input` | |
| A settings list | `ListSection` of `ListRow`s; the whole row is the target | a small button at the end of a pressable row |
| A status pill | `Badge` (not pressable) | |
| More actions | `Menu` + `MenuItem`, destructive last after a `MenuSeparator` | |
| A blocking decision | `ModalDialog`: cancel then action, right-aligned | |
| A panel of controls | `Sheet` (modal; `modal={false}` when the page behind must stay live) | |
| A transient result | `noticeStore` → `Toast` | |
| Device sync state | `SyncBar`, the one status line and live region | a toast or a second status line |
| Nothing to show yet | the `EqEmptyState` layout: icon disc, title, sentence, a primary and a ghost action | |
| An explanation | `InfoPopover` | |

Every Menu, Sheet and ModalDialog closes on Android back (`onBack`); a new overlay must too.

## Before calling a screen done

Both themes, both pointers (mouse and `touch:`), both layouts (phone and `wide:`), text at 4.5:1
in each theme, and `npm run check`, `npm run lint`, `npm test`.

## Known gaps

Found while writing this down; each is a small change of its own.

- **Light status colours fail as text.** On `base-100`: success 1.9:1, warning 1.8:1, info 2.6:1,
  error 3.6:1, and their light `-content` colours on their fills 1.8–3.4:1 (the error toast and
  destructive Button are 3.4:1). Fine as dots and icons beside words; badges in these tones are
  hard to read. Darker light values for text, such as error near `oklch(56% 0.22 20)` and success
  near `oklch(52% 0.17 145)`, reach about 4.8:1 and still carry white text.
- **Two selection colours.** Chips, switches and sliders select in `primary`, SegmentedControl in
  `accent`. Pick one meaning for `accent`.
- **`secondary` is unused** and changes hue between themes (cyan, coral).
- **Input's focus ring is 1 px**, every other control's 2 px.
- **Graph tokens half used.** EqGraph draws its grid with `base-content/10` and `/30` rather than
  the `graph-grid-*` and `graph-baseline` tokens.
- **Skeleton's `aria-label="Loading"`** is the one untranslated string in the atoms.
- **No checkbox or radio atom** yet.
