# ProPresenter-Lite — Feedback Batch 2 Plan (Phases 15–17)

## Context

This plan covers the second round of feedback on the app built by `plan/plan.md` (Phases 0–6) and `plan/plan-feedback-batch.md` (Phases 7–14). Phase numbering continues from 14. The branch/commit/PR workflow in `plan/prompt.md` applies unchanged: branch each phase from `development`. If a phase needs an earlier phase that isn't merged yet, branch from that phase's branch and say so in the PR.

Feedback items covered:

1. **Bug:** the animated background doesn't apply right away; the operator has to toggle Video → Generated before it works.
2. **Songs from files:** load songs from `.txt` files in a `songs/` folder, using a fixed header format, with one lyric line per slide.
3. **Operator screen redesign:** match the wireframe `plan/WhatsApp Image 2026-12-16 at 8.53.13 PM.jpeg`.

## Resolved decisions (locked in, no need to re-ask in later phases)

- **Songs folder:** `songs/` at the project root, loaded at build/dev time with Vite's `import.meta.glob`. With `pnpm dev` running, adding or editing a file shows up live. A built copy (`dist/`) needs a rebuild to pick up new songs. There is no in-browser folder picker.
- **The in-app song editor is removed.** Files are the only source of songs (`SongEditor.jsx`, `SongList.jsx` and `SongPreview.jsx` go away).
- **Duplicate shortcuts in a song file are auto-fixed, with a warning.** The `*chorus-v*` in the feedback example was a typo for `c`. On a collision the parser reassigns by the user's rule (see Phase 16) and shows a warning on that song.
- **Visual style:** the operator screen uses a dark theme. `/display` is unaffected (it is already black/full-bleed).
- **Control is the single source of truth for what Display shows** (see Phase 15). Display and the Control preview never invent state of their own beyond first-paint defaults.

## Phase 15 — Control ↔ Display State Sync (fixes the background bug)

**Goal:** `/display` always shows exactly what `/control` says is selected, regardless of which tab was opened or reloaded first.

### Root cause (reproduced 2026-12-16 with a headless-browser script against `pnpm dev`)

`useDisplayState.js` builds Display's state only from incremental messages (`setBackground`, `setBackgroundMode`, …), and neither side ever re-syncs. Observed:

| Step | Control shows | Display shows |
|---|---|---|
| Pick "Particle field" | Generated / Particles | particles ✅ |
| Click "Video" | Video | "No video loaded" placeholder |
| **Reload `/control`** | Generated (default, radio already checked) | still the video placeholder ❌ |
| Pick "Moving shapes" | Generated / Shapes | still the video placeholder ❌ (only `setBackground` is sent; Display is still in video mode) |
| Click "Generated" | no change; the radio is already checked, so `onChange` never fires | still the video placeholder ❌ |
| Click Video → Generated | Generated / Shapes | shapes ✅ (this is the workaround from the feedback) |
| Open a second `/display` tab late | Generated / Shapes | gradient ❌ (falls back to defaults, not Control's choice) |

The same gap affects theme, font size, mode and the current text/slide/media after any reload.

### Work

- Add two messages to `src/lib/channel.js`'s contract (see table below): `requestState` (Display → Control) and `syncState` (Control → Display, a full snapshot).
- Add a `cleared` flag to Control's state: set it on confirmed Clear, and reset it the next time content is shown. Control needs it for the snapshot here and for the sidebar highlight in Phase 17.
- In `Control.jsx` (or a small `useDisplaySync` hook next to it), build the snapshot from Control's state: `{ mode, background, backgroundMode, videoId, theme, fontSize, cleared, content }`. `content` is the current text, slide image src or media id/type for the active mode. Control:
  - broadcasts `syncState` once on mount, so a stale Display drops whatever an earlier Control session left on it;
  - replies with `syncState` whenever it receives `requestState`.
- Track `videoId` in Control's state, set in `handlePickVideoFile`, so the snapshot can carry it.
- In `useDisplayState.js`, send `requestState` on mount and apply `syncState` by replacing all fields at once. Convert the many `useState`s to a single `useReducer` so a snapshot is one atomic update. The existing incremental messages keep working unchanged.
- `ControlPreview` uses the same hook, so it gets the fix for free.
- **Acceptance criteria:**
  - Reloading `/control` while Display is in video mode puts Display back on the generated background immediately, and picking any animation from the dropdown then applies straight away (no Video → Generated toggle).
  - A `/display` tab opened or reloaded at any time shows Control's current background, theme, font size, mode and live content within a moment of loading.
  - The Control preview matches `/display` in every step of the table above.

## Phase 16 — Songs Loaded from the `songs/` Folder

**Goal:** Songs come from `songs/*.txt` files in a fixed format, and every lyric line is its own slide.

### File format

```
*title*
grenade-bruno mars
*verse1-v*
line one
line two
line three
*verse2-V*
line one
line two
*chorus-c*
line one
line two
```

- **Header line:** the whole trimmed line is wrapped in `*…*`.
- **`*title*`** (case-insensitive): the next non-empty line is `[title]-[by]`. Split it on the **first** `-` and trim both parts (`grenade - bruno mars` also works). If there is no `-`, the whole line is the title and the artist is empty. If the file has no `*title*` block, the title falls back to the file name (without `.txt`) and a warning is shown.
- **Section header `*[part]-[shortcut]*`:** split on the **last** `-`. The part is the label (`verse1`). The shortcut is one character: a lowercase letter means the plain key, an uppercase letter means Shift + that letter (`V` → `{ key: 'v', shift: true }`), and a digit means the plain digit.
- **Content lines:** every non-empty line under a header becomes **one slide**. Blank lines are ignored.
- **Edge cases (each produces a warning on the song, never a crash):**
  - Lines before the first section header go into a section labelled `(untitled)`.
  - A header with no lines is dropped.
  - A header with a missing or invalid shortcut gets one derived by the rule below.

### Shortcut rule (used for missing, invalid and duplicate shortcuts)

1. Use the first letter of the part name, lowercase (`verse1` → `v`).
2. If that is taken in this song, use the capital (`V`, which is Shift+V).
3. If both are taken, use the next free key from the existing `nextAutoKey` sequence (`1-9, 0, a-z`).

A duplicate explicit shortcut is reassigned the same way, starting from step 1. The feedback example's `*chorus-v*` therefore becomes `c` and shows a warning: "chorus: shortcut v already used by verse1, using c instead". Shortcuts are per song, as they are today: only the open song's keys are live.

### Work

- Add `songs/example.txt`: the feedback example with placeholder lyrics (no copyrighted lyrics in the repo), plus a second small file so song switching can be tested.
- Add `src/features/song/parseSong.js`: a pure function `parseSong(text, fileName) → { title, artist, sections: [{ id, label, shortcut, lines }], warnings }`. It handles CRLF and imports `../../lib/shortcuts.js` **with the `.js` extension**, so it also runs under plain Node.
- Add `src/features/song/parseSong.test.js` using Node's built-in `node:test` (no new dependency), plus a `"test": "node --test src/"` script in `package.json`. Cover:
  - the feedback example;
  - the `chorus-v` collision;
  - Shift/capital shortcuts;
  - missing title, missing shortcut, a header with no lines, and lines before the first header;
  - CRLF input;
  - a title with no `-`.
- Add `src/features/song/songLibrary.js`: `import.meta.glob('/songs/*.txt', { query: '?raw', import: 'default', eager: true })`. Parse each file and sort by file name (numeric-aware, like media). Each song's id is its file name. Vite re-runs the glob when files are added or changed under `pnpm dev`.
- Rewrite `useSongs.js` around the library:
  - Each song gets a derived flat `slides` list:
    - a title slide `{ kind: 'title', text: 'grenade\nbruno mars' }` (only if there is a title);
    - then one `{ kind: 'line', sectionId, text }` per lyric line.
  - State is `openSongId` plus `activeSlideIndex` per song (not `activeSectionId`).
  - A section shortcut jumps to that section's first line.
  - Plain Left/Right (via `handleNavigate` in `Control.jsx`) step one slide at a time across section boundaries, clamped at the ends.
  - Ctrl+Left/Right still switch songs.
  - When the library reloads, keep the open song and slide index if the file still exists, clamping the index if the song got shorter.
  - Remove `addSong`, `removeSong`, `updateSongTitle`, `addSection`, `updateSection` and `removeSection`.
- The title slide goes out through the existing `showText` as `"grenade\nbruno mars"`. `DisplayView` already uses `pre-wrap` and centres the text, so it renders as two centred lines, as in the feedback.
- Add `src/features/song/SongSlideList.jsx`:
  - the title slide, then each section as a header (label + shortcut badge) followed by its line slides;
  - each item is clickable to go live;
  - the live slide is highlighted;
  - the song's warnings are shown at the top.
  Phase 17 moves this component into the sidebar unchanged. Until then it renders in the Song area of the current page.
- Add a song picker (`<select>` of library songs) in place of `SongList`.
- Delete `SongEditor.jsx`, `SongList.jsx` and `SongPreview.jsx`. The Control preview already shows the live output.
- If `songs/` is empty, show "No songs found: add .txt files to the songs/ folder" instead of the picker.
- **Acceptance criteria:**
  - `pnpm test` passes.
  - `songs/example.txt` shows up in the picker. Its first slide shows `grenade` / `bruno mars` on two centred lines on `/display`.
  - Each verse/chorus line is its own slide.
  - `v` jumps to verse1's first line, `Shift+V` to verse2's, and `c` to the chorus's. The chorus collision warning is visible.
  - Left/Right walk line by line through the whole song.
  - With `pnpm dev` running, saving a new `.txt` into `songs/` makes it appear without restarting the server.

> **Note (2026-12-16, Phase 16):** the songs are served by a small Vite plugin (`vite-plugins/songs.js`, as `import files from 'virtual:songs'`), not by `import.meta.glob`. With the glob, each `.txt` file was a module in Vite's graph. Deleting a song file, or re-adding one deleted earlier, then made Vite fully reload `/control`, and a reloaded Control resets `/display` (Phase 15), so the screen went blank mid-service. The plugin pushes the new song list over a custom HMR event instead (`songLibrary.js` + `useSyncExternalStore` in `useSongs`). Adding, editing and removing files all update live without a reload. `dist/` builds still bake the songs in.

## Phase 17 — Operator Screen Redesign

**Goal:** Rebuild `/control` to match the wireframe: one screen with no page scroll, a large live view, a mode switch, a per-mode settings panel, and a scrollable content sidebar that highlights what is live.

**Branching:** this phase needs Phase 16's `SongSlideList` and the song model, and Phase 15's `cleared` flag. Branch from `development` once both are merged. Otherwise branch from `feat/song-files` and note that in the PR.

### Layout (taken from the wireframe)

```
┌───────────────────────────────────────────────┬──────────────┐
│                                               │  Sidebar     │
│            Live audience view                 │  (scrolls)   │
│     (16:9, fills the remaining height)        │              │
│                                               │  content for │
├───────────────────────────────────────────────┤  the current │
│  Mode: ( Song | Slides | Media )   [Clear] [?] │  mode; live  │
├───────────────────────────────────────────────┤  item is     │
│  Current content settings (per mode)          │  highlighted │
└───────────────────────────────────────────────┴──────────────┘
```

- The page fills the viewport (`height: 100svh`) with no page scroll, using a CSS grid. The columns are `minmax(0, 1fr) clamp(260px, 24vw, 380px)`, which is about 75/25 in the wireframe. The left column's rows are `minmax(0, 1fr) auto auto`, so the live view takes whatever height the mode bar and settings panel leave.
- **Live audience view (green):** make `ControlPreview` responsive. A `ResizeObserver` on its container computes `scale = min(w / 1920, h / 1080)` and centres the scaled 1920×1080 virtual screen, letterboxed, in place of the fixed 480 px width. Keep `pointer-events: none`. Add a small "LIVE" label, and a "Cleared" badge when `cleared` is true.
- **Mode switch (orange bar):** a segmented control (Song / Slides / Media) built from styled native radio inputs, so keyboard and screen-reader behaviour stays native, with `Ctrl+1/2/3` hints. **Clear** (still behind `ConfirmDialog`) and **Keyboard shortcuts** (`ShortcutsHelp`, as a popover) are not in the wireframe; they go at the right end of this bar.
- **Current content settings (orange panel):** content depends on the mode. It scrolls internally if it ever overflows.
  - **Songs:**
    - song picker;
    - background: Generated/Video, animation select, theme swatches, and the video file when Video is selected;
    - font size slider;
    - "change song section": a row of section chips (label + shortcut), each jumping to that section's first line.
  - **Slides:** "choose from media" is the image file picker, and "import from pptx" keeps its progress and error messages. Assumption: "choose from media" means picking image files from disk, not picking from Media mode's items. If it means the latter, that is a follow-up.
  - **Media:** the "choose media" photo/video file picker.
- **Sidebar (blue):** scrollable content for the current mode.
  - Song: `SongSlideList`.
  - Slides: a single column of thumbnails with their `1-0` badges.
  - Media: thumbnails with the file name and `ShortcutRecorder`; per-item shortcut editing moves here.
  - The item currently live on the audience display is highlighted: accent border and background plus a "LIVE" marker. Nothing is highlighted while `cleared`.
  - When the live item changes, including by keyboard, call `scrollIntoView({ block: 'nearest' })` on it, with smooth behaviour only when `prefers-reduced-motion` is not set.

### Work

- Split today's panels into a settings half and a list half: `SongSettings` + `SongSlideList`, `SlidesSettings` + `SlidesList` (from `SlidesPanel.jsx`), and `MediaSettings` + `MediaList` (from `MediaPanel.jsx`). The hooks don't change.
- Move the background/theme/font-size state and handlers out of `Control.jsx` into a `useDisplaySettings` hook. `Control.jsx` then only composes the layout; today it is 365 lines of mixed state and markup.
- Replace the inline styles on Control-side components with one stylesheet, `src/pages/Control.css`. It uses class names prefixed `ctl-` and dark-theme CSS custom properties (surface, raised surface, border, text, muted text, accent for the live highlight, danger for Clear). Set `color-scheme: dark` on the Control root only.
- Keep `isEditableTarget` behaviour: typing in the settings inputs must not fire shortcuts. The sidebar's clickable items are `<button>`s, so they stay keyboard-reachable.
- Below about 900 px wide, stack the sidebar under the left column. This is not a target layout, it just must not break.
- **Acceptance criteria:**
  - At 1366×768 and 1920×1080, `/control` fits with no page scrollbar and the live view is the largest element at a true 16:9.
  - Switching mode, by click or `Ctrl+1/2/3`, swaps both the settings panel and the sidebar list.
  - The sidebar always highlights what `/display` is showing, follows keyboard navigation (scrolling the item into view), and shows no highlight after Clear.
  - Every shortcut from Phases 7, 14 and 16 still works.
  - Background, theme, font size, video background, slides (images and .pptx) and media all still reach `/display`.

> **Note (2026-12-16, Phase 17):** the settings panel has a fixed height (`clamp(170px, 27svh, 280px)`, about the wireframe's proportion) instead of sizing to its content. With content-sized panels, the live preview jumped in size every time the mode changed. The Clear button is labelled "Clear screen", and the background type toggle reads "Animated / Video" (it was "Generated / Video").

## Broadcast message contracts added

| Message | Direction | Payload | Phase |
|---|---|---|---|
| `requestState` | Display / preview → Control | none | 15 |
| `syncState` | Control → Display / preview | `{ state: { mode, background, backgroundMode, videoId, theme, fontSize, cleared, content: { text, imageSrc, mediaId, mediaType } } }` | 15 |

All existing messages keep their current payloads.

> **Note (2026-12-16, Phase 15):** `content` carries the live item of *all three* modes, not only the active one. Display keeps each mode's content separately (switching mode back shows the previous slide/text), so a snapshot with only the active mode's content would have lost the other two.

## Data shape changes

- Song (Phase 16): `{ id: fileName, fileName, title, artist, sections: [{ id, label, shortcut, lines: string[] }], slides: [{ kind: 'title' | 'line', sectionId?, text }], warnings: string[] }`. Songs are read-only in the app; edits happen in the `.txt` file.
- Song selection state (Phase 16): `{ openSongId, activeSlideIndexBySong }` replaces each song's `activeSectionId`.

## Dependency order

15 → 16 → 17. Phases 15 and 16 are logically independent, but both edit `Control.jsx`, so doing them in sequence avoids merge conflicts. Phase 17 needs both.

## Out of scope

- Editing song files from the UI, or a runtime folder picker (decided against above).
- Several `/control` tabs at once: each would answer `requestState`, and the last reply wins.
- Keeping Control state across a Control reload: the reload resets Control to defaults and, through Phase 15, resets Display to match.

## Verification

- `pnpm lint`, `pnpm build` and `pnpm test` (new in Phase 16) all pass for every phase.
- Phase 15: re-run every row of the reproduction table above in two tabs (`/control`, `/display`). All rows must end in the correct state.
- Phase 16: walk through the Phase 16 acceptance criteria with `songs/example.txt`, then add a file while the dev server runs.
- Phase 17: screenshots of `/control` at 1366×768 and 1920×1080 in each mode, with a live item highlighted, attached to the PR.

---

# Batch 3 (Phases 18–20), added 2026-12-16

Feedback after Phases 15–17. Same per-phase branch/commit/PR workflow. None of #20–#22 was merged yet, so Phase 18 is stacked on `feat/operator-layout`, and each later phase on the one before.

## Phase 18 — Display fixes (`feat/display-fixes`)

- **The animated background stops after changing the theme (bg colour).** Reproduced: after a theme change, `GradientDrift`'s computed `background-size` fell from `400% 400%` to `auto`. React updates the inline `background` *shorthand*, which resets `background-size`, so the drift animation (which moves `background-position`) has nothing to move. A reloaded `/display` hit it too, because the synced theme arrives as an update. Fix: set `backgroundImage` instead of the shorthand. Moving shapes and particles were unaffected.
- **Long lyric lines break automatically:** add `overflow-wrap: anywhere` (so even a single unbroken word wraps) and `text-wrap: balance` (even line lengths) to the lyric text in `DisplayView`.
- **Acceptance:** after any theme change, every animation keeps moving, including on a reloaded `/display`. A line wider than the screen wraps onto several centred lines with no horizontal overflow.

## Phase 19 — Song switching and format example (`feat/song-title-and-example`)

- Changing song (picker or `Ctrl+Left/Right`) goes straight to that song's title slide, which goes live when in Song mode.
- Add `songs/format-example.txt`, a song whose own slides explain the format, and `songs/README.md` with the full rules. The README is ignored by the loader, which only reads `.txt`. Fix the `*chorus-v*` typo in `songs/example.txt`.

## Phase 20 — Default picture (`feat/default-picture`)

- The operator picks a **default picture** (stored in the IndexedDB blob store, like Media). Whenever the mode changes (Song / Slides / Media), `/display` first shows the default picture. The mode's content appears once an item is chosen in that mode. With no default picture set, mode switching behaves as before.
- New messages: `setDefaultPicture { pictureId }` and `showDefaultPicture`. Any `show*` message or `clear` ends the default picture. The sync snapshot carries `defaultPictureId` and `showingDefault`.
- While the default picture is showing, the sidebar marks nothing as live, and the stage tag reads "Default picture".

> **Note (2026-12-16, Phase 20):** testing the default picture exposed an older bug. Once slides were loaded, Ctrl+1/Ctrl+2 often did nothing. The slides digit handler ignored modifiers, so Ctrl+1 also meant "jump to slide 1". That re-rendered React mid-keypress, which re-registered `useGlobalShortcuts`' listener (it re-subscribed on every render), and the browser skips a listener swapped out during dispatch. Fixed in this phase: slide digits ignore Ctrl/Alt/Meta, and the global listener registers once and reads its latest props through a ref. Mode-switch content is now sent from `handleModeChange` instead of from effects keyed on `mode`.
