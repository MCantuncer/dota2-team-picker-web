"use client";

import Image from "next/image";
import { Flag } from "@/components/flag";
import { HeroPortrait } from "@/components/hero-frame";
import { ItemButton } from "@/components/item-card";
import { PositionIcon } from "@/components/position-icon";
import { POSITION_NAMES } from "@/lib/draft";
import { change, signed, type RoleHero } from "@/lib/meta";
import type { MetaHero } from "./meta-board";
import type { ItemArt } from "./meta-hero-extras";

/** Bars of the role items run to this share, in percent. */
const ITEM_BAR_TOP = 50;

/** From xl the second to fourth hero of a role are small rows, so their frames take the cut of a 36px frame. */
const ROW_CUT = "xl:[--cut:7px]! xl:[--cut-radius:6px]!";

/** The items that end most of a role's games, each with its share as a bar, new items marked. */
export function RoleItems({ items, art }: { items: { id: number; share: number; isNew: boolean }[]; art: ItemArt }) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {items.map((i) => {
        const it = art[i.id];
        return (
          <li key={i.id} className="grid">
            <ItemButton card={{ itemId: i.id, name: it?.name, img: it?.image }} label={`${it?.name ?? "Item"}, ${Math.round(i.share)}% of games`} className="grid w-full rounded-lg">
              <span className="grid grid-cols-[3.25rem_minmax(0,1fr)] grid-rows-[1fr_auto] items-center gap-x-3 gap-y-1.5 rounded-lg bg-surface p-3 text-left ring-1 ring-inset ring-line-strong">
                {it ? (
                  <Image src={it.image} alt="" width={88} height={64} className="row-span-2 aspect-[50/36] w-full rounded-md object-cover" />
                ) : (
                  <span className="row-span-2 block aspect-[50/36] w-full rounded-md bg-raised" />
                )}
                <span className="flex flex-wrap items-baseline gap-x-2 self-end text-sm font-medium leading-tight text-fg">
                  {it?.name ?? "Item"}
                  {i.isNew && (
                    <Flag kind="note" className="text-xs">
                      New
                    </Flag>
                  )}
                </span>
                <span className="grid grid-cols-[minmax(0,1fr)_2.25rem] items-center gap-2 self-start text-right text-sm tabular-nums text-muted">
                  <span className="relative h-1.5 rounded-xs bg-line-strong">
                    <span className="absolute inset-y-0 left-0 rounded-xs bg-accent" style={{ width: `${Math.min(100, (i.share / ITEM_BAR_TOP) * 100)}%` }} />
                  </span>
                  {Math.round(i.share)}%
                </span>
              </span>
            </ItemButton>
          </li>
        );
      })}
    </ul>
  );
}

function RateLine({ h }: { h: RoleHero }) {
  const d = change(h.rate, "win");
  return (
    <span className="flex items-baseline gap-2 text-sm tabular-nums">
      <b className="font-semibold text-fg">{h.rate.win.toFixed(1)}%</b>
      <span className={d === null ? "text-muted" : d >= 0 ? "text-radiant" : "text-dire"}>{d === null ? "New" : signed(d)}</span>
    </span>
  );
}

/**
 * A row of the five columns: the portrait beside the name. Every row is as tall as a name on two lines ("Legion
 * Commander"), so the rows of the five columns stay level whichever names they hold.
 */
const ROW = "xl:min-h-16 xl:grid-cols-[4rem_minmax(0,1fr)] xl:items-center xl:gap-x-2.5";

/**
 * On a phone a role is one line: the leader's portrait (--p wide), its name and rate, then three faces (--f wide).
 * Both shrink in two steps so the longest word of any hero name ("Dawnbreaker", 102px) fits down to a 320px screen, and grow once for a small tablet.
 */
const PHONE_SIZES = "[--f:1.75rem] [--p:2.75rem] min-[360px]:[--f:2rem] min-[360px]:[--p:4rem] min-[390px]:[--f:2.25rem] min-[390px]:[--p:5rem] min-[520px]:[--f:3rem] min-[520px]:[--p:7rem]";
const PHONE_LINE = "max-md:grid-cols-[var(--p)_minmax(0,1fr)_repeat(3,var(--f))] max-md:items-center max-md:gap-x-1 min-[390px]:max-md:gap-x-1.5";
/** On a phone the frames are small, so they take the cut of a small frame. */
const PHONE_CUT = "max-md:[--cut:7px]! max-md:[--cut-radius:6px]! min-[390px]:max-md:[--cut:9px]!";

/**
 * The top four of each role. On the widest screens five columns: the leader big, the next three as rows. Below
 * that each role is a row of four tiles. On a phone (Leader and Three) the roles share one panel, a line a role:
 * the leader with its name and rate, the next three as faces with their win rates.
 */
export function MetaGlance({
  roles,
  heroes,
  onRole,
  onSelect,
}: {
  /** Per role 1 to 5, its leaders, best first. */
  roles: RoleHero[][];
  heroes: Map<number, MetaHero>;
  onRole: (role: number) => void;
  onSelect: (id: number) => void;
}) {
  return (
    <div className="grid max-md:divide-y max-md:divide-line max-md:rounded-xl max-md:border max-md:border-line max-md:bg-surface max-md:px-3 max-md:py-1 md:gap-3 xl:grid-cols-5">
      {roles.map((leaders, r) => {
        const has = leaders.length > 0;
        return (
          <section key={r} className={`grid min-w-0 content-start max-md:py-3 md:gap-3 md:rounded-xl md:border md:border-line md:bg-surface md:p-3.5 ${PHONE_SIZES} ${has ? "" : "max-md:gap-1"}`}>
            {/* On a phone the role sits over the leader's name, in the space the name leaves for it. */}
            <h3 className={has ? "max-md:z-10 max-md:col-start-1 max-md:row-start-1 max-md:ml-[calc(var(--p)+0.625rem)] max-md:self-start max-md:justify-self-start" : ""}>
              <button
                type="button"
                onClick={() => onRole(r + 1)}
                aria-label={`Open ${POSITION_NAMES[r]} Leaders`}
                className="flex items-center gap-2 rounded-md font-semibold text-accent-bright hover:text-fg max-md:min-h-6 max-md:gap-1.5 max-md:whitespace-nowrap max-md:text-xs"
              >
                <PositionIcon position={r + 1} size={22} className="max-md:size-4" />
                {POSITION_NAMES[r]}
              </button>
            </h3>
            {!has ? (
              <p className="text-sm text-muted">Too few games at this rank yet.</p>
            ) : (
              <ul className={`grid max-md:col-start-1 max-md:row-start-1 md:grid-cols-4 md:gap-3 xl:grid-cols-1 ${PHONE_LINE}`}>
                {leaders.slice(0, 4).map((h, i) => {
                  const hero = heroes.get(h.rate.id);
                  if (!hero) return null;
                  const row = i > 0;
                  return (
                    <li key={h.rate.id} className={row ? "" : "max-md:col-span-2 max-md:pr-2"}>
                      <button
                        type="button"
                        onClick={() => onSelect(h.rate.id)}
                        aria-label={`${hero.name}, ${h.rate.win.toFixed(1)}% win rate. Open ${hero.name}`}
                        className={`grid w-full gap-1.5 rounded-lg text-left hover:brightness-125 ${row ? `max-md:justify-items-center max-md:gap-1 ${ROW}` : "max-md:grid-cols-[var(--p)_minmax(0,1fr)] max-md:items-center max-md:gap-x-2.5"}`}
                      >
                        <HeroPortrait portrait={hero.image} size={100} className={row ? `max-md:hidden! ${ROW_CUT}` : PHONE_CUT} />
                        {row && <HeroPortrait portrait={hero.image} size={36} isFace className="md:hidden!" />}
                        <span className={`grid gap-0.5 ${row ? "max-md:hidden" : "max-md:pt-6"}`}>
                          <span className={`text-base leading-tight text-fg ${row ? "" : "max-md:font-semibold xl:font-semibold"}`}>{hero.name}</span>
                          <RateLine h={h} />
                        </span>
                        {row && <span className="text-xs leading-none tabular-nums text-muted md:hidden">{h.rate.win.toFixed(1)}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
