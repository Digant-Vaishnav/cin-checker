/**
 * Light and dark mode.
 *
 * The theme is one attribute on <html>: data-theme="light" or "dark".
 * index.html sets it before the page is drawn, so there is no white flash.
 * First visit: light. After that: the visitor's own choice.
 */
const STORAGE_KEY = 'cin-checker-theme'; // also used in index.html

export function currentTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export function saveTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage can be blocked. The theme still works until the page is closed.
  }
}
