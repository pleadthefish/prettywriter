# Status: PrettyWriter

*Updated 2026-11-30 · Branch: `main` · Tag: `v1.0` · doc edits uncommitted*

## Pick up here
Run `/pickup [goal]`. To run the project: `python3 -m http.server 8000`, then open http://localhost:8000.
Full background for a fresh assistant: `docs/PROJECT-BRIEF.md`. Publishing plan:
`docs/superpowers/specs/2026-11-25-publishing-hub-design.md`.

## Where we are
The endnotes drafting side is complete: notes now manage themselves, and the Ideas panel shows them.
Shortcuts were reworked for fullscreen use, and Find (⌘F) was added. All of it is on `main` and live.
Next big piece: publishing (Phase A of the publishing hub spec), now unblocked.

## Latest work
1. **Self-managing endnotes** (2026-11-25, `efc5a1b`). Typing `[^label]` by hand adds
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
2. **Endnotes view in the Ideas panel** (2026-11-25, `efc5a1b`). A subagent built it in a
   worktree, and it was merged as a patch. The lower list toggles **Recent Ideas · Endnotes**.
   - **Contents:** the current document's notes in order; click one to jump to it.
   - **Choice remembered** in `localStorage` under `ideasListMode`.
   - **Layout:** pixel-identical to before. Code: `// === ENDNOTES PANEL ===`.
3. **Find (⌘F)** (2026-11-25, `efc5a1b`). `@codemirror/search@6.7.2` from esm.sh, as a top
   panel restyled to match the app (CSS `/* FIND */`).
   - **Searches the whole document,** which the browser's find can't: CodeMirror draws
     only the lines near the screen.
   - **Keys:** ⌘F toggles it open and closed, ⌘G / ⌘⇧G go to next / previous, and Esc
     closes it. ⌘F also opens it when the cursor isn't in the editor.
4. **Shortcut changes** (2026-11-25, `efc5a1b`). Projects panel: Esc Esc → **⌃⌃** (double-tap
   Control, clean taps only). Fullscreen: ⌘F → **⌃⌘F**.
5. **Publishing hub spec filed** (2026-11-25, `d3f7964`). Planned in Claude Desktop and
   reconciled with the repo. Nothing built.

## Next steps
1. **Drew tests in the Safari Dock app.** Everything was tested only in headless Chrome.
   Check:
   - ⌃⌃ in fullscreen;
   - ⌃⌘F, which macOS may take for native window full screen;
   - typing `[^1]`;
   - the Endnotes toggle;
   - ⌘F Find.

   If ⌃⌃ does nothing, check whether macOS Dictation is set to "Press Control Key Twice".
2. **Publishing Phase A** (spec §5): `markdownToHtml` / `htmlToMarkdown` with endnotes,
   ⌘⇧C rich copy, paste conversion (on by default, ⌘⇧V plain), and ⌘E routed through
   the converter. **Unblocked** (2026-11-30). Test early whether Safari fires a paste
   event for ⌘⇧V.
3. **v2 desktop app,** when it resumes. Plan: `docs/superpowers/plans/2026-11-30-v2-desktop-app.md`
   (rebuilt 2026-11-30). The next wave is M, bringing `main` into `v2-tauri`; the
   recommendation is to rebuild the branch on current `main`. The Tauri shell (Wave A)
   needs Rust installed first.
4. CLAUDE.md's "Current work in progress" still covers only the print shop. Add publishing
   there.
5. Optional cleanup:
   - delete the merged `writing-polish` branch;
   - remove the stray untracked `app/` folder;
   - consider ignoring `.claude/worktrees/`.

## Open questions
- **Publishing spec §9:** all answered on 2026-11-30 except these:
  - **URL pattern:** waits on the site redesign's writing section (`/writing/<slug>` is a
    placeholder). Needed only for Phase 3.
  - **Docs folder in the vault, and whether the vault is a git repo:** to be decided.
    Needed for v2's DiskAdapter and the Phase 1 ledger.
  - **Site publish workflow:** publishing from PrettyWriter is the leading option; not
    settled.
- Does ⌃⌘F behave well in the Dock app, or does macOS take it? [?]
- Print shop: where the Printful key lives, the checkout route, print-resolution files.

## Decisions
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
