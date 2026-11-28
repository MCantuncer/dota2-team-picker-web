"use client";

import { useSyncExternalStore } from "react";

/**
 * The search part of the address ("?view=map") as live state, for a page whose views are named in it. A change made
 * here does not load the page, and the browser tells nobody about it, so the readers are told by hand.
 */
const listeners = new Set<() => void>();
const watch = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
};

/** The address's search part, kept up to date. It is empty before the page is live in the browser. */
export function useAddressSearch(): string {
  return useSyncExternalStore(watch, () => window.location.search, () => "");
}

/**
 * Puts a new search part in the address, in place or as a new history entry, and tells every reader. `state` is
 * kept with the entry (`window.history.state`).
 */
export function writeAddressSearch(search: string, how: "pushState" | "replaceState" = "replaceState", state: unknown = null) {
  const { pathname, hash } = window.location;
  window.history[how](state, "", pathname + search + hash);
  for (const listener of listeners) listener();
}
