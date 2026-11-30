"use client";

import type { ReactNode } from "react";
import { roleTile } from "@/components/role-tile";
import { useAddressSearch, writeAddressSearch } from "@/lib/address-search";
import type { Finding } from "@/lib/finding";

/** One part of a page's evidence: its tile and the panel the tile opens. */
export interface FindingPart {
  /** Its name in the address (`/proof?view=time`). */
  view: string;
  /** What the panel is: "Over Time". */
  label: string;
  /** The panel's finding as a figure. Without one the tile shows its label alone. */
  finding: Finding | null;
  /** What the figure is about, as pictures beside it (the item, the enemy). Left out on a phone. */
  picture?: ReactNode;
  panel: ReactNode;
}

/** The part the address names; the first one when it names none of them. */
export function partFromSearch<P extends { view: string }>(parts: P[], search: string, param = "view"): P | undefined {
  const view = new URLSearchParams(search).get(param);
  return parts.find((p) => p.view === view) ?? parts[0];
}

/** The address for a part. The first part is the page itself, so it is not named; other parameters are kept. */
export function searchForPart(parts: { view: string }[], search: string, view: string, param = "view"): string {
  const params = new URLSearchParams(search);
  if (view === parts[0]?.view) params.delete(param);
  else params.set(param, view);
  const next = params.toString();
  return next ? `?${next}` : "";
}

/** The part the address names, kept up to date as a tile is chosen. */
export function useChosenPart<P extends { view: string }>(parts: P[], param = "view"): P | undefined {
  return partFromSearch(parts, useAddressSearch(), param);
}

/** One row from the width where every tile has room for its lines; below it two columns, an odd last tile across both. */
const ROW: Record<number, string> = {
  3: "grid-cols-2 md:grid-cols-3 max-md:[&>:last-child]:col-span-2",
  4: "grid-cols-2 md:grid-cols-4",
  5: "grid-cols-2 lg:grid-cols-5 max-lg:[&>:last-child]:col-span-2",
};

/**
 * The row of Finding Tiles: each part says its finding as one big number, and the chosen one takes the Lane Cut.
 * `columns` replaces the row's own columns where the tiles sit in a narrower place than the page.
 */
export function FindingTileRow({ parts, chosen, param = "view", columns }: { parts: FindingPart[]; chosen: FindingPart; param?: string; columns?: string }) {
  return (
    <div role="group" aria-label="Findings" className={`grid auto-rows-fr gap-2 sm:gap-3 ${columns ?? ROW[parts.length] ?? "grid-cols-2"}`}>
      {parts.map((p) => {
        const on = p === chosen;
        return (
          <button
            key={p.view}
            type="button"
            aria-pressed={on}
            // A view is a tab, so the browser's Back does not walk through every one tried.
            onClick={() => writeAddressSearch(searchForPart(parts, window.location.search, p.view, param))}
            className={`${roleTile(on, "start")} content-start gap-1.5 p-3 sm:gap-2 sm:px-4 sm:py-3.5`}
          >
            <span className="text-sm font-semibold">{p.label}</span>
            {p.finding && (
              <>
                {/* The spaces are for the tile's spoken name: its lines are read as one sentence. */}{" "}
                <span className="flex items-center justify-between gap-2 justify-self-stretch">
                  <span className={`text-lg leading-none font-semibold tabular-nums sm:text-xl sm:leading-none ${on ? "" : "text-fg"}`}>
                    {p.finding.number}
                  </span>
                  {p.picture && (
                    <span aria-hidden className="flex shrink-0 gap-1 max-sm:hidden">
                      {p.picture}
                    </span>
                  )}
                </span>{" "}
                <span className={`text-xs text-pretty sm:text-sm ${on ? "text-fg" : "text-muted"}`}>{p.finding.unit}</span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}

/**
 * The Finding Tiles: a page's panels as one row of tiles under its verdict, each saying its finding as one big
 * number, with the chosen tile's panel under the row. The page reads as the answer, the numbers that back it, then
 * the one the reader wants to check, and no panel is a long way down. See docs/design-system.md, Finding Tiles.
 */
export function FindingTiles({ parts }: { parts: FindingPart[] }) {
  const chosen = useChosenPart(parts);
  if (!chosen) return null;
  return (
    <>
      <FindingTileRow parts={parts} chosen={chosen} />
      {chosen.panel}
    </>
  );
}
