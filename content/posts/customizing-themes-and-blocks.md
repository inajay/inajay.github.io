---
title: Customizing Themes, Fonts, and Blocks
date: 2026-12-03
tags: [themes, guide]
summary: Change color presets, add Google Fonts, and register your own block or template types in minutes.
---

Everything visual starts in `content/site.json`.

## Color presets and custom tokens

Set `theme.preset` to one of the built-in accents (`indigo`, `blue`, `teal`, `green`, `orange`, `rose`, `slate`), or override any CSS custom property via `theme.colors` and `theme.darkColors`:

```json
{
  "theme": {
    "mode": "auto",
    "preset": "teal",
    "colors": { "accent": "#0d9488" },
    "fonts": {
      "body": "\"Inter\", sans-serif",
      "google": ["Inter"]
    }
  }
}
```

## Extending blocks and templates

In `assets/js/blocks.js`, call `registerBlock('my-block', (block, ctx) => ...)` to add new page building blocks. Similarly, `registerTemplate('my-template', (data, ctx) => ...)` in `assets/js/templates.js` adds new page layouts.
