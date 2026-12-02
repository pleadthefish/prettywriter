# Status: PrettyWriter

*Updated 2026-12-02 · Branch: `main` (`cb20f43`, pushed, live on GitHub Pages) + `v2-tauri` (`41a3f97`, committed, never pushed) · Tag: `v1.0`*

## Pick up here
Run `/pickup [goal]`. To run the project: `python3 -m http.server 8000`, then open http://localhost:8000.
Full background for a fresh assistant: `docs/PROJECT-BRIEF.md`. Publishing plan:
`docs/superpowers/specs/2026-11-25-publishing-hub-design.md`.

## Where we are
**Publishing Phase A is done, merged and live** (2026-11-30): Markdown ↔ HTML conversion,
⌃⌘C Copy for Substack, rich paste → Markdown, ⌘⇧V plain paste, cleaner ⌘E HTML export.
Drew checked it in Safari. The next publishing phases (2a Substack draft sync and on)
need the v2 Tauri app first (spec Phase 0).

**v2 Wave M is done** (2026-11-30): `v2-tauri` was rebuilt on current `main`. Waves 0, C, B1
and M are complete; next are Wave A (Tauri shell, needs Rust) and B2 (DiskAdapter, now
unblocked: docs folder `/Users/dp/prettywritings`). **Wave A is done (2026-12-02):** the Mac app
window runs with `npm run tauri dev` on `v2-tauri`. Next is B2. **Drew's priority (2026-12-02): the Mac
app, disk storage, and Substack draft sync (Phase 2a), in that order.** Obsidian is later.

**The `v2-tauri` work lives in a worktree:** `.claude/worktrees/v2-tauri` (excluded via
`.git/info/exclude`). The old branch is kept as `v2-tauri-old`. `main`'s copy of the v2 plan
is stale; the up-to-date one is on `v2-tauri`.

## Latest work
0. **2026-12-02 (this session):**
   - **v2 Wave A: Tauri shell** (`79b5297..41a3f97` on `v2-tauri`, plan
     `docs/superpowers/plans/2026-12-02-v2-wave-a.md`). Subagent-built, two tasks, a review
     per task and an Opus whole-branch review. Identifier `com.drewparrish.prettywriter`
     (never change). JS fs access limited to `~/prettywritings` (+ `.prettywriter/`, not
     `.git`). ⌘-click opens the browser; the app never navigates away from itself.
     `npm run smoke` runs checks inside the real window (run it twice on a fresh Mac).
     Tests: Rust 8, convert 92, storage 16, codec 28. Rust 1.100.1 installed.
   - **Found by the final review (in the v2 plan now):** Export does nothing in the Mac app
     yet (Wave D); ⌘Q may drop the last second of typing (B2 handles close); code from esm.sh
     can reach the fs API (vendor CodeMirror before B2 holds live data); and **Drew's real
     writing is in Safari's localStorage, which the Mac app can't read**, so B2 needs an
     "export all" in the web app plus an import in the Mac app.
   - **Unreadable saved projects lock the editor** (`7662f34` on `v2-tauri`, option 2):
     read-only for the session, text still selectable and copyable, the warning stays in
     the status line, programmatic edits dropped too. `lockEditing()`; storage tests 16.
     **Also on `main` and live:** unreadable projects are never overwritten and lock the
     editor; a failed save (e.g. storage full) locks it too, with "Couldn't save. Editing is
     off; copy your text somewhere safe." Tests in `// === SAVE LOCK ===`, convert 92.
   - **Docs folder decided:** `/Users/dp/prettywritings` (exists, empty), outside iCloud and
     the Obsidian vault. Recorded in the v2 plan, the publishing spec and CLAUDE.md.
1. **v2 Wave M: `v2-tauri` rebuilt on `main`** (2026-11-30, `e83e766..69e4301` on `v2-tauri`).
   Plan: `docs/superpowers/plans/2026-11-30-v2-wave-m.md` (on the branch). Built by subagents, one
   task each, with a review per task and a whole-branch review.
   - **Layout:** the web app moved into `app/`; `app/pw-format.js` (codec) cherry-picked from
     `854f07b`.
   - **Storage seam:** every save goes through `storage` (`// === STORAGE ===`, ends at
     `// === STARTUP ===`). Same localStorage keys and formats; `ideasListMode` joined the
     settings keys.
   - **Autosave:** debounced 1 s, **at least every 5 s while typing** (`PROJECT_SAVE_MAX_WAIT`).
     The review caught that the plain debounce never wrote during nonstop typing, unlike v1.
     Flushes on ⌘S, project switch, `beforeunload`, `pagehide` and hide.
   - **Unreadable saved projects:** the app goes read-only for tree writes and shows a
     warning, so ⌘N and Save As can no longer overwrite them (v1 did).
   - **Contract written down** for the DiskAdapter in the v2 plan, CLAUDE.md and the STORAGE
     comment: `projectsError`, apply ops in call order, await a flush in Tauri's
     `onCloseRequested`, read `expanded` from the tree, show write errors, never write id 1.
   - **Tests:** `tests/storage.html`, 14 passing (restores the origin's localStorage after a
     run); convert 90, codec 28 (`node --test tests/pw-format.test.js`).
2. **Fix: folder dropped into its own subfolder was deleted** (2026-11-30, `4d1fb76` on `main`,
   pushed; cherry-picked to `v2-tauri` as `0724b9f`). `handleDrop()` cut the folder and its
   whole contents out of the tree, then saved. Such drops are now ignored. Found by the Wave M
   final review. Test in `tests/convert-tests.js` (`// === PROJECTS TREE ===`).
3. **Publishing Phase A** (2026-11-30, merged in `6744fa3`). Plan:
   `docs/superpowers/plans/2026-11-30-publishing-phase-a.md`.
   - **Converters:** `markdownToHtml` walks the editor's own Lezer tree (endnotes from
     `scanFootnotes()`); `htmlToMarkdown` walks a `DOMParser` document (Google Docs,
     Substack and `#fn` footnotes). Section `// === CONVERT (Markdown <-> HTML) ===`.
   - **⌃⌘C / Export option 4:** copies text/html + Markdown. Endnotes are **static**
     Unicode superscripts (¹ ²) and a "Notes" list (`footnotes: 'static'`); ⌘E HTML keeps
     `<sup>` links.
   - **Paste:** rich pastes become Markdown, pasted notes are relabelled to avoid clashes;
     ⌘⇧V pastes plain text (works in Safari, no Paste bubble).
   - **Tests:** `tests/convert.html` + `tests/convert-tests.js`, 89 passing headless. Includes
     a real clipboard capture from Substack's editor as a paste fixture.
   - **Found:** Substack's editor (TipTap) makes no native footnotes from pasted HTML, not
     even from its own copy. Two attempts (`<sup>` links, then Substack's
     `a.footnote-anchor` markup) pasted as links to localhost. Recorded in the spec, Phase 2a.
4. **Self-managing endnotes** (2026-11-25, `efc5a1b`). Typing `[^label]` by hand adds
   its note line, the same as ⌘⇧6.
   - **Notes section:** created at the end of the document with the first reference,
     under an editor-drawn "Notes" divider (CSS `::before` on `.cm-md-fn-first`). The
     divider isn't in the text.
   - **Order:** note lines stay sorted by reference order.
   - **Deleting:** an empty note goes when nothing refers to it. A note with text is
     kept, faded, at the end.
   - **Undo:** the automatic change shares the edit's undo step, because
     `syncFootnotesFilter()` is a transactionFilter.
   - **Code spans:** refs inside backticks are ignored, so the manual's syntax
     examples don't sprout notes.
   - **Opening a document never changes it.** The sync runs only on edits.

   Design: `docs/superpowers/specs/2026-11-25-endnotes-auto-notes-design.md`.
5. **Endnotes view in the Ideas panel** (2026-11-25, `efc5a1b`). A subagent built it in a
   worktree, and it was merged as a patch. The lower list toggles **Recent Ideas · Endnotes**.
   - **Contents:** the current document's notes in order; click one to jump to it.
   - **Choice remembered** in `localStorage` under `ideasListMode`.
   - **Layout:** pixel-identical to before. Code: `// === ENDNOTES PANEL ===`.

## Next steps
1. **Drew: manual check of the Mac app** (in the worktree: `npm install` once, then
   `npm run tauri dev`): type a few words, ⌘-click a link (opens Safari, app stays), quit
   with ⌘Q and relaunch (words still there); then type a sentence and ⌘Q within a second
   (is it there?); try one Export (expected to do nothing yet). Don't do real writing in it
   until B2.
2. **Push `v2-tauri` to origin?** [Drew] It has never been pushed; pushing only backs it up.
   Never merge it into `main` until GitHub Pages is reconfigured (it moves the app into `app/`).
3. **Wave B2 (DiskAdapter)** over `/Users/dp/prettywritings`: write its task plan first. The
   v2 plan's B2 list now includes the Safari → Mac app migration, the close/⌘Q flush,
   a persisted scope for picked folders, and a fixture folder for tests. Consider vendoring
   CodeMirror (Wave D item) first.
4. **`v2-tauri` parity:** the failed-save lock is on `main` only. Port it to the storage
   adapter (a write that throws → `lockEditing`) when cherry-picking; the change won't apply
   cleanly, since v2 has no `saveProjects()`.
5. **Backups of `/Users/dp/prettywritings` are manual** until the app commits and pushes
   itself (Phase 1 ledger). Decide when B2 lands: auto-commit on save, or on a timer?
6. **Toward Substack draft push (Phase 2a):** Wave A → B2 → P (Rust-side HTTP, Keychain) →
   2a. Write a task plan per wave when it starts (`superpowers:writing-plans`), as for Wave M.
   B2 checklist from the review: call-order queue, `onCloseRequested` flush, visible write
   errors, honor `projectsError`, read `expanded` from the tree, a recording fake adapter to
   test the arguments sent to `storage`.
7. **Drew tests the 2026-11-25 changes in the Safari Dock app** [?] (not confirmed done):
   ⌃⌃ in fullscreen; ⌃⌘F (macOS may take it); typing `[^1]`; the Endnotes toggle; ⌘F Find.
   If ⌃⌃ does nothing, check whether macOS Dictation is set to "Press Control Key Twice".
8. **v1 bugs found by the review, not fixed** (on `main` and `v2-tauri`):
   - a brand-new user never gets the manual first: `initializeDefaultProject()` sets
     `currentProjectId` before init's first-visit branch, so `hasVisited` is never written and
     the manual opens on the *second* visit instead of their draft;
   - clicking Save before `init()` finishes (CodeMirror can take up to 8 s) might overwrite
     saved data [?] (not confirmed by probe);
   - deleting a folder that holds the open document leaves typing with nowhere to save.
9. Optional cleanup: delete `v2-tauri-old` once Drew is happy with the rebuild; delete the
   merged local `writing-polish` branch.

## Open questions
- **Publishing spec §9:** all answered on 2026-11-30 except these:
  - **URL pattern:** waits on the site redesign's writing section (`/writing/<slug>` is a
    placeholder). Needed only for Phase 3.
  - **Site publish workflow:** publishing from PrettyWriter is the leading option; not
    settled.
- Does ⌃⌘F behave well in the Dock app, or does macOS take it? [?]
- **Obsidian access** to the docs (mirror into the vault, or symlink): explore later (Drew).
- **Native Substack footnotes before Phase 2a?** A bookmarklet run in the Substack editor
  could turn ¹ references into native footnotes via the editor's `insertFootnote()` (as
  Dynomight's linked Playwright script does), but it relies on Substack internals. Offered
  2026-11-30; Drew chose static notes for now.
- Print shop: where the Printful key lives, the checkout route, print-resolution files.

## Decisions
- **Docs folder (2026-12-02, Drew):** `/Users/dp/prettywritings`, outside iCloud and the
  Obsidian vault (which is in iCloud; Desktop and Documents sync to iCloud too). iCloud
  evicts files to placeholders, makes conflict copies and corrupts git repos. The Phase 1
  ledger repo is this folder. Obsidian access is deferred.
- **Backup (2026-12-02, Drew):** `/Users/dp/prettywritings` is a git repo (`main`) pushed
  to the private `github.com/pleadthefish/prettywritings`. First commit: README + `.gitignore`.
- **Priority (2026-12-02, Drew):** Mac app → disk storage → Substack draft sync.
- **Unreadable saved projects (2026-12-02, Drew):** option 2, lock the editor for the
  session rather than let typing that can't be saved be lost. Shipped to the live app too,
  and extended to failed saves (Drew).
- **Substack push before the ledger (2026-12-02, Drew):** Phase 2a comes before Phase 1,
  against the spec's order. Push-only doesn't need the merge base; guard against
  overwriting Substack-side edits by checking the draft's update time against
  `substack_synced_at` and stopping if it changed.
- **Wave M (2026-11-30):** rebuild `v2-tauri` on `main` rather than merge (the plan's
  recommendation); built subagent-driven (Drew's choice). Old branch kept as `v2-tauri-old`.
- **Autosave (2026-11-30, review ruling):** 1 s debounce with a 5 s maximum wait, so nonstop
  typing is still saved regularly.
- **Unreadable data (2026-11-30, review ruling):** go read-only for tree writes with a warning,
  a deliberate change from v1, which overwrote them.
- **Folder drag fix (2026-11-30):** shipped to `main` the same day (Drew approved commit and
  push), and cherry-picked to `v2-tauri`.
- **Substack endnotes (2026-11-30):** ⌃⌘C writes static superscripts (¹ ²) and a Notes
  list, with no links. Pasted HTML can't make native Substack footnotes (Drew's test:
  Substack's own copy pasted into a fresh draft loses them). Native footnotes wait for
  Phase 2a. Drew: "looks right in Substack".
- **Copy shortcut (2026-11-30):** ⌃⌘C, not ⌘⇧C, which Maccy and Safari's element picker
  take. Sits next to ⌃⌘F.
- **Principles (2026-11-30):** §2 wording approved. `docs/PROJECT-BRIEF.md` now says
  "Composing first" and rules out publishing on Substack. README and the manual change
  when the features ship.
- **Paste (2026-11-30):** rich pastes become Markdown by default. ⌘⇧V pastes plain text,
  as in Google Docs and Word (Drew's preference over ⌘⌥⇧V).
- **Substack (2026-11-30):** PrettyWriter creates and edits drafts only. Final polish and
  the decision to publish happen in Substack.
- **Site (2026-11-30):** publishing straight from PrettyWriter is the leading option; the
  workflow isn't settled. Until site publishing exists, **backfill**: pieces published on
  Substack are added to the site later with their original date.
- **v2 plan (2026-11-30):** rebuilt as `docs/superpowers/plans/2026-11-30-v2-desktop-app.md`,
  now the authoritative v2 plan. The publishing spec's Phase 0 amendments are its Wave P.
- **Projects shortcut (2026-11-25):** ⌃⌃.
  - Esc Esc failed in fullscreen, because the browser takes the first Esc.
  - ⌥⌥ opened a Claude desktop new-chat window system-wide.
  - Only a clean tap counts (no other key between press and release), so ⌃A, ⌃E and
    similar keys don't trigger it.
- **Fullscreen and Find (2026-11-25):** ⌘F is Find, because it's universal (Drew's
  priority). Fullscreen is ⌃⌘F, the macOS standard; ⌘⇧F and ⌘↵ were the alternatives.
  ⌘F toggles Find closed again (Drew's request).
- **Find implementation (2026-11-25):** CodeMirror's own search panel rather than the
  browser's find, so long documents are searched in full. Only ⌘F, ⌘G, ⌘⇧G and Esc are
  bound, not the full `searchKeymap`.
- **Notes section (2026-11-25):** Option C. The divider and label are drawn by the editor,
  not written into the text, so files stay standard Markdown and export adds headings later.
- **Endnote sync rules (2026-11-25):**
  - Missing notes are added and the section is kept sorted.
  - Empty orphan notes are removed; notes with text are never deleted automatically.
  - Labels on disk are never renamed.
  - Documents are not changed on load.
- **Endnotes panel (2026-11-25):** a toggle on the existing Recent Ideas slot, with the
  same proportions, rather than a new section.
- **Website and Substack route (2026-11-25, from the publishing spec):**
  - The site is static HTML on Cloudflare Pages.
  - Essays reach Substack by copy-out now, and draft sync later.
  - PrettyWriter never publishes through the Substack API.
- **Inline syntax reveal (2026-11-24):** per span, not per line, to match Obsidian.
- **Endnote syntax (2026-11-24):** standard Markdown footnotes, so files stay portable to
  Obsidian and other publishing tools.
- **Endnote numbering (2026-11-24):** by order of first reference; labels are untouched on disk.
- **Endnote navigation (2026-11-24):** single click (Drew's preference over ⌘-click); links
  stay ⌘-click.
- **Endnote shortcuts (2026-11-24):** ⌘⇧6 inserts a note and ⌘J jumps (Claude's call). Not on
  the on-screen shortcut bar.
- **Endnote detection (2026-11-24):** a whole-document scan in a StateField, not a parser
  extension.
- **Build order (2026-11-24):** endnotes drafting first, publishing/export later.
