// Light is the default; dark is opt-in from the app sidebar. Public pages
// (landing, login, signup) always show the light brand colours.
export const THEME_KEY = "verity-theme";
export const PUBLIC_PATHS = ["/", "/login", "/signup"];

export const isPublicPath = (path: string) => PUBLIC_PATHS.includes(path.replace(/\/+$/, "") || "/");

export function savedDark(): boolean {
  try {
    return window.localStorage.getItem(THEME_KEY) === "dark";
  } catch {
    return false;
  }
}

/** Runs in <head> before paint so dark mode never flashes light (and vice versa). */
export const themeScript = `try{var p=location.pathname.replace(/\\/+$/,"")||"/";if(${JSON.stringify(
  PUBLIC_PATHS
)}.indexOf(p)<0&&localStorage.getItem("${THEME_KEY}")==="dark")document.documentElement.classList.add("dark")}catch(e){}`;
