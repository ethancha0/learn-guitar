/**
 * Theme state. Applied as a class on <html>, so every token in
 * `app/globals.css` swaps at once.
 */
export type Theme = "light" | "dark";

export const THEME_KEY = "learn-bass.theme";

export function systemTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function readTheme(): Theme {
  try {
    const stored = window.localStorage.getItem(THEME_KEY);
    if (stored === "light" || stored === "dark") return stored;
    // Names used before the redesign; still in some browsers' storage.
    if (stored === "paper") return "light";
    if (stored === "lamp") return "dark";
  } catch {
    // Private browsing: fall through to the system preference.
  }
  return systemTheme();
}

export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

export function storeTheme(theme: Theme) {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Nothing to do — the choice just won't survive the session.
  }
}

/**
 * Runs before first paint from `app/layout.tsx` to avoid a flash of the wrong
 * theme. Inlined as a string, so it can't import from this module.
 */
export const THEME_INIT_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="lamp")t="dark";if(t==="paper")t="light";if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}if(t==="dark"){document.documentElement.classList.add("dark")}}catch(e){}`;
