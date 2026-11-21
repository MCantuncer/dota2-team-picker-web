import type { LanePlan } from "./engine/game-plan";
import type { WinRange } from "./engine/win-range";
import { favoredSide } from "./win";

const percent = (share: number) => `${Math.round(share * 100)}%`;

/** A win range in whole percents, or one number when both ends round the same. */
export function rangeText(range: WinRange): string {
  const [low, high] = [percent(range.low), percent(range.high)];
  return low === high ? `About ${percent(range.won)}` : `${low} to ${high}`;
}

const FAVORED = { ours: "Your Team Favored", theirs: "Enemy Favored", even: "Even Draft" } as const;

/** Who a draft favors, in the words the Draft page uses for it. */
export function favoredWords(edge: number, chance: number | null, range: WinRange | null = null): string {
  return FAVORED[range ? favoredSide(edge, range.won) : favoredSide(edge, chance)];
}

/**
 * The Game On title: what the finished draft says, from its own numbers. What teams with drafts like the player's won when
 * the side is known and the snapshot has it, else the checked win chance, else the draft edge in points.
 */
export function draftVerdictTitle(edge: number, chance: number | null, range: WinRange | null): string {
  const words = favoredWords(edge, chance, range);
  if (range) return `${words}: Drafts Like Yours Won ${rangeText(range)}`;
  const side = favoredSide(edge, chance);
  if (side === "even") return words;
  if (chance !== null) return `${words} at ${((side === "ours" ? chance : 1 - chance) * 100).toFixed(1)}%`;
  return `${words} by ${Math.abs(edge).toFixed(1)} Points`;
}

const LANE_OPENERS = { hard: "Your lane is the hard part", even: "Your lane is even", win: "Your lane starts ahead" } as const;

/**
 * The sentence under the Game On title: the player's own lane against their likeliest enemy laner, with the real
 * lane results when the snapshot has them. Null when the hero has no lane in the plan.
 */
export function laneLine(lanes: LanePlan[], heroId: number | null, heroName: (id: number) => string): string | null {
  const lane = heroId === null ? undefined : lanes.find((l) => l.ours.includes(heroId));
  if (!lane || heroId === null) return null;
  const opener = LANE_OPENERS[lane.verdict];
  const pair = (lane.pairs ?? []).filter((p) => p.hero === heroId && p.games > 0).sort((a, b) => b.weight - a.weight)[0];
  if (pair)
    return `${opener}: ${heroName(heroId)} won ${percent(pair.won / pair.games)} of ${pair.games.toLocaleString("en-US")} lanes against ${heroName(pair.enemy)}.`;
  if (!lane.theirs.length) return `${opener}.`;
  return `${opener}, against ${lane.theirs.map(heroName).join(" and ")}.`;
}
