/**
 * Puts a checked list into a link: https://…/#list=AAA-1234,AAB-5678
 * Browsers never send the part after # to a server, so the list stays private
 * to the people who have the link.
 */
const PREFIX = '#list=';
const MAX_NUMBERS = 100; // longer links get cut off by some email and chat apps
const MAX_LENGTH = 4000;

/** Null when the list is too long to share as a link. */
export function makeShareLink(results, page = window.location.href) {
  if (results.length > MAX_NUMBERS) return null;
  const list = results.map((r) => encodeURIComponent(r.raw)).join(',');
  if (list.length > MAX_LENGTH) return null;
  return page.split('#')[0] + PREFIX + list;
}

/** The list in the page's address, one number per line, or null. */
export function readShareLink(hash = window.location.hash) {
  if (!hash.startsWith(PREFIX)) return null;
  try {
    const list = hash.slice(PREFIX.length).split(',').map(decodeURIComponent).join('\n');
    return list.trim() ? list : null;
  } catch {
    return null; // the link was damaged
  }
}

export function clearShareLink() {
  if (window.location.hash) {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }
}
