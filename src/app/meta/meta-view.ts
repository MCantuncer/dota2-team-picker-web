"use client";

import { useMemo, useSyncExternalStore } from "react";

/** The parts of Meta. One is on screen at a time, so no part is a long way down the page. */
export const META_VIEWS = ["leaders", "movers", "map", "items", "heroes"] as const;
export type MetaView = (typeof META_VIEWS)[number];

/** What Meta shows under its filters: one view, or the card of one hero opened from it. */
export interface MetaScreen {
  view: MetaView;
  hero: number | null;
}

/** Reads the screen from the address (`?view=map&hero=82`). Anything else there opens Leaders. */
export function screenFromSearch(search: string): MetaScreen {
  const params = new URLSearchParams(search);
  const view = META_VIEWS.find((v) => v === params.get("view")) ?? "leaders";
  const hero = Number(params.get("hero"));
  return { view, hero: Number.isInteger(hero) && hero > 0 ? hero : null };
}

/** The address for a screen. Leaders is the page itself, so it is not named; other parameters are kept. */
export function searchForScreen(search: string, screen: MetaScreen): string {
  const params = new URLSearchParams(search);
  if (screen.view === "leaders") params.delete("view");
  else params.set("view", screen.view);
  if (screen.hero === null) params.delete("hero");
  else params.set("hero", String(screen.hero));
  const next = params.toString();
  return next ? `?${next}` : "";
}

/** Marks the history entry of a hero card opened from a view, so its Back button can go back to that entry. */
const OPENED_HERE = "metaHero";

const listeners = new Set<() => void>();
const watch = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
};
const openedHere = () => Boolean((window.history.state as Record<string, unknown> | null)?.[OPENED_HERE]);
const write = (screen: MetaScreen, how: "pushState" | "replaceState", mark: boolean) => {
  const { pathname, search, hash } = window.location;
  window.history[how](mark ? { [OPENED_HERE]: true } : null, "", pathname + searchForScreen(search, screen) + hash);
  for (const listener of listeners) listener();
};

/** The screen the address names. Before the page is live in the browser it is Leaders. */
export function useMetaScreen(): MetaScreen {
  const search = useSyncExternalStore(watch, () => window.location.search, () => "");
  return useMemo(() => screenFromSearch(search), [search]);
}

/** Switches the view in place: a view is a tab, so the browser's Back does not walk through every one tried. */
export function showMetaView(view: MetaView) {
  write({ view, hero: null }, "replaceState", false);
}

/** Opens a hero's card as a screen of its own. The first one from a view is a new history entry, so Back closes it. */
export function openMetaHero(hero: number) {
  const now = screenFromSearch(window.location.search);
  if (now.hero === null) write({ view: now.view, hero }, "pushState", true);
  else write({ view: now.view, hero }, "replaceState", openedHere());
}

/** Back to the view the card was opened from. A card opened by a link has no entry to go back to, so it is closed in place. */
export function closeMetaHero() {
  if (openedHere()) window.history.back();
  else write({ view: screenFromSearch(window.location.search).view, hero: null }, "replaceState", false);
}
