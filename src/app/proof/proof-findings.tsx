"use client";

import type { ReactNode } from "react";
import { roleTile } from "@/components/role-tile";
import { useAddressSearch, writeAddressSearch } from "@/lib/address-search";
import type { Finding } from "@/lib/proof";

/** One part of the proof: its tile and the panel the tile opens. */
export interface ProofPart {
  /** Its name in the address (`/proof?view=time`). */
  view: string;
  /** What the panel is: "Over Time". */
  label: string;
  /** The panel's finding as a figure. Without one the tile shows its label alone. */
  finding: Finding | null;
  panel: ReactNode;
}

/** The part the address names; the first one when it names none of them. */
export function partFromSearch<P extends { view: string }>(parts: P[], search: string): P | undefined {
  const view = new URLSearchParams(search).get("view");
  return parts.find((p) => p.view === view) ?? parts[0];
}

/** The address for a part. The first part is the page itself, so it is not named; other parameters are kept. */
export function searchForPart(parts: { view: string }[], search: string, view: string): string {
  const params = new URLSearchParams(search);
  if (view === parts[0]?.view) params.delete("view");
  else params.set("view", view);
  const next = params.toString();
  return next ? `?${next}` : "";
}

/** One row from the width where every tile has room for its lines; below it two columns, an odd last tile across both. */
const ROW: Record<number, string> = {
  3: "md:grid-cols-3 max-md:[&>:last-child]:col-span-2",
  4: "md:grid-cols-4",
  5: "lg:grid-cols-5 max-lg:[&>:last-child]:col-span-2",
};

/**
 * The Finding Tiles: the proof's panels as one row of tiles under the verdict, each saying its finding as one big
 * number, with the chosen tile's panel under the row. The page reads as the answer, the numbers that back it, then
 * the one the reader wants to check, and no panel is a long way down. See docs/design-system.md, Finding Tiles.
 */
export function ProofFindings({ parts }: { parts: ProofPart[] }) {
  const search = useAddressSearch();
  const chosen = partFromSearch(parts, search);
  if (!chosen) return null;
  return (
    <>
      <div role="group" aria-label="Findings" className={`grid auto-rows-fr grid-cols-2 gap-2 sm:gap-3 ${ROW[parts.length] ?? ""}`}>
        {parts.map((p) => {
          const on = p === chosen;
          return (
            <button
              key={p.view}
              type="button"
              aria-pressed={on}
              // A view is a tab, so the browser's Back does not walk through every one tried.
              onClick={() => writeAddressSearch(searchForPart(parts, window.location.search, p.view))}
              className={`${roleTile(on, "start")} content-start gap-1.5 p-3 sm:gap-2 sm:px-4 sm:py-3.5`}
            >
              <span className="text-sm font-semibold">{p.label}</span>
              {p.finding && (
                <>
                  {/* The spaces are for the tile's spoken name: its lines are read as one sentence. */}{" "}
                  <span className={`text-lg leading-none font-semibold tabular-nums sm:text-xl sm:leading-none ${on ? "" : "text-fg"}`}>
                    {p.finding.number}
                  </span>{" "}
                  <span className={`text-xs text-pretty sm:text-sm ${on ? "text-fg" : "text-muted"}`}>{p.finding.unit}</span>
                </>
              )}
            </button>
          );
        })}
      </div>
      {chosen.panel}
    </>
  );
}
