// Page templates. renderSite() returns a Map of output path -> file text.
import { escapeHtml as e, markdown } from './markdown.mjs';
import { quoteIndex } from './quote-day.mjs';

const plain = md => md.replace(/```[\s\S]*?```/g, ' ').replace(/\]\([^)]*\)/g, ' ').replace(/[#>*|`[\]_-]+/g, ' ');
export const readingTime = md => Math.max(1, Math.round(plain(md.split(/^## Sources\s*$/m)[0]).split(/\s+/).filter(Boolean).length / 220));
const longDate = d => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const json = o => JSON.stringify(o).replace(/</g, '\\u003c');

export function renderSite({ site, home, pages, posts, quotes = [] }, { preview = false } = {}) {
  const files = new Map();
  // Incomplete drafts still render, so validation can report every problem at once.
  posts = posts.map(p => ({ ...p, title: p.title || p.slug, summary: p.summary || '', date: isNaN(Date.parse(p.date)) ? '1970-01-01' : p.date,
    topics: Array.isArray(p.topics) && p.topics.length ? p.topics : [site.topics[0].slug] }));
  const abs = p => site.url.replace(/\/$/, '') + p;
  const topicOf = slug => site.topics.find(t => t.slug === slug) || { slug, title: slug, description: '' };
  const year = String(posts[0]?.date ?? new Date().getFullYear()).slice(0, 4);

  function layout({ path, title, description, body, topic = site.topics[0].slug, type = 'website', head = '', noindex = false }) {
    const fullTitle = title ? `${title} · ${site.title}` : `${site.title}: ${site.tagline}`;
    const current = href => (href === path || (href !== '/' && path.startsWith(href)) ? ' aria-current="page"' : '');
    const image = abs(`/assets/img/social/${topic}.png`);
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(fullTitle)}</title>
<meta name="description" content="${e(description)}">
${noindex || preview ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${e(abs(path))}">`}
<meta property="og:site_name" content="${e(site.title)}">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${e(title || site.title)}">
<meta property="og:description" content="${e(description)}">
<meta property="og:url" content="${e(abs(path))}">
<meta property="og:image" content="${e(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/img/logo.svg" type="image/svg+xml">
<link rel="alternate" type="application/rss+xml" title="${e(site.title)}" href="/feed.xml">
<script>(function(){var t;try{t=localStorage.getItem('theme')}catch(e){}if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.setAttribute('data-theme',t);try{if(localStorage.getItem('view')==='list')document.documentElement.setAttribute('data-view','list')}catch(e){}})()</script>
<link rel="stylesheet" href="/assets/css/site.css">
<script src="/assets/js/site.js" defer></script>
${head}</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header">
<div class="container header-inner">
<a class="brand" href="/"><img src="/assets/img/logo.svg" alt="" width="34" height="34">${e(site.title)}</a>
<button class="icon-btn menu-toggle" id="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
<nav class="nav" id="site-nav" aria-label="Primary">
${site.nav.map(n => `<a href="${e(n.href)}"${current(n.href)}>${e(n.label)}</a>`).join('\n')}
<button class="icon-btn" id="theme-toggle" type="button">Dark mode</button>
</nav>
</div>
</header>
<main id="main" tabindex="-1">
${body}
</main>
<footer class="site-footer">
<div class="container">
<div class="footer-main">
<div>
<p class="footer-brand"><img src="/assets/img/logo.svg" alt="" width="34" height="34">${e(site.title)}</p>
<p>${e(site.footerText)}</p>
</div>
<div>
<p class="footer-title">Please note</p>
<p>${e(site.disclaimer)}</p>
</div>
</div>
<div class="footer-base">
<span>© ${year} ${e(site.title)}</span>${site.footerLinks.length ? `
<nav class="footer-links" aria-label="Footer">${site.footerLinks.map(l => `<a href="${e(l.href)}">${e(l.label)}</a>`).join('')}</nav>` : ''}
</div>
</div>
</footer>
</body>
</html>
`;
  }

  const topicLinks = p => p.topics.map(t => `<a href="/topics/${e(t)}/">${e(topicOf(t).title)}</a>`).join(', ');
  // An article's own artwork, or its topic's artwork if it has none yet.
  const artFor = p => p.art || `/assets/img/topics/${p.topics[0]}.svg`;
  const postList = (list, level = 2, cards = false) => list.length
    ? `<ul class="post-list${cards ? ' post-cards' : ''}">${list.map(p => `
<li class="post-item">
${cards ? `<img class="card-art" src="${e(artFor(p))}" alt="" width="1200" height="630" loading="lazy">\n` : ''}<p class="post-meta">${p.draft ? '<span class="draft">Draft</span> ' : ''}${topicLinks(p)}</p>
<h${level}><a href="/blog/${e(p.slug)}/">${e(p.title)}</a></h${level}>
<p>${e(p.summary)}</p>
<p class="post-meta">${readingTime(p.body)} min read</p>
</li>`).join('')}
</ul>`
    : '<p class="muted">Nothing here yet. New articles are on the way.</p>';
  const pageHead = (title, sub) => `<header class="page-head prose"><h1>${e(title)}</h1>${sub ? `<p class="lede">${e(sub)}</p>` : ''}</header>`;

  // Header for pages that list articles, with the Cards / List switch at the top right.
  const listHead = (title, sub, list) => `<header class="page-head container list-head"><div><h1>${e(title)}</h1><p class="lede">${e(sub)}</p></div>${list.length ? `
<div class="view-switch" role="group" aria-label="Article layout"><button type="button" data-set-view="cards" aria-pressed="true">Cards</button><button type="button" data-set-view="list" aria-pressed="false">List</button></div>` : ''}</header>`;

  // All quotes travel with the home page, and the visitor's browser picks today's. Nothing has to be published daily.
  const quoteBand = quotes.length ? `
<section class="quote-band">
<figure class="container">
<h2>Today’s quote</h2>
<blockquote id="quote-text">${e(quotes[0].text)}</blockquote>
<figcaption id="quote-by">${e(`${quotes[0].author}, ${quotes[0].work}`)}</figcaption>
</figure>
<script>(function(){var quotes=${json(quotes.map(q => [q.text, `${q.author}, ${q.work}`]))};
${quoteIndex}
function show(){var q=quotes[quoteIndex(Date.now(),quotes.length)];document.getElementById('quote-text').textContent=q[0];document.getElementById('quote-by').textContent=q[1]}
show();document.addEventListener('visibilitychange',function(){if(!document.hidden)show()})})()</script>
</section>` : '';

  // Home
  files.set('index.html', layout({
    path: '/', description: site.description,
    // Links shared from the old site looked like /#/blog; send them to the real pages.
    head: `<script>(function(){var h=location.hash;if(/^#\\/blog/.test(h))location.replace('/blog/');else if(/^#\\/about/.test(h))location.replace('/about/');else if(/^#\\//.test(h))history.replaceState(null,'','/')})()</script>\n`,
    body: `<section class="hero">
<div class="container hero-inner">
<div>
<h1>${e(home.title)}</h1>
<p class="lede">${e(home.text)}</p>
<p class="btn-row">${home.actions.map((a, i) => `<a class="btn${i ? ' secondary' : ''}" href="${e(a.href)}">${e(a.label)}</a>`).join('')}</p>
</div>
<div class="breath-wrap">
<div class="breath" role="img" aria-label="${e(home.breathLabel)}">
<span class="ring"></span><span class="ring"></span>
<span class="cue cue-in" aria-hidden="true">Breathe in</span><span class="cue cue-out" aria-hidden="true">Breathe out</span>
</div>
<button class="icon-btn" id="breath-toggle" type="button">Pause circle</button>
</div>
</div>
</section>${quoteBand}
<section class="section container split">
<h2>Latest articles</h2>
<div>${postList(posts.slice(0, 6), 3)}
<p><a href="/blog/">See all articles</a></p></div>
</section>
<section class="section container">
<h2>Browse by topic</h2>
<ul class="topics">${site.topics.map(t => `
<li><a href="/topics/${e(t.slug)}/"><img src="/assets/img/topics/${e(t.slug)}.svg" alt="" width="1200" height="630" loading="lazy"><strong>${e(t.title)}</strong><span>${e(t.description)}</span></a></li>`).join('')}
</ul>
</section>`
  }));

  // Blog index and topics
  files.set('blog/index.html', layout({
    path: '/blog/', title: 'Blog', description: site.blogDescription,
    body: `${listHead('Blog', site.blogDescription, posts)}<div class="section container">${postList(posts, 2, true)}</div>`
  }));
  for (const t of site.topics) {
    const list = posts.filter(p => p.topics.includes(t.slug));
    files.set(`topics/${t.slug}/index.html`, layout({
      path: `/topics/${t.slug}/`, title: t.title, description: t.description, topic: t.slug,
      body: `<img class="banner" src="/assets/img/topics/${e(t.slug)}.svg" alt="" width="1200" height="630">
${listHead(t.title, t.description, list)}<div class="section container">${postList(list, 2, true)}</div>`
    }));
  }

  // Standalone pages
  for (const p of pages) {
    files.set(`${p.slug}/index.html`, layout({
      path: `/${p.slug}/`, title: p.title, description: p.description,
      body: `${pageHead(p.title, p.subtitle)}<div class="section prose md">${markdown(p.body)}</div>`
    }));
  }

  // Posts
  for (const p of posts) {
    const path = `/blog/${p.slug}/`;
    const shared = q => q.topics.filter(t => p.topics.includes(t)).length;
    const related = posts.filter(q => q !== p && shared(q)).sort((a, b) => shared(b) - shared(a)).slice(0, 2);
    const ld = {
      '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.summary,
      datePublished: p.date, dateModified: p.updated || p.date, mainEntityOfPage: abs(path),
      image: abs(`/assets/img/social/${p.topics[0]}.png`),
      author: { '@type': 'Organization', name: site.title, url: abs('/') },
      publisher: { '@type': 'Organization', name: site.title, url: abs('/') }
    };
    files.set(`blog/${p.slug}/index.html`, layout({
      path, title: p.title, description: p.summary, topic: p.topics[0], type: 'article',
      head: `<meta property="article:published_time" content="${e(p.date)}">\n<script type="application/ld+json">${json(ld)}</script>\n`,
      body: `<article>
<img class="banner" src="${e(artFor(p))}" alt="" width="1200" height="630">
<header class="page-head prose">
<p class="post-meta">${p.draft ? '<span class="draft">Draft</span> ' : ''}${topicLinks(p)}</p>
<h1>${e(p.title)}</h1>
<p class="lede">${e(p.summary)}</p>
<p class="post-meta"><time datetime="${e(p.date)}">${longDate(p.date)}</time>${p.updated ? `, updated <time datetime="${e(p.updated)}">${longDate(p.updated)}</time>` : ''}, ${readingTime(p.body)} min read</p>
</header>
<div class="prose md">${markdown(p.body)}</div>
</article>
${related.length ? `<aside class="section prose related"><h2>Read next</h2>${postList(related, 3)}</aside>` : ''}`
    }));
  }

  files.set('404.html', layout({
    path: '/404.html', title: 'Page not found', description: 'This page does not exist.', noindex: true,
    body: `${pageHead('Page not found', 'This page may have moved, or the address may have a typo.')}<div class="section prose"><p class="btn-row"><a class="btn" href="/">Go to the home page</a><a class="btn secondary" href="/blog/">Browse articles</a></p></div>`
  }));

  // Sitemap, feed, robots
  const live = posts.filter(p => !p.draft);
  const latest = live.map(p => p.updated || p.date).sort().at(-1);
  const urls = [
    ['/', latest], ['/blog/', latest], ...site.topics.map(t => [`/topics/${t.slug}/`]),
    ...pages.map(p => [`/${p.slug}/`]), ...live.map(p => [`/blog/${p.slug}/`, p.updated || p.date])
  ];
  files.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([u, d]) => `<url><loc>${e(abs(u))}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`);
  files.set('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${e(site.title)}</title>
<link>${e(abs('/'))}</link>
<description>${e(site.description)}</description>
<language>en</language>
<atom:link href="${e(abs('/feed.xml'))}" rel="self" type="application/rss+xml"/>
${live.slice(0, 20).map(p => `<item><title>${e(p.title)}</title><link>${e(abs(`/blog/${p.slug}/`))}</link><guid>${e(abs(`/blog/${p.slug}/`))}</guid><pubDate>${new Date(`${p.date}T00:00:00Z`).toUTCString()}</pubDate><description>${e(p.summary)}</description></item>`).join('\n')}
</channel>
</rss>
`);
  files.set('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${abs('/sitemap.xml')}\n`);
  return files;
}
