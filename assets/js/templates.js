import { h, link, formatDate } from './util.js';
import { markdown } from './markdown.js';
import { renderBlock, renderBlocks } from './blocks.js';

const registry = new Map();

export function registerTemplate(name, fn) {
  registry.set(name, fn);
}

export function renderTemplate(name, data, ctx = {}) {
  const fn = registry.get(name) || registry.get('article');
  return fn(data, ctx);
}

function pageHead(data, wide = false) {
  if (!data.title && !data.subtitle) return null;
  return h('header', { class: 'page-head' },
    h('div', { class: wide ? 'container' : 'prose' },
      data.title && h('h1', null, data.title),
      data.subtitle && h('p', { class: 'muted' }, data.subtitle)
    )
  );
}

// 1. Landing
registerTemplate('landing', (data, ctx) => {
  const frag = document.createDocumentFragment();
  if (Array.isArray(data.blocks)) frag.append(renderBlocks(data.blocks, ctx));
  if (data.body) {
    frag.append(
      h('section', { class: 'section' },
        h('div', { class: 'prose md', html: markdown(data.body) })
      )
    );
  }
  return frag;
});

// 2. Article
registerTemplate('article', (data, ctx) => {
  const frag = document.createDocumentFragment();
  frag.append(pageHead(data));
  if (Array.isArray(data.blocks)) {
    frag.append(renderBlocks(data.blocks, ctx));
  }
  if (data.body) {
    frag.append(
      h('section', { class: 'section' },
        h('div', { class: 'prose md', html: markdown(data.body) })
      )
    );
  }
  return frag;
});

// 3. Gallery
registerTemplate('gallery', (data, ctx) => {
  const frag = document.createDocumentFragment();
  frag.append(pageHead(data, true));
  if (data.body) {
    frag.append(
      h('section', { class: 'section' },
        h('div', { class: 'container md', html: markdown(data.body) })
      )
    );
  }
  const items = data.items || data.images;
  if (Array.isArray(items) && items.length) {
    const block = renderBlock({ type: 'gallery', items }, ctx);
    if (block) frag.append(block);
  }
  if (Array.isArray(data.blocks)) {
    frag.append(renderBlocks(data.blocks, ctx));
  }
  return frag;
});

// 4. Contact (Formspree)
registerTemplate('contact', (data, ctx) => {
  const frag = document.createDocumentFragment();
  frag.append(pageHead(data));

  const endpoint = data.formspree || ctx.site?.contact?.formspree || '';
  const email = data.email || ctx.site?.contact?.email || '';
  const statusEl = h('div', { class: 'notice', role: 'status', 'aria-live': 'polite', hidden: true });

  const form = h('form', {
    class: 'form',
    action: endpoint || undefined,
    method: 'POST',
    onsubmit: async e => {
      e.preventDefault();
      if (!endpoint || /your[-_]form[-_]id/i.test(endpoint)) {
        statusEl.hidden = false;
        statusEl.className = 'notice error';
        statusEl.textContent = 'Form endpoint is not configured yet. Set contact.formspree in content/site.json.';
        return;
      }

      const submitBtn = form.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      statusEl.hidden = false;
      statusEl.className = 'notice';
      statusEl.textContent = 'Sending…';

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: new FormData(form)
        });
        if (!res.ok) throw new Error(`Server returned ${res.status}`);
        form.reset();
        statusEl.className = 'notice ok';
        statusEl.textContent = data.successMessage || 'Thanks! Your message has been sent.';
      } catch (err) {
        statusEl.className = 'notice error';
        statusEl.textContent = `Could not send message (${err.message}).`;
      } finally {
        submitBtn.disabled = false;
      }
    }
  },
    h('label', null, 'Name',
      h('input', { type: 'text', name: 'name', required: true, autocomplete: 'name' })
    ),
    h('label', null, 'Email',
      h('input', { type: 'email', name: 'email', required: true, autocomplete: 'email' })
    ),
    h('label', null, 'Message',
      h('textarea', { name: 'message', required: true })
    ),
    h('input', { type: 'text', name: '_gotcha', class: 'hp', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true' }),
    h('div', null, h('button', { type: 'submit', class: 'btn' }, data.submitLabel || 'Send message')),
    statusEl
  );

  frag.append(
    h('section', { class: 'section' },
      h('div', { class: 'prose' },
        data.body && h('div', { class: 'md', style: { marginBottom: '2rem' }, html: markdown(data.body) }),
        email && h('p', { class: 'muted' }, 'Or email directly: ', link(`mailto:${email}`, null, email)),
        form
      )
    )
  );
  return frag;
});

// 5. Blog index
registerTemplate('blog-index', (data, ctx) => {
  const frag = document.createDocumentFragment();
  frag.append(pageHead(data));

  const allPosts = [...(data.posts || [])].sort((a, b) => new Date(b.date) - new Date(a.date));
  const activeTag = ctx.query?.get('tag') || '';
  const tags = [...new Set(allPosts.flatMap(p => p.tags || []))].sort();
  const posts = activeTag
    ? allPosts.filter(p => (p.tags || []).includes(activeTag))
    : allPosts;

  const tagBar = tags.length
    ? h('div', { style: { marginBottom: '1.5rem' } },
        h('a', {
          class: 'tag',
          href: '#/blog',
          style: !activeTag ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : null
        }, 'All'),
        ...tags.map(t =>
          h('a', {
            class: 'tag',
            href: `#/blog?tag=${encodeURIComponent(t)}`,
            style: activeTag === t ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : null
          }, t)
        )
      )
    : null;

  const list = posts.length
    ? h('ul', { class: 'post-list' },
        ...posts.map(post =>
          h('li', { class: 'post-item' },
            h('h2', null, h('a', { href: `#/blog/${encodeURIComponent(post.slug)}` }, post.title)),
            h('div', { class: 'post-meta' },
              post.date && h('time', { datetime: post.date }, formatDate(post.date)),
              post.tags?.length ? ' · ' : null,
              ...(post.tags || []).map(t =>
                h('a', { class: 'tag', href: `#/blog?tag=${encodeURIComponent(t)}` }, t)
              )
            ),
            post.summary && h('p', { class: 'muted', style: { marginTop: '.6rem', marginBottom: 0 } }, post.summary)
          )
        )
      )
    : h('p', { class: 'muted' }, 'No posts found.');

  frag.append(
    h('section', { class: 'section' },
      h('div', { class: 'prose' },
        data.body && h('div', { class: 'md', style: { marginBottom: '2rem' }, html: markdown(data.body) }),
        tagBar,
        list
      )
    )
  );
  return frag;
});

// 6. Single blog post
registerTemplate('blog-post', data => {
  return h('article', null,
    h('header', { class: 'page-head' },
      h('div', { class: 'prose' },
        h('p', null, h('a', { href: '#/blog' }, '← Back to blog')),
        h('h1', null, data.title),
        h('div', { class: 'post-meta' },
          data.date && h('time', { datetime: data.date }, formatDate(data.date)),
          data.tags?.length ? ' · ' : null,
          ...(data.tags || []).map(t =>
            h('a', { class: 'tag', href: `#/blog?tag=${encodeURIComponent(t)}` }, t)
          )
        )
      )
    ),
    h('section', { class: 'section' },
      h('div', { class: 'prose md', html: markdown(data.body) })
    )
  );
});

// 7. Blank
registerTemplate('blank', (data, ctx) => {
  const frag = document.createDocumentFragment();
  if (Array.isArray(data.blocks)) frag.append(renderBlocks(data.blocks, ctx));
  if (data.body) {
    frag.append(
      h('section', { class: 'section' },
        h('div', { class: 'container md', html: markdown(data.body) })
      )
    );
  }
  return frag;
});
