import { h, fetchJSON, fetchText, escapeHtml } from './util.js';
import { parseFrontMatter } from './markdown.js';
import { renderTemplate } from './templates.js';

const normalizePath = raw => {
  let path = (raw || '/').split('?')[0].trim();
  if (!path.startsWith('/')) path = '/' + path;
  if (path.length > 1) path = path.replace(/\/+$/, '');
  return path;
};

export function parseHash(hash = location.hash) {
  const cleaned = (hash || '#/').replace(/^#/, '');
  const qIdx = cleaned.indexOf('?');
  const rawPath = qIdx === -1 ? cleaned : cleaned.slice(0, qIdx);
  const query = new URLSearchParams(qIdx === -1 ? '' : cleaned.slice(qIdx + 1));
  return { path: normalizePath(rawPath || '/'), query };
}

function updateHead(site, title, description) {
  document.title = title ? `${title} — ${site.title}` : site.title;
  let meta = document.querySelector('meta[name="description"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'description';
    document.head.append(meta);
  }
  meta.setAttribute('content', description || site.description || '');
}

function updateActiveNav(path) {
  const nav = document.getElementById('site-nav');
  if (!nav) return;
  for (const a of nav.querySelectorAll('a')) {
    const hrefVal = a.getAttribute('href') || '';
    if (!hrefVal.startsWith('#')) {
      a.removeAttribute('aria-current');
      continue;
    }
    const target = normalizePath(hrefVal.slice(1));
    const isBlogPost = path.startsWith('/blog/') && target === '/blog';
    if (target === path || isBlogPost) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
}

function closeMobileNav() {
  const nav = document.getElementById('site-nav');
  const toggle = document.getElementById('menu-toggle');
  if (nav) nav.classList.remove('open');
  if (toggle) toggle.setAttribute('aria-expanded', 'false');
}

function renderNotFound(appEl, site, path) {
  updateHead(site, 'Page Not Found', site.description);
  appEl.replaceChildren(
    h('section', { class: 'error-page container' },
      h('h1', null, '404 — Page not found'),
      h('p', { class: 'muted' }, `Nothing exists at "${path}".`),
      h('p', { class: 'btn-row', style: { justifyContent: 'center' } },
        h('a', { class: 'btn', href: '#/' }, 'Back to home')
      )
    )
  );
}

async function loadPageData(page) {
  if (!page.file) return { ...page };
  if (page.file.endsWith('.json')) {
    const json = await fetchJSON(page.file);
    return { ...page, ...json };
  }
  const raw = await fetchText(page.file);
  const { meta, body } = parseFrontMatter(raw);
  return { ...page, ...meta, body };
}

export function startRouter({ site, pages, appEl }) {
  const pageMap = new Map();
  for (const p of pages) {
    pageMap.set(normalizePath(p.slug === '' ? '/' : p.slug), p);
  }

  let renderToken = 0;

  async function resolve() {
    const token = ++renderToken;
    const { path, query } = parseHash();
    closeMobileNav();
    updateActiveNav(path);

    appEl.replaceChildren(h('div', { class: 'loading container muted' }, 'Loading…'));

    try {
      // Single blog post route: /blog/<slug>
      if (path.startsWith('/blog/') && path.length > '/blog/'.length) {
        const slug = decodeURIComponent(path.slice('/blog/'.length));
        const postsIndex = await fetchJSON('content/posts/index.json');
        const entry = postsIndex.find(p => p.slug === slug);
        if (!entry) {
          if (token === renderToken) renderNotFound(appEl, site, path);
          return;
        }
        const raw = await fetchText(entry.file || `content/posts/${slug}.md`);
        const { meta, body } = parseFrontMatter(raw);
        if (token !== renderToken) return;

        const postData = { ...entry, ...meta, body };
        updateHead(site, postData.title, postData.summary || postData.description);
        const view = renderTemplate('blog-post', postData, { site, pages, path, query });
        appEl.replaceChildren(view);
        window.scrollTo(0, 0);
        return;
      }

      const page = pageMap.get(path);
      if (!page) {
        if (token === renderToken) renderNotFound(appEl, site, path);
        return;
      }

      const data = await loadPageData(page);
      if (token !== renderToken) return;

      const templateName = data.template || 'article';
      let posts = null;
      if (templateName === 'blog-index') {
        posts = await fetchJSON('content/posts/index.json');
        if (token !== renderToken) return;
      }

      updateHead(site, data.title, data.description || data.summary);
      const view = renderTemplate(templateName, { ...data, posts }, { site, pages, path, query });
      appEl.replaceChildren(view);
      window.scrollTo(0, 0);
    } catch (err) {
      if (token !== renderToken) return;
      console.error('Router error:', err);
      updateHead(site, 'Error', site.description);
      appEl.replaceChildren(
        h('section', { class: 'error-page container' },
          h('h1', null, 'Could not load page'),
          h('p', { class: 'muted', html: escapeHtml(err.message) }),
          h('p', { class: 'btn-row', style: { justifyContent: 'center' } },
            h('a', { class: 'btn', href: '#/' }, 'Back to home')
          )
        )
      );
    }
  }

  window.addEventListener('hashchange', resolve);
  if (!location.hash) history.replaceState(null, '', '#/');
  resolve();
}
