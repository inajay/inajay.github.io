---
title: About
subtitle: How this lightweight static CMS works
description: Overview of the zero-build static CMS architecture for GitHub Pages.
---

This site runs on a tiny, dependency-free static CMS built with vanilla HTML, CSS, and ES modules.

## Why no build step?

Static site generators are great until a dependency breaks two years later when you just want to edit a paragraph. By loading `content/site.json`, `content/pages.json`, and Markdown files directly in the browser:

- **Zero tooling required** — edit files right on GitHub or in any text editor.
- **Safe by default** — raw HTML inside Markdown is escaped automatically.
- **Themeable** — swap color presets, fonts, and light/dark mode from `content/site.json`.

## Built-in templates

1. `landing` — stackable blocks (`hero`, `cards`, `columns`, `gallery`, `cta`, `text`, `image`).
2. `article` — clean, readable prose for documentation and essays.
3. `gallery` — responsive image grid with captions.
4. `blog-index` — tag-filterable post listing sorted newest first.
5. `contact` — accessible contact form wired to Formspree.
6. `blank` — minimal container for custom layouts.

> Tip: Want to add a new page? Drop a `.md` or `.json` file into `content/pages/` and register it in `content/pages.json`.
