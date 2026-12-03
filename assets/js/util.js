const cache = new Map();

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Tiny DOM builder: h('div', {class: 'x'}, 'text', childNode, ...) */
export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}

const SAFE_URL = /^(https?:|mailto:|tel:|#|\/|\.{0,2}\/|[\w-]+(\/|\.|$))/i;

/** Converts a content URL to a safe href. "/about" -> "#/about"; external links are untouched. */
export function href(url) {
  const u = String(url ?? '').trim();
  if (!u) return '#/';
  if (/^[a-z][a-z0-9+.-]*:/i.test(u) && !/^(https?:|mailto:|tel:)/i.test(u)) return '#/';
  if (u.startsWith('/') && !u.startsWith('//')) return '#' + u;
  return SAFE_URL.test(u) ? u : '#/';
}

export const isExternal = url => /^https?:\/\//i.test(String(url ?? ''));

/** Anchor with correct target/rel for external links. */
export function link(url, attrs, ...children) {
  const a = h('a', { ...attrs, href: href(url) }, ...children);
  if (isExternal(url)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
  return a;
}

export async function fetchText(path) {
  if (cache.has(path)) return cache.get(path);
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  const text = await res.text();
  cache.set(path, text);
  return text;
}

export async function fetchJSON(path) {
  const text = await fetchText(path);
  try { return JSON.parse(text); }
  catch (e) { throw new Error(`Invalid JSON in ${path}: ${e.message}`); }
}

export function formatDate(d) {
  const date = new Date(d);
  return isNaN(date) ? '' : date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}
