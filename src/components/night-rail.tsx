"use client";

import Link from "next/link";
import { useEffect, useRef, useSyncExternalStore, type MouseEvent } from "react";
import { isLineFilled, NIGHT_START, nightStages, STAGE_ID, stepFromHash, type Night, type NightStep, type Stage } from "@/lib/night-stages";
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

/*
 * The step on screen. Draft, Horn and Game are views of the Draft page, one at a time, so a step is a screen and not
 * a long way down the page. The address names it (`#stage-horn`, `#stage-game`), so Back, a reload and a link keep it.
 */
const stepListeners = new Set<() => void>();
const watchStep = (listener: () => void) => {
  stepListeners.add(listener);
  window.addEventListener("hashchange", listener);
  window.addEventListener("popstate", listener);
  return () => {
    stepListeners.delete(listener);
    window.removeEventListener("hashchange", listener);
    window.removeEventListener("popstate", listener);
  };
};
const stepInAddress = () => stepFromHash(window.location.hash);
const writeStep = (step: NightStep, how: "pushState" | "replaceState") => {
  window.history[how](null, "", step === "draft" ? window.location.pathname + window.location.search : `#${STAGE_ID[step]}`);
  for (const listener of stepListeners) listener();
};

/** Opens a step of the night. False when it was open already. */
export function showNightStep(step: NightStep): boolean {
  if (stepInAddress() === step) return false;
  writeStep(step, "pushState");
  return true;
}

/** Starts a step at its top and puts the keyboard on it, so Tab carries on from what is now on screen. */
export function focusNightStep(step: NightStep) {
  window.scrollTo({ top: 0 });
  document.getElementById(STAGE_ID[step])?.focus({ preventScroll: true });
}

/** The step on screen. Without the game guide there is only Draft, whatever the address says. */
function useStepOnScreen(guide: boolean): NightStep {
  const step = useSyncExternalStore<NightStep>(watchStep, stepInAddress, () => "draft");
  return guide ? step : "draft";
}

/**
 * Called by the draft board: the step of the night to show. When the guide goes (a hero was taken out, a new draft),
 * the address goes back to Draft, so the next finished draft opens on its Game On Stage.
 */
export function useNightStep(guide: boolean): NightStep {
  const hadGuide = useRef(false);
  useEffect(() => {
    if (hadGuide.current && !guide && stepInAddress() !== "draft") writeStep("draft", "replaceState");
    hadGuide.current = guide;
  }, [guide]);
  return useStepOnScreen(guide);
}

function open(e: MouseEvent<HTMLAnchorElement>, step: NightStep) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  // A step that is open already goes back to its top; a new one is put there by the board once it is drawn.
  if (!showNightStep(step)) focusNightStep(step);
}

/**
 * The Night Rail: the four stages of one night of Dota (Draft, Horn, Game, Review) as steps under the top bar of
 * the Draft page. It stays on screen, says how far the night is and lights the step on screen. Draft, Horn and Game
 * are views of this page: a click swaps what is on screen, it does not move down the page. A stage that is not open
 * yet is dimmed. See docs/design-system.md, Night Rail.
 */
export function NightRail() {
  const now = useSyncExternalStore(
    subscribe,
    () => night,
    () => NIGHT_START,
  );
  const onScreen = useStepOnScreen(now.guide);
  const stages = nightStages(now);

  return (
    <nav aria-label="Your Night" data-tour="night-rail" className="night-rail sticky top-16 z-30 border-b border-line bg-bg">
      <ol className="page flex h-13 items-center md:h-16">
        {stages.map((stage, i) => {
          const next = stages[i + 1];
          return (
            <li key={stage.key} className={`flex items-center ${next ? "flex-auto" : "flex-none"}`}>
              <Step stage={stage} isCurrent={stage.key === onScreen} />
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
  const step = stepFromHash(stage.href);
  return (
    <a href={stage.href} onClick={(e) => open(e, step)} aria-current={isCurrent ? "step" : undefined} className={className}>
      {body}
    </a>
  );
}

/**
 * The way on at the foot of a step: the next step of the night as one wide control, with the rail's own number,
 * name and status, so the page never just ends.
 */
export function NextStep({ to }: { to: Exclude<NightStep, "draft"> }) {
  const now = useSyncExternalStore(
    subscribe,
    () => night,
    () => NIGHT_START,
  );
  const stage = nightStages(now).find((s) => s.key === to);
  if (!stage?.href) return null;
  return (
    <a
      href={stage.href}
      onClick={(e) => open(e, to)}
      className="group flex min-h-16 items-center gap-4 rounded-xl border border-line-strong bg-bg px-4 py-3 transition-colors hover:border-line-hover hover:bg-raised sm:px-5"
    >
      <span aria-hidden className="flex size-7 flex-none items-center justify-center rounded-md bg-accent text-xs font-semibold text-on-accent">
        {stage.step}
      </span>
      <span className="flex min-w-0 flex-1 flex-col leading-tight">
        <span className="micro text-muted">Next</span>{" "}
        <span className="text-base font-semibold text-fg">
          {stage.label}: {stage.caption}
        </span>
      </span>
      <span aria-hidden className="flex-none text-muted transition-colors group-hover:text-fg">
        <Icon name="chevronRight" />
      </span>
    </a>
  );
}
