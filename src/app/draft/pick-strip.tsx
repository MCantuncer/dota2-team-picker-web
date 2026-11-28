"use client";

import { type CSSProperties, type ReactNode, useEffect, useEffectEvent, useState } from "react";
import { HeroArt, HeroStage, type HeroArtPlacement } from "@/components/hero-frame";
import { Icon } from "@/components/icon";
import { ordinal } from "@/lib/engine/reasons";
import type { Position } from "@/lib/engine/types";
import { reasonLines, scoreParts, type NamedHero } from "@/lib/pick-lines";
import { BestCard, ScoreLadder, type PickCtx, type PickEntry } from "./my-picks";
import { Face, FacedText, HeadMark, minus, Stop, type PlanHeroOf } from "./team-plan";

/*
 * The Pick Strip: every suggested hero side by side, straight under the entry boxes, so the answer to "what do I
 * pick" needs no scrolling. Each tile is the face, the name, the score with its strength, the main reason and Picked.
 * A tile (or its number key) opens that hero's full card under the strip; the Best pick is open at the start. The
 * player's heroes below 0 share one Not This Game box in the columns the tiles leave.
 */

/** Every tile puts the render's face on the same spot at the same scale. */
const TILE_ART: HeroArtPlacement = { width: 232, at: [0.5, 0.44] };
/** The same cut of the hero in the 44px frame of a phone's row. */
const ROW_ART: HeroArtPlacement = { width: 160, at: [0.5, 0.44] };
/** The strip is eight tiles wide, so a ninth (the hero from outside the pool) only narrows them a little. */
const STRIP_COLUMNS = 8;
/**
 * Below the wide screen the tiles fill whole rows: up to five in one row, more as two even rows (6 as 3 + 3, 8 as
 * 4 + 4), never one tile left alone on a row.
 */
export function narrowColumns(cells: number): number {
  return cells <= 5 ? Math.max(1, cells) : Math.ceil(cells / 2);
}

const signed = (n: number) => `${n < 0 ? "−" : "+"}${Math.abs(n).toFixed(1)}`;

/** A key press the strip may take: from the page itself, a button or link, or an empty hero box. Never from typing. */
function keyTarget(e: KeyboardEvent): "page" | "box" | null {
  const el = e.target instanceof HTMLElement ? e.target : null;
  if (el instanceof HTMLInputElement) return el.dataset.heroBox !== undefined && el.value === "" ? "box" : null;
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || el?.isContentEditable) return null;
  return "page";
}

/**
 * Where a hero stands among every hero for the position in this draft, in fifths: 5 for the top fifth, 1 for the
 * bottom. Null when the place is unknown.
 */
export function strengthOf(place: { rank: number; of: number }): number | null {
  if (place.rank < 1 || place.of < 1) return null;
  return 5 - Math.min(4, Math.floor(((place.rank - 1) / place.of) * 5));
}

/** The strength as five rising bars, like a signal meter: lit bars in the text colour, red when the score is below 0. */
export function Strength({
  place,
  isWeak = false,
  isLegend = false,
}: {
  place: { rank: number; of: number };
  isWeak?: boolean;
  /** The sample beside the legend's words: drawn, not read out. */
  isLegend?: boolean;
}) {
  const steps = strengthOf(place);
  if (steps === null) return null;
  return (
    <span
      role={isLegend ? undefined : "img"}
      aria-hidden={isLegend || undefined}
      aria-label={isLegend ? undefined : `Strength ${steps} of 5`}
      title={isLegend ? undefined : `Strength ${steps} of 5: ${ordinal(place.rank)} of ${place.of} heroes for this position in this draft`}
      className="flex h-4 shrink-0 items-end gap-0.5"
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className={`w-1 rounded-xs ${i <= steps ? (isWeak ? "bg-dire" : "bg-fg") : "bg-line-control"}`}
          style={{ height: `${4 + i * 2.4}px` }}
        />
      ))}
    </span>
  );
}

interface PickStripProps {
  /** The head of the lane, beside its mark: the view tabs, or the picks title. */
  head: ReactNode;
  /** Shown under the head, before the picks: Did You Pick, the empty pool notice. */
  notices?: ReactNode[];
  /** The list, best first. */
  picks: PickEntry[];
  /** The hero from outside the pool that beats the list, with the engine's line on it. */
  outsider?: { entry: PickEntry; text: string } | null;
  /** The engine's "Reacting to ..." line, the open card's footer. */
  reacting: string;
  position: Position;
  hero: PlanHeroOf;
  heroes: readonly NamedHero[];
  enemies: readonly number[];
  onPicked?: (heroId: number) => void;
  onBanned?: (heroId: number) => void;
  /** Who Has the Better Chance for this draft: the Draft Edge view under the picks. Left out, there is no such view. */
  edge?: ReactNode;
}

/** The views under the picks, one on screen at a time, so the page stays short. */
const PANELS = { why: "Why This Hero", ladder: "Score Ladder", edge: "Draft Edge" } as const;
type Panel = keyof typeof PANELS;

/**
 * My Picks as a strip of tiles on the lane. Under it one of three views, picked on a Lane Cut switch: the open
 * hero's full card (Why This Hero), every listed hero on one axis (Score Ladder), and who has the better chance
 * (Draft Edge). Opening a pick always shows its card.
 */
export function PickStrip({
  head,
  notices = [],
  picks,
  outsider = null,
  reacting,
  position,
  hero,
  heroes,
  enemies,
  onPicked,
  onBanned,
  edge,
}: PickStripProps) {
  const ctx: PickCtx = { hero, heroes, enemies: new Set(enemies), position, onPicked, onBanned };
  // The first always gets a tile, even below 0; any other hero below 0 goes to Not This Game.
  const tiles = picks.filter((p, i) => i === 0 || !p.isWeak);
  const out = picks.filter((p, i) => i > 0 && p.isWeak);
  const all = [...picks, ...(outsider ? [outsider.entry] : [])];
  const [chosen, setChosen] = useState<number | null>(null);
  // The hero a number key opened: Enter marks it Picked. A click or any other key lets go of it.
  const [keyed, setKeyed] = useState<number | null>(null);
  const open = all.find((p) => p.suggestion.heroId === chosen) ?? picks[0];
  const openId = open?.suggestion.heroId ?? null;
  const cells = tiles.length + (outsider ? 1 : 0);
  // The tiles in order, as the keys 1 to 9 count them.
  const numbered = [...tiles, ...(outsider ? [outsider.entry] : [])].slice(0, 9);
  const armed = onPicked && keyed !== null && keyed === openId ? (numbered.find((p) => p.suggestion.heroId === keyed) ?? null) : null;
  const [wanted, setPanel] = useState<Panel>("why");
  const panels: Panel[] = [...(open ? ["why" as const] : []), ...(picks.length > 1 ? ["ladder" as const] : []), ...(edge ? ["edge" as const] : [])];
  const panel = panels.includes(wanted) ? wanted : panels[0];
  const openTile = (heroId: number) => {
    setChosen(heroId);
    setKeyed(null);
    setPanel("why");
  };

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.isComposing) return;
    const from = keyTarget(e);
    if (!from) return;
    // A key another control already took (a digit on a position picker) is not the strip's. The hero box always
    // takes Enter itself, so that one still counts.
    if (e.defaultPrevented && !(from === "box" && e.key === "Enter")) return;
    const entry = /^[1-9]$/.test(e.key) ? numbered[Number(e.key) - 1] : undefined;
    if (entry) {
      // In an empty hero box the digit would be typed; it opens the pick instead.
      e.preventDefault();
      setChosen(entry.suggestion.heroId);
      setKeyed(entry.suggestion.heroId);
      setPanel("why");
      return;
    }
    // Enter on a button or link is that control's own; only the page or an empty box marks the keyed pick.
    const el = e.target instanceof HTMLElement ? e.target : null;
    if (e.key === "Enter" && armed && (from === "box" || el === document.body)) {
      e.preventDefault();
      onPicked?.(armed.suggestion.heroId);
    }
    if (!["Shift", "Control", "Alt", "Meta"].includes(e.key)) setKeyed(null);
  });
  useEffect(() => {
    const listen = (e: KeyboardEvent) => onKey(e);
    document.addEventListener("keydown", listen);
    return () => document.removeEventListener("keydown", listen);
  }, []);
  // Not This Game takes the columns the tiles leave, at least one.
  const columns = Math.max(STRIP_COLUMNS, cells + (out.length ? 1 : 0));
  const leader = picks[0]?.suggestion.name;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Stop isFirst node={<HeadMark />} nodeClass="top-[1.1875rem]">
        <div className="flex min-h-[2.375rem] min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-2">
          {head}
          {picks.length > 0 && (
            <span className="micro flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
              <span className="flex items-center gap-2">
                <Strength place={{ rank: 1, of: 5 }} isLegend />
                Strength Among All {picks[0]!.suggestion.place.of} Heroes for This Role
              </span>
              {/* Keys are for a keyboard: off on a phone. After a number key, the hint says what Enter does. */}
              <span className="flex items-center gap-1.5 max-md:hidden" aria-live="polite">
                {armed ? (
                  <>
                    <kbd className="kbd">Enter</kbd>Picks {armed.suggestion.name}
                  </>
                ) : (
                  <>
                    <kbd className="kbd">1</kbd>to<kbd className="kbd">{numbered.length}</kbd>Opens a Pick
                  </>
                )}
              </span>
            </span>
          )}
        </div>
      </Stop>
      {notices.length > 0 && (
        <div className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-2 md:grid-cols-[1.75rem_minmax(0,1fr)] md:gap-x-3">
          <span className="relative" aria-hidden>
            <span className="lane-spine -top-4 -bottom-4" />
          </span>
          <div className="flex min-w-0 flex-col gap-4">{notices}</div>
        </div>
      )}
      <Stop node={<span className="lane-node lane-node-now" />} nodeClass="top-[3.25rem]">
        <div
          data-tour="draft-picks"
          className="grid min-w-0 grid-cols-1 gap-1.5 md:grid-cols-[repeat(var(--narrow),minmax(0,1fr))] md:gap-2 xl:grid-cols-[repeat(var(--cols),minmax(0,1fr))]"
          style={{ "--cols": columns, "--narrow": narrowColumns(cells) } as CSSProperties}
        >
          <ol aria-label="Suggested heroes" className="contents">
            {tiles.map((entry, i) => (
              <Tile
                key={entry.suggestion.heroId}
                entry={entry}
                number={i < 9 ? i + 1 : null}
                label={i === 0 ? (entry.isWeak || entry.suggestion.place.rank > 1 ? "Your Best" : "Best") : null}
                isOpen={openId === entry.suggestion.heroId}
                onOpen={() => openTile(entry.suggestion.heroId)}
                ctx={ctx}
              />
            ))}
          </ol>
          {outsider && (
            <ol aria-label="Hero from outside your pool" className="contents">
              <Tile
                entry={outsider.entry}
                number={tiles.length < 9 ? tiles.length + 1 : null}
                label={null}
                isOutsider
                isOpen={openId === outsider.entry.suggestion.heroId}
                onOpen={() => openTile(outsider.entry.suggestion.heroId)}
                ctx={ctx}
              />
            </ol>
          )}
          {out.length > 0 && <NotThisGame entries={out} span={columns - cells} openId={openId} onOpen={openTile} ctx={ctx} />}
        </div>
      </Stop>
      {panel && (
        <Stop isLast node={<span className="lane-node lane-node-open" />} nodeClass={panels.length > 1 ? "top-[0.6875rem]" : "top-[2.125rem]"}>
          {/* The tiles open their hero's card here, whichever view is on. */}
          <div id="pick-views" className="flex min-w-0 flex-col gap-3">
            {panels.length > 1 && (
              <div
                role="group"
                aria-label="Show"
                className="lane-seg self-start max-sm:flex max-sm:self-stretch max-sm:[&>button]:flex-1 max-sm:[&>button]:px-2 max-[379px]:[&>button]:px-1"
              >
                {panels.map((p) => (
                  <button key={p} type="button" aria-pressed={p === panel} onClick={() => setPanel(p)}>
                    {/* The narrowest phones have no room for the long name beside the other two. */}
                    {p === "why" ? (
                      <>
                        Why <span className="max-[379px]:sr-only">This Hero</span>
                      </>
                    ) : (
                      PANELS[p]
                    )}
                  </button>
                ))}
              </div>
            )}
            {panel === "why" && open && (
              <BestCard
                id="pick-detail"
                entry={open}
                reacting={reacting}
                ctx={ctx}
                rank={outsider && open === outsider.entry ? null : picks.indexOf(open) + 1}
                leader={leader}
                outsiderText={outsider && open === outsider.entry ? outsider.text : undefined}
              />
            )}
            {panel === "ladder" && <ScoreLadder list={picks.map((p) => p.suggestion)} hero={hero} />}
            {panel === "edge" && edge}
          </div>
        </Stop>
      )}
    </div>
  );
}

/** The main reason for a hero, number first, and its named risk on a line of its own. */
function TileReason({ entry, ctx, className }: { entry: PickEntry; ctx: PickCtx; className: string }) {
  const lines = reasonLines(entry.suggestion, ctx.heroes, ctx.owner);
  const main = lines.find((l) => !l.isWarn);
  // Always there, even empty: from 768px it is a row every tile shares.
  return (
    <span data-reason className={`min-w-0 text-left text-sm leading-5 text-muted ${main ? "" : "max-md:hidden"} ${className}`}>
      {main?.lead && <span className="font-semibold text-fg tabular-nums">{minus(main.lead)} </span>}
      {/* The note in brackets ("likely your lane") is on the full card. */}
      {main && <FacedText text={main.text.replace(/\s*\([^)]*\)$/, "")} heroes={main.heroes} hero={ctx.hero} enemies={ctx.enemies} isStacked />}
    </span>
  );
}

/** The risk mark of a pick: the warning icon and the enemy's face. On the art from 768px, beside the name on a phone. */
function RiskMark({ risk, ctx, className }: { risk: NonNullable<PickEntry["risk"]>; ctx: PickCtx; className: string }) {
  return (
    <span className={`chip micro h-auto gap-1 py-0.5 pr-0.5 pl-1 text-warn ${className}`} title={`Risk: ${signed(risk.points)} points against ${ctx.hero(risk.heroId).name}`}>
      <Icon name="alert" />
      <span className="sr-only">Risk: {ctx.hero(risk.heroId).name}</span>
      <Face id={risk.heroId} hero={ctx.hero} isEnemy />
    </span>
  );
}

/**
 * One hero of the strip. On a phone it is one line (face, name, score, strength, Picked) and only the open pick adds
 * its reason, so eight picks fit a screen; a column from 768px, where the rows of every tile line up (art, name,
 * score, reason, Picked). The tile opens the hero's card; Picked is its own button.
 */
function Tile({
  entry,
  number,
  label,
  isOutsider = false,
  isOpen,
  onOpen,
  ctx,
}: {
  entry: PickEntry;
  /** The tile's number key; null past the ninth. */
  number: number | null;
  /** The Best pick's label; null for any other tile. */
  label: string | null;
  isOutsider?: boolean;
  isOpen: boolean;
  onOpen: () => void;
  ctx: PickCtx;
}) {
  const s = entry.suggestion;
  const isBest = label !== null;
  const { portrait } = ctx.hero(s.heroId);
  const isOutside = isOutsider || entry.playedGames != null;
  const mark = isOutside ? "Outside Pool" : (entry.move ?? null);
  const risk = entry.risk && !entry.isWeak ? entry.risk : null;
  return (
    <li
      className={`relative grid min-w-0 grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-2 rounded-lg px-2 py-1.5 md:row-span-5 md:grid-cols-1 md:grid-rows-subgrid md:items-stretch md:gap-x-3 md:p-2.5 ${
        isOutsider
          ? "border border-dashed border-line-control bg-surface/50"
          : `ring-1 ring-inset ${isBest ? "ring-accent/45" : isOpen ? "ring-line-hover" : "ring-line"} ${isOpen ? "bg-raised" : "bg-surface"}`
      }`}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-pressed={isOpen}
        aria-controls="pick-views"
        aria-label={`${s.name}, ${signed(s.score)} points${entry.gain !== null ? `, ${signed(entry.gain)}% win chance` : ""}${
          risk ? `, risk ${ctx.hero(risk.heroId).name}` : ""
        }. Show why.`}
        className="col-span-2 grid min-w-0 grid-cols-subgrid items-center gap-y-2 rounded-md text-left md:col-span-1 md:row-span-4 md:grid-cols-1 md:grid-rows-subgrid md:items-stretch"
      >
        <span className="relative block">
          <HeroStage key={`row-${s.heroId}`} size={44} className="size-11 md:hidden">
            {portrait && <HeroArt heroId={s.heroId} portrait={portrait} placement={ROW_ART} />}
          </HeroStage>
          <HeroStage key={s.heroId} size={72} className="h-[4.5rem] w-full max-md:hidden">
            {portrait && <HeroArt heroId={s.heroId} portrait={portrait} placement={TILE_ART} />}
          </HeroStage>
          {number !== null && (
            <kbd aria-hidden className={`kbd absolute top-1.5 left-1.5 z-2 max-md:hidden ${isBest ? "text-accent" : ""}`}>
              {number}
            </kbd>
          )}
          {label && <span className="chip chip-accent micro absolute top-1.5 right-1.5 z-2 max-md:hidden">{label}</span>}
          {risk && <RiskMark risk={risk} ctx={ctx} className="absolute bottom-1.5 left-1.5 z-2 max-md:hidden" />}
        </span>
        <span className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-0.5 md:contents">
          <span className="flex min-w-0 flex-wrap content-start items-center gap-x-2 gap-y-1">
            <span data-hero-name className="text-sm leading-5 font-semibold break-words text-fg">
              {s.name}
            </span>
            {/* On a phone the art is too small for the Best label, so it sits beside the name. */}
            {label && <span className="chip chip-accent micro md:hidden">{label}</span>}
            {/* Beside the name, or under a long one: the art keeps only the Best label and the risk. */}
            {mark && <span className="chip micro">{mark}</span>}
            {risk && <RiskMark risk={risk} ctx={ctx} className="md:hidden" />}
          </span>
          <span className="flex items-center justify-between gap-2.5 md:gap-2">
            <span className="flex min-w-0 flex-wrap items-baseline justify-end gap-x-1.5 md:justify-start">
              <span className={`text-lg leading-7 font-semibold tracking-tight tabular-nums md:text-xl md:leading-8 ${s.score < 0 ? "text-dire" : "text-fg"}`}>
                {signed(s.score)}
              </span>
              {/* Only when a checked model gives a win chance: how much this pick moves it. */}
              {entry.gain !== null && (
                <span
                  className={`micro font-semibold tabular-nums ${entry.gain < 0 ? "text-dire" : "text-radiant"}`}
                  title="Change in your team's win chance"
                >
                  {signed(entry.gain)}%
                </span>
              )}
            </span>
            <Strength place={s.place} isWeak={s.score < 0} />
          </span>
          {/* On a phone only the open pick says why; the others are on their cards. */}
          <TileReason entry={entry} ctx={ctx} className={`col-span-full ${isOpen ? "" : "max-md:hidden"}`} />
        </span>
      </button>
      {isOpen && (
        <svg viewBox="0 0 16 8" aria-hidden className={`absolute -bottom-3 left-1/2 h-2 w-4 -translate-x-1/2 max-md:hidden ${isBest ? "text-accent" : "text-line-hover"}`}>
          <path d="M1 1l7 6 7-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {ctx.onPicked && (
        <button
          type="button"
          onClick={() => ctx.onPicked?.(s.heroId)}
          aria-label={`Picked ${s.name}`}
          className={`btn btn-sm max-md:w-9 max-md:px-0 md:w-full ${isBest ? "btn-primary" : "btn-secondary"}`}
        >
          <span className={`flex ${isBest ? "" : "text-radiant"}`}>
            <Icon name="check" />
          </span>
          {/* On a phone the tile is a row, so the button is the check alone; its name is in the label. */}
          <span className="max-md:hidden">Picked</span>
        </button>
      )}
    </li>
  );
}

/** Why a hero is below 0 here: its most negative score part, and the enemy when that part is the matchups. */
function WhyOut({ entry, ctx }: { entry: PickEntry; ctx: PickCtx }) {
  const worst = scoreParts(entry.suggestion.breakdown)
    .filter((p) => p.value < 0)
    .sort((a, b) => a.value - b.value)[0];
  if (!worst) return null;
  const { risk } = entry;
  return (
    <span className="micro flex flex-wrap items-center gap-x-1.5 gap-y-1 text-muted">
      {worst.name} <span className="font-semibold text-dire tabular-nums">{signed(worst.value)}</span>
      {worst.key === "counter" && risk && (
        <>
          <Face id={risk.heroId} hero={ctx.hero} isEnemy />
          <span className="font-medium text-fg">{ctx.hero(risk.heroId).name}</span>
        </>
      )}
    </span>
  );
}

/**
 * The player's heroes that score below 0 in this draft, in the columns the tiles leave: small, dashed and quiet, so a
 * hero that does not fit never takes a full card. Each still opens its card.
 */
function NotThisGame({
  entries,
  span,
  openId,
  onOpen,
  ctx,
}: {
  entries: PickEntry[];
  /** Columns left in the strip. */
  span: number;
  openId: number | null;
  onOpen: (heroId: number) => void;
  ctx: PickCtx;
}) {
  return (
    <section
      aria-labelledby="not-this-game"
      className="flex min-w-0 flex-col gap-3 rounded-lg border border-dashed border-line-control p-3 md:col-span-full xl:col-(--span) xl:row-span-5"
      style={{ "--span": `span ${Math.max(1, span)}` } as CSSProperties}
    >
      <div className="flex flex-col gap-0.5">
        <h3 id="not-this-game" className="micro flex items-center gap-1.5 font-semibold text-fg">
          <span className="flex text-warn">
            <Icon name="alert" />
          </span>
          Not This Game
        </h3>
        <p className="micro text-muted">Your heroes below 0 in this draft</p>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(9.5rem,100%),1fr))] gap-x-4 gap-y-2">
        {entries.map((entry) => {
          const s = entry.suggestion;
          return (
            <li key={s.heroId} className="min-w-0">
              <button
                type="button"
                onClick={() => onOpen(s.heroId)}
                aria-pressed={openId === s.heroId}
                aria-controls="pick-views"
                className={`flex w-full min-w-0 items-start gap-2.5 rounded-md p-1.5 text-left ${openId === s.heroId ? "bg-raised" : "hover:bg-raised"}`}
              >
                <Face id={s.heroId} hero={ctx.hero} size={32} />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span data-hero-name className="text-sm leading-5 font-semibold break-words text-fg">
                      {s.name}
                    </span>
                    <span className="num text-dire">{signed(s.score)}</span>
                  </span>
                  <WhyOut entry={entry} ctx={ctx} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
