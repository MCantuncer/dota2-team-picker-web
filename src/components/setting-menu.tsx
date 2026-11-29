"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "./icon";

/**
 * A Setting Menu: one setting of a page folded into a button that shows its value. The button opens a small panel
 * under it holding the setting's own control (its segmented row), so a setting that is chosen once costs the page a
 * button and not a row. A choice closes it; so do Esc, a click outside and a Tab out of it.
 *
 * The panel hangs from the button's left edge and moves left as far as it must to stay inside the nearest
 * `data-menu-bounds` ancestor (the page's content), so it never runs off the screen.
 */

/** Room kept to the screen's edge where no ancestor sets the bounds. */
const EDGE = 16;
export function SettingMenu({
  label,
  valueName,
  face,
  children,
  note,
  tour,
  className = "",
  panelClassName = "",
}: {
  /** The setting's name ("Rank"). With the value it names the button: "Rank: Ancient". */
  label: string;
  /** The chosen value in words ("Ancient"). */
  valueName: string;
  /** What the button shows: the value as text, as its symbol, or both. */
  face: ReactNode;
  /** The setting's control. Call `close` after a choice. */
  children: (close: () => void) => ReactNode;
  /** A line under the control, such as why it is locked (a phone can't hover for a tooltip). */
  note?: string;
  /** The page tour's name for this setting. */
  tour?: string;
  /** For the wrapper: its place in the page's layout. */
  className?: string;
  /** For the panel: a width, where the control inside needs one (a row that shares the screen's width on a phone). */
  panelClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  /** How far the panel is moved from the button's left edge to stay inside its bounds, in px. */
  const [shift, setShift] = useState(0);

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const from = root.current?.getBoundingClientRect();
      const width = panel.current?.offsetWidth;
      if (!from || width === undefined) return;
      const bounds = root.current?.closest("[data-menu-bounds]")?.getBoundingClientRect();
      const min = bounds?.left ?? EDGE;
      const max = (bounds?.right ?? document.documentElement.clientWidth - EDGE) - width;
      setShift(Math.round(Math.max(min, Math.min(from.left, max)) - from.left));
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open]);

  // Opening moves focus to the chosen value, so the keyboard starts from it.
  useEffect(() => {
    if (!open) return;
    const choices = panel.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)");
    const chosen = [...(choices ?? [])].find((b) => b.getAttribute("aria-pressed") === "true");
    (chosen ?? choices?.[0])?.focus();
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  /** Counts the closes that hand focus back to the button (a choice, Esc), so the effect below runs for each. */
  const [handBack, setHandBack] = useState(0);
  useEffect(() => {
    if (handBack) button.current?.focus();
  }, [handBack]);

  const close = () => {
    setOpen(false);
    setHandBack((n) => n + 1);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !open) return;
    // Esc closes this menu and nothing else on the page.
    e.preventDefault();
    e.stopPropagation();
    close();
  };

  return (
    <div
      ref={root}
      data-tour={tour}
      className={`relative flex ${className}`}
      onKeyDown={onKeyDown}
      // Tab out of the menu closes it. A click on the panel's own padding moves focus nowhere and keeps it open.
      onBlur={(e) => {
        if (e.relatedTarget && !root.current?.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${label}: ${valueName}`}
        title={label}
        onClick={() => setOpen((o) => !o)}
        className="btn btn-secondary btn-sm gap-1.5 aria-expanded:shadow-[inset_0_0_0_1px_var(--accent)]"
      >
        {face}
        <span aria-hidden className={`text-muted transition-transform ${open ? "rotate-180" : ""}`}>
          <Icon name="chevronDown" />
        </span>
      </button>
      <div
        ref={panel}
        id={panelId}
        hidden={!open}
        // Lit with the button while the page tour is on this setting.
        data-tour-part=""
        style={{ left: shift }}
        className={`absolute top-full z-30 mt-2 w-max max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-xl border border-line-strong bg-surface p-2 shadow-xl shadow-black/40 ${open ? "flex" : ""} ${panelClassName}`}
      >
        {children(close)}
        {note && <p className="px-1 text-xs text-muted">{note}</p>}
      </div>
    </div>
  );
}
