/**
 * jsdom has no matchMedia. This stub lets each test declare which media
 * queries match (e.g. reduced motion, fine pointer). Default: none match.
 */
let matching = new Set<string>();

export function setMediaQueries(queries: string[]): void {
  matching = new Set(queries);
}

export function installMatchMedia(): void {
  window.matchMedia = (query: string) =>
    ({
      matches: matching.has(query),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}
