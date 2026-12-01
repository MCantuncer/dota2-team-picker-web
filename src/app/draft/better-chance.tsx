import { Flag } from "@/components/flag";
import { Icon, type IconName } from "@/components/icon";
import { LaneMark } from "@/components/hero-frame";
import type { Side } from "@/lib/draft-reader/geometry";
import type { WinRange } from "@/lib/engine/win-range";
import { rangeText } from "@/lib/draft-verdict";
import { type EdgeParts as Parts, edgeRange, favoredSide } from "@/lib/win";

/** One side of the draft as the band reads it: its edge in points, the edge's parts, and a checked win chance. */
export interface DraftOdds {
  edge: number;
  parts: Parts;
  /** My team's chance to win (0 to 1), or null until the win model passes its check. */
  chance: number | null;
}

interface BetterChanceProps {
  /** The draft as picked now. */
  now: DraftOdds;
  /** The draft with the Team Plan's five; null without a plan. */
  plan: DraftOdds | null;
  /** Heroes picked on both sides. */
  picked: number;
  /** My team's side, which colours its half of the bar. On Dire the bar is mirrored, as in game: Radiant on the left. */
  side: Side;
  /** What teams with a draft like this won, once all 10 heroes are in and the side is known; it becomes the big number. */
  range?: WinRange | null;
  /** True when the snapshot has a checked win range, so the card can say when it will show. */
  rangeLater?: boolean;
}

/** A signed score with one decimal and a real minus sign. */
const signed = (n: number) => `${n < 0 ? "−" : "+"}${Math.abs(n).toFixed(1)}`;
const clamp = (n: number) => Math.max(-1, Math.min(1, n));
const PARTS: [keyof Parts, string, IconName][] = [
  ["rates", "Win Rates", "trend"],
  ["matchups", "Matchups", "swords"],
  ["synergy", "Synergy", "users"],
];

interface OddsProps {
  now: DraftOdds;
  plan?: DraftOdds | null;
  side: Side;
  range?: WinRange | null;
}

/** What the bar and the parts read from the odds: the sides, their colours and where each marker sits. */
function chanceView({ now, plan: planIn = null, side, range = null }: OddsProps) {
  const plan = range ? null : planIn;
  const hasChance = now.chance !== null;
  const inPercent = hasChance || range !== null;
  const show = (o: DraftOdds) => (o.chance !== null ? `${(o.chance * 100).toFixed(1)}%` : signed(o.edge));
  const points = edgeRange([now.edge, plan?.edge ?? 0]);
  // How far the bar leans to my team, from −1 (all the enemy's) to 1 (all mine).
  const shareLean = (share: number) => clamp((share - 0.5) * 2);
  const lean = (o: DraftOdds) => (o.chance !== null ? shareLean(o.chance) : clamp(o.edge / points));
  const favored = range ? favoredSide(now.edge, range.won) : favoredSide(now.edge, now.chance);
  const ours: Side = side === "radiant" ? "radiant" : "dire";
  const theirs: Side = side === "radiant" ? "dire" : "radiant";
  // On Dire my team is on the right, so a lean toward my team moves right instead of left.
  const mirrored = side === "dire";
  const [left, right]: [Side, Side] = mirrored ? [theirs, ours] : [ours, theirs];
  const toward = (l: number) => (mirrored ? l : -l);
  const text = { radiant: "text-radiant", dire: "text-dire" };
  const tint = { radiant: "bg-radiant-tint", dire: "bg-dire-tint" };
  const fill = { radiant: "bg-radiant-strong", dire: "bg-dire-strong" };
  const dot = { radiant: "bg-radiant", dire: "bg-dire" };
  const leader = favored === "ours" ? ours : favored === "theirs" ? theirs : null;
  const verdict = favored === "ours" ? "Your Team Favored" : favored === "theirs" ? "Enemy Favored" : "Even Draft";
  const leanNow = range ? shareLean(range.won) : lean(now);
  // Where the bar ends up on screen, from −1 (left end) to 1 (right end).
  const xNow = toward(leanNow);
  const label = (team: Side) => (team === ours ? "Your Team" : "Enemy");
  const partRange = edgeRange([...Object.values(now.parts), ...Object.values(plan?.parts ?? {})], 5);
  const end = inPercent ? "100%" : `+${points}`;
  const at = (l: number) => 50 + toward(l) * 50;
  const [rangeLow, rangeHigh] = range ? [at(shareLean(range.low)), at(shareLean(range.high))] : [0, 0];
  const nowText = range ? `teams with drafts like this won ${rangeText(range)}` : `${show(now)} now`;

  return { plan, hasChance, inPercent, show, ours, theirs, left, right, toward, text, tint, fill, dot, leader, favored, verdict, lean, leanNow, xNow, label, partRange, end, at, rangeLow, rangeHigh, nowText };
}

/**
 * The tug of war on its own: Radiant on the left and Dire on the right, the solid marker where the draft is now, the
 * dashed one where the Team Plan would put it, and the box of what drafts like this won. Used by Who Has the Better
 * Chance while picking and by the Game On Stage once the draft is full.
 */
export function ChanceBar(props: OddsProps) {
  const { range = null } = props;
  const { plan, show, ours, theirs, left, right, text, tint, fill, dot, verdict, lean, leanNow, xNow, label, end, at, rangeLow, rangeHigh, nowText } = chanceView(props);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-sm font-semibold">
        <span data-testid="chance-left" className={`flex items-center gap-1.5 ${text[left]}`}>
          <span className={`size-2 rounded-xs ${dot[left]}`} />
          {label(left)}
        </span>
        <span data-testid="chance-right" className={`flex items-center gap-1.5 ${text[right]}`}>
          {label(right)}
          <span className={`size-2 rounded-xs ${dot[right]}`} />
        </span>
      </div>
      <div
        role="img"
        aria-label={`${verdict}: ${nowText}${plan ? `, ${show(plan)} with the plan` : ""}`}
        className="relative flex h-3 rounded-xs"
      >
        <span className={`h-full flex-1 rounded-l-xs ${tint[left]}`} />
        <span className={`h-full flex-1 rounded-r-xs ${tint[right]}`} />
        <span
          data-testid="chance-fill"
          className={`absolute inset-y-0 ${xNow <= 0 ? "right-1/2" : "left-1/2"} ${fill[leanNow >= 0 ? ours : theirs]}`}
          style={{
            width: `${Math.abs(leanNow) * 50}%`,
            clipPath:
              xNow <= 0
                ? "polygon(10px 0, 100% 0, 100% 100%, 0 100%)"
                : "polygon(0 0, 100% 0, calc(100% - 10px) 100%, 0 100%)",
          }}
        />
        <span className="absolute -top-1 -bottom-1 left-1/2 w-px bg-line-control" />
        {plan && (
          <span
            title="With the Plan"
            className="absolute top-1/2 size-3.5 -translate-1/2 rounded-full border-2 border-dashed border-fg/70 bg-surface"
            style={{ left: `${at(lean(plan))}%` }}
          />
        )}
        {range && (
          <span
            data-testid="chance-range"
            className="absolute -top-1.5 -bottom-1.5 rounded-xs bg-fg/20 ring-1 ring-fg/55 ring-inset"
            style={{
              left: `${Math.min(rangeLow, rangeHigh)}%`,
              width: `${Math.max(Math.abs(rangeHigh - rangeLow), 1.2)}%`,
            }}
          />
        )}
        <span
          title="Now"
          data-testid="chance-now"
          className="absolute top-1/2 size-4 -translate-1/2 rounded-full bg-fg ring-3 ring-surface"
          style={{ left: `${at(leanNow)}%` }}
        />
      </div>
      <div className="micro flex items-center justify-between text-muted tabular-nums">
        <span>{end}</span>
        <span className="flex items-center gap-4">
          {range && (
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-4.5 rounded-xs bg-fg/20 ring-1 ring-fg/55 ring-inset" />
              Range
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-fg" />
            Now
          </span>
          {plan && (
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full border-2 border-dashed border-fg/70" />
              With the Plan
            </span>
          )}
        </span>
        <span>{end}</span>
      </div>
    </div>
  );
}

/** The edge's three parts (win rates, matchups, synergy), each with its number and a small bar toward its side. */
export function EdgeParts(props: OddsProps) {
  const { now } = props;
  const { plan, ours, theirs, toward, text, dot, partRange } = chanceView(props);
  return (
    <ul className="grid grid-cols-3 gap-x-5 gap-y-4">
      {PARTS.map(([key, label, icon]) => {
        const part = now.parts[key];
        const partLean = clamp(part / partRange);
        const color = Math.abs(part) < 0.05 ? null : part >= 0 ? ours : theirs;
        return (
          <li key={key} className="flex min-w-0 flex-col gap-2">
            <span className="flex items-center gap-1.5 text-muted">
              <Icon name={icon} />
              <span className="micro">{label}</span>
            </span>
            <span
              className={`text-lg font-semibold tracking-tight tabular-nums ${color ? text[color] : "text-fg"}`}
            >
              {signed(part)}
            </span>
            <span className="relative h-1.5 rounded-xs bg-raised" aria-hidden>
              <span className="absolute -top-0.5 -bottom-0.5 left-1/2 w-px bg-line-control" />
              <span
                className={`absolute inset-y-0 rounded-xs ${toward(partLean) <= 0 ? "right-1/2" : "left-1/2"} ${dot[color ?? ours]}`}
                style={{ width: `${Math.abs(partLean) * 50}%` }}
              />
            </span>
            {plan && <span className="micro text-muted tabular-nums">Plan {signed(plan.parts[key])}</span>}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Who Has the Better Chance: a tug of war between Radiant (left) and Dire (right), so my team sits on its own side as in
 * game and on the rest of the Draft page; with no side chosen, my team is on the left. The solid marker is the draft
 * now, the dashed one where the Team Plan's five would put it. Until the win model passes its check it shows the
 * draft edge in points and says so; with a checked model it shows the win chance. Once all 10 heroes are in and the
 * side is known, the big number is what teams with drafts like this won, and the bar shows that range as a box around
 * the dot; the Team Plan is left out then, as the draft is done. Beside it, the edge's three parts. Hidden until a
 * hero is picked on either side.
 */
export function BetterChance({ now, plan: planIn, picked, side, range = null, rangeLater = false }: BetterChanceProps) {
  if (picked === 0) return null;
  const { plan, hasChance, inPercent, show, text, leader, favored, verdict } = chanceView({ now, plan: planIn, side, range });
  return (
    <section
      aria-labelledby="better-chance"
      className="grid rounded-xl bg-surface ring-1 ring-line ring-inset lg:grid-cols-[minmax(0,1fr)_22.5rem]"
    >
      <div className="flex min-w-0 flex-col gap-6 p-5 md:p-6 lg:pr-11">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <LaneMark className="text-fg" />
          <h2 id="better-chance" className="text-base font-semibold text-fg">
            Who Has the Better Chance
          </h2>
          <Flag kind={favored === "ours" ? "up" : favored === "theirs" ? "down" : "steady"} tone={leader === "radiant" ? "good" : leader === "dire" ? "bad" : "plain"} className="ml-auto text-sm">
            {verdict}
          </Flag>
        </div>

        {range ? (
          <span className="flex flex-col gap-1">
            <span className="micro text-muted">Teams With Drafts Like This Won</span>
            <span
              data-testid="edge-now"
              className={`text-2xl font-semibold tracking-tight tabular-nums ${leader ? text[leader] : "text-fg"}`}
            >
              {rangeText(range)}
            </span>
            <span className="text-sm text-muted tabular-nums">
              Draft edge {signed(now.edge)} points, from {range.games.toLocaleString("en-US")} ranked games
            </span>
          </span>
        ) : (
          <div className="flex items-end justify-between gap-6">
            <span className="flex flex-col gap-0.5">
              <span className="micro text-muted">
                {hasChance ? "Your Win Chance" : "Draft Edge Now"}, {picked} {picked === 1 ? "Pick" : "Picks"} In
              </span>
              <span className="flex items-baseline gap-2">
                <span
                  data-testid="edge-now"
                  className={`text-2xl font-semibold tracking-tight tabular-nums ${leader ? text[leader] : "text-fg"}`}
                >
                  {show(now)}
                </span>
                {!hasChance && <span className="text-sm text-muted">Points</span>}
              </span>
            </span>
            {plan && (
              <span className="flex flex-col items-end gap-0.5 text-right">
                <span className="micro text-muted">With the Plan</span>
                <span
                  data-testid="edge-plan"
                  className="text-xl leading-10 font-semibold tracking-tight text-muted tabular-nums"
                >
                  {show(plan)}
                </span>
              </span>
            )}
          </div>
        )}

        <ChanceBar now={now} plan={plan} side={side} range={range} />
      </div>

      <div className="flex min-w-0 flex-col gap-5 border-t border-line p-5 md:p-6 lg:border-t-0 lg:border-l">
        <h3 className="text-sm font-semibold text-fg">{inPercent ? "What Moves It" : "What Makes the Edge"}</h3>
        <EdgeParts now={now} plan={plan} side={side} range={range} />
        {!inPercent && (
          <p className="micro mt-auto text-muted">
            {rangeLater
              ? "Once all 10 heroes are in and your side is set, this shows what teams with drafts like this won."
              : "A win percentage appears once the win model passes its check on recent games."}
          </p>
        )}
      </div>
    </section>
  );
}
