declare const __VERSION__: string;
const RELOADED_KEY = 'party-reloaded';

/** After an update, open pages still run the old code. Reloads once per version, in case something caches the page. */
export function matchVersion(server: string) {
  if (server === __VERSION__ || sessionStorage.getItem(RELOADED_KEY) === server) return;
  sessionStorage.setItem(RELOADED_KEY, server);
  location.reload();
}

/** Recordings keep their names between releases, so the version keeps browsers from playing old ones. */
export const versioned = (url: string) => `${url}?v=${__VERSION__}`;
