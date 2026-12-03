import { h, link, fetchJSON } from './util.js';
import { applyTheme, toggleTheme, currentTheme } from './theme.js';
import { startRouter } from './router.js';

function buildHeader(site, pages) {
  const header = document.getElementById('site-header');
  if (!header) return;

  const navItems = Array.isArray(site.nav) && site.nav.length
    ? site.nav
    : pages
        .filter(p => p.show_in_nav !== false)
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
        .map(p => ({ label: p.title, href: p.slug === '' || p.slug === '/' ? '/' : `/${p.slug.replace(/^\/+/, '')}` }));

  const themeIcon = mode => (mode === 'dark' ? '☀️' : '🌙');
  const themeBtn = h('button', {
    id: 'theme-toggle',
    type: 'button',
    class: 'icon-btn',
    'aria-label': 'Toggle color theme',
    title: 'Toggle light / dark theme',
    onclick: () => {
      const next = toggleTheme();
      themeBtn.textContent = themeIcon(next);
      themeBtn.setAttribute('aria-pressed', String(next === 'dark'));
    }
  }, themeIcon(currentTheme()));
  themeBtn.setAttribute('aria-pressed', String(currentTheme() === 'dark'));

  const nav = h('nav', { id: 'site-nav', class: 'nav', 'aria-label': 'Primary' },
    ...navItems.map(item => link(item.href, null, item.label)),
    themeBtn
  );

  const menuToggle = h('button', {
    id: 'menu-toggle',
    type: 'button',
    class: 'icon-btn menu-toggle',
    'aria-label': 'Toggle navigation menu',
    'aria-expanded': 'false',
    'aria-controls': 'site-nav',
    onclick: () => {
      const open = nav.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(open));
    }
  }, '☰');

  const brandChildren = [];
  if (site.logo) {
    brandChildren.push(h('img', { src: site.logo, alt: '' }));
  }
  brandChildren.push(h('span', null, site.title || 'Site'));

  header.replaceChildren(
    h('div', { class: 'container header-inner' },
      h('a', { class: 'brand', href: '#/' }, ...brandChildren),
      menuToggle,
      nav
    )
  );
}

function buildFooter(site) {
  const footer = document.getElementById('site-footer');
  if (!footer) return;

  const year = new Date().getFullYear();
  const text = (site.footer?.text || `© ${year} ${site.title || ''}`).replace('{year}', String(year));
  const links = [...(site.footer?.links || []), ...(site.social || [])];

  footer.replaceChildren(
    h('div', { class: 'container footer-inner' },
      h('span', null, text),
      links.length
        ? h('div', { class: 'footer-links' }, ...links.map(l => link(l.href || l.url, null, l.label || l.name)))
        : null
    )
  );
}

async function boot() {
  const appEl = document.getElementById('app');
  try {
    const [site, pages] = await Promise.all([
      fetchJSON('content/site.json'),
      fetchJSON('content/pages.json')
    ]);

    await applyTheme(site);
    buildHeader(site, pages);
    buildFooter(site);
    startRouter({ site, pages, appEl });
  } catch (err) {
    console.error('Boot error:', err);
    const isFileProtocol = location.protocol === 'file:';
    appEl.replaceChildren(
      h('section', { class: 'error-page container' },
        h('h1', null, 'Unable to start site'),
        h('p', { class: 'muted' }, isFileProtocol
          ? 'This static CMS loads JSON and Markdown via fetch(). Serve the folder over HTTP (for example: python -m http.server).'
          : err.message)
      )
    );
  }
}

boot();
