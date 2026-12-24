# Static CMS for GitHub Pages

A lightweight, zero-build static CMS built with vanilla HTML, CSS, and ES modules. Edit JSON and Markdown files directly in the repository—no Jekyll, bundler, or build pipeline required.

## Project Structure

```text
.nojekyll                  # Disables Jekyll on GitHub Pages
CNAME                      # Custom domain configuration
index.html                 # App shell (header, <main id="app">, footer)
404.html                   # Redirects direct paths to hash routes
assets/
  css/
    themes.css             # CSS custom properties, dark mode, accent presets
    base.css               # Layout, typography, components, responsive rules
  js/
    app.js                 # Boots site config, theme, nav, footer, router
    router.js              # Hash router, 404 handling, active nav, meta tags
    theme.js               # Applies site.json theme/fonts + light/dark toggle
    markdown.js            # Safe Markdown & front matter parser (escapes raw HTML)
    blocks.js              # Reusable block renderers + registerBlock()
    templates.js           # Page/blog templates + registerTemplate()
    util.js                # DOM helper, URL sanitizer, cached fetchers
  img/                     # Local images and SVG assets
goal-tracker/
  privacy/index.html       # Standalone static privacy policy for the Goal Tracker app (outside the CMS)
content/
  site.json                # Site title, logo, theme, nav, contact, footer, social
  pages.json               # Page index (slug, title, template, file, show_in_nav, order)
  pages/                   # Page content (.md or .json)
  posts/
    index.json             # Blog post index
    *.md                   # Markdown blog posts with front matter
```

## Local Preview

Because the CMS loads JSON and Markdown via `fetch()`, open it through a static HTTP server rather than `file://`:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000/`.

## Adding a Page

1. Create a file in `content/pages/` (either `.md` with optional front matter or `.json` with `blocks`).
2. Add an entry to `content/pages.json`:

```json
{
  "slug": "services",
  "title": "Services",
  "template": "article",
  "file": "content/pages/services.md",
  "show_in_nav": true,
  "order": 3
}
```

## Adding a Blog Post

1. Create `content/posts/my-post.md`:

```markdown
---
title: My New Post
date: 2026-12-04
tags: [updates, notes]
summary: A short summary shown in the blog index.
---

Write your post in Markdown here.
```

2. Add an entry to `content/posts/index.json`:

```json
{
  "slug": "my-post",
  "title": "My New Post",
  "date": "2026-12-04",
  "tags": ["updates", "notes"],
  "summary": "A short summary shown in the blog index.",
  "file": "content/posts/my-post.md"
}
```

## Built-in Blocks & Templates

- **Templates**: `landing`, `article`, `gallery`, `contact`, `blog-index`, `blog-post`, `blank`
- **Blocks**: `hero`, `text` (`markdown`), `cards`, `image`, `gallery`, `cta`, `columns`

Register custom renderers with `registerBlock(type, fn)` in `assets/js/blocks.js` or `registerTemplate(name, fn)` in `assets/js/templates.js`.

## Theme & Site Configuration (`content/site.json`)

- `theme.mode`: `"light"`, `"dark"`, or `"auto"` (respects OS preference; user toggle persists in `localStorage`)
- `theme.preset`: `"indigo"`, `"blue"`, `"teal"`, `"green"`, `"orange"`, `"rose"`, or `"slate"`
- `theme.colors` / `theme.darkColors`: override any CSS variable (e.g. `"accent"`, `"bg"`, `"bg-alt"`, `"text"`)
- `theme.fonts`: set `body`, `heading`, and `google` (array of Google Font family names)
- `nav`: leave `[]` to auto-generate from `content/pages.json`, or supply `[{ "label": "...", "href": "/..." }]`
- `contact.formspree`: set your Formspree endpoint URL (e.g. `https://formspree.io/f/xxxxxxxx`)
