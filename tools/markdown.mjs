// Small Markdown and front matter parser. Raw HTML in the source is always escaped.

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Splits `---` front matter from the body. Values: strings, numbers, booleans, [a, b] lists. */
export function parseFrontMatter(src) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(src);
  if (!m) return { meta: {}, body: src };
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([\w-]+):\s*(.*)$/.exec(line);
    if (kv) meta[kv[1]] = parseValue(kv[2].trim());
  }
  return { meta, body: m[2] };
}

function parseValue(v) {
  if (/^\[.*\]$/.test(v)) return v.slice(1, -1).split(',').map(s => parseValue(s.trim())).filter(s => s !== '');
  if (/^(true|false)$/i.test(v)) return v.toLowerCase() === 'true';
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  return v.replace(/^(["'])(.*)\1$/, '$2');
}

export const slugify = s => String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Allows http(s), mailto, #anchors and local paths. Anything else becomes "". */
export function safeUrl(url) {
  const u = String(url ?? '').trim();
  if (/^(https?:\/\/|mailto:|#|\/(?!\/))/i.test(u)) return u;
  return '';
}

const unescapeAmp = s => s.replace(/&amp;/g, '&');

function inline(text) {
  const stash = [];
  const keep = html => `\u0000${stash.push(html) - 1}\u0000`;
  let s = text.replace(/`([^`]+)`/g, (_, c) => keep(`<code>${escapeHtml(c)}</code>`));
  s = escapeHtml(s);
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, src) =>
    keep(`<img src="${escapeHtml(safeUrl(unescapeAmp(src)))}" alt="${alt}" loading="lazy">`));
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, raw) => {
    const url = safeUrl(unescapeAmp(raw));
    if (!url) return label;
    const ext = /^https?:/i.test(url) ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `${keep(`<a href="${escapeHtml(url)}"${ext}>`)}${label}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
       .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
       .replace(/~~([^~]+)~~/g, '<del>$1</del>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => stash[i]);
}

const cells = row => row.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
const isTableRule = l => /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(l ?? '') && l.includes('|');
const isBlockStart = l => /^(#{1,6}\s|>|\s*([-*+]|\d+\.)\s|```|---+\s*$)/.test(l);

/** Markdown -> HTML: headings (with ids), lists, quotes, tables, code, links, images, emphasis. */
export function markdown(src) {
  const lines = String(src ?? '').replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  const ids = new Map();
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    if (line.startsWith('```')) {
      const buf = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]);
      i++;
      out.push(`<pre><code>${escapeHtml(buf.join('\n'))}</code></pre>`);
      continue;
    }

    const hd = /^(#{1,6})\s+(.*?)\s*#*$/.exec(line);
    if (hd) {
      const n = hd[1].length;
      const base = slugify(hd[2].replace(/\]\([^)]*\)/g, '')) || 'section';
      const seen = ids.get(base) || 0;
      ids.set(base, seen + 1);
      out.push(`<h${n} id="${seen ? `${base}-${seen + 1}` : base}">${inline(hd[2])}</h${n}>`);
      i++;
      continue;
    }

    if (/^---+\s*$/.test(line)) { out.push('<hr>'); i++; continue; }

    if (line.startsWith('>')) {
      const buf = [];
      while (i < lines.length && lines[i].startsWith('>')) buf.push(lines[i++].replace(/^>\s?/, ''));
      out.push(`<blockquote>${markdown(buf.join('\n'))}</blockquote>`);
      continue;
    }

    if (line.includes('|') && isTableRule(lines[i + 1])) {
      const head = cells(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) rows.push(cells(lines[i++]));
      out.push('<div class="table-wrap"><table><thead><tr>' +
        head.map(c => `<th scope="col">${inline(c)}</th>`).join('') + '</tr></thead><tbody>' +
        rows.map(r => `<tr>${head.map((_, n) => `<td>${inline(r[n] ?? '')}</td>`).join('')}</tr>`).join('') +
        '</tbody></table></div>');
      continue;
    }

    const li = /^\s*([-*+]|\d+\.)\s+/.exec(line);
    if (li) {
      const tag = /\d/.test(li[1]) ? 'ol' : 'ul';
      const items = [];
      while (i < lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[i])) {
        items.push(`<li>${inline(lines[i++].replace(/^\s*([-*+]|\d+\.)\s+/, ''))}</li>`);
      }
      out.push(`<${tag}>${items.join('')}</${tag}>`);
      continue;
    }

    const buf = [];
    do buf.push(lines[i++]); while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i]));
    out.push(`<p>${inline(buf.join('\n'))}</p>`);
  }
  return out.join('\n');
}
