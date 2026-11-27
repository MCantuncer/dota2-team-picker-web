"use client";

import { createContext, useContext, useId, useMemo, useState, type ReactNode } from "react";
import { Icon } from "./icon";

interface Folds {
  open: ReadonlySet<string>;
  toggle: (name: string) => void;
}

const FoldsContext = createContext<Folds | null>(null);

/**
 * Remembers which folds are open for everything inside it, by name. Put it around a place whose parts come and go
 * (seats, answers, steps), so a fold the player opened is still open when they come back to it.
 */
export function FoldsProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());
  const folds = useMemo<Folds>(
    () => ({
      open,
      toggle: (name) =>
        setOpen((was) => {
          const next = new Set(was);
          if (!next.delete(name)) next.add(name);
          return next;
        }),
    }),
    [open],
  );
  return <FoldsContext.Provider value={folds}>{children}</FoldsContext.Provider>;
}

const TONES = {
  /** On the page itself. */
  page: "bg-surface ring-line hover:bg-raised",
  /** Inside a panel that is already on `surface`. */
  panel: "bg-bg ring-line hover:ring-line-hover",
};

/**
 * A Fold: a panel the player reads once a game, closed to one line that still says its main fact, so the page stays
 * short without hiding what matters. The line is the panel's own heading and opens it in place; open, the fact gives
 * way to the panel's note. See docs/design-system.md, Fold.
 */
export function Fold({
  name,
  title,
  fact,
  note,
  level = 3,
  tone = "page",
  children,
}: {
  /** The fold's key in a FoldsProvider; without one the fold remembers by itself while it is on the page. */
  name: string;
  title: string;
  /** The panel's main fact from this game, shown while it is closed. Text and small pictures only: it sits in a button. */
  fact: ReactNode;
  /** What the panel is, in a few words, shown while it is open. */
  note?: string;
  level?: 2 | 3 | 4;
  tone?: keyof typeof TONES;
  children: ReactNode;
}) {
  const shared = useContext(FoldsContext);
  const [own, setOwn] = useState(false);
  const isOpen = shared ? shared.open.has(name) : own;
  const id = useId();
  const Heading = `h${level}` as const;
  return (
    <section aria-labelledby={`${id}-title`} className="flex min-w-0 flex-col gap-4">
      <Heading>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={`${id}-body`}
          onClick={() => (shared ? shared.toggle(name) : setOwn(!own))}
          className={`flex min-h-13 w-full items-center gap-4 rounded-xl px-4 py-3 text-left ring-1 ring-inset transition-colors ${TONES[tone]}`}
        >
          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2">
            <span id={`${id}-title`} className="text-lg font-semibold tracking-[-0.02em] text-fg">
              {title}
            </span>{" "}
            <span className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5 text-sm font-normal text-muted">{isOpen ? note : fact}</span>
          </span>
          <span aria-hidden className={`flex-none text-muted transition-transform ${isOpen ? "rotate-180" : ""}`}>
            <Icon name="chevronDown" />
          </span>
        </button>
      </Heading>
      {isOpen && <div id={`${id}-body`}>{children}</div>}
    </section>
  );
}
