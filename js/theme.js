/**
 * theme.js — Two-state dark/light theme toggle synced with <meta name="color-scheme">.
 *
 * Follows the system preference by default. When a user overrides the theme,
 * we only save to `localStorage` if the chosen theme differs from the current
 * OS setting; switching back to match the OS clears the saved override so the
 * site resumes following automatic day/night system changes.
 */

const STORAGE_KEY = "color-scheme";

function getSystemScheme() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getStoredScheme() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

function applySchemeMeta(meta, scheme) {
  meta.content = scheme ?? "light dark";
}

function persistScheme(meta, targetScheme) {
  const systemScheme = getSystemScheme();
  // Remove override when user switches back to match the OS preference.
  const nextStored = targetScheme === systemScheme ? null : targetScheme;

  try {
    if (nextStored) {
      localStorage.setItem(STORAGE_KEY, nextStored);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Even if storage is unavailable, still apply the choice for this visit.
  }

  applySchemeMeta(meta, targetScheme === systemScheme ? null : targetScheme);
}

export function initTheme() {
  const toggleBtn = document.getElementById("theme-toggle");
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (!toggleBtn || !meta) return;

  toggleBtn.addEventListener("click", () => {
    const currentRendered = getStoredScheme() ?? getSystemScheme();
    const targetScheme = currentRendered === "dark" ? "light" : "dark";
    persistScheme(meta, targetScheme);
  });

  // Keep multiple open tabs in sync when the theme changes in another tab.
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    const synced =
      event.newValue === "light" || event.newValue === "dark" ? event.newValue : null;
    applySchemeMeta(meta, synced);
  });
}
