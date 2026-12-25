import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { markdown, parseFrontMatter } from '../tools/markdown.mjs';
import { assertSafeOutput, checkLinks, loadContent, validate } from '../tools/build.mjs';
import { renderSite } from '../tools/render.mjs';

const site = {
  title: 'T', tagline: 't', url: 'https://example.test', description: 'd', blogDescription: 'b', disclaimer: 'x', footerText: 'f',
  topics: [{ slug: 'sleep', title: 'Sleep', description: 's' }], nav: [], footerLinks: []
};
const home = { title: 'H', text: 't', breathLabel: 'b', actions: [] };
const good = '---\ntitle: A <b>\ndate: 2026-01-02\ntopics: [sleep]\nsummary: "A summary that is comfortably longer than fifty characters."\n---\nHi\n\n## Sources\n\n- [a](https://a.test/)\n- [b](https://b.test/)\n';

const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><rect width="9" height="9" fill="url(#a)"/></svg>';

function fixture(files, art = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'site-'));
  for (const d of ['pages', 'posts', 'drafts']) fs.mkdirSync(path.join(root, 'content', d), { recursive: true });
  fs.writeFileSync(path.join(root, 'content/site.json'), JSON.stringify(site));
  fs.writeFileSync(path.join(root, 'content/pages/home.json'), JSON.stringify(home));
  for (const [f, t] of Object.entries(files)) fs.writeFileSync(path.join(root, 'content', f), t);
  fs.mkdirSync(path.join(root, 'assets/img/posts'), { recursive: true });
  for (const [f, t] of Object.entries(art)) fs.writeFileSync(path.join(root, f), t);
  return root;
}

test('front matter handles lists, quotes and CRLF', () => {
  const { meta, body } = parseFrontMatter('---\r\ntitle: "A: b"\r\ntopics: [x, y]\r\n---\r\nBody');
  assert.deepEqual(meta, { title: 'A: b', topics: ['x', 'y'] });
  assert.equal(body, 'Body');
});

test('markdown renders tables and heading ids', () => {
  const html = markdown('## One two\n\n| A | B |\n|---|---|\n| 1 | **2** |\n\n## One two');
  assert.match(html, /<h2 id="one-two">/);
  assert.match(html, /<h2 id="one-two-2">/);
  assert.match(html, /<th scope="col">A<\/th>/);
  assert.match(html, /<td><strong>2<\/strong><\/td>/);
});

test('markdown escapes HTML and drops unsafe links', () => {
  const html = markdown('<script>x</script> [a](javascript:alert(1)) [b](//evil.test) [c](https://ok.test/a_b*c*)');
  assert.doesNotMatch(html, /<script|javascript:|evil\.test/);
  assert.match(html, /href="https:\/\/ok\.test\/a_b\*c\*"/);
});

test('drafts stay out of the live build', () => {
  const root = fixture({ 'posts/live.md': good, 'drafts/secret.md': good.replace('A <b>', 'Secret') });
  const live = renderSite(loadContent(root));
  assert.ok(live.has('blog/live/index.html'));
  assert.ok(![...live.values()].some(t => t.includes('secret') || t.includes('Secret')));
  const preview = renderSite(loadContent(root, { drafts: true }), { preview: true });
  assert.ok(preview.has('blog/secret/index.html'));
  assert.doesNotMatch(preview.get('sitemap.xml'), /secret/);
  assert.match(live.get('blog/live/index.html'), /<h1>A &lt;b&gt;<\/h1>/);
});

test('protected paths are refused', () => {
  for (const p of ['goal-tracker/privacy/index.html', 'Goal-Tracker/index.html', 'CNAME', '.nojekyll', '../index.html', 'blog/../goal-tracker/index.html', 'blog/x.html', 'assets/index.html']) {
    assert.throws(() => assertSafeOutput(p), /Refusing/, p);
  }
  assert.equal(assertSafeOutput('blog/a-post/index.html'), 'blog/a-post/index.html');
});

test('validation reports each problem', () => {
  const root = fixture({ 'posts/good.md': good, 'posts/bad.md': '---\ntopics: [nope]\ndate: 2026-02-31\n---\n# Big', 'posts/future.md': good.replace('2026-01-02', '2099-01-01') }, { 'assets/img/posts/good.svg': svg });
  const content = loadContent(root);
  assert.doesNotThrow(() => renderSite(content));
  const errors = validate(content, '2026-06-01').join('\n');
  for (const s of ['missing "title"', 'missing "summary"', 'real date', 'unknown topic', 'at least two', 'use ##']) assert.ok(errors.includes(s), s);
  assert.match(errors, /future\.md: "date" is in the future/);
  assert.doesNotMatch(errors, /good\.md/);
});

test('broken local links are found', () => {
  const files = new Map([['index.html', '<a href="/nope/"></a><a href="#x"></a><a href="https://a.test/"></a>']]);
  assert.equal(checkLinks(files, os.tmpdir()).length, 2);
});

test('cards use the article artwork, or the topic artwork when there is none', () => {
  const root = fixture({ 'posts/own.md': good, 'posts/none.md': good }, { 'assets/img/posts/own.svg': svg });
  const blog = renderSite(loadContent(root)).get('blog/index.html');
  assert.match(blog, /class="card-art" src="\/assets\/img\/posts\/own\.svg"/);
  assert.match(blog, /class="card-art" src="\/assets\/img\/topics\/sleep\.svg"/);
});

test('draft artwork is read from drafts and stays out of the live build', () => {
  const root = fixture({ 'posts/live.md': good, 'drafts/secret.md': good }, { 'content/drafts/secret.svg': svg });
  assert.ok(![...renderSite(loadContent(root)).values()].some(t => t.includes('secret')));
  const draft = loadContent(root, { drafts: true }).posts.find(p => p.draft);
  assert.equal(draft.art, '/assets/img/posts/secret.svg');
  assert.equal(draft.artFile, 'content/drafts/secret.svg');
});

test('missing and unsafe artwork is reported', () => {
  const bad = { script: '<script>x</script>', handler: '<g onload="x"/>', remote: '<image href="https://a.test/x.png"/>', css: '<g style="fill:url(https://a.test)"/>' };
  const files = { 'posts/missing.md': good, 'posts/safe.md': good, 'posts/shape.md': good };
  const art = { 'assets/img/posts/safe.svg': svg, 'assets/img/posts/shape.svg': '<svg viewBox="0 0 10 10"></svg>' };
  for (const [name, inner] of Object.entries(bad)) {
    files[`posts/${name}.md`] = good;
    art[`assets/img/posts/${name}.svg`] = svg.replace('</svg>', `${inner}</svg>`);
  }
  const errors = validate(loadContent(fixture(files, art)), '2026-06-01');
  assert.ok(errors.some(e => e.includes('missing.md: needs artwork')));
  assert.ok(errors.some(e => e.includes('shape.svg must be an SVG with viewBox')));
  for (const name of Object.keys(bad)) assert.ok(errors.some(e => e.includes(`${name}.svg must not contain`)), name);
  assert.ok(!errors.some(e => e.includes('safe')));
});

test('the layout switch appears only on pages that list articles', () => {
  const files = renderSite(loadContent(fixture({ 'posts/live.md': good })));
  const withSwitch = [...files].filter(([, t]) => t.includes('class="view-switch"')).map(([f]) => f).sort();
  assert.deepEqual(withSwitch, ['blog/index.html', 'topics/sleep/index.html']);
});
