import { Icon } from "@/components/icon";
import type { PatchNotice } from "@/lib/patch-notice";

/** The id the chip opens: put it on the element that holds the notice. */
export const PATCH_NOTICE_ID = "patch-notice";

/**
 * The patch notice closed to a chip beside the Draft title, so it costs no line of the page: the patch and its day.
 * A press opens the full notice under the header, and another closes it.
 */
export function PatchChip({ notice, isOpen, onToggle }: { notice: PatchNotice; isOpen: boolean; onToggle: () => void }) {
  const newest = notice.release ?? notice;
  return (
    <button
      type="button"
      aria-expanded={isOpen}
      aria-controls={PATCH_NOTICE_ID}
      onClick={onToggle}
      className="chip chip-accent h-7 cursor-pointer gap-1.5 px-2.5 text-sm"
    >
      <span className="sr-only">New Patch</span> <span className="num font-semibold">{newest.name}</span> <span>Day {newest.day}</span>
      <span aria-hidden className={`transition-transform ${isOpen ? "rotate-180" : ""}`}>
        <Icon name="chevronDown" />
      </span>
    </button>
  );
}

/**
 * Opened from the patch chip, under the Draft header while a patch is young: the patch number on a copper tile, its
 * day, how many of its own games the picks use, and a bar of how much of the pick data is from this patch. Item and skill builds come from
 * STRATZ, whose windows still reach back past the patch, so the line says so. After a letter patch (7.42a) the tile
 * and day are the letter patch's, and the line says its games weigh more.
 */
export function NewPatchNotice({ notice }: { notice: PatchNotice }) {
  const percent = Math.round(notice.share * 100);
  const newest = notice.release ?? notice;
  return (
    <section
      id={PATCH_NOTICE_ID}
      aria-label={`New Patch ${newest.name}`}
      className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 rounded-xl bg-surface p-3 ring-1 ring-inset ring-line sm:grid-cols-[auto_minmax(0,1fr)_14rem]"
    >
      <span className="num flex h-12 min-w-12 px-2 items-center justify-center rounded-lg bg-accent-tint text-base font-semibold text-accent ring-1 ring-inset ring-accent-deep">
        {newest.name}
      </span>
      <p className="flex min-w-0 flex-col gap-0.5 leading-tight">
        <span className="font-semibold text-fg">
          New Patch, Day {newest.day}
        </span>
        <span className="text-sm text-muted">
          Picks use{" "}
          <span className="num text-fg">
            {notice.patchGames.toLocaleString("en-US")}
          </span>{" "}
          ranked games from {notice.name}
          {notice.release ? `, weighing ${notice.release.name} games more` : ""}
          . Item and skill builds still include older games.
        </span>
      </p>
      <div className="flex flex-col gap-1.5 max-sm:col-span-2">
        <div className="flex items-baseline justify-between gap-3">
          <span className="micro text-muted">
            Pick Data from {notice.name}
          </span>
          <span className="num text-sm font-semibold text-fg">{percent}%</span>
        </div>
        <span
          role="meter"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label={`Pick data from ${notice.name}`}
          className="relative h-1.5 overflow-hidden rounded-xs bg-raised"
        >
          <span
            className="absolute inset-y-0 left-0 bg-accent"
            style={{ width: `${percent}%` }}
          />
        </span>
      </div>
    </section>
  );
}
