"use client";

import Link from "next/link";
import { PARTY_SIZE } from "@/lib/party";

// From lg only: below it the header's nav, New Draft and account already fill the row (a tablet scrolled sideways by
// 66 px), and Draft shows the party itself. The words join at xl, where they fit on one line.
const chip =
  "hidden items-center gap-2 whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm text-muted ring-1 ring-inset ring-line-strong hover:text-fg lg:flex";

/** The party shortcut in the header while you're in one: its size, opening the party on Draft. */
export function PartyChip({ size }: { size: number | null }) {
  if (size === null) return null;
  return (
    <Link href="/draft" className={chip}>
      <span aria-hidden className="live-dot text-radiant" />
      <span className="max-xl:sr-only">In Party</span>{" "}
      <span className="num text-fg">
        {size}/{PARTY_SIZE}
      </span>
    </Link>
  );
}
