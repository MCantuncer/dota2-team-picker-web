"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { FindingTileRow, useChosenPart, type FindingPart } from "@/components/finding-tiles";
import { HeroArt, HeroPortrait, HeroStage, type HeroArtPlacement } from "@/components/hero-frame";
import { PositionLabel } from "@/components/position-label";
import { RankMedal } from "@/components/rank-medal";
import {
  buildFinding,
  buildPosition,
  change,
  dayLabel,
  keyMatchup,
  matchupFinding,
  RANK_GROUPS,
  signed,
  topItems,
  winFinding,
  type BanRate,
  type HeroRate,
  type MetaDay,
  type MetaExtras,
  type RankSlice,
} from "@/lib/meta";
import type { MetaHero } from "./meta-board";
import { HERO_PART } from "./meta-view";
import { BuildPanel, MatchupsPanel, type ItemArt } from "./meta-hero-extras";
import { MetaLaneTactics } from "./meta-lane-tactics";

/** The card's render: head and shoulders, the face a little above the middle. It scales with the frame. */
const CARD_ART: HeroArtPlacement = { width: 496, at: [0.5, 0.4], frameWidth: 320 };

/** The card's one figure where it has no other part to switch to: the win rate and its change. */
function WinStat({ rate, oldPatch }: { rate: HeroRate; oldPatch: string }) {
  const delta = change(rate, "win");
  return (
    <div className="grid min-w-0 content-start gap-0.5 justify-self-start rounded-lg bg-surface px-3 py-3 ring-1 ring-inset ring-line-strong sm:px-3.5">
      <span className="text-sm text-muted">Win Rate</span>
      <span className="text-lg font-semibold leading-tight tabular-nums text-fg sm:text-xl">{rate.win.toFixed(1)}%</span>
      {delta !== null ? (
        <span className={`text-xs sm:text-sm ${delta >= 0 ? "text-radiant" : "text-dire"}`}>
          {signed(delta)} vs {oldPatch}
        </span>
      ) : (
        <span className="text-xs text-muted sm:text-sm">New this patch</span>
      )}
    </div>
  );
}

/** A number in the line of facts under the hero's name. */
function Fact({ children }: { children: ReactNode }) {
  return <span className="num font-semibold text-fg">{children}</span>;
}

/** Win rate per day on a chart with ticks, the patch before's win rate dashed. */
function DayChart({ rate, days, W, H }: { rate: HeroRate; days: MetaDay[]; W: number; H: number }) {
  const M = { l: 44, r: 16, t: 16, b: 30 };
  const pad = W > 400 ? 40 : 20;
  const points = rate.days.map((d, i) => [i, d] as const).filter((p): p is readonly [number, number] => p[1] !== null);
  const values = [...points.map((p) => p[1]), rate.baseWin ?? 50, 50];
  const lo = Math.floor(Math.min(...values) - 1);
  const hi = Math.ceil(Math.max(...values) + 1);
  const step = hi - lo > 8 ? 2 : 1;
  const ticks: number[] = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) ticks.push(t);
  const x = (i: number) => M.l + pad + (days.length > 1 ? (i * (W - M.l - M.r - 2 * pad)) / (days.length - 1) : (W - M.l - M.r - 2 * pad) / 2);
  const y = (v: number) => M.t + (1 - (v - lo) / (hi - lo)) * (H - M.t - M.b);
  // Label at most 7 days, evenly spread, so they never collide.
  const every = Math.ceil(days.length / (W > 400 ? 7 : 4));
  const base = rate.baseWin === null ? null : baseLabel(rate.baseWin, y, W, M, points.map((p) => [x(p[0]), y(p[1])] as const));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`Win rate by day: ${points.map((p) => `${dayLabel(days[p[0]]!)} ${p[1].toFixed(1)}%`).join(", ")}`}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} className="stroke-line" />
          <text x={M.l - 8} y={y(t) + 4} textAnchor="end" fontSize={12} className="fill-muted">
            {t}%
          </text>
        </g>
      ))}
      {rate.baseWin !== null && base && (
        <g>
          <line x1={M.l} x2={W - M.r} y1={y(rate.baseWin)} y2={y(rate.baseWin)} className="stroke-line-control" strokeDasharray="5 4" strokeWidth={1.5} />
          <text x={base.x} y={base.y} textAnchor={base.anchor} fontSize={12} className="fill-muted">
            {base.text}
          </text>
        </g>
      )}
      {points.length > 1 && <polyline points={points.map((p) => `${x(p[0])},${y(p[1])}`).join(" ")} fill="none" className="stroke-accent" strokeWidth={2.5} />}
      {points.map((p) => (
        <circle key={p[0]} cx={x(p[0])} cy={y(p[1])} r={5} className="fill-accent stroke-surface" strokeWidth={2} />
      ))}
      {days.map((d, i) =>
        i % every === 0 || i === days.length - 1 ? (
          <text key={d.index} x={x(i)} y={H - 8} textAnchor="middle" fontSize={12} className="fill-muted">
            {dayLabel(d)}
          </text>
        ) : null,
      )}
    </svg>
  );
}

/**
 * Where the patch before's label sits on its dashed line: above or below it, at the right end or the left, the first
 * place no day's point touches, so the line's newest days never run through the text.
 */
function baseLabel(
  win: number,
  y: (v: number) => number,
  W: number,
  M: { l: number; r: number },
  points: (readonly [number, number])[],
): { x: number; y: number; anchor: "start" | "end"; text: string } {
  const text = `Before: ${win.toFixed(1)}%`;
  const width = text.length * 7;
  const line = y(win);
  const spots = [
    { x: W - M.r, y: line - 6, anchor: "end" as const },
    { x: W - M.r, y: line + 16, anchor: "end" as const },
    { x: M.l + 8, y: line - 6, anchor: "start" as const },
    { x: M.l + 8, y: line + 16, anchor: "start" as const },
  ];
  // The text's box, 12px tall above its baseline, kept 8px clear of every point (radius 5 and its ring).
  const clear = (s: (typeof spots)[number]) => {
    const [left, right] = s.anchor === "end" ? [s.x - width, s.x] : [s.x, s.x + width];
    return points.every(([px, py]) => px < left - 8 || px > right + 8 || py < s.y - 12 - 8 || py > s.y + 8);
  };
  return { ...(spots.find(clear) ?? spots[0]!), text };
}

/** One hero's win rate per rank group on a shared 40% to 60% scale. */
function RankRows({ byRank }: { byRank: (HeroRate | undefined)[] }) {
  const at = (v: number) => ((Math.min(60, Math.max(40, v)) - 40) / 20) * 100;
  const ticks = [40, 45, 50, 55, 60];
  const cols = "grid-cols-[2.75rem_minmax(0,1fr)_3.5rem] sm:grid-cols-[2.75rem_9.5rem_minmax(0,1fr)_3.5rem]";
  return (
    <div className="grid gap-3">
      <ul className="grid gap-3">
        {RANK_GROUPS.map((g, i) => {
          const r = byRank[i];
          return (
            <li key={g.slice} className={`grid items-center gap-3 ${cols}`}>
              <RankMedal rankTier={g.medal * 10} size={44} />
              <span className="text-sm text-muted max-sm:hidden">{g.name}</span>
              <span role="img" aria-label={`${g.name}: ${r ? `${r.win.toFixed(1)}%` : "too few games"}`} className="relative h-6">
                <span className="absolute inset-x-0 top-[11px] h-0.5 bg-line-strong" />
                {ticks.map((t) => (
                  <span key={t} className="absolute inset-y-1 w-px bg-line-hover" style={{ left: `${at(t)}%` }} />
                ))}
                {r && (
                  <span
                    className={`absolute top-[5px] size-3.5 -translate-x-1/2 rounded-full ${r.win >= 50 ? "bg-radiant" : "bg-dire"}`}
                    style={{ left: `${at(r.win)}%` }}
                  />
                )}
              </span>
              <span className="num text-right">{r ? `${r.win.toFixed(1)}%` : "Few"}</span>
            </li>
          );
        })}
      </ul>
      <div className={`grid gap-3 ${cols}`} aria-hidden>
        <span />
        <span className="max-sm:hidden" />
        <span className="relative h-4">
          {ticks.map((t) => (
            <span key={t} className="absolute -translate-x-1/2 text-xs text-muted" style={{ left: `${at(t)}%` }}>
              {t}%
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}

/**
 * The selected hero: art, roles and the line of facts, then its Finding Tiles (Win Rate, Build, Matchups) with the
 * chosen one's panel under the head, and Lane Tactics. See docs/design-system.md, Finding Tiles.
 */
export function HeroCard({
  hero,
  rate,
  ban,
  byRank,
  days,
  slice,
  oldPatch,
  patch,
  extras,
  role,
  art,
  heroes,
  onSelect,
}: {
  hero: MetaHero;
  rate: HeroRate;
  /** The hero's ban rate, when the saved games have enough. */
  ban?: BanRate;
  byRank: (HeroRate | undefined)[];
  days: MetaDay[];
  slice: RankSlice;
  oldPatch: string;
  patch: string;
  extras?: MetaExtras;
  role: number;
  art: ItemArt;
  heroes: Map<number, MetaHero>;
  onSelect: (id: number) => void;
}) {
  const group = RANK_GROUPS.find((g) => g.slice === slice);
  // The build's role picked on the card lasts while the same hero and page role are open.
  const owner = `${hero.id}-${role}`;
  const [pickedBuild, setPickedBuild] = useState<{ owner: string; position: number } | null>(null);
  const builds = extras?.builds[hero.id] ?? {};
  const position = buildPosition(builds, role, pickedBuild?.owner === owner ? pickedBuild.position : null);
  const build = builds[position];
  const matchup = keyMatchup(extras?.matchups[hero.id], (id) => heroes.has(id));
  const enemy = matchup ? heroes.get(matchup.id) : undefined;

  const parts: FindingPart[] = [
    {
      view: "win",
      label: "Win Rate",
      finding: winFinding(rate, oldPatch),
      panel: (
        <>
          <div className="grid min-w-0 content-start gap-4 rounded-xl bg-raised p-4 sm:p-5 ring-1 ring-inset ring-line-strong">
            <h3 className="font-semibold text-fg">Win Rate by Day</h3>
            <div className="max-sm:hidden">
              <DayChart rate={rate} days={days} W={520} H={220} />
            </div>
            <div className="sm:hidden">
              <DayChart rate={rate} days={days} W={280} H={190} />
            </div>
          </div>
          <div className="grid min-w-0 content-start gap-4 rounded-xl bg-raised p-4 sm:p-5 ring-1 ring-inset ring-line-strong">
            <h3 className="font-semibold text-fg">Win Rate by Rank</h3>
            <RankRows byRank={byRank} />
          </div>
        </>
      ),
    },
  ];
  if (extras) {
    parts.push({
      view: "build",
      label: "Build",
      finding: buildFinding(build, extras.items, (id) => art[id]?.name),
      picture: build
        ? topItems(build, extras.items, 2).map((it) =>
            art[it.id] ? <Image key={it.id} src={art[it.id]!.image} alt="" width={88} height={64} className="h-7 w-[2.375rem] rounded-md object-cover" /> : null,
          )
        : undefined,
      panel: (
        <BuildPanel
          hero={hero}
          extras={extras}
          position={position}
          onPosition={(p) => setPickedBuild({ owner, position: p })}
          art={art}
          patch={patch}
        />
      ),
    });
    if (matchup && enemy) {
      parts.push({
        view: "matchups",
        label: "Matchups",
        finding: matchupFinding(matchup, enemy.name),
        picture: (
          <span className="w-[3.125rem]">
            <HeroPortrait portrait={enemy.image} size={50} />
          </span>
        ),
        panel: <MatchupsPanel hero={hero} extras={extras} heroes={heroes} onSelect={onSelect} />,
      });
    }
  }
  const chosen = useChosenPart(parts, HERO_PART) ?? parts[0]!;

  return (
    <section aria-label={hero.name} className="grid gap-4 rounded-xl border border-line bg-surface p-3 sm:p-6 lg:grid-cols-2">
      <div className="grid items-center gap-5 rounded-xl bg-raised p-4 ring-1 ring-inset ring-line-strong sm:grid-cols-[13rem_minmax(0,1fr)] sm:p-5 lg:col-span-2 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-x-6">
        <HeroStage size={180} className="@container aspect-video w-full lg:row-span-2">
          <HeroArt heroId={hero.id} portrait={hero.image} placement={CARD_ART} />
        </HeroStage>
        <div className="grid gap-3 lg:self-end">
          <h2 className="text-2xl font-semibold leading-tight tracking-[-0.02em] text-fg">{hero.name}</h2>
          {rate.roles.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {rate.roles.map((p) => (
                <span key={p} className="rounded-md bg-surface px-2.5 py-1.5 text-sm text-muted ring-1 ring-inset ring-line-strong">
                  <PositionLabel position={p} size={18} />
                </span>
              ))}
            </div>
          )}
          <p className="text-sm text-pretty text-muted">
            <Fact>{rate.pick.toFixed(1)}%</Fact> pick rate,{" "}
            {ban && (
              <>
                <Fact>{ban.ban.toFixed(1)}%</Fact> ban rate,{" "}
              </>
            )}
            <Fact>{rate.games.toLocaleString("en-US")}</Fact> games {group ? `in ${group.name}` : "this patch"}
          </p>
        </div>
        <div className="sm:col-span-2 lg:col-span-1 lg:self-start">
          {parts.length > 1 ? (
            <FindingTileRow
              parts={parts}
              chosen={chosen}
              param={HERO_PART}
              // The tiles stand in one row inside the head, on a phone too, so their sides are tighter there. Under
              // 380px three do not fit their lines: two stand side by side and the third runs across both.
              columns={`${parts.length === 3 ? "grid-cols-3 max-[379px]:grid-cols-2 max-[379px]:[&>:last-child]:col-span-2" : "grid-cols-2"} max-sm:[&>button]:px-2.5`}
            />
          ) : (
            <WinStat rate={rate} oldPatch={oldPatch} />
          )}
        </div>
      </div>
      {chosen.panel}
      <MetaLaneTactics hero={hero} role={role} roles={rate.roles} heroes={heroes} />
    </section>
  );
}
