# Interbeing blog

Static site at www.interbeing.co.in, served by GitHub Pages from the root of `main`. Pushing to `main` publishes it.

## Rules
- **Never edit, move or delete `goal-tracker/`** unless the user asks for that specifically. The Play Store links to its privacy policy.
- Leave `CNAME`, `.nojekyll` and `google3b51cdfd530c5be4.html` (Google Search Console ownership proof) alone.
- Never push without the user's yes to that change.
- To write or publish an article, follow `.claude/skills/new-post/SKILL.md`.

## How it works
- Edit `content/`, `assets/` and `tools/`. The generated pages (`index.html`, `404.html`, `about/`, `blog/`, `topics/`, `sitemap.xml`, `feed.xml`, `robots.txt`) are committed, but never edited by hand.
- `node tools/build.mjs` builds the live pages. `--preview` builds `_site/` with drafts. `--check` validates everything.
- Each article has its own artwork at `assets/img/posts/<slug>.svg` (for drafts, `content/drafts/<slug>.svg`).
- `content/quotes.json` holds the home page quotes. The visitor's browser picks one a day, changing at 4:00 am India time, so nothing is published daily. Only add a quote after finding its exact wording in the original text at `url`. The author and any translator must have died over 60 years ago, and the edition must be from before 1931.
- `node --test` runs the tests. Node only, no packages to install.
