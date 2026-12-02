// Tests for PrettyWriter's Markdown <-> HTML converter, copy and paste.
// Loaded by tests/convert.html, which runs the app in an iframe (`w`).

// === HARNESS ===

const tests = [];
let w = null;   // the app's window
let passed = 0, failed = 0;

function test(name, fn) {
    tests.push({ name: name, fn: fn });
}

function eq(actual, expected) {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
        throw new Error('expected ' + JSON.stringify(expected) + ' got ' + JSON.stringify(actual));
    }
}

function sleep(ms) {
    return new Promise(function(resolve) { setTimeout(resolve, ms); });
}

async function waitFor(fn, ms) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
        try {
            const v = fn();
            if (v) return v;
        } catch (e) { /* not ready yet */ }
        await sleep(50);
    }
    return null;
}

function log(line) {
    document.getElementById('results').textContent += line + '\n';
}

async function run() {
    const frame = document.getElementById('app');
    w = frame.contentWindow;
    const ready = await waitFor(function() { return w.document.querySelector('.cm-editor'); }, 15000);
    if (!ready) {
        log('FAIL setup: CodeMirror did not load');
        log('DONE 0 passed, 1 failed');
        return;
    }
    for (const t of tests) {
        try {
            await t.fn();
            passed++;
            log('PASS ' + t.name);
        } catch (e) {
            failed++;
            log('FAIL ' + t.name + ': ' + (e && e.message));
        }
    }
    log('DONE ' + passed + ' passed, ' + failed + ' failed');
}

// === FIXTURES ===
// md -> html is exact. `canonical` is the normalized Markdown a round trip gives back
// (Task 3); `roundTrip: false` marks a documented loss.

const FIXTURES = [
    { name: 'paragraphs', md: 'One\n\nTwo', html: '<p>One</p>\n<p>Two</p>' },
    { name: 'line break', md: 'a\nb', html: '<p>a<br>b</p>' },
    { name: 'tab-indented prose', md: '\tIndented.\n\n    Four spaces.',
      html: '<p>Indented.</p>\n<p>Four spaces.</p>', canonical: 'Indented.\n\nFour spaces.' },
    { name: 'headings', md: '# H1\n\n### H3', html: '<h1>H1</h1>\n<h3>H3</h3>' },
    { name: 'inline', md: '**b** *i* ~~s~~ `c`',
      html: '<p><strong>b</strong> <em>i</em> <s>s</s> <code>c</code></p>' },
    { name: 'link', md: '[t](https://x.com/a?b=1&c=2)',
      html: '<p><a href="https://x.com/a?b=1&amp;c=2">t</a></p>' },
    { name: 'bare URL', md: 'see https://example.com/a/very/long/path/that/keeps/going/on',
      html: '<p>see <a href="https://example.com/a/very/long/path/that/keeps/going/on">https://example.com/a/very/long/path/that/keeps/going/on</a></p>' },
    { name: 'image', md: '![alt](https://x.com/i.jpg)', html: '<p><img src="https://x.com/i.jpg" alt="alt"></p>' },
    { name: 'quote', md: '> q1\n> q2', html: '<blockquote><p>q1<br>q2</p></blockquote>' },
    { name: 'bullets', md: '- a\n- b', html: '<ul><li>a</li><li>b</li></ul>' },
    { name: 'ordered start', md: '3. x\n4. y', html: '<ol start="3"><li>x</li><li>y</li></ol>' },
    { name: 'nested list', md: '- a\n  - b', html: '<ul><li>a<ul><li>b</li></ul></li></ul>' },
    { name: 'rule', md: 'a\n\n---\n\nb', html: '<p>a</p>\n<hr>\n<p>b</p>' },
    { name: 'fence', md: '```js\nif (a < b) {}\n```', html: '<pre><code>if (a &lt; b) {}</code></pre>',
      canonical: '```\nif (a < b) {}\n```' },
    { name: 'table', md: '| a | b |\n|---|---|\n| 1 | 2 |', html: '<pre>| a | b |\n|---|---|\n| 1 | 2 |</pre>',
      warnings: ['tables'] },
    { name: 'escaping', md: 'a < b & <script>x</script>',
      html: '<p>a &lt; b &amp; &lt;script&gt;x&lt;/script&gt;</p>' },
    { name: 'unsafe link', md: '[x](javascript:alert(1))', html: '<p>x</p>', canonical: 'x' },
    { name: 'backslash escape', md: '\\*not em\\*', html: '<p>*not em*</p>' },
    { name: 'empty', md: '', html: '' },

    // Endnotes (Task 2)
    { name: 'notes', md: 'A[^1] b[^x].\n\n[^1]: One *book*.\n[^x]: Two.',
      html: '<p>A<sup><a href="#fn-1" id="fnref-1">1</a></sup> b<sup><a href="#fn-2" id="fnref-2">2</a></sup>.</p>\n<h3>Notes</h3>\n<ol><li id="fn-1">One <em>book</em>.</li><li id="fn-2">Two.</li></ol>',
      canonical: 'A[^1] b[^2].\n\n[^1]: One *book*.\n[^2]: Two.' },
    { name: 'out-of-order labels', md: 'B[^b] A[^a].\n\n[^a]: Note A.\n[^b]: Note B.',
      html: '<p>B<sup><a href="#fn-1" id="fnref-1">1</a></sup> A<sup><a href="#fn-2" id="fnref-2">2</a></sup>.</p>\n<h3>Notes</h3>\n<ol><li id="fn-1">Note B.</li><li id="fn-2">Note A.</li></ol>',
      canonical: 'B[^1] A[^2].\n\n[^1]: Note B.\n[^2]: Note A.' },
    { name: 'repeated reference', md: 'x[^1] y[^1]\n\n[^1]: N',
      html: '<p>x<sup><a href="#fn-1" id="fnref-1">1</a></sup> y<sup><a href="#fn-1">1</a></sup></p>\n<h3>Notes</h3>\n<ol><li id="fn-1">N</li></ol>' },
    { name: 'refs in code', md: '`[^1]` and\n```\n[^2]\n```',
      html: '<p><code>[^1]</code> and</p>\n<pre><code>[^2]</code></pre>',
      canonical: '`[^1]` and\n\n```\n[^2]\n```' },
    { name: 'unreferenced note', md: 'Body.\n\n[^old]: Kept note.', html: '<p>Body.</p>',
      warnings: ['unreferenced notes'], canonical: 'Body.' },
    { name: 'missing note', md: 'Ref[^9].',
      html: '<p>Ref<sup><a href="#fn-1" id="fnref-1">1</a></sup>.</p>\n<h3>Notes</h3>\n<ol><li id="fn-1"></li></ol>',
      canonical: 'Ref[^1].\n\n[^1]: ' }
];

// === MARKDOWN -> HTML ===

FIXTURES.forEach(function(f) {
    test(f.name, function() {
        const out = w.markdownToHtml(f.md);
        eq(out.html, f.html);
        eq(out.warnings, f.warnings || []);
    });
});

// === HTML -> MARKDOWN (Task 3) ===

FIXTURES.forEach(function(f) {
    if (f.roundTrip === false) return;
    test('round trip: ' + f.name, function() {
        eq(w.htmlToMarkdown(w.markdownToHtml(f.md).html), f.canonical !== undefined ? f.canonical : f.md);
    });
});

// Rich content as browsers put it on the clipboard. 'substack editor' is a real copy
// from a Substack draft (2026-11-30).
const PASTE_FIXTURES = [
    { name: 'google docs', md: '**Bold** and *italic*',
      html: '<meta charset="utf-8"><b style="font-weight:normal;" id="docs-internal-guid-abc"><p dir="ltr"><span style="font-weight:700;">Bold</span><span> and </span><span style="font-style:italic;">italic</span></p></b>' },
    { name: 'web page junk', md: 'Hello [there](https://a.com)',
      html: '<style>p{}</style><script>alert(1)</script><div><p>Hello <a href="https://a.com">there</a></p></div>' },
    { name: 'substack footnotes', md: 'Claim[^1].\n\n[^1]: Source.',
      html: '<p>Claim<a class="footnote-anchor" id="footnote-anchor-1" href="#footnote-1">1</a>.</p><div class="footnote"><a class="footnote-number" href="#footnote-anchor-1">1</a><div class="footnote-content"><p>Source.</p></div></div>' },
    { name: 'substack editor', md: 'Meta[^1] said **no**.\n\n[^1]: A note.',
      html: '<meta charset=\'utf-8\'><p data-pm-slice="1 2 []">Meta<a class="footnote-anchor" data-component-name="FootnoteAnchorToDOM" id="footnote-anchor-1" href="#footnote-1" target="_self">1</a> said <strong>no</strong>.</p><p></p><div class="footnote" data-component-name="FootnoteToDOM"><a id="footnote-1" href="#footnote-anchor-1" class="footnote-number" contenteditable="false" target="_self">1</a><div class="footnote-content"><p>A note.</p></div></div>' },
    { name: 'whitespace', md: 'a b', html: '<p>a\n   b</p>' },
    { name: 'markdown-looking text', md: '\\# not heading\n\n\\*stars\\*', html: '<p># not heading</p><p>*stars*</p>' },
    { name: 'br', md: 'a\nb', html: '<p>a<br>b</p>' },
    { name: 'nested inline', md: '***x***', html: '<p><strong><em>x</em></strong></p>' },
    { name: 'edge whitespace', md: '**word** next', html: '<p><strong>word </strong>next</p>' }
];

PASTE_FIXTURES.forEach(function(f) {
    test('paste: ' + f.name, function() {
        eq(w.htmlToMarkdown(f.html), f.md);
    });
});

// === COPY FOR SUBSTACK AND EXPORT (Task 4) ===

// Replaces the app's clipboard with a recorder. Each write is {types, html, plain}.
function stubClipboard() {
    const writes = [];
    Object.defineProperty(w.navigator.clipboard, 'write', { configurable: true, value: async function(items) {
        // Record the call at once (headless virtual time can outrun blob reads), then fill it in.
        for (const item of items) {
            const rec = { types: item.types.slice() };
            writes.push(rec);
            if (item.types.indexOf('text/html') >= 0) rec.html = await (await item.getType('text/html')).text();
            if (item.types.indexOf('text/plain') >= 0) rec.plain = await (await item.getType('text/plain')).text();
        }
    } });
    Object.defineProperty(w.navigator.clipboard, 'writeText', { configurable: true, value: async function(text) {
        writes.push({ types: ['text/plain'], plain: text });
    } });
    return writes;
}

function select(from, to) {
    w.getEditorView().dispatch({ selection: { anchor: from, head: to } });
}

function statusText() {
    return w.document.getElementById('wordCount').textContent;
}

test('withReferencedNotes', function() {
    eq(w.withReferencedNotes('Two[^b].', 'One[^a]. Two[^b].\n\n[^a]: NA.\n[^b]: NB.'), 'Two[^b].\n\n[^b]: NB.');
});

// Copy for Substack writes endnotes as static text: Unicode superscript numbers (no
// links, which Substack would point back at this page) and a "Notes" list. Substack's
// editor makes no native footnotes from pasted HTML, not even from its own copy (Drew's
// test, 2026-11-30), so native footnotes wait for the Substack sync.
test('static footnotes: references and notes', function() {
    const out = w.markdownToHtml('B[^b] A[^a] again[^b].\n\n[^a]: Note *A*.\n[^b]: Note B.', { footnotes: 'static' });
    eq(out.html, '<p>B\u00b9 A\u00b2 again\u00b9.</p>\n<h3>Notes</h3>\n<ol><li>Note B.</li><li>Note <em>A</em>.</li></ol>');
});

test('static footnotes: missing note is empty', function() {
    eq(w.markdownToHtml('Ref[^x].', { footnotes: 'static' }).html,
        '<p>Ref\u00b9.</p>\n<h3>Notes</h3>\n<ol><li></li></ol>');
});

test('static footnotes: two-digit numbers', function() {
    let md = '';
    for (let i = 1; i <= 10; i++) md += 'R' + i + '[^' + i + '] ';
    eq(w.markdownToHtml(md.trim(), { footnotes: 'static' }).html.indexOf('R10\u00b9\u2070</p>') >= 0, true);
});

test('static footnotes: no links', function() {
    const html = w.markdownToHtml('One[^1] and two[^2].\n\n[^1]: First.\n[^2]: Second.', { footnotes: 'static' }).html;
    eq(html.indexOf('<a') < 0 && html.indexOf('<sup') < 0, true);
});

test('html export keeps the Notes list', function() {
    eq(w.buildExportHtml('A[^1].\n\n[^1]: N.', 't').indexOf('<h3>Notes</h3>') >= 0, true);
});

test('copy whole document', async function() {
    const writes = stubClipboard();
    w.setEditorText('A[^1].\n\n[^1]: N.');
    await w.copyRichText();
    eq(writes.length, 1);
    eq(writes[0].types, ['text/html', 'text/plain']);
    eq(writes[0].html, '<p>A\u00b9.</p>\n<h3>Notes</h3>\n<ol><li>N.</li></ol>');
    eq(writes[0].plain, 'A[^1].\n\n[^1]: N.');
    eq(statusText(), 'Copied for Substack');
});

test('copy selection with its notes', async function() {
    const writes = stubClipboard();
    const doc = 'One[^a]. Two[^b].\n\n[^a]: NA.\n[^b]: NB.';
    w.setEditorText(doc);
    select(doc.indexOf('Two'), doc.indexOf('Two') + 'Two[^b].'.length);
    await w.copyRichText();
    eq(writes[0].plain, 'Two[^b].\n\n[^b]: NB.');
});

test('⌃⌘C shortcut', async function() {
    const writes = stubClipboard();
    w.setEditorText('Some text.');
    w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'c', code: 'KeyC', metaKey: true, ctrlKey: true, bubbles: true }));
    await sleep(100);
    eq(writes.length, 1);
});

test('⌘⇧C is left alone (Maccy, Safari inspector)', async function() {
    const writes = stubClipboard();
    w.setEditorText('Some text.');
    const ev = new w.KeyboardEvent('keydown', { key: 'C', code: 'KeyC', metaKey: true, shiftKey: true, bubbles: true, cancelable: true });
    w.document.dispatchEvent(ev);
    await sleep(100);
    eq(writes.length, 0);
    eq(ev.defaultPrevented, false);
});

test('nothing to copy', async function() {
    const writes = stubClipboard();
    w.setEditorText('');
    await w.copyRichText();
    eq(writes.length, 0);
    eq(statusText(), 'Nothing to copy');
});

test('export menu copy option', async function() {
    const writes = stubClipboard();
    w.setEditorText('Menu copy.');
    const menu = w.document.getElementById('exportMenu');
    w.toggleExportMenu();
    w.document.querySelector('.export-option[onclick="exportAs(\'substack\')"]').click();
    await sleep(100);
    eq(writes.length, 1);
    eq(menu.classList.contains('visible'), false);
    w.toggleExportMenu();
    w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: '4', code: 'Digit4', bubbles: true }));
    await sleep(100);
    eq(writes.length, 2);
    eq(menu.classList.contains('visible'), false);
});

test('export html escapes', function() {
    const page = w.buildExportHtml('**b** <x>', 't<1>');
    eq(page.indexOf('<strong>b</strong> &lt;x&gt;') >= 0, true);
    eq(page.indexOf('<title>t&lt;1&gt;</title>') >= 0, true);
});

test('fallback paragraphs', function() {
    eq(w.plainParagraphsHtml('a<b\nc\n\nd'), '<p>a&lt;b<br>c</p>\n<p>d</p>');
});

test('long document converts in under 300 ms', function() {
    const words = 'the quick brown fox jumps over a lazy dog while writers keep typing into the night again'.split(' ');
    const paras = [];
    for (let i = 0; i < 500; i++) paras.push(words.slice(0, 19).join(' ') + ' end[^n' + (i % 50) + '].');
    const notes = [];
    for (let k = 0; k < 50; k++) notes.push('[^n' + k + ']: Source number ' + k + ', p. ' + (k + 1) + '.');
    const doc = paras.join('\n\n') + '\n\n' + notes.join('\n');
    const t0 = performance.now();
    const out = w.markdownToHtml(doc);
    const ms = performance.now() - t0;
    eq(out.html.indexOf('<li id="fn-50">') >= 0, true);
    if (ms >= 300) throw new Error('took ' + Math.round(ms) + ' ms');
});

// === PASTE (Task 5) ===

// Pastes into the editor as the browser would: {html, plain} become clipboard types.
function paste(types) {
    const dt = new w.DataTransfer();
    if (types.html !== undefined) dt.setData('text/html', types.html);
    if (types.plain !== undefined) dt.setData('text/plain', types.plain);
    w.editorDom().dispatchEvent(new w.ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
}

function key(target, opts) {
    target.dispatchEvent(new w.KeyboardEvent('keydown', Object.assign({ bubbles: true, cancelable: true }, opts)));
}

test('rich paste converts', function() {
    w.setEditorText('');
    paste({ html: '<p><strong>Hi</strong></p>', plain: 'Hi' });
    eq(w.getEditorText(), '**Hi**');
});

test('plain-only paste untouched', function() {
    w.setEditorText('');
    paste({ plain: '*x*' });
    eq(w.getEditorText(), '*x*');
});

test('unformatted html uses plain text', function() {
    w.setEditorText('');
    paste({ html: '<div><span>a  b</span></div>', plain: 'a  b' });
    eq(w.getEditorText(), 'a  b');
});

test('pasted notes relabelled', function() {
    w.setEditorText('Mine[^1]. \n\n[^1]: My note.');
    select(10, 10);
    paste({ html: '<p>Theirs<sup><a href="#fn-1">1</a></sup>.</p><ol><li id="fn-1">Their note.</li></ol>', plain: 'Theirs1.' });
    eq(w.getEditorText(), 'Mine[^1]. Theirs[^2].\n\n[^1]: My note.\n[^2]: Their note.');
});

test('paste is one undo step', function() {
    w.setEditorText('Mine[^1]. \n\n[^1]: My note.');
    select(10, 10);
    paste({ html: '<p>Theirs<sup><a href="#fn-1">1</a></sup>.</p><ol><li id="fn-1">Their note.</li></ol>', plain: 'Theirs1.' });
    key(w.editorDom(), { key: 'z', code: 'KeyZ', metaKey: true });
    eq(w.getEditorText(), 'Mine[^1]. \n\n[^1]: My note.');
});

test('paste replaces selection', function() {
    w.setEditorText('abc');
    select(1, 2);
    paste({ html: '<p><em>X</em></p>', plain: 'X' });
    eq(w.getEditorText(), 'a*X*c');
});

test('⌘⇧V with a paste event', async function() {
    w.setEditorText('');
    key(w.editorDom(), { key: 'V', code: 'KeyV', metaKey: true, shiftKey: true });
    paste({ html: '<p><strong>Hi</strong></p>', plain: 'Hi' });
    eq(w.getEditorText(), 'Hi');
    await sleep(300);
});

test('⌘⇧V without a paste event', async function() {
    w.setEditorText('');
    Object.defineProperty(w.navigator.clipboard, 'readText', { configurable: true, value: async function() { return 'plain'; } });
    key(w.editorDom(), { key: 'V', code: 'KeyV', metaKey: true, shiftKey: true });
    await sleep(300);
    eq(w.getEditorText(), 'plain');
});

// === FINAL REVIEW FIXES ===

test('fence in a quote keeps every line', function() {
    eq(w.markdownToHtml('> ```\n> code\n> line2\n> ```').html, '<blockquote><pre><code>code\nline2</code></pre></blockquote>');
});

test('fence in a list keeps every line', function() {
    eq(w.markdownToHtml('- item\n\n  ```\n  code\n\n    more\n  ```').html, '<ul><li>item<pre><code>code\n\n  more</code></pre></li></ul>');
});

test('notes pasted at the very end get their own section', function() {
    w.setEditorText('Intro.\n\n');
    paste({ html: '<p>Theirs<sup><a href="#fn-1">1</a></sup>.</p><ol><li id="fn-1">Their note.</li></ol>', plain: 'Theirs1.' });
    eq(w.getEditorText(), 'Intro.\n\nTheirs[^1].\n\n[^1]: Their note.');
});

test('paste: google docs nested list', function() {
    eq(w.htmlToMarkdown('<ul><li><p>One</p></li><ul><li><p>Nested</p></li></ul><li><p>Two</p></li></ul>'), '- One\n  - Nested\n- Two');
});

test('code editor html with italic comments stays plain', function() {
    w.setEditorText('');
    const html = '<div style="color: #d4d4d4;font-family: Menlo, Monaco, \'Courier New\', monospace;white-space: pre;">' +
        '<div><span style="color: #c586c0;">if</span><span>  (a)  {</span></div>' +
        '<div><span>    </span><span style="color: #6a9955;font-style: italic;">// comment</span></div><div><span>}</span></div></div>';
    paste({ html: html, plain: 'if  (a)  {\n    // comment\n}' });
    eq(w.getEditorText(), 'if  (a)  {\n    // comment\n}');
});

test('paste: adjacent bold runs merge', function() {
    eq(w.htmlToMarkdown('<p><b>Hel</b><b>lo</b> world</p>'), '**Hello** world');
    eq(w.htmlToMarkdown('<p><span style="font-weight:700">Hel</span><span style="font-weight:700">lo</span></p>'), '**Hello**');
});

test('paste: data images are dropped', function() {
    eq(w.htmlToMarkdown('<p>a<img src="data:image/png;base64,AAAA" alt="x">b</p>'), 'ab');
});

// === PROJECTS TREE ===

test('dropping a folder into its own subfolder keeps everything', function() {
    const savedTree = w.eval('JSON.stringify(projects)');
    const savedStore = localStorage.getItem('projects');
    try {
        w.eval("projects.push({ id: 9001, name: 'Essays', type: 'folder', expanded: true, created: 0, children: [" +
            "{ id: 9002, name: 'Drafts', type: 'folder', expanded: true, created: 0, children: [" +
            "{ id: 9003, name: 'Piece', type: 'project', text: 'Keep me', ideas: [], created: 0 }," +
            "{ id: 9004, name: 'Old', type: 'folder', expanded: true, created: 0, children: [] }] }] })");
        w.saveProjects();
        w.eval('draggedItem = findProjectById(projects, 9001)');
        w.handleDrop({ preventDefault: function() {}, stopPropagation: function() {},
            currentTarget: { dataset: { id: '9004' } } });
        const stored = JSON.parse(localStorage.getItem('projects'));
        eq(w.findProjectById(stored, 9003) && w.findProjectById(stored, 9003).text, 'Keep me');
        eq(w.findProjectById(w.eval('projects'), 9003) && w.findProjectById(w.eval('projects'), 9003).text, 'Keep me');
        eq(w.findParentOfItem(w.eval('projects'), 9001), null);
    } finally {
        w.eval('projects = ' + savedTree + '; draggedItem = null;');
        if (savedStore === null) localStorage.removeItem('projects');
        else localStorage.setItem('projects', savedStore);
        w.renderProjects();
    }
});

// === SAVE LOCK ===
// Last in the file: these lock the editor, and the final test reloads the app.

const LOCK_UNREADABLE = "Saved projects couldn't be read. Editing is off until this is fixed.";
const LOCK_SAVE_FAILED = "Couldn't save. Editing is off; copy your text somewhere safe.";

// Loads `src` (default: a fresh copy of the app). about:blank first unloads the app,
// so its own saves can't land after the test writes localStorage.
function reloadApp(src) {
    const frame = document.getElementById('app');
    return new Promise(function(resolve) {
        frame.addEventListener('load', function onLoad() {
            frame.removeEventListener('load', onLoad);
            w = frame.contentWindow;
            resolve();
        });
        frame.src = src || '../index.html?t=' + Date.now();
    });
}

// Typing, Enter and code-dispatched edits (paste, ⌘⇧6) must all be dropped
function assertEditorLocked(message) {
    const view = w.getEditorView();
    const before = w.getEditorText();
    eq(view.state.readOnly, true);
    view.dispatch({ changes: { from: 0, insert: 'typed' }, userEvent: 'input.type' });
    view.dispatch(view.state.replaceSelection('\n'));
    eq(w.getEditorText(), before);
    w.updateWordCount();
    eq(w.document.getElementById('wordCount').textContent, message);
}

test('a failed save locks the editor and keeps the warning', async function() {
    eq(w.getEditorView().state.readOnly, false);
    const proto = w.Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function() { throw new Error('QuotaExceededError'); };
    try {
        w.saveProjects();
    } finally {
        proto.setItem = setItem;
    }
    assertEditorLocked(LOCK_SAVE_FAILED);
    w.flashStatus('Copied');
    await sleep(2300);
    eq(w.document.getElementById('wordCount').textContent, LOCK_SAVE_FAILED);
});

test('unreadable saved projects are never overwritten and lock the editor', async function() {
    const saved = {};
    for (let i = 0; i < localStorage.length; i++) {
        saved[localStorage.key(i)] = localStorage.getItem(localStorage.key(i));
    }
    try {
        await reloadApp('about:blank');
        localStorage.setItem('projects', '{not json');
        await reloadApp();
        const ready = await waitFor(function() {
            return w.document.querySelector('.cm-editor') &&
                w.document.getElementById('wordCount').textContent === LOCK_UNREADABLE;
        }, 15000);
        if (!ready) throw new Error('app did not show the unreadable warning');
        assertEditorLocked(LOCK_UNREADABLE);
        w.saveCurrentProject();
        w.saveProjects();
        await sleep(300);
        eq(localStorage.getItem('projects'), '{not json');
    } finally {
        await reloadApp('about:blank');
        localStorage.clear();
        Object.keys(saved).forEach(function(key) { localStorage.setItem(key, saved[key]); });
        await reloadApp();
    }
});

window.addEventListener('load', run);
