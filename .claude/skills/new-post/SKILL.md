---
name: new-post
description: Write, preview and publish an article on the Interbeing blog (meditation, yoga, sleep, breathwork). Use whenever the user asks for a new post or article, wants to edit or publish a draft, or asks what drafts are waiting.
---

# New blog post

Drafts live in `content/drafts/` (git-ignored). Published posts live in `content/posts/`. Never touch `goal-tracker/`.

## 1. Choose the topic
Use what the user asked for. With no topic given, take the first unticked line in `content/ideas.md`. Check `content/posts/` and `content/drafts/` so you don't repeat an article.

## 2. Research first
- Open and read every source you cite. Never cite from memory or from a search snippet alone.
- Prefer systematic reviews, clinical guidelines and public health bodies (NCCIH, NHLBI, NHS, WHO, AASM). PubMed abstracts are available from `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&rettype=abstract&retmode=text&id=<PMID>`.
- Leave out any figure you can't confirm. Report results that found no benefit, and side effects, as well as the good news.

## 3. Write `content/drafts/<slug>.md`

```markdown
---
title: "Quote the title if it contains a colon"
date: YYYY-MM-DD
topics: [meditation, sleep]
summary: One or two plain sentences, 50 to 170 characters.
---

Opening paragraph.

## Heading

## What the evidence says

## Sources

- [Author and colleagues, year: Title, Journal](https://...)
- [Second source](https://...)
```

- `topics`: from `content/site.json`. The first one sets the artwork.
- 500 to 900 words. Give practical steps the reader can follow today.
- Supported Markdown: `##`/`###` headings, flat lists, tables, quotes, links, bold, italic. No raw HTML and no nested lists. Keep each list item on one line.
- Link to one or two related posts as `/blog/<slug>/`.

**Style:** warm, plain and direct. Short sentences, "you", British spelling. Avoid hype and mystical claims.

**Safety:** no cure or treatment promises, invented quotes, testimonials, credentials or personal stories. Never advise stopping medication or treatment. Say who should take care or skip a practice, and when to see a professional. No diagnosis, supplement doses, breath-holding extremes or advanced poses.

## 4. Preview
1. Run `node tools/build.mjs --preview` and fix anything it reports.
2. Start the `preview` server from `.claude/launch.json` and open `/blog/<slug>/`. Look at the page.
3. Show the user the preview, name the sources, and ask whether to publish. **Stop until they say yes.** Approval covers that one article only.

## 5. Publish, only after a yes
1. Make sure the branch is `main` and run `git pull --ff-only`. If that fails, stop and tell the user.
2. Set `date` to today, and move the file from `content/drafts/` to `content/posts/`. Tick the idea in `content/ideas.md` if it came from there.
3. Run `node tools/build.mjs`, `node tools/build.mjs --check` and `node --test`. All must pass.
4. Run `git diff --exit-code HEAD -- goal-tracker CNAME .nojekyll`. If it reports a change, stop.
5. Stage only blog files: `git add content/posts content/ideas.md index.html 404.html sitemap.xml feed.xml robots.txt about blog topics`. Review `git status`, commit as `post: <title>`, and push.
6. After a minute or two, confirm the live article returns 200, then give the user the link.

## Editing or removing a published post
Edit the file in `content/posts/` and set `updated: YYYY-MM-DD` for real content changes. To remove one, delete the file. Then preview, get a yes, and publish as above.
