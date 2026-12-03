import { fetchJSON } from './util.js';

/** Applies theme settings from site.json and wires the light/dark toggle. */
export async function applyTheme(site) {
  const theme = site.theme || {};
  const root = document.documentElement;

  if (theme.preset) root.setAttribute('data-preset', theme.preset);

  const cssVars = (colors = {}) => Object.entries(colors)
    .filter(([k, v]) => /^[\w-]+$/.test(k) && /^[^;{}<>]+$/.test(String(v)))
    .map(([k, v]) => `--${k}:${v};`).join('');

  const fonts = theme.fonts || {};
  const fontVars = [
    fonts.body && `--font-body:${fonts.body};`,
    fonts.heading && `--font-heading:${fonts.heading};`
  ].filter(Boolean).join('');

  const style = document.createElement('style');
  style.id = 'custom-theme';
  style.textContent = `:root{${cssVars(theme.colors)}${fontVars}}` +
    (theme.darkColors ? `[data-theme="dark"]{${cssVars(theme.darkColors)}}` : '');
  document.head.append(style);

  for (const family of fonts.google || []) {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, '+')}:wght@400;600;700&display=swap`;
    document.head.append(l);
  }

  // A saved user choice wins; otherwise follow theme.mode (light | dark | auto).
  if (!localStorage.getItem('theme') && (theme.mode === 'light' || theme.mode === 'dark')) {
    root.setAttribute('data-theme', theme.mode);
  }
}

export function toggleTheme() {
  const root = document.documentElement;
  const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  try { localStorage.setItem('theme', next); } catch (e) {}
  return next;
}

export const currentTheme = () => document.documentElement.getAttribute('data-theme') || 'light';
