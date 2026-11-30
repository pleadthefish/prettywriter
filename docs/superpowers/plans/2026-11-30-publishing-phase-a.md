# Publishing Phase A Implementation Plan (Markdown ↔ HTML, copy, paste)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** PrettyWriter documents convert to clean HTML and back. ⌘⇧C copies as rich text for
Substack, rich pastes become Markdown, ⌘⇧V pastes plain text, and ⌘E HTML export goes
through the same converter. Endnotes are included throughout.

**Architecture:**
- **`markdownToHtml`** walks the Lezer Markdown tree that the editor already loads,
  configured exactly like the editor's. It takes endnotes from `scanFootnotes()`, so what
  the editor shows is what converts.
- **`htmlToMarkdown`** walks a `DOMParser` document.
- **Copy and paste** are thin layers over the two converters. Paste hooks into
  CodeMirror's `paste` event; the shortcuts go in the global key handler.
- **Tests:** a browser test page loads the app in an iframe and calls its global functions.

**Tech Stack:** vanilla JS inside `index.html`. CodeMirror 6 / Lezer (already loaded from
esm.sh); `DOMParser`; the async Clipboard API. Tests run in headless Chrome with no
dependencies.

**Spec:** `docs/superpowers/specs/2026-11-25-publishing-hub-design.md` (§5 Phase A, the
Reconciliation notes, §7 shortcuts, §9 answers of 2026-11-30)

## Global Constraints

- **Branch:** work on `publishing-phase-a`. `main` is the live app Drew writes in daily;
  merge only after Drew's checks in Task 6.
- **Files:** the app stays in one `index.html`. Test files live only in `tests/`. Add no
  dependencies, no npm and no build step.
- **Style:** 4-space indent, `function` declarations, `// === SECTION ===` banners.
- **Parser:** `CM.markdown.markdownLanguage.parser.configure([{ remove: ['IndentedCode'] }])`,
  the same GFM setup as the editor. Tab-indented lines are prose; only fences make code.
- **Paragraphs (Drew, 2026-11-30, option B):**
  - Blank lines separate paragraphs.
  - A single line break inside a paragraph becomes `<br>`.
  - Leading spaces or Tabs at the start of each line are dropped.
- **Endnotes:**
  - **Numbering:** by order of first reference, the same as the editor.
  - **References** become `<sup><a href="#fn-N" id="fnref-N">N</a></sup>`. Only the first
    reference to a note gets the `id`.
  - **Notes** become `<h3>Notes</h3>` followed by `<ol><li id="fn-N">…</li></ol>`, with
    no back-links.
- **Tables** (Substack has none) become `<pre>` holding the table's source text, and they
  are flagged.
- **Escape** every piece of user text in HTML output. Links and images are emitted only
  for `http:`, `https:`, `mailto:`, `#…` or relative URLs; any other link becomes plain text.
- **Shortcuts:**
  - **⌘⇧C** copies as rich text. Match `e.code === 'KeyC'`.
  - **⌘⇧V** pastes plain text. Match `e.code === 'KeyV'`.
  - Each new shortcut is documented in all four places: `setupKeyboardShortcuts()`, the
    `.shortcuts-hint` bar, `README.md` and `User Manual/manual.txt`.
- **Paste conversion** is on by default (Drew, 2026-11-30).
- **Textarea fallback** (no parser):
  - ⌘⇧C copies plain text and says so.
  - Pastes stay plain text.
  - ⌘E HTML export uses escaped plain paragraphs.
- **Hard rule:** no network calls of any kind. Nothing here talks to Substack.

## Review Focus

1. **Pasted bold or italics with spaces inside the tags** (`<strong>word </strong>next`).
   The markers should hug the word: `**word** next`, never `**word **next`. *(Task 3)*
2. **Pasting HTML that carries no formatting** (from code editors, terminals or plain web
   text). The plain text should arrive exactly, with its spacing kept. *(Task 5)*
3. **Pasting text whose endnote labels clash with the document's** (both use `[^1]`). The
   pasted notes should get new labels, and the existing notes must not change. *(Task 5)*
4. **`<`, `&` and raw HTML like `<script>` in prose.** They should appear as text in
   copied and exported HTML, never as markup. *(Tasks 1 and 4)*
5. **A long document.** ⌘⇧C on about 10,000 words with 50 notes should feel instant
   (under 300 ms to convert). *(Task 4)*

---

### Task 1: Test page and `markdownToHtml` (blocks and inline, no endnotes)

**Files:**
- Create: `tests/convert.html` and `tests/convert-tests.js`
- Modify: `index.html`. Add a `// === CONVERT (Markdown <-> HTML) ===` section right after
  the `// === ENDNOTES ===` functions, and add `getEditorView()` next to `editorDom()`.

**Interfaces:**
- Produces (in `index.html`, all globals):
  - `getMarkdownParser() -> Parser | null`. It's cached, and returns `null` until
    CodeMirror has loaded.
  - `getEditorView() -> EditorView | null`, which returns `cmView`.
  - `escapeHtml(text) -> string`, which escapes `& < > "`.
  - `markdownToHtml(md) -> { html: string, warnings: string[] }`.
    - Blocks are joined with `'\n'`, and no wrapper is added.
    - `warnings` can contain `'tables'`, and from Task 2 also `'unreferenced notes'`.
- Produces (in `tests/convert-tests.js`):
  - `test(name, async fn)`, `eq(actual, expected)`, `sleep(ms)`, `waitFor(fn, ms)`.
  - `w`: the iframe's window.
  - `FIXTURES`: an array of `{ name, md, html, warnings?, canonical?, roundTrip? }`.

**The test page:**
- `tests/convert.html` holds `<iframe src="../index.html">` and `<pre id="results">`.
- Once `w.getMarkdownParser()` returns a parser, it runs the tests one after another. It
  gives up after 15 s with `FAIL setup: CodeMirror did not load`.
- Each test writes `PASS name` or `FAIL name: expected … got …` to the results.
- The iframe runs the real app at `localhost:8000`, so it uses that origin's
  `localStorage`, never the live site's (Drew's writing is safe).
- The last line is `DONE <passed> passed, <failed> failed`.

**Run command** (used by every task):
```bash
(curl -s localhost:8000 >/dev/null || (python3 -m http.server 8000 >/dev/null 2>&1 &)); sleep 1
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --virtual-time-budget=30000 \
  --dump-dom http://localhost:8000/tests/convert.html | sed -n '/<pre id="results">/,/<\/pre>/p'
```

- [ ] **Step 1: Branch, then write the test page and the fixtures**

`git checkout -b publishing-phase-a`. Add one `test` per fixture that asserts both
`markdownToHtml(md).html === html` and `warnings` (default `[]`). The Task 1 fixtures:

| name | md | html |
|---|---|---|
| paragraphs | `One\n\nTwo` | `<p>One</p>\n<p>Two</p>` |
| line break | `a\nb` | `<p>a<br>b</p>` |
| tab-indented prose | `\tIndented.\n\n    Four spaces.` | `<p>Indented.</p>\n<p>Four spaces.</p>` |
| headings | `# H1\n\n### H3` | `<h1>H1</h1>\n<h3>H3</h3>` |
| inline | `**b** *i* ~~s~~ `` `c` `` | `<p><strong>b</strong> <em>i</em> <s>s</s> <code>c</code></p>` |
| link | `[t](https://x.com/a?b=1&c=2)` | `<p><a href="https://x.com/a?b=1&amp;c=2">t</a></p>` |
| bare URL | `see https://example.com/a/very/long/path/that/keeps/going/on` | `<p>see <a href="https://example.com/a/very/long/path/that/keeps/going/on">https://example.com/a/very/long/path/that/keeps/going/on</a></p>` |
| image | `![alt](https://x.com/i.jpg)` | `<p><img src="https://x.com/i.jpg" alt="alt"></p>` |
| quote | `> q1\n> q2` | `<blockquote><p>q1<br>q2</p></blockquote>` |
| bullets | `- a\n- b` | `<ul><li>a</li><li>b</li></ul>` |
| ordered start | `3. x\n4. y` | `<ol start="3"><li>x</li><li>y</li></ol>` |
| nested list | `- a\n  - b` | `<ul><li>a<ul><li>b</li></ul></li></ul>` |
| rule | `a\n\n---\n\nb` | `<p>a</p>\n<hr>\n<p>b</p>` |
| fence | `` ```js\nif (a < b) {}\n``` `` | `<pre><code>if (a &lt; b) {}</code></pre>` |
| table (warnings `['tables']`) | `\| a \| b \|\n\|---\|---\|\n\| 1 \| 2 \|` | `<pre>\| a \| b \|\n\|---\|---\|\n\| 1 \| 2 \|</pre>` |
| escaping | `a < b & <script>x</script>` | `<p>a &lt; b &amp; &lt;script&gt;x&lt;/script&gt;</p>` |
| unsafe link | `[x](javascript:alert(1))` | `<p>x</p>` |
| backslash escape | `\*not em\*` | `<p>*not em*</p>` |
| empty | `` | `` |

Set `canonical` (the normalized form used in Task 3's round trip) on three fixtures:
- **tab-indented prose** → `Indented.\n\nFour spaces.`
- **unsafe link** → `x`
- **fence** → `` ```\nif (a < b) {}\n``` `` (the language name is dropped)

- [ ] **Step 2: Run the page and check that the tests fail**

Run the command above. Expected: `FAIL paragraphs: … markdownToHtml is not a function`
(or similar) for every fixture. This proves the page works.

- [ ] **Step 3: Write `getMarkdownParser`, `getEditorView`, `escapeHtml` and `markdownToHtml` in `index.html`**

Parse `md`, then walk the top-level blocks.
- **Inline text:**
  - Text between child nodes is literal and gets escaped.
  - Skip these mark nodes: `EmphasisMark`, `CodeMark`, `StrikethroughMark`, `LinkMark`,
    `HeaderMark`, `QuoteMark`, `ListMark`, `CodeInfo`, `LinkTitle`, `LinkLabel`.
  - `Escape` emits the character after the backslash.
  - `HardBreak` and every `\n` emit `<br>`, and the following line's leading whitespace
    is dropped.
  - Raw HTML (`HTMLTag`, `HTMLBlock`, `Comment`) is emitted as escaped text, never as
    markup.
- **Links and images:** a `URL` child gives the `href` or `src`.
- **A list item** that holds one paragraph emits its inline content directly. Otherwise it
  emits its blocks.

- [ ] **Step 4: Run the tests and check that they pass**

Expected: every Task 1 fixture passes, ending with `DONE 19 passed, 0 failed`.

- [ ] **Step 5: Commit**

```bash
git add index.html tests/convert.html tests/convert-tests.js
git commit -m "Add markdownToHtml and a browser test page for the converter"
```

### Task 2: Endnotes in `markdownToHtml`

**Files:**
- Modify: `index.html` (the CONVERT section)
- Test: `tests/convert-tests.js` (add fixtures)

**Interfaces:**
- Consumes: `scanFootnotes(text)` (existing) → `{ refs, defs, defList, numbers }`.
- Produces: no new functions. `markdownToHtml` now handles endnotes and can warn
  `'unreferenced notes'`.

- [ ] **Step 1: Add the fixtures**

| name | md | html / warnings |
|---|---|---|
| notes | `A[^1] b[^x].\n\n[^1]: One *book*.\n[^x]: Two.` | `<p>A<sup><a href="#fn-1" id="fnref-1">1</a></sup> b<sup><a href="#fn-2" id="fnref-2">2</a></sup>.</p>\n<h3>Notes</h3>\n<ol><li id="fn-1">One <em>book</em>.</li><li id="fn-2">Two.</li></ol>` |
| out-of-order labels | `B[^b] A[^a].\n\n[^a]: Note A.\n[^b]: Note B.` | `<p>B<sup><a href="#fn-1" id="fnref-1">1</a></sup> A<sup><a href="#fn-2" id="fnref-2">2</a></sup>.</p>\n<h3>Notes</h3>\n<ol><li id="fn-1">Note B.</li><li id="fn-2">Note A.</li></ol>` |
| repeated reference | `x[^1] y[^1]\n\n[^1]: N` | `<p>x<sup><a href="#fn-1" id="fnref-1">1</a></sup> y<sup><a href="#fn-1">1</a></sup></p>\n<h3>Notes</h3>\n<ol><li id="fn-1">N</li></ol>` |
| refs in code | `` `[^1]` and\n```\n[^2]\n``` `` | `<p><code>[^1]</code> and</p>\n<pre><code>[^2]</code></pre>` |
| unreferenced note | `Body.\n\n[^old]: Kept note.` | `<p>Body.</p>`, warnings `['unreferenced notes']` |
| missing note | `Ref[^9].` | `<p>Ref<sup><a href="#fn-1" id="fnref-1">1</a></sup>.</p>\n<h3>Notes</h3>\n<ol><li id="fn-1"></li></ol>` |

Set `canonical` on these (for Task 3):
- **notes:** `A[^1] b[^2].\n\n[^1]: One *book*.\n[^2]: Two.`
- **refs in code:** `` `[^1]` and\n\n```\n[^2]\n``` ``
- **out-of-order labels:** `B[^1] A[^2].\n\n[^1]: Note B.\n[^2]: Note A.`
- **unreferenced note:** `Body.`
- **missing note:** `Ref[^1].\n\n[^1]: `

- [ ] **Step 2: Run the tests and check that the new fixtures fail**

Expected: the 6 new fixtures FAIL and the Task 1 fixtures still PASS.

- [ ] **Step 3: Implement**

- **Before parsing,** overwrite every note line with spaces of the same length. That keeps
  positions the same and turns the lines into blank lines.
- **In the inline walker,** treat any range in `fn.refs` as a single reference token,
  whatever node Lezer made of it.
- **Note text** is converted with the same inline walker, by parsing the text after the
  marker.
- **Order:** notes are output in reference-number order. Notes nothing refers to are left
  out and trigger the warning.

- [ ] **Step 4: Run the tests and check that they pass**

Expected: `DONE 25 passed, 0 failed`.

- [ ] **Step 5: Commit**

```bash
git add index.html tests/convert-tests.js
git commit -m "Convert endnotes to superscript references and a numbered notes list"
```

### Task 3: `htmlToMarkdown`, round trip and paste fixtures

**Files:**
- Modify: `index.html` (the CONVERT section)
- Test: `tests/convert-tests.js`

**Interfaces:**
- Produces: `htmlToMarkdown(html) -> string`.
  - Blocks are joined with `\n\n`, there's no trailing newline, and note lines are joined
    with `\n`.
  - Notes are labelled `[^1]`, `[^2]` and so on, in reference order.

**The mapping:**
- **Blocks:**
  - `p` → a paragraph; `br` → `\n`.
  - `h1`–`h6` → `#`.
  - `strong`/`b` → `**`, `em`/`i` → `*`, `s`/`del`/`strike` → `~~`.
  - `code` outside a `pre` → backticks. Use a longer run of backticks if the code contains
    one.
- **Links and images:**
  - `a` → `[text](href)`, or the bare URL when the text equals the `href`.
  - `img` → `![alt](src)`.
- **Quotes, lists and rules:**
  - `blockquote` → `> ` on each line.
  - `ul` → `- `, `ol` → `N. ` (counting from its `start`). Indent nested lists by the
    width of the marker.
  - `hr` → `---`.
- **Preformatted text:** `pre > code` becomes a ``` fence. A bare `pre` is kept as its
  raw lines, which brings tables back.
- **Endnotes:**
  - **References:** `sup > a[href^="#fn"]` or `a.footnote-anchor` → `[^N]`.
  - **Notes:** `li[id^="fn"]` or `div.footnote` (Substack; the content is in
    `.footnote-content`) → `[^N]: text`, placed at the end.
  - **The heading:** an `h1`–`h6` whose text is `Notes` directly before the notes list is
    dropped.
- **Google Docs and Word styling:**
  - `font-weight` ≥ 600 → bold, `font-style: italic` → italic.
  - Google Docs' outer `<b style="font-weight:normal" id="docs-internal-guid-…">` is not
    bold.
- **Dropped elements:** `script`, `style`, `head`, `meta` and `title`. Any other element
  passes its children through; `div`, `section` and `article` act as blocks.
- **Whitespace and escaping:**
  - Runs of whitespace in text collapse to one space, except inside `pre`.
  - Whitespace at the edges of a formatting element moves outside its markers.
  - In text, escape `\`, `*`, `` ` `` and `[^`, plus block markers at the start of a
    line: `#`, `>`, `-` or `+` followed by a space, and digits followed by `.` and a space.

- [ ] **Step 1: Add the tests**
  1. **`round trip: <name>`** for every fixture where `roundTrip !== false`:
     `eq(htmlToMarkdown(markdownToHtml(f.md).html), f.canonical ?? f.md)`.
  2. **Paste fixtures**, each asserting `htmlToMarkdown(html) === md`:

| name | html | md |
|---|---|---|
| google docs | `<meta charset="utf-8"><b style="font-weight:normal;" id="docs-internal-guid-abc"><p dir="ltr"><span style="font-weight:700;">Bold</span><span> and </span><span style="font-style:italic;">italic</span></p></b>` | `**Bold** and *italic*` |
| web page junk | `<style>p{}</style><script>alert(1)</script><div><p>Hello <a href="https://a.com">there</a></p></div>` | `Hello [there](https://a.com)` |
| substack footnotes | `<p>Claim<a class="footnote-anchor" id="footnote-anchor-1" href="#footnote-1">1</a>.</p><div class="footnote"><a class="footnote-number" href="#footnote-anchor-1">1</a><div class="footnote-content"><p>Source.</p></div></div>` | `Claim[^1].\n\n[^1]: Source.` |
| whitespace | `<p>a\n   b</p>` | `a b` |
| markdown-looking text | `<p># not heading</p><p>*stars*</p>` | `\# not heading\n\n\*stars\*` |
| br | `<p>a<br>b</p>` | `a\nb` |
| nested inline | `<p><strong><em>x</em></strong></p>` | `***x***` |
| edge whitespace (Review Focus 1) | `<p><strong>word </strong>next</p>` | `**word** next` |

The Substack shape is a best guess. Task 6 checks it against a real Substack copy.

- [ ] **Step 2: Run the tests and check that they fail**

Expected: the round-trip and paste tests FAIL with `htmlToMarkdown is not a function`.

- [ ] **Step 3: Write `htmlToMarkdown`**

Parse with `new DOMParser().parseFromString(html, 'text/html')`. Never put pasted HTML into
the live page, so scripts and images in it never run or load.

- [ ] **Step 4: Run the tests and check that they pass**

Expected: `DONE 58 passed, 0 failed` (25 fixtures + 25 round trips + 8 paste fixtures).
If a round trip can't match and is documented as lossy, set `roundTrip: false` on that
fixture, with a comment saying why.

- [ ] **Step 5: Commit**

```bash
git add index.html tests/convert-tests.js
git commit -m "Add htmlToMarkdown with round-trip and paste fixtures"
```

### Task 4: ⌘⇧C copy for Substack and ⌘E HTML export through the converter

**Files:**
- Modify: `index.html`. Add a `// === COPY & PASTE ===` section after CONVERT, a ⌘⇧C
  branch in `setupKeyboardShortcuts()`, `exportHTML()` and the `.shortcuts-hint` bar.
- Modify: `README.md`, `User Manual/manual.txt` and `CLAUDE.md`. In `CLAUDE.md`, add the
  map entries and remove the "`exportHTML()` does not HTML-escape" gotcha.
- Test: `tests/convert-tests.js`

**Interfaces:**
- Consumes: `markdownToHtml`, `scanFootnotes`, `getEditorView`, `getEditorText`,
  `updateWordCount`.
- Produces:
  - `withReferencedNotes(selection, fullText) -> string`. It appends the note lines (from
    `fullText`) for references in `selection` that it doesn't already define, after `\n\n`,
    one note per line.
  - `copyRichText() -> Promise<void>`.
  - `flashStatus(message)`. It shows `message` in `#wordCount` for 2000 ms, then calls
    `updateWordCount()`.
  - `buildExportHtml(text, title) -> string`.
  - `plainParagraphsHtml(text) -> string`. It splits on `\n\n`, escapes, turns `\n` into
    `<br>` and joins with `\n`.

**How `copyRichText` behaves:**
- **What it copies:** the selection with its notes when there's a selection; otherwise the
  whole document.
- **Empty text:** `flashStatus('Nothing to copy')`.
- **With CodeMirror:**
  - It writes `text/html` and `text/plain` (the Markdown) together, with
    `navigator.clipboard.write([new ClipboardItem({...})])`, called synchronously from the
    key handler.
  - Then it shows `Copied for Substack`, followed by ` · tables as plain text` and/or
    ` · unreferenced notes left out` for the warnings.
- **In the textarea fallback:** `navigator.clipboard.writeText(text)`, then
  `Copied as plain text`.
- **If the write fails:** `Copy failed`, plus a `console.warn`.

- [ ] **Step 1: Add the tests**

Stub `w.navigator.clipboard.write` and `writeText` with `Object.defineProperty` so they
record what they're given.
- **`withReferencedNotes`:**
  `eq(w.withReferencedNotes('Two[^b].', 'One[^a]. Two[^b].\n\n[^a]: NA.\n[^b]: NB.'), 'Two[^b].\n\n[^b]: NB.')`
- **`copy whole document`:** `setEditorText('A[^1].\n\n[^1]: N.')` then `await w.copyRichText()`.
  - The recorded item's types are `['text/html', 'text/plain']`.
  - The HTML equals `markdownToHtml(...).html`, and the plain text equals the document.
  - `#wordCount` reads `Copied for Substack`.
- **`copy selection with its notes`:** the same document as the `withReferencedNotes`
  test, with `Two[^b].` selected through `getEditorView().dispatch({selection})`. The
  plain text is `Two[^b].\n\n[^b]: NB.`.
- **`⌘⇧C shortcut`:** dispatch
  `keydown {key:'C', code:'KeyC', metaKey:true, shiftKey:true, bubbles:true}` on
  `w.document`. One write is recorded.
- **`nothing to copy`:** with an empty document, no write happens and the status reads
  `Nothing to copy`.
- **`export menu copy option`** (Drew, 2026-11-30): the export menu has a fourth option,
  `Copy for Substack`, with key `4`. Clicking it and pressing `4` while the menu is open
  each record one write and close the menu.
  - Click: `w.document.querySelector('.export-option[onclick="exportAs(\'substack\')"]').click()`.
  - Key: `w.toggleExportMenu()`, then dispatch `keydown {key:'4'}` on `w.document`.
- **`export html escapes`:** `w.buildExportHtml('**b** <x>', 't<1>')` contains
  `<strong>b</strong> &lt;x&gt;` and `<title>t&lt;1&gt;</title>`.
- **`fallback paragraphs`:** `eq(w.plainParagraphsHtml('a<b\nc\n\nd'), '<p>a&lt;b<br>c</p>\n<p>d</p>')`
- **`long document` (Review Focus 5):** build 500 paragraphs of 20 words, each with one
  reference spread across 50 labels, and 50 note lines. Time `w.markdownToHtml(doc)` and
  check it takes under 300 ms.

- [ ] **Step 2: Run the tests and check that the new tests fail**

- [ ] **Step 3: Implement**

- **The functions:** the ones listed under Interfaces.
- **The shortcut:** add a ⌘⇧C branch to `setupKeyboardShortcuts()`:
  `mod && e.shiftKey && !e.altKey && e.code === 'KeyC'`, then `preventDefault`.
- **Export:** `exportHTML()` builds its page with `buildExportHtml`.
  - The body uses `markdownToHtml(text).html` when `getMarkdownParser()` is available,
    and `plainParagraphsHtml` otherwise.
  - Add CSS for `blockquote`, `pre`, `sup` and `img { max-width: 100% }`.
- **The export menu:** add a fourth `.export-option` after HTML Document. Its label is
  `Copy for Substack`, its key is `4`, and it runs `exportAs('substack')`.
  - In `exportAs`, `case 'substack'` calls `copyRichText()`.
  - In the menu's key handler, widen `'1'`–`'3'` to `'1'`–`'4'` and add `'substack'` to
    `formats`.
  - This is the mouse route to ⌘⇧C. A click counts as the user gesture the clipboard
    needs.
- **The shortcut bar:** add `⌘⇧C Copy for Substack` after `⌘E Export`.
- **README and the manual:** add ⌘⇧C ("Copy as rich text for Substack, endnotes included")
  to their shortcut lists. In the manual, add it under ESSENTIAL COMMANDS, and add the
  new option to the EXPORT (⌘E) section.

- [ ] **Step 4: Run the tests and check that they pass**

Expected: `DONE 67 passed, 0 failed`.

- [ ] **Step 5: Commit**

```bash
git add index.html tests/convert-tests.js README.md "User Manual/manual.txt" CLAUDE.md
git commit -m "Add ⌘⇧C copy for Substack and route HTML export through the converter"
```

### Task 5: Paste conversion and ⌘⇧V plain paste

**Files:**
- Modify: `index.html`. Changes go in the COPY & PASTE section, in
  `createEditorState()` (an `EditorView.domEventHandlers({ paste: handleEditorPaste })`
  extension) and in `setupKeyboardShortcuts()`.
- Modify: `README.md`, `User Manual/manual.txt`
- Test: `tests/convert-tests.js`

**Interfaces:**
- Consumes: `htmlToMarkdown`, `scanFootnotes`, `FOOTNOTE_DEF_RE`, `getEditorView`.
- Produces:
  - `htmlHasFormatting(html) -> boolean`. It's true when the HTML contains
    `strong b em i s del a img h1–h6 li blockquote sup code pre hr`, or a
    `font-weight` ≥ 600, or `font-style: italic`. Google Docs' guid `<b>` doesn't count.
  - `relabelFootnotes(md, takenLabels: Set<string>) -> string`. It renames every label in
    `md` to the next whole number not in `takenLabels`, counting up from 1.
  - `splitNotes(md) -> { body: string, notes: string[] }`. It removes the note lines and
    trims trailing blank lines from `body`.
  - `insertConvertedMarkdown(view, md)`.
  - `handleEditorPaste(event, view) -> boolean`.

**How it behaves:**
- **When a paste is converted:** `handleEditorPaste` converts only when ⌘⇧V isn't armed,
  `text/html` is present and `htmlHasFormatting(html)` is true. Otherwise it returns
  `false`, and CodeMirror pastes `text/plain` as usual.
- **`insertConvertedMarkdown`:**
  1. Relabels the pasted notes against all labels already in the document.
  2. Replaces the selection with `body`.
  3. Appends `notes` at the end of the document in the same transaction
     (`userEvent: 'input.paste'`). They're preceded by `\n` if the document's last line
     is a note line, and by the usual `\n` / `\n\n` gap otherwise.
  4. Puts the cursor after `body`. `syncFootnotesFilter` then sorts the notes.
- **⌘⇧V:** in `setupKeyboardShortcuts()`, if the editor has focus, arm a 500 ms "plain
  paste" flag. Don't call `preventDefault`.
  - **If a paste event arrives,** `handleEditorPaste` clears the flag and returns `false`.
  - **If none arrives within 150 ms** (Safari may not treat ⌘⇧V as a paste), call
    `navigator.clipboard.readText()` and insert the result as typed text. If that is
    refused, show `flashStatus('Plain paste needs clipboard permission')`.
- **In the textarea fallback,** none of this runs.

- [ ] **Step 1: Add the tests**

Use a helper, `paste(types)`, that dispatches
`new w.ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })` on
`w.editorDom()`.
- **`rich paste converts`:** empty document; paste `{html: '<p><strong>Hi</strong></p>', plain: 'Hi'}`
  gives `**Hi**`.
- **`plain-only paste untouched`:** paste `{plain: '*x*'}` gives `*x*`.
- **`unformatted html uses plain text`** (Review Focus 2):
  `{html: '<div><span>a  b</span></div>', plain: 'a  b'}` gives `a  b`.
- **`pasted notes relabelled`** (Review Focus 3):
  - Start from the document `Mine[^1]. \n\n[^1]: My note.` with the cursor at 10.
  - Paste HTML `<p>Theirs<sup><a href="#fn-1">1</a></sup>.</p><ol><li id="fn-1">Their note.</li></ol>`.
  - The result is `Mine[^1]. Theirs[^2].\n\n[^1]: My note.\n[^2]: Their note.`.
- **`paste is one undo step`:** after the previous test, dispatch ⌘Z
  (`keydown {key:'z', code:'KeyZ', metaKey:true}`) on `editorDom()`. The document is back
  to `Mine[^1]. \n\n[^1]: My note.`.
- **`paste replaces selection`:** the document `abc` with `b` selected; paste
  `<p><em>X</em></p>` gives `a*X*c`.
- **`⌘⇧V with a paste event`:** dispatch
  `keydown {key:'V', code:'KeyV', metaKey:true, shiftKey:true, bubbles:true}` on
  `editorDom()`, then paste `{html: '<p><strong>Hi</strong></p>', plain: 'Hi'}`. The
  result is `Hi`.
- **`⌘⇧V without a paste event`:** stub `w.navigator.clipboard.readText` to resolve to
  `'plain'`, dispatch only the keydown, `await sleep(300)`. The document contains `plain`.

- [ ] **Step 2: Run the tests and check that the new tests fail**

- [ ] **Step 3: Implement** the functions listed under Interfaces and the ⌘⇧V branch
  (`mod && e.shiftKey && !e.altKey && e.code === 'KeyV'`).
  - **The shortcut bar:** leave it alone; plain paste is a standard key.
  - **README and the manual:** add "⌘⇧V Paste as plain text", plus one line saying rich
    pastes become Markdown.

- [ ] **Step 4: Run the tests and check that they pass**

Expected: `DONE 75 passed, 0 failed`.

- [ ] **Step 5: Commit**

```bash
git add index.html tests/convert-tests.js README.md "User Manual/manual.txt"
git commit -m "Convert rich pastes to Markdown; ⌘⇧V pastes plain text"
```

### Task 6: Drew's checks, changelog and merge

**Files:**
- Modify: `CHANGELOG.md` (a new top entry), `docs/superpowers/specs/2026-11-25-publishing-hub-design.md`
  (record what the checks found) and `CLAUDE.md` (the "Current work in progress" section
  gets publishing)

- [ ] **Step 1: Headless regression.** Run the test command; expected `DONE 75 passed, 0 failed`.
  Then open `http://localhost:8000` and check:
  - typing;
  - live preview;
  - ⌘⇧6, ⌘J and ⌘F;
  - the Endnotes panel.

  All should behave as before.

  **Textarea fallback:** block `esm.sh` in Chrome DevTools (Network → Block request
  domain) and reload. Typing works, ⌘⇧C shows `Copied as plain text`, a rich paste stays
  plain, and ⌘E HTML downloads escaped paragraphs.
- [ ] **Step 2: Drew checks in Safari** (served locally, or pushed to a preview), and
  writes down each result:
  1. ⌘⇧C (and the export menu's Copy for Substack) on an essay with endnotes, pasted into a new Substack draft. Do formatting,
     headings, links and endnotes survive? Do the notes become Substack's own footnotes?
  2. ⌘⇧V in Safari: is it handled by the paste event, or does it fall back to the
     clipboard read with Safari's "Paste" bubble? Is that acceptable? If not, the
     spec's fallback is ⌘⌥⇧V.
  3. Pasting from a web article, from Google Docs and from a Substack post (with
     footnotes) gives clean Markdown.
  4. Safari doesn't claim ⌘⇧C or ⌘⇧V for itself. (If Safari's Develop menu is on, its
     "Start Element Selection" uses ⇧⌘C and may take it first.)
- [ ] **Step 3: Fix what Step 2 finds.** For each fix, add a failing fixture first, then
  fix it, then rerun. The likeliest fix is the Substack footnote selectors in Task 3.
- [ ] **Step 4: Write it up.**
  - `CHANGELOG.md`: add a top entry, dated, in the style of earlier entries, covering
    ⌘⇧C, rich paste, ⌘⇧V and the cleaner HTML export.
  - The spec: write down what Step 2 found.
  - `CLAUDE.md`: add the work-in-progress note.
- [ ] **Step 5: Commit and merge** once Drew approves:
  `git checkout main && git merge --no-ff publishing-phase-a`, then push. Pushing makes it
  live.
