import Image from "next/image";
import { useId, type ReactNode } from "react";
import { CutOutline, HeroFace, LaneMark, laneCutStyle } from "@/components/hero-frame";
import { Icon } from "@/components/icon";
import { TEAM_SIZE } from "@/lib/draft";
import type { Side } from "@/lib/draft-reader/geometry";
import type { Position } from "@/lib/engine/types";
import { POSITION_NAMES } from "@/lib/party";

/** A rail slot's portrait is 16:9; its Lane Cut is sized as for a 54px tall frame, the slot's height on a wide screen. */
const SLOT_CUT = laneCutStyle(54);
/** Five across at every width, like Dota's top bar. On a phone the open hero's line is the row under them. */
const SLOT_GRID = "grid grid-cols-5 gap-x-1.5 gap-y-2.5 sm:gap-x-2.5 sm:gap-y-4";
const SIDE_TEXT = { radiant: "text-radiant", dire: "text-dire" } as const;
const SIDE_BAR = { radiant: "bg-radiant", dire: "bg-dire" } as const;

interface RailProps {
  title: string;
  /** "2/5" for a team, the number of bans for Bans. */
  count: string;
  /** The team's side, which colours its mark and the bars under its heroes. None for Bans. */
  side?: Side;
  /** The player chose their side, so screen readers hear it with the title. */
  isSideKnown?: boolean;
  /** Set on the heading, for a section labelled by it. */
  headingId?: string;
  /** Shown at the right end of the head: the side switch, or a hint. */
  aside?: ReactNode;
  /** The hero search box; left out when the player can't change the draft or the team is full. */
  input?: ReactNode;
  /** The slots, as list items. */
  children: ReactNode;
  className?: string;
}

/** One rail of the Lane Board: My Team or Enemy, with its search box and five equal slots, like Dota's top bar. */
export function Rail({
  title,
  count,
  side,
  isSideKnown = false,
  headingId,
  aside,
  input,
  children,
  className = "",
}: RailProps) {
  // One row, in reading and Tab order: the mark and title, the side switch or hint, then the search box, which takes
  // the rest of the row. On a phone the box takes its own row. With no box, the switch or hint goes to the far end.
  const head = (
    <div className="flex min-h-9 min-w-0 flex-wrap items-center gap-x-4 gap-y-3 max-sm:gap-y-2">
      <div className="flex items-center gap-2.5">
        <LaneMark className={side ? SIDE_TEXT[side] : "text-muted"} />
        <h2 id={headingId} className="text-base font-semibold whitespace-nowrap text-fg">
          {title} <span className="num ml-1 font-normal text-muted">{count}</span>
          {side && isSideKnown && <span className="sr-only"> {side === "radiant" ? "Radiant" : "Dire"}</span>}
        </h2>
      </div>
      {aside && <span className={`flex items-center ${input ? "max-sm:ml-auto" : "ml-auto"}`}>{aside}</span>}
      {input && (
        <div className="relative min-w-0 flex-1 basis-44 max-sm:basis-full">
          {input}
          <span aria-hidden className="kbd pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 max-md:hidden">
            Enter
          </span>
        </div>
      )}
    </div>
  );
  return (
    <section
      aria-label={headingId ? undefined : title}
      aria-labelledby={headingId}
      className={`grid min-w-0 content-start gap-4 p-5 max-sm:gap-2.5 max-sm:px-4 max-sm:py-3.5 ${className}`}
    >
      {head}
      <ul className={SLOT_GRID}>{children}</ul>
    </section>
  );
}

/** A hero's 16:9 portrait in a rail's Lane Cut frame, or a slate tile with the name when the art is missing. */
function SlotArt({ name, portrait }: { name: string; portrait?: string }) {
  return (
    <span className="lane-cut aspect-[5/4] w-full sm:aspect-video" style={SLOT_CUT}>
      {portrait ? (
        <Image src={portrait} alt="" width={128} height={72} className="size-full object-cover" />
      ) : (
        <span className="micro flex size-full items-center justify-center p-1 text-center text-muted">{name}</span>
      )}
    </span>
  );
}

interface RailSlotProps {
  name: string;
  portrait?: string;
  side: Side;
  /** The hero's position, set or guessed: the number on its portrait on a phone. */
  position?: Position;
  isGuess?: boolean;
  /** Who entered the hero, in a party draft. */
  by?: string;
  /** Left out when the player can't change the draft. */
  onRemove?: () => void;
  /** On a phone: this hero's line (name, position, Remove) is open under the row. One is open at a time. */
  isOpen?: boolean;
  onToggle?: (open: boolean) => void;
  /** The hero's position picker, under the name. */
  children?: ReactNode;
}

/**
 * One picked hero on a team rail: the portrait, a bar in the team's colour, the full name and its position. On a
 * phone the five portraits share one row with the position as a number on each, and a tap opens the hero's line
 * under the row. A closed line is still read out and reached by keyboard, and opens when the keyboard lands in it.
 */
export function RailSlot({ name, portrait, side, position, isGuess = false, by, onRemove, isOpen = false, onToggle, children }: RailSlotProps) {
  const lineId = useId();
  const role = position ? `, ${POSITION_NAMES[position]}${isGuess ? ", guessed" : ""}` : "";
  return (
    <li className="group min-w-0 max-sm:contents sm:flex sm:flex-col sm:items-stretch sm:gap-2" title={name}>
      <span className="relative block min-w-0 self-start max-sm:w-full">
        <SlotArt name={name} portrait={portrait} />
        {onRemove && (
          <button
            onClick={onRemove}
            aria-label={`Remove ${name}`}
            className="absolute top-1 right-1 z-4 flex size-5 items-center justify-center rounded-md bg-bg/80 text-muted opacity-0 group-hover:opacity-100 hover:text-fg focus-visible:opacity-100 max-sm:hidden pointer-coarse:opacity-100 [&_svg]:size-3"
          >
            <Icon name="x" />
          </button>
        )}
        {position && (
          <span
            aria-hidden
            className={`num absolute bottom-2.5 left-1 z-2 flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-md text-xs leading-none font-semibold sm:hidden ${isGuess ? "border border-dashed border-line-control bg-bg/80 text-fg" : "bg-fg text-bg"}`}
          >
            {position}
          </span>
        )}
        <span aria-hidden className={`mt-1 block h-0.5 rounded-xs sm:hidden ${SIDE_BAR[side]}`} />
        <button
          type="button"
          aria-label={`${name}${role}`}
          aria-expanded={isOpen}
          aria-controls={lineId}
          onClick={() => onToggle?.(!isOpen)}
          className={`absolute inset-x-0 top-0 bottom-1.5 z-3 rounded-md sm:hidden ${isOpen ? "outline-2 outline-offset-2 outline-fg" : ""}`}
        />
      </span>
      <span aria-hidden className={`h-0.5 rounded-xs max-sm:hidden ${SIDE_BAR[side]}`} />
      <span
        id={lineId}
        onFocus={() => !isOpen && onToggle?.(true)}
        className={`sm:contents ${isOpen ? "max-sm:col-span-full max-sm:row-start-2 max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:items-center max-sm:gap-x-3 max-sm:gap-y-2 max-sm:rounded-lg max-sm:bg-raised max-sm:p-2.5 max-sm:ring-1 max-sm:ring-line max-sm:ring-inset" : "max-sm:sr-only"}`}
      >
        <span className="micro flex items-center gap-2 font-semibold text-fg max-sm:text-sm sm:grow sm:items-start">
          <span aria-hidden className={`h-3.5 w-0.5 rounded-xs sm:hidden ${SIDE_BAR[side]}`} />
          {name}
        </span>
        <span className="max-sm:col-span-full max-sm:row-start-2 max-sm:[&_.lane-digit]:h-9 max-sm:[&_.lane-digit]:text-sm sm:contents">{children}</span>
        {by && <span className="micro text-muted max-sm:col-span-full">Entered by {by}</span>}
        {onRemove && (
          <button type="button" onClick={onRemove} aria-label={`Remove ${name}`} className="btn btn-secondary btn-sm max-sm:col-start-2 max-sm:row-start-1 sm:hidden">
            <Icon name="x" />
            Remove
          </button>
        )}
      </span>
    </li>
  );
}

/** The open slots after a team's picks, so every team shows five: a Lane Cut outline each. */
export function EmptySlots({ filled }: { filled: number }) {
  return Array.from({ length: Math.max(0, TEAM_SIZE - filled) }, (_, i) => (
    <li key={`empty-${i}`} aria-hidden className="flex min-w-0 flex-col">
      {/* On a phone an open seat is a dashed frame in the same row, so the board keeps one height all draft. */}
      <span className="aspect-[5/4] rounded-md border border-dashed border-line-control sm:hidden" />
      <span className="relative block aspect-video w-full max-sm:hidden">
        <CutOutline width={96} height={54} />
      </span>
    </li>
  ));
}

/**
 * Bans as one line under the two teams: the title and count, the box, then every ban as a small greyed face with the
 * ban stroke. The line stays one row tall however many bans a game has, so the bans never push the picks down.
 */
export function BanLine({
  count,
  headingId,
  input,
  children,
}: {
  count: number;
  headingId: string;
  /** The ban search box; left out when the player can't change the draft. */
  input?: ReactNode;
  /** The bans, as BanFace list items. */
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={headingId}
      data-tour="draft-bans"
      className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-3 border-t border-line px-5 py-3 max-sm:gap-y-2.5 max-sm:px-4 lg:col-span-2"
    >
      <div className="flex items-center gap-2.5">
        <LaneMark className="text-muted" />
        <h2 id={headingId} className="text-base font-semibold whitespace-nowrap text-fg">
          Bans <span className="num ml-1 font-normal text-muted">{count}</span>
        </h2>
      </div>
      {input && (
        <div className="relative w-full sm:w-60">
          {input}
          <span aria-hidden className="kbd pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 max-md:hidden">
            Enter
          </span>
        </div>
      )}
      <ul className="flex min-w-0 flex-1 basis-64 flex-wrap items-center gap-1">{children}</ul>
    </section>
  );
}

/** A banned hero on the Bans line: a small greyed face with the ban stroke. A click takes the ban back. */
export function BanFace({ name, portrait, onUnban }: { name: string; portrait?: string; onUnban?: () => void }) {
  const face = (
    <span className="relative flex">
      {portrait ? (
        <HeroFace portrait={portrait} name={name} size={26} isDim isDecorative />
      ) : (
        <span className="micro flex h-[1.625rem] items-center rounded-md bg-raised px-1.5 text-muted">{name}</span>
      )}
      {portrait && (
        <svg viewBox="0 0 26 26" className="pointer-events-none absolute inset-0 z-2 size-full text-ban" aria-hidden>
          <path d="M4 22 22 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )}
    </span>
  );
  return (
    <li className="flex" title={name}>
      {onUnban ? (
        <button onClick={onUnban} aria-label={`Unban ${name}`} className="flex rounded-md">
          {face}
        </button>
      ) : (
        <span className="flex">
          <span className="sr-only">{name}</span>
          {face}
        </span>
      )}
    </li>
  );
}
