# v2 Desktop App (Tauri) Plan

> **Status: paused, about half built.** Work is on branch `v2-tauri` (last commit
> 2026-10-13). Waves 0, C and B1 are done. A, B2 and D are not started. `main` has moved
> 16 commits ahead since the branch point.
>
> **Rebuilt 2026-11-30.** The original plan (`~/.claude/plans/right-now-its-all-optimized-ocean.md`)
> was lost. This file rebuilds it from the "v2" section of `CLAUDE.md` on `v2-tauri`, the
> branch's commit messages, §4 of `docs/PROJECT-BRIEF.md`, and the Phase 0 amendments in
> the publishing spec. It is now the authoritative v2 plan (Drew's decision on 2026-11-30).
> Where it fills a gap the sources don't cover, it says so. Write a detailed task-by-task
> plan for each wave when that wave starts.

**Goal:** a real Mac app (Tauri, using the Mac's WebKit engine) that saves each document
as a plain `.md` file in a folder Drew chooses, possibly inside his Obsidian vault. The
web version on GitHub Pages keeps working on `localStorage`.

**Why:** `localStorage` is fragile, Safari can't open folders, and Drew wants his writing
as real files on disk. He'd rather have a real app than a web app pretending to be one.

**Related:** `docs/superpowers/specs/2026-11-25-publishing-hub-design.md` (Substack draft
sync and site publishing need v2; see Wave P below).

## Constraints

- **One front end for both versions.** `app/index.html` stays a single file, except for
  `app/pw-format.js` (the codec). npm is used only for Tauri tooling.
- **The storage contract is the seam.** The app keeps its in-memory `projects` tree and
  saves only through a `storage` object. At startup it picks the DiskAdapter when
  `window.__TAURI__` is present, and the LocalStorageAdapter otherwise.
- **The User Manual (id 1) is never written to disk.**
- **Unknown frontmatter keys survive** (Obsidian `tags`, `aliases` and the publishing
  keys in the spec's §6). The codec keeps them in `project.frontmatterExtra`.
- **Don't merge `v2-tauri` into `main`** until GitHub Pages is reconfigured. v2 moves the
  web files into `app/`, and Pages serves `main` from the repo root, which is what the
  Safari Dock app loads.
- **Bundle CodeMirror locally** in v2 instead of loading it from esm.sh, so the app works
  offline.

## Storage contract

```js
// both adapters implement this (every method returns a Promise)
loadAll()                        -> { projects, settings, history }
saveProject(project)             // caller debounces (~1s)
createItem(item, parentId|null)  // project or folder
rename(id, newName)
move(id, newParentId|null)
remove(id)
saveSettings(settings)           // textSize, soundEnabled, hasVisited, currentProjectId
saveHistory(history)
// app/pw-format.js: pure, no I/O
projectToMarkdown(project)       -> string
markdownToProject(text, name)    -> project
```

**On-disk format:**
- Folders are directories, and each document is `Name.md`: YAML frontmatter (`pw_id`,
  `font`, `textSize`, `background`, `created`, `ideas`) followed by the text, byte for byte.
- `.prettywriter/config.json` in the root folder holds settings, history, and folder
  order and expanded state.
- The full details are in `CLAUDE.md` on `v2-tauri`.

## Waves

The work was split into waves, each run by subagents in a fresh context (Drew's request).
Original order: 0 → A → B1 → C → B2 → D. **M** and **P** were added in this rebuild.

### Wave 0: setup — done (`315c3b7`)
Moved the web app into `app/`, ignored Tauri build output, and wrote the storage contract
and on-disk format into `CLAUDE.md`.

### Wave C: codec — done (`854f07b`, `28149a9`)
`app/pw-format.js` converts between a project and Markdown with frontmatter. It's
dependency-free and works in the browser and in Node. Details:
- Its YAML support is deliberately tiny.
- Files without frontmatter load with defaults.
- Malformed frontmatter is kept as body text.
- Filename helpers: `fileNameForProject`, `dirNameForFolder` and `uniqueName`.
- `v1TreeToEntries` handles the one-time import from v1 `localStorage`.
- Tests: `tests/pw-format.test.js`, run with `node --test`.

### Wave B1: storage refactor — done (`3abccac`)
Everything that saves now goes through `storage` (`// === STORAGE ===` in `app/index.html`).
- **Adapter:** `createLocalStorageAdapter()` keeps v1's keys and formats exactly.
- **Autosave:** debounced to about 1 second, and flushed on unload, on hide, when switching
  projects, when ideas change, and on ⌘S.
- **Startup:** `init()` awaits `storage.loadAll()`.
- **Where DiskAdapter goes:** a `TODO(B2)` marks the spot.
- **Behavior:** unchanged.

### Wave M: bring `main` into `v2-tauri` — not started *(added in the rebuild)*
`main` has moved a long way since the branch point (2026-10-12). It has 16 commits, and
`index.html` changed by about +1,179 / −184 lines:
- the CodeMirror live-Markdown editor;
- endnotes and the Endnotes panel;
- Find;
- the ⌃⌃ and ⌃⌘F shortcuts;
- the changelog and docs.

There are two ways to bring that in:
1. **Merge `main` into `v2-tauri`.** Git should follow the `index.html` → `app/index.html`
   rename, but every save call that B1 rewrote will conflict with the editor helpers.
2. **Rebuild the branch on current `main` (recommended).** Redo the file move, add the
   codec as it is, and redo B1's single refactor against today's code. The refactor is
   well specified, so redoing it is probably cleaner than resolving conflicts in a
   4,000-line file.

Either way, check that the editor helpers (`getEditorText()`, `setEditorText()`) are the
only way the adapter reads or writes text.

### Wave A: Tauri shell — not started
**Needs from Drew first:** Rust (`rustup`) and the Xcode Command Line Tools.
- Add `package.json` (Tauri CLI only) and `src-tauri/` (config, capabilities, Rust entry
  point). Run with `npx tauri dev` and build with `npx tauri build`. The `CLAUDE.md` on
  `v2-tauri` already describes these files, but they don't exist yet.
- The window loads `app/`, and the file-system and dialog permissions are limited to the
  chosen documents folder.

### Wave B2: DiskAdapter — not started
- Implement the contract over the chosen folder, using `pw-format.js`.
- Choosing the folder:
  - a folder picker on first run, also reachable later;
  - Phase 0 amendment 5: allow a folder inside the Obsidian vault;
  - **where in the vault is still to be decided** (Drew, 2026-11-30).
- **One-time import** of the v1 `localStorage` tree with `v1TreeToEntries`.
- **Files without `pw_id`** get an id assigned, and `created` comes from the file's
  modification time.
- **Changes made outside the app** (Obsidian edits, new files): pick them up at least on
  window focus. *(Gap fill: the sources don't say how.)*

### Wave D: polish and build — not started
*(Gap fill: the sources only name this wave.)* It probably covers:
- bundling CodeMirror (including `@codemirror/search`) into `app/`;
- the app icon, window size and menu;
- an unsigned `.app` / `.dmg` for Drew's own use;
- checking every shortcut inside Tauri's WebKit view: ⌃⌃, ⌃⌘F, ⌘⇧6 and the Phase A
  clipboard keys.

### Wave P: publishing hooks — not started *(the publishing spec's Phase 0 amendments)*
These are only needed before Substack sync (spec Phase 1 onward), so they can follow D.
1. Rust-side HTTP the front end can call, so requests avoid CORS limits.
2. Keychain access for the Substack session cookie and the GitHub token.
3. Running git, either through system git or a Rust library. Decide which, and note what
   it requires.
4. A `PublishAdapter` seam next to `StorageAdapter`, hidden outside Tauri.
5. The docs folder inside the vault (see B2).
6. The spec's §6 frontmatter keys round-trip through `pw-format.js`, with tests.

## Release: reconfigure GitHub Pages, then merge

GitHub Pages can only serve a branch's root or its `/docs` folder, not `app/`. Before
merging `v2-tauri` into `main`, choose one:
- deploy `app/` with a GitHub Actions Pages workflow;
- keep the web build somewhere Pages can serve.

Then check that the Safari Dock app (`pleadthefish.github.io/prettywriter`) still loads,
with existing `localStorage` data intact. The origin and path must not change, or the data
won't be found.

## Open questions

- **Docs folder location in the vault:** to be decided (Drew, 2026-11-30). Is the vault
  already a git repo? If so, don't create a nested repo without asking (spec Phase 1).
- **Wave M:** merge, or rebuild on `main`? The recommendation above is to rebuild.
- **Git for publishing:** system git, or a Rust library?
- **Pages:** an Actions workflow, or another layout?

## Housekeeping when work resumes

On `v2-tauri`, replace the dead plan path in `CLAUDE.md` ("Full plan: `~/.claude/plans/…`")
with a pointer to this file.
