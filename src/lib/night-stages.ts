import { TEAM_SIZE } from "./draft";

/** The four stages of one night of Dota, in the order the Night Rail shows them. */
export type StageKey = "draft" | "horn" | "game" | "review";

/** What the Draft page knows about the night so far. */
export interface Night {
  /** Heroes picked on both teams together. */
  picked: number;
  /** The game guide is on the page: both teams are in and every ally has a position. */
  guide: boolean;
  /** The saved result of the game this draft became, once it is found. */
  report: { href: string; won: boolean } | null;
}

export interface Stage {
  key: StageKey;
  /** The step's number on the rail, from 1. */
  step: number;
  label: string;
  /** The status line under the label, from the draft itself where it can be. */
  caption: string;
  /** Behind the player: its marker turns into a tick once they read another stage. */
  done: boolean;
  /** Where a click goes: a part of this page (`#id`) or the report's page. Null while the stage is still closed. */
  href: string | null;
}

/** A draft nobody has touched yet: what the server draws, and what the rail falls back to between drafts. */
export const NIGHT_START: Night = { picked: 0, guide: false, report: null };

/** The id of the part of the Draft page each stage moves to. Review has none: it opens the report's page. */
export const STAGE_ID = { draft: "stage-draft", horn: "stage-horn", game: "stage-game" } as const;

const FULL = 2 * TEAM_SIZE;

/**
 * The Night Rail's four steps for a draft. Draft is always open and done once all ten heroes are in; Horn and Game
 * open with the game guide; Review opens when the game's result is saved, which also puts Horn and Game behind.
 */
export function nightStages({ picked, guide, report }: Night): Stage[] {
  const over = report !== null;
  return [
    { key: "draft", step: 1, label: "Draft", caption: `${Math.min(picked, FULL)} of ${FULL} In`, done: picked >= FULL, href: `#${STAGE_ID.draft}` },
    { key: "horn", step: 2, label: "Horn", caption: "First 10 Minutes", done: guide && over, href: guide ? `#${STAGE_ID.horn}` : null },
    { key: "game", step: 3, label: "Game", caption: "Items, Fights, Skills", done: guide && over, href: guide ? `#${STAGE_ID.game}` : null },
    { key: "review", step: 4, label: "Review", caption: report ? `${report.won ? "Won" : "Lost"}, Report Ready` : "After the Game", done: false, href: report?.href ?? null },
  ];
}

/** The line between two steps fills once the first is behind the player and the next is open. */
export function isLineFilled(stage: Stage, next: Stage): boolean {
  return stage.done && next.href !== null;
}

/**
 * The stage being read: the last open part of the page whose top has passed the line under the rail. `topOf` gives a
 * part's distance from the top of the screen, or null when it is not on the page.
 */
export function stageInView(topOf: (id: string) => number | null, line: number): StageKey {
  let current: StageKey = "draft";
  for (const key of ["horn", "game"] as const) {
    const top = topOf(STAGE_ID[key]);
    if (top !== null && top <= line) current = key;
  }
  return current;
}
