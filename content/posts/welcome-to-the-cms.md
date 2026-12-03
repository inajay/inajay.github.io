---
title: Welcome to the Zero-Build Static CMS
date: 2026-12-01
tags: [cms, github-pages]
summary: How a single index.html shell and plain JSON/Markdown files replace Jekyll with zero build steps.
---

This site runs directly from static HTML, CSS, and ES modules—no Ruby, Node.js, or bundler needed.

## How routing works

Every internal link uses hash routing (`#/about`, `#/blog/welcome-to-the-cms`). If someone visits a clean URL path directly, `404.html` hands the path off to `#/...` so GitHub Pages serves the right view automatically.

## Writing posts

1. Create a Markdown file in `content/posts/` with front matter (`title`, `date`, `tags`, `summary`).
2. Add an entry for it in `content/posts/index.json`.

That's it—commit and push.
