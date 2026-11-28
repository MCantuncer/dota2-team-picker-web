"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore, type MouseEvent } from "react";
import { isLineFilled, NIGHT_START, nightStages, stageInView, type Night, type Stage, type StageKey } from "@/lib/night-stages";
import { Icon } from "./icon";

/*
 * The night the Draft page is on. The board knows it (it holds the draft) and the rail shows it, but the rail sits
 * above the page's column, outside the board, so the board reports here and the rail listens.
 */
let night: Night = NIGHT_START;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const report = (next: Night) => {
  night = next;
  for (const listener of listeners) listener();
};

/** Called by the draft board: tells the Night Rail how far the night is. The rail starts over when the board goes. */
export function useNightReport(picked: number, guide: boolean, result: { draftId: string; won: boolean } | null) {
  const draftId = result?.draftId ?? null;
  const won = result?.won ?? false;
  useEffect(() => {
    report({ picked, guide, report: draftId ? { href: `/reports/${draftId}`, won } : null });
  }, [picked, guide, draftId, won]);
  useEffect(() => () => report(NIGHT_START), []);
}

/** A part of the page counts as being read once its top is this close to the top of the screen: just under the rail. */
const READ_LINE = 160;
const watchScroll = (onChange: () => void) => {
  window.addEventListener("scroll", onChange, { passive: true });
  window.addEventListener("resize", onChange);
  return () => {
    window.removeEventListener("scroll", onChange);
    window.removeEventListener("resize", onChange);
  };
};
const stageOnScreen = () => {
  // At the foot of the page the last part cannot rise to the line any more, so there every part on screen counts.
  const room = document.documentElement.scrollHeight - window.innerHeight;
  const isAtFoot = room > 0 && window.scrollY >= room - 2;
  return stageInView((id) => document.getElementById(id)?.getBoundingClientRect().top ?? null, isAtFoot ? window.innerHeight : READ_LINE);
};

/** Moves the page to a stage's part and puts the keyboard there, so Tab carries on from what is now on screen. */
function moveTo(e: MouseEvent<HTMLAnchorElement>, id: string) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const part = document.getElementById(id);
  if (!part) return;
  e.preventDefault();
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  part.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  part.focus({ preventScroll: true });
}

/**
 * The Night Rail: the four stages of one night of Dota (Draft, Horn, Game, Review) as steps under the top bar of
 * the Draft page. It stays on screen, says how far the night is, lights the stage being read, and a click moves to
 * that part of the page. A stage that is not open yet is dimmed. See docs/design-system.md, Night Rail.
 */
export function NightRail() {
  const now = useSyncExternalStore(
    subscribe,
    () => night,
    () => NIGHT_START,
  );
  const reading = useSyncExternalStore<StageKey>(watchScroll, stageOnScreen, () => "draft");
  const stages = nightStages(now);

  return (
    <nav aria-label="Your Night" className="night-rail sticky top-16 z-30 border-b border-line bg-bg">
      <ol className="page flex h-13 items-center md:h-16">
        {stages.map((stage, i) => {
          const next = stages[i + 1];
          return (
            <li key={stage.key} className={`flex items-center ${next ? "flex-auto" : "flex-none"}`}>
              <Step stage={stage} isCurrent={stage.key === reading} />
              {next && (
                <span
                  aria-hidden
                  className={`mx-1 h-0.5 min-w-2 flex-1 rounded-xs max-[359px]:hidden md:mx-4 md:min-w-6 ${isLineFilled(stage, next) ? "bg-accent opacity-70" : "bg-line-strong"}`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function Step({ stage, isCurrent }: { stage: Stage; isCurrent: boolean }) {
  const className = "group flex min-h-11 flex-none items-center gap-1.5 rounded-md md:gap-2.5";
  const body = (
    <>
      <span
        aria-hidden
        className={`flex size-6 flex-none items-center justify-center rounded-md text-xs font-semibold md:size-7 ${
          isCurrent ? "bg-accent text-on-accent" : `ring-1 ring-inset ring-line-hover ${stage.done ? "bg-raised text-accent" : "text-muted"}`
        }`}
      >
        {stage.done && !isCurrent ? <Icon name="check" /> : stage.step}
      </span>
      <span className="flex flex-col leading-tight">
        <span className={`whitespace-nowrap text-sm font-semibold transition-colors ${isCurrent ? "text-fg" : `text-muted ${stage.href ? "group-hover:text-fg" : ""}`}`}>
          {stage.label}
        </span>{" "}
        <span className="whitespace-nowrap text-xs text-muted max-md:sr-only">{stage.caption}</span>
      </span>
    </>
  );

  // Not open yet: a link that goes nowhere, said as such, and dimmed.
  if (!stage.href)
    return (
      <a role="link" aria-disabled="true" className={`${className} opacity-45`}>
        {body}
      </a>
    );
  if (!stage.href.startsWith("#"))
    return (
      <Link href={stage.href} className={className}>
        {body}
      </Link>
    );
  const id = stage.href.slice(1);
  return (
    <a href={stage.href} onClick={(e) => moveTo(e, id)} aria-current={isCurrent ? "step" : undefined} className={className}>
      {body}
    </a>
  );
}
