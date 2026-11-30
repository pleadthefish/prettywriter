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

// Rich content as browsers put it on the clipboard. The Substack shape is a best guess,
// checked against a real Substack copy in Task 6.
const PASTE_FIXTURES = [
    { name: 'google docs', md: '**Bold** and *italic*',
      html: '<meta charset="utf-8"><b style="font-weight:normal;" id="docs-internal-guid-abc"><p dir="ltr"><span style="font-weight:700;">Bold</span><span> and </span><span style="font-style:italic;">italic</span></p></b>' },
    { name: 'web page junk', md: 'Hello [there](https://a.com)',
      html: '<style>p{}</style><script>alert(1)</script><div><p>Hello <a href="https://a.com">there</a></p></div>' },
    { name: 'substack footnotes', md: 'Claim[^1].\n\n[^1]: Source.',
      html: '<p>Claim<a class="footnote-anchor" id="footnote-anchor-1" href="#footnote-1">1</a>.</p><div class="footnote"><a class="footnote-number" href="#footnote-anchor-1">1</a><div class="footnote-content"><p>Source.</p></div></div>' },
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

window.addEventListener('load', run);
