#!/usr/bin/env node
// Turns content/ into plain HTML pages. No dependencies.
//   node tools/build.mjs            write the live pages into the repository
//   node tools/build.mjs --preview  write the site plus drafts into _site/
//   node tools/build.mjs --check    validate posts and confirm the live pages are up to date
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontMatter } from './markdown.mjs';
import { renderSite } from './render.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Folders and files the generator must never write to or delete from.
// goal-tracker/ holds a privacy policy that the Play Store links to.
const PROTECTED = new Set(['goal-tracker', 'assets', 'content', 'tools', 'test', 'cname', '.nojekyll', '.git', '.claude', 'readme.md', 'claude.md']);
const OWNED_DIRS = ['blog', 'topics'];
const ROOT_FILES = new Set(['index.html', '404.html', 'sitemap.xml', 'feed.xml', 'robots.txt']);

export function assertSafeOutput(rel) {
  const parts = rel.split('/');
  const okShape = ROOT_FILES.has(rel) ||
    (parts.length > 1 && parts.at(-1) === 'index.html' && parts.slice(0, -1).every(p => /^[a-z0-9-]+$/.test(p)));
  if (!okShape || PROTECTED.has(parts[0].toLowerCase())) throw new Error(`Refusing to write to protected or unexpected path: ${rel}`);
  return rel;
}

const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const mdFiles = dir => fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.md')).sort() : [];

export function loadContent(root = ROOT, { drafts = false } = {}) {
  const dir = path.join(root, 'content');
  const loadPosts = (sub, draft) => mdFiles(path.join(dir, sub)).map(f => {
    const { meta, body } = parseFrontMatter(read(path.join(dir, sub, f)));
    const slug = f.slice(0, -3);
    // A draft's artwork sits next to it, so it stays out of git until the article is published.
    const artFile = draft ? `content/drafts/${slug}.svg` : `assets/img/posts/${slug}.svg`;
    const hasArt = fs.existsSync(path.join(root, artFile));
    return {
      ...meta, slug, file: `content/${sub}/${f}`, body, draft, artFile,
      art: hasArt ? `/assets/img/posts/${slug}.svg` : null,
      artSource: hasArt ? read(path.join(root, artFile)) : null
    };
  });
  const posts = [...loadPosts('posts', false), ...(drafts ? loadPosts('drafts', true) : [])]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)) || (a.order ?? 99) - (b.order ?? 99) || a.slug.localeCompare(b.slug));
  const pages = mdFiles(path.join(dir, 'pages')).map(f => {
    const { meta, body } = parseFrontMatter(read(path.join(dir, 'pages', f)));
    return { ...meta, slug: f.slice(0, -3), body };
  });
  return {
    site: JSON.parse(read(path.join(dir, 'site.json'))),
    home: JSON.parse(read(path.join(dir, 'pages', 'home.json'))),
    pages, posts,
    quotes: fs.existsSync(path.join(dir, 'quotes.json')) ? JSON.parse(read(path.join(dir, 'quotes.json'))) : []
  };
}

// Scripts, event handlers, embedded pages, and anything loaded from outside the file.
const UNSAFE_SVG = /<script|<foreignObject|<!ENTITY|@import|\son\w+\s*=|(?:href|src)\s*=\s*["'](?!#)|url\(\s*["']?(?!["'#])/i;

const localToday = () => new Date().toLocaleDateString('en-CA');

export function validate({ site, posts, quotes = [] }, today = localToday()) {
  const errors = [];
  const topics = new Set(site.topics.map(t => t.slug));
  const seen = new Set();
  for (const p of posts) {
    const bad = msg => errors.push(`${p.file}: ${msg}`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug)) bad('file name must be lowercase words joined by hyphens');
    if (seen.has(p.slug)) bad('another post or draft already uses this file name');
    seen.add(p.slug);
    for (const k of ['title', 'date', 'summary']) if (!p[k]) bad(`missing "${k}"`);
    const isDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
    for (const k of ['date', 'updated']) {
      if (!p[k]) continue;
      if (!isDate(String(p[k]))) bad(`"${k}" must be a real date as YYYY-MM-DD`);
      else if (!p.draft && p[k] > today) bad(`"${k}" is in the future`);
    }
    if (p.summary && (String(p.summary).length < 50 || String(p.summary).length > 170)) bad(`summary should be 50-170 characters (now ${String(p.summary).length})`);
    if (!Array.isArray(p.topics) || !p.topics.length) bad('needs "topics: [..]"');
    else for (const t of p.topics) if (!topics.has(t)) bad(`unknown topic "${t}" (use ${[...topics].join(', ')})`);
    if (/^#\s/m.test(p.body)) bad('use ## for headings; the title is added automatically');
    if (!p.art) bad(`needs artwork at ${p.artFile}`);
    else if (!/^\s*<svg\s/.test(p.artSource) || !p.artSource.includes('viewBox="0 0 1200 630"')) bad(`${p.artFile} must be an SVG with viewBox="0 0 1200 630"`);
    else if (UNSAFE_SVG.test(p.artSource)) bad(`${p.artFile} must not contain scripts or load outside files`);
    const src = p.body.split(/^## Sources\s*$/m)[1];
    const links = new Set([...(src || '').matchAll(/\]\((https:\/\/[^)\s]+)\)/g)].map(m => m[1]));
    if (links.size < 2) bad('needs a "## Sources" section with at least two https links');
  }
  const seenQuotes = new Set();
  quotes.forEach((q, i) => {
    const bad = msg => errors.push(`content/quotes.json, quote ${i + 1}: ${msg}`);
    for (const k of ['text', 'author', 'work']) if (!q[k]) bad(`missing "${k}"`);
    if (!/^https:\/\//.test(q.url || '')) bad('needs an https "url" where the wording was checked');
    if ((q.text || '').length > 220) bad(`must be 220 characters or fewer (now ${q.text.length})`);
    const key = (q.text || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    if (key && seenQuotes.has(key)) bad('is already in the list');
    seenQuotes.add(key);
  });
  return errors;
}

/** Every local href/src in the generated pages must point at a page, asset or anchor that exists. */
export function checkLinks(files, root = ROOT, extra = new Set()) {
  const errors = [];
  const clean = s => s.replace(/&amp;/g, '&');
  for (const [rel, html] of files) {
    if (!rel.endsWith('.html')) continue;
    for (const [, raw] of html.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
      const url = clean(raw);
      if (/^(https?:|mailto:)/.test(url)) continue;
      const [p, hash] = url.split('#');
      const local = p.split('?')[0].replace(/^\//, '');
      const target = p === '' ? rel : local === '' || local.endsWith('/') ? `${local}index.html` : local;
      if (!files.has(target) && !extra.has(target) && !fs.existsSync(path.join(root, target))) errors.push(`${rel}: broken link ${url}`);
      else if (hash && files.has(target) && !files.get(target).includes(`id="${hash}"`)) errors.push(`${rel}: missing anchor ${url}`);
    }
  }
  return errors;
}

function walk(dir, base = dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? walk(full, base) : [path.relative(base, full).split(path.sep).join('/')];
  });
}

/** Generated pages left over from posts that were renamed or removed. */
const stalePages = (files, root) => OWNED_DIRS
  .flatMap(d => walk(path.join(root, d)).map(f => `${d}/${f}`))
  .filter(f => f.endsWith('/index.html') && !files.has(f));

function writeAll(files, outDir) {
  for (const rel of files.keys()) assertSafeOutput(rel);
  let changed = 0;
  for (const [rel, text] of files) {
    const dest = path.join(outDir, rel);
    if (fs.existsSync(dest) && read(dest) === text) continue;
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, text);
    changed++;
  }
  return changed;
}

function fail(errors) {
  console.error(`${errors.length} problem(s):\n` + errors.map(e => `  - ${e}`).join('\n'));
  process.exit(1);
}

function main() {
  const preview = process.argv.includes('--preview');
  const check = process.argv.includes('--check');
  const content = loadContent(ROOT, { drafts: preview });
  const files = renderSite(content, { preview });
  const errors = [...validate(content), ...checkLinks(files, ROOT, new Set(content.posts.filter(p => p.art).map(p => p.art.slice(1))))];

  if (check) {
    const outdated = [...files].filter(([rel, text]) => {
      const f = path.join(ROOT, rel);
      return !fs.existsSync(f) || read(f) !== text;
    }).map(([rel]) => `${rel}: out of date, run node tools/build.mjs`);
    const all = [...errors, ...outdated, ...stalePages(files, ROOT).map(f => `${f}: leftover page, run node tools/build.mjs`)];
    if (all.length) fail(all);
    console.log(`OK: ${content.posts.length} posts, ${files.size} files, all up to date.`);
    return;
  }

  if (preview) {
    const out = path.join(ROOT, '_site');
    fs.rmSync(out, { recursive: true, force: true });
    writeAll(files, out);
    for (const d of ['assets', 'goal-tracker']) fs.cpSync(path.join(ROOT, d), path.join(out, d), { recursive: true });
    for (const p of content.posts.filter(p => p.draft && p.art)) {
      fs.mkdirSync(path.join(out, 'assets/img/posts'), { recursive: true });
      fs.copyFileSync(path.join(ROOT, p.artFile), path.join(out, p.art));
    }
    if (errors.length) fail(errors);
    console.log(`Preview ready in _site/ (${content.posts.filter(p => p.draft).length} draft(s) included).`);
    return;
  }

  if (errors.length) fail(errors);
  const changed = writeAll(files, ROOT);
  const stale = stalePages(files, ROOT);
  for (const f of stale) {
    assertSafeOutput(f);
    fs.rmSync(path.join(ROOT, f));
    const dir = path.dirname(path.join(ROOT, f));
    if (!fs.readdirSync(dir).length) fs.rmdirSync(dir);
  }
  console.log(`Built ${files.size} files (${changed} changed, ${stale.length} removed).`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
