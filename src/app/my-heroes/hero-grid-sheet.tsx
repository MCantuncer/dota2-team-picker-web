"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { HeroPortrait } from "@/components/hero-frame";
import { Icon } from "@/components/icon";
import { HeroSearch } from "@/lib/hero-search";
import type { Hero } from "@/lib/heroes";

/** The four attributes, in the order Dota's own hero grid shows them. A phone's switch uses the short name. */
const ATTRS = [
  { key: "str", name: "Strength", short: "Str" },
  { key: "agi", name: "Agility", short: "Agi" },
  { key: "int", name: "Intelligence", short: "Int" },
  { key: "all", name: "Universal", short: "Uni" },
];

/**
 * The Hero Grid Sheet: every hero, opened over My Heroes to add to or remove from one role's list, so the page
 * itself stays about the pool. The four attributes stand side by side like the game's own hero grid; on a phone the
 * sheet fills the screen and a switch shows one attribute at a time. Typing lists the matches as one row and Enter
 * adds the first. It opens near the top of the window, so a search shortens it from the bottom and the search box
 * stays put. A modal dialog: Esc, Done, the close button or a click outside closes it. See docs/design-system.md.
 */
export function HeroGridSheet({
  roleName,
  heroes,
  chosen,
  order,
  error,
  onToggle,
  onClose,
}: {
  roleName: string;
  heroes: Hero[];
  /** The role's heroes, by id. */
  chosen: number[];
  /** The same heroes in the order the page lists them, for the number on a chosen portrait. */
  order: number[];
  /** Why the last change was not saved, if it was not. */
  error: string | null;
  onToggle: (id: number) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const box = useRef<HTMLInputElement>(null);
  const done = useRef<HTMLButtonElement>(null);
  const search = useMemo(() => new HeroSearch(heroes), [heroes]);
  const [query, setQuery] = useState("");
  const [attr, setAttr] = useState(ATTRS[0]!.key);

  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal?.();
    // A mouse and keyboard start in the search box. A touch screen would open its keyboard over the grid, so it
    // starts on Done instead.
    if (window.matchMedia?.("(pointer: coarse)").matches) done.current?.focus();
    else box.current?.focus();
  }, []);

  const matches = query.trim() ? search.find(query, new Set(), 200) : null;
  const groups = ATTRS.map((a) => {
    const list = heroes.filter((h) => h.primaryAttr === a.key);
    return { ...a, list, inPool: list.filter((h) => chosen.includes(h.id)).length };
  });
  const tile = (h: Hero) => {
    const on = chosen.includes(h.id);
    return (
      <li key={h.id}>
        <button
          type="button"
          onClick={() => onToggle(h.id)}
          aria-pressed={on}
          title={h.name}
          aria-label={h.name}
          className={`relative block w-full ${on ? "" : "opacity-55 hover:opacity-100 focus-visible:opacity-100"}`}
        >
          <HeroPortrait portrait={h.image} size={43} className={on ? "[--cut-edge:var(--accent)]!" : ""} />
          {on && (
            <span className="num absolute top-0.5 left-0.5 rounded-md bg-accent px-1 text-xs font-semibold leading-4 text-on-accent">
              {order.indexOf(h.id) + 1}
            </span>
          )}
        </button>
      </li>
    );
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="hero-grid-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      className="mx-auto mt-[6dvh] mb-auto w-[min(82.5rem,calc(100vw-3rem))] max-w-none overflow-hidden rounded-xl border border-line-strong bg-surface p-0 text-fg backdrop:bg-black/70 max-sm:m-0 max-sm:h-dvh max-sm:max-h-none max-sm:w-screen max-sm:rounded-none max-sm:border-0 max-sm:bg-bg"
    >
      <div className="flex max-h-[88dvh] flex-col gap-4 p-4 pb-0 max-sm:h-dvh max-sm:max-h-none sm:gap-5 sm:p-6 sm:pb-0">
        <header className="flex items-center gap-4">
          <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <h2 id="hero-grid-title" className="section-title">
              Add {roleName} Heroes
            </h2>
            <p className="text-sm text-muted">
              <span className="num font-semibold text-accent">{chosen.length}</span> in your pool
            </p>
          </div>
          <button type="button" aria-label="Close" title="Close" className="btn btn-sm btn-icon" onClick={() => dialog.current?.close()}>
            <Icon name="x" />
          </button>
        </header>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            ref={box}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matches?.[0]) {
                e.preventDefault();
                if (!chosen.includes(matches[0].id)) onToggle(matches[0].id);
                setQuery("");
              } else if (e.key === "Escape" && query) {
                // The first Esc clears the search; the next one closes the sheet.
                e.preventDefault();
                setQuery("");
              }
            }}
            placeholder="Search, e.g. am, wk, cm"
            aria-label="Search heroes"
            className="field w-full sm:max-w-xs"
          />
          <span className="text-sm text-muted max-sm:hidden">
            {matches?.[0] && chosen.includes(matches[0].id) ? (
              `${matches[0].name} is in your pool`
            ) : matches?.[0] ? (
              <>
                <kbd className="kbd">Enter</kbd> adds {matches[0].name}
              </>
            ) : matches ? (
              "No hero by that name"
            ) : (
              "Click a hero to add or remove it"
            )}
          </span>
          {/* A phone shows one attribute at a time; a search looks in all four, so the switch steps aside for it. */}
          {!matches && (
            <div role="group" aria-label="Attribute" className="lane-seg flex sm:hidden">
              {groups.map((g) => (
                <button
                  key={g.key}
                  type="button"
                  aria-pressed={attr === g.key}
                  aria-label={`${g.name}, ${g.inPool} in your pool`}
                  onClick={() => setAttr(g.key)}
                  className="flex-1 px-1"
                >
                  {g.short}
                  <span className={`num ml-2 text-sm ${g.inPool ? "text-accent" : "text-muted"}`}>{g.inPool}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {matches ? (
          // A search looks in all four attributes and lists what it finds as one row, the best match first.
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {matches.length === 0 ? (
              <p className="text-sm text-muted sm:hidden">No hero by that name</p>
            ) : (
              <ul aria-label="Matching heroes" className="grid grid-cols-4 gap-1.5 sm:grid-cols-[repeat(auto-fill,4.5rem)]">
                {matches.map(tile)}
              </ul>
            )}
          </div>
        ) : (
          <div className="grid min-h-0 flex-1 content-start gap-x-7 gap-y-5 overflow-y-auto overscroll-contain sm:grid-cols-2 lg:grid-cols-4">
            {groups.map((g) => (
              <section key={g.key} aria-labelledby={`hero-grid-${g.key}`} className={`flex-col gap-2 sm:flex ${attr === g.key ? "flex" : "hidden"}`}>
                <h3 id={`hero-grid-${g.key}`} className="label-caps max-sm:sr-only">
                  {g.name}
                </h3>
                <ul className="grid grid-cols-4 gap-1.5 sm:grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))] lg:grid-cols-4">{g.list.map(tile)}</ul>
              </section>
            ))}
          </div>
        )}

        <footer className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2 border-t border-line py-3 sm:py-4">
          {error && (
            <p role="alert" className="mr-auto text-sm text-dire">
              {error}
            </p>
          )}
          <button ref={done} type="button" className="btn btn-primary max-sm:w-full sm:min-w-28" onClick={() => dialog.current?.close()}>
            Done
          </button>
        </footer>
      </div>
    </dialog>
  );
}
