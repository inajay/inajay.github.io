/**
 * Position of today's quote in a list of `count`. The day changes at 4:00 am India time (UTC+5:30, no daylight saving).
 * render.mjs copies this function into the home page, so it must not use anything outside itself.
 */
export function quoteIndex(now, count) {
  const hour = 3600000;
  const day = Math.floor((now + 5.5 * hour - 4 * hour) / (24 * hour));
  return ((day % count) + count) % count;
}
