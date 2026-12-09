# The app

The React app in `packages/app`. Claude Code loads this file when it reads a file in this folder. The root `CLAUDE.md` has what every task needs.

UI and UX design are the next phase. Until then the app is an unstyled debug page: pick a weapon and mods or edit the scenario, read the result and its trace, and run a fight over time. These rules apply from the first component.

- **Credits:** the app's footer, on every screen, credits the Warframe Wiki and its licence and says the project isn't affiliated with Digital Extremes, as `NOTICE.md` words it.
- **The app never computes damage.** It sends a `Scenario` to the Worker (`createEngine().evaluate`) and draws what comes back, trace included. The Worker checks the scenario, and a newer scenario replaces one that still waits. A fight over time goes the same way (`simulate`), and the Worker tells how many of its Monte Carlo runs are done as each ends (`progress` messages, from the engine's `onProgress`, ABA-83). Display helpers are pure functions outside components.
- **Components:** each in its own PascalCase folder, holding only:

  ```
  Foo/
    Foo.tsx            view only: calls useFoo() once, renders JSX
    Foo.hooks.ts       exports exactly one hook: useFoo()   (only if Foo has logic)
    Foo.css.ts         vanilla-extract styles
    Foo.test.tsx       component tests (if needed)
    Foo.stories.tsx    Storybook stories
  ```

  - `Foo.tsx` exports `Foo` (and optionally `type FooProps`) and nothing else, and calls no hook but `useFoo()`.
  - All logic goes in `useFoo()`: state, effects, handlers, derived values. It returns a view-model object with named fields, not a tuple.
  - Arrow functions with named exports. **No `index.*` files, no barrels, no default exports** (except config files and story `meta`).
  - Event props are `onX`; handlers are `handleX`. Booleans start with `is`, `has` or `can`.

- **Hooks orchestrate; they don't compute.** No React Compiler: don't add `useMemo`, `useCallback` or `memo` for performance; use them only for a stable identity, with a comment saying why.
- **React Aria** for anything with behaviour; style its states with its data attributes (`[data-pressed]`, `[data-focus-visible]`, `[data-hovered]`, `[data-disabled]`). Never pass `isInvalid={false}`.
- **Styling:** values only from the theme contract; raw colours (`#hex`, `rgb()`, `hsl()`) are banned outside the theme (lint).
- **Accessibility (non-negotiable):** everything keyboard-operable with a visible focus ring; touch targets at least 44px on phones; colour never the only signal; a control can't be disabled without saying why; text contrast tested.

### The design system

The look is the "spin 1 - sharper" design canvas; the screens are the wireframes in ABA-107. Every component is designed in Storybook before a section uses it (ABA-176 to ABA-183).

- **The theme** (`src/theme/`, ABA-175): `palette.ts` has the colours by role (surface, line, text, accent, feedback, the crit tiers, each status by its id in `statuses.json`) and `rarities.ts` each mod card's material. `Theme.css.ts` makes them a vanilla-extract contract, `theme.color`, beside the tokens of `tokens.ts` (space on a 4px grid, radius, font, size, control heights, focus, motion): style with `theme.color.text.primary`, `theme.space[4]`, never a raw value.
- **Dark only, light later:** the contract is made from the dark palette, so a light theme is a second palette of the same type, applied with `createGlobalTheme(":root[data-theme='light']", color, LIGHT)`.
- **Fonts** are Saira and Saira Semi Condensed, self-hosted from Fontsource. `theme/fonts.ts` imports them: CSS imported inside a `.css.ts` file isn't bundled.
- **Contrast is tested** (`theme/contrast.test.ts`): every text colour on every surface it sits on at 4.5, controls, focus, crit tiers and statuses at 3, and crit tiers next to each other apart by 1.15, so a new colour or surface is a new pair there.
- **Stories:** every component has them, and the a11y addon fails a story with an axe violation. `Foundations` shows the theme itself.
- **Controls** (`src/ui/`, ABA-176) wrap React Aria Components: Button (an icon alone names itself in `label`, which its tooltip shows), LinkButton, ToggleButton, SegmentedControl, TextField, SearchField, NumberField, Stepper, Select, ComboBox, Checkbox, Switch, RadioGroup, Slider, Tooltip and Kbd. A screen builds from them, never from React Aria directly.
- **A disabled control says why:** none takes `isDisabled`, all take `disabledReason`. A button or toggle stays focusable (`aria-disabled`), ignores presses, and shows its reason as its tooltip, which a press opens too, as a phone has no hover; a field shows it as its description.
- **Fields** take `FieldProps` (`ui/field.ts`): a label, a description, an `errorMessage` that marks them invalid, and the reason. Options of a Select or ComboBox are `Option`s (`ui/options.ts`), with a section and a badge. A number's unit is the format module's (`format/units.ts`): a percentage is a fraction, 0.285 shown as 28.5%. `defined()` (`ui/props.ts`) drops the props that have no value before they go to React Aria, as `exactOptionalPropertyTypes` wants.
- **Touch:** under `(pointer: coarse)` (`TOUCH` in `ui/Control.css.ts`) every target is at least 44px, inside its border. Stories show each state that can be set (default, focus-visible by a play function that tabs to it, invalid, disabled); hover and press show by using them. Every control has a component test of its keyboard use. A play function on a React Aria collection (Tabs) waits for its items first, since they mount twice.
- **Panels, overlays and feedback** (`src/ui/`, ABA-177): Panel, Tabs, Disclosure and EmptyState; Dialog (`md` or `lg`) and AlertDialog, which starts on Cancel and confirms with a `danger` button; Popover and Menu; Chips, removable; ProgressBar ("120 of 200", indeterminate without a value) and Loading; ImageDrop, which takes a drop, a file chosen, or a paste anywhere on the page (`ui/images.ts`). A toast goes through `showToast` (`ui/toasts.ts`), one queue that the one `<Toasts/>` region shows and announces: an error stays until dismissed, the rest go after 6 s. React Aria's toasts are still `UNSTABLE_`. Notices lists a result's warnings as sentences, its problems apart from what it leaves out: `format/warnings.ts` has a sentence for every warning code, typed over them all, so a new code doesn't build without one, and names items through the `NameOf` it is given.
- **Mods** (`src/mods/`, ABA-196): ModCard is a mod as the game shows it, its material by `materialOf` (a riven's, its family's or its rarity's), all spans so it sits in a button; ModSlot is an empty or filled mod, exilus or arcane slot, which its mod fills: pressed to pick what goes in, dropped on, dragged to another slot to move or swap its mod (Alt and an arrow by keyboard), and emptied by right-click, Delete or a drag off the grid (`mods/drag.ts`: a mod drags as `MOD_TYPE`, from a slot with `SLOT_TYPE`; React Aria's `useDrop` and `useDrag` without their buttons keep a slot one Tab stop and Enter its press); a problem is a badge on its card, its tooltip and its description (ABA-199); ModGrid is 8 slots, the arcane and exilus beside them, the capacity meter, and a button listing every problem; ModPicker lists what fits the weapon and the kind of slot and isn't in the build yet (`pickableOf`), by name, a mod that something on excludes with the slot's badge and why on hover and focus, and picks one at the rank chosen, or its max where lower (`rankFor`), by Enter or a click, puts a right-clicked one in the first free slot, or drags it to a slot, its rank with it (`RANK_TYPE`); RivenForm makes a riven for a weapon from what its card shows (`rivenDraft.ts`, `rivenFields.ts`), each stat's field in its unit, and shows its card, what it leaves out, and why it can't be saved yet. The game's rules are pure functions: `drainIn` (base drain + rank; halved, rounded up, in a matching or universal slot; a quarter more, rounded to the nearest, in another, as the wiki's Mods page lists it), `capacityOf` (twice the max rank, with a Catalyst) and `problemsOf` (a module that doesn't fit the weapon or its kind of slot, is equipped twice, or shares an exclusive group, with why). Stories and tests take real items from `testing/library.ts`, never made-up ones.
- **Weapons** (`src/weapons/`, ABA-197): WeaponCard is a weapon, its firing mode and each of its stats, base → modded (`statRowsOf`), from the engine's `byAttack`; WeaponPicker a ComboBox of every weapon under its slot, found by its classes too (an `Option`'s `keywords`), the user's own marked "Yours". A story or test that needs the engine's numbers takes them from `engine/evaluateNow.ts`, on the main thread, since only `src/engine/` may run the engine.
- **Conditions** (`src/conditions/`, ABA-202): ConditionalList is a build's conditionals from the switches the engine lists in a hit's trace, a module's rows together, with buttons that turn them all on or off; ConditionalRow is one, on one line, its stacks to start with on a Stepper, or a Switch where it has one. A row leaves out what its module does, which its card says. `conditionals.ts` says a trigger in words, works out the stacks each starts with as the engine does (`startingStacks`: aiming alone sets `whileAiming`, whose row says so in place of a control, `setBy`), and writes a change as the scenario's settings, with no override where `all` says as much (`withStacks`). A row whose trigger the fight never meets says beside it that it keeps its stacks (`note`). Stepper and Switch take `isLabelHidden`, for a row whose own text names them. `testing/switches.ts` gives stories and tests the engine's switches for a build of real items.
- The app takes the theme with its shell (ABA-187); until then the debug page stays unstyled.

## Numbers and copy

- Show damage as the game does: whole numbers with comma thousands (`12,345`), percentages to one decimal (`28.5%`), multipliers with an x (`2.2x`). Every displayed number goes through one formatting module.
- Every relative number names its baseline ("+18% vs no Roar").
- Sentence case, no exclamation marks. Buttons start with a verb and say exactly what happens.
- Write invisible characters as escapes (`\u00a0`); `no-irregular-whitespace` is strict.
