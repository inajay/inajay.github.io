# Interbeing

A blog about meditation, yoga, breathing and sleep at [www.interbeing.co.in](https://www.interbeing.co.in/). Articles are Markdown files. A small Node script with no dependencies turns them into plain HTML pages, which GitHub Pages serves from `main`.

## Posting from Claude

Open this folder in Claude Code and ask, for example, "Write a post about walking meditation", or type `/new-post walking meditation`. Claude researches and writes a draft, shows you a preview, and publishes only after you say yes.

Other things to ask: "What drafts are waiting?", "Publish the walking meditation draft", "Add this to the ideas list".

## Posting by hand

1. Add `content/posts/my-post.md`, using an existing post as a pattern, and its picture at `assets/img/posts/my-post.svg` (1200×630).
2. Run `node tools/build.mjs`, then `node tools/build.mjs --check`.
3. Commit the post, its picture and the generated pages, then push.

## Layout

```text
content/
  site.json          Site name, menu, topics, disclaimer, footer
  ideas.md           Topic list for future articles
  quotes.json        Daily quotes for the home page (change at 4:00 am India time)
  pages/             home.json (home page text) and about.md
  posts/             Published articles
  drafts/            Unpublished articles and their pictures (git-ignored)
assets/              Stylesheet, small script, artwork, social images
tools/               build.mjs (commands and checks), render.mjs (templates), markdown.mjs
test/                Tests: node --test
.claude/             The /new-post workflow and preview server settings
goal-tracker/        Goal Tracker app privacy policy. Used by the Play Store: do not change or move.
```

Everything else (`index.html`, `404.html`, `about/`, `blog/`, `topics/`, `sitemap.xml`, `feed.xml`, `robots.txt`) is generated. Don't edit it by hand.

## Preview

```bash
node tools/build.mjs --preview
python -m http.server 8123 --directory _site
```

Then open `http://localhost:8123/`.

## Adding a topic

Add it to `topics` in `content/site.json`, then add artwork at `assets/img/topics/<slug>.svg` and a 1200×630 image at `assets/img/social/<slug>.png`.
