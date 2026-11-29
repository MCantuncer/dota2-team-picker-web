import type { ReactNode } from "react";

/** What a flag says about its hero or line. The mark's shape tells the kind, so it reads without its color. */
export type FlagKind = "best" | "up" | "down" | "steady" | "note";
/** The flag's color: copper, Radiant green, Dire red, the amber of a warning, or none. */
export type FlagTone = "accent" | "good" | "bad" | "warn" | "plain";

/** Each mark on a 12 by 12 grid: a star for a best, a triangle for a move, a bar for steady, a diamond for a note. */
const MARKS: Record<FlagKind, ReactNode> = {
  best: <path d="M6 .8 7.6 4.4l3.9.4-2.9 2.6.8 3.8L6 9.2l-3.4 2 .8-3.8L.5 4.8l3.9-.4z" />,
  up: <path d="M6 1.5 11 10H1z" />,
  down: <path d="M6 10.5 1 2h10z" />,
  steady: <rect x="1.5" y="5" width="9" height="2" rx="1" />,
  note: <path d="m6 1 5 5-5 5-5-5z" />,
};

const KIND_TONE: Record<FlagKind, FlagTone> = { best: "accent", up: "good", down: "bad", steady: "plain", note: "accent" };

/** The mark's color, and the word's: a plain flag keeps the word in the text color so it stays easy to read. */
const TONES: Record<FlagTone, { mark: string; word: string }> = {
  accent: { mark: "text-accent", word: "text-accent" },
  good: { mark: "text-radiant", word: "text-radiant" },
  bad: { mark: "text-dire", word: "text-dire" },
  warn: { mark: "text-warn", word: "text-warn" },
  plain: { mark: "text-muted", word: "text-fg" },
};

interface FlagProps {
  kind: FlagKind;
  /** Only where the color differs from the kind's own: a best that is about winning is green ("Highest Win Rate"). */
  tone?: FlagTone;
  /**
   * A flag that has a symbol of its own shows it in place of the kind's mark: the warning sign of a risk, the lane
   * mark of the Team Plan, a team's faces. It takes the mark's color, and an icon takes the mark's size.
   */
  icon?: ReactNode;
  /** A longer note for the tooltip. */
  title?: string;
  /** Size and placement. A flag takes the text size of its line unless one is set here. */
  className?: string;
  children: ReactNode;
}

/** A flag's mark by itself, for a legend that explains it. It takes the text color and size of its line. */
export function FlagMark({ kind, className = "" }: { kind: FlagKind; className?: string }) {
  return (
    <svg viewBox="0 0 12 12" fill="currentColor" aria-hidden className={`size-[0.8em] shrink-0 ${className}`}>
      {MARKS[kind]}
    </svg>
  );
}

/**
 * A flag on a hero, a pick or a line ("Top Carry", "Rising", "Your Best", "New"): a small mark and the word, both in
 * the flag's color, set as text. It has no fill, outline or box (Marked Word, Can 2026-11-29: no pill or tag shapes).
 * It is not a control: a flag that can be pressed is a small button instead. It never sits on hero art, where bare
 * text cannot be read.
 */
export function Flag({ kind, tone = KIND_TONE[kind], icon, title, className = "", children }: FlagProps) {
  const color = TONES[tone];
  return (
    <span title={title} className={`inline-flex items-center gap-[0.4em] font-semibold ${color.word} ${className}`}>
      {icon ? (
        <span className={`inline-flex shrink-0 items-center gap-1 [&>svg]:size-[1.1em] ${color.mark}`}>{icon}</span>
      ) : (
        <FlagMark kind={kind} className={color.mark} />
      )}
      {children}
    </span>
  );
}
