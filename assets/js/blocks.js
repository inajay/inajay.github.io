import { h, link } from './util.js';
import { markdown } from './markdown.js';

const registry = new Map();

export function registerBlock(type, fn) {
  registry.set(type, fn);
}

export function safeImageSrc(src) {
  const u = String(src ?? '').trim();
  if (!u || /["'()\\<>]/.test(u)) return '';
  return /^(https?:|\/(?!\/)|\.{0,2}\/|[\w-]+(\/|\.|$))/i.test(u) && !/^(javascript|data|vbscript):/i.test(u) ? u : '';
}

export function renderBlock(block, ctx = {}) {
  if (!block || !block.type) return null;
  const fn = registry.get(block.type);
  if (!fn) {
    console.warn(`Unknown block type: "${block.type}"`);
    return null;
  }
  return fn(block, ctx);
}

export function renderBlocks(blocks = [], ctx = {}) {
  const frag = document.createDocumentFragment();
  for (const block of blocks) {
    const el = renderBlock(block, ctx);
    if (el) frag.append(el);
  }
  return frag;
}

function sectionWrap(block, content) {
  const cls = ['section', block.alt && 'alt'].filter(Boolean).join(' ');
  return h('section', { class: cls }, content);
}

// 1. Hero
registerBlock('hero', block => {
  const img = safeImageSrc(block.image);
  const actions = Array.isArray(block.actions)
    ? block.actions
    : block.buttons || (block.ctaLabel ? [{ label: block.ctaLabel, href: block.ctaHref || '#/' }] : []);

  return h('section', {
    class: `hero${img ? ' has-image' : ''} center`,
    style: img ? { backgroundImage: `url("${img}")` } : null
  },
    h('div', { class: 'container' },
      block.title && h('h1', null, block.title),
      (block.subtitle || block.text) && h('p', null, block.subtitle || block.text),
      actions.length
        ? h('div', { class: 'btn-row' },
            ...actions.map(a => link(a.href, {
              class: `btn${a.variant === 'secondary' ? ' secondary' : ''}`
            }, a.label))
          )
        : null
    )
  );
});

// 2. Text / Markdown (HTML-free)
function renderText(block, ctx) {
  const body = block.body ?? block.content ?? block.markdown ?? '';
  const inner = h('div', { class: ctx.inColumn ? 'md' : `${block.wide ? 'container' : 'prose'} md` },
    block.title && h('h2', null, block.title),
    h('div', { html: markdown(body) })
  );
  if (ctx.inColumn) return inner;
  return sectionWrap(block, inner);
}
registerBlock('text', renderText);
registerBlock('markdown', renderText);

// 3. Cards grid
registerBlock('cards', (block, ctx) => {
  const items = block.items || [];
  const cols = Number(block.columns) || 3;
  const grid = h('div', { class: 'grid', style: { '--cols': cols } },
    ...items.map(item => {
      const img = safeImageSrc(item.image);
      const body = h('div', { class: 'card-body' },
        item.icon && h('div', { class: 'card-icon', 'aria-hidden': 'true' }, item.icon),
        item.title && h('h3', null, item.title),
        (item.text || item.description) && h('p', null, item.text || item.description)
      );
      const children = [
        img && h('img', { src: img, alt: item.alt ?? item.title ?? '', loading: 'lazy' }),
        body
      ];
      return item.href
        ? link(item.href, { class: 'card' }, ...children)
        : h('article', { class: 'card' }, ...children);
    })
  );

  if (ctx.inColumn) return grid;
  return sectionWrap(block,
    h('div', { class: 'container' },
      block.title && h('h2', { class: 'section-title' }, block.title),
      block.subtitle && h('p', { class: 'muted center', style: { marginBottom: '2rem' } }, block.subtitle),
      grid
    )
  );
});

// 4. Single image
registerBlock('image', (block, ctx) => {
  const src = safeImageSrc(block.src || block.image);
  if (!src) return null;
  const fig = h('figure', { class: 'image' },
    h('img', { src, alt: block.alt || '', loading: 'lazy' }),
    block.caption && h('figcaption', null, block.caption)
  );
  if (ctx.inColumn) return fig;
  return sectionWrap(block, h('div', { class: block.wide ? 'container' : 'prose' }, fig));
});

// 5. Gallery
registerBlock('gallery', (block, ctx) => {
  const items = (block.items || block.images || []).map(it =>
    typeof it === 'string' ? { src: it, alt: '' } : it
  );
  const grid = h('div', { class: 'gallery' },
    ...items.map(item => {
      const src = safeImageSrc(item.src || item.image);
      if (!src) return null;
      return h('figure', null,
        h('img', { src, alt: item.alt || item.caption || '', loading: 'lazy' }),
        item.caption && h('figcaption', null, item.caption)
      );
    })
  );
  if (ctx.inColumn) return grid;
  return sectionWrap(block,
    h('div', { class: 'container' },
      block.title && h('h2', { class: 'section-title' }, block.title),
      block.subtitle && h('p', { class: 'muted center', style: { marginBottom: '2rem' } }, block.subtitle),
      grid
    )
  );
});

// 6. Call to action
registerBlock('cta', block => {
  const buttons = Array.isArray(block.buttons)
    ? block.buttons
    : block.button
      ? [block.button]
      : block.label
        ? [{ label: block.label, href: block.href || '#/' }]
        : [];

  return h('section', { class: 'cta' },
    h('div', { class: 'container center' },
      block.title && h('h2', { style: { marginTop: 0 } }, block.title),
      (block.text || block.subtitle) && h('p', null, block.text || block.subtitle),
      buttons.length
        ? h('div', { class: 'btn-row' },
            ...buttons.map(b => link(b.href, { class: 'btn' }, b.label))
          )
        : null
    )
  );
});

// 7. Columns
registerBlock('columns', (block, ctx) => {
  const items = block.items || [];
  const cols = Number(block.columns) || items.length || 2;
  const colGrid = h('div', { class: 'columns', style: { '--cols': cols } },
    ...items.map(item => {
      if (typeof item === 'string') {
        return h('div', { class: 'md', html: markdown(item) });
      }
      if (item && item.type) {
        return h('div', null, renderBlock(item, { ...ctx, inColumn: true }));
      }
      return h('div', { class: 'md' },
        item?.title && h('h3', { style: { marginTop: 0 } }, item.title),
        item?.body && h('div', { html: markdown(item.body) })
      );
    })
  );
  if (ctx.inColumn) return colGrid;
  return sectionWrap(block,
    h('div', { class: 'container' },
      block.title && h('h2', { class: 'section-title' }, block.title),
      colGrid
    )
  );
});
