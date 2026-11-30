/**
 * Hero pool cards: "Add Monkey King to your carry heroes?", opened by the backend's trends job
 * from the player's own recent games. The card's words come from the backend, fixed when it opened.
 */

/** A card ready to show. */
export interface PoolCard {
  id: string;
  heroId: number;
  position: number;
  question: string;
  reason: string;
}

/** One pool_suggestions row, as the site reads it. */
export interface PoolCardRow {
  id: string;
  hero_id: number;
  position: number;
  status: string;
  question: string;
  reason: string;
  snooze_until: string | null;
}

/** Position names inside a sentence (pos 1 to 5). */
export const POSITION_WORDS: Record<number, string> = {
  1: "carry",
  2: "mid",
  3: "offlane",
  4: "soft support",
  5: "hard support",
};

/** Pages where a card would get in the way: the draft, and the sign in and join flows. */
const HIDDEN_PREFIXES = ["/draft", "/login", "/signup", "/invite", "/join"];

/** True on pages that never show a docked card (the hero pool card, the game check-in away from the draft). */
export function isPoolCardHidden(pathname: string): boolean {
  return HIDDEN_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/**
 * True on My Heroes, which lists every suggestion on its position: the hero pool card there would ask the same
 * thing twice. Only that card stays away; the game check-in still shows, and Your Games under it still gets the card.
 */
export function isPoolAskedOnPage(pathname: string): boolean {
  return pathname === "/my-heroes";
}

/**
 * My Heroes tells the card in the corner that its question was answered on the page, so the card does not ask
 * it again on the next page (the card's own data is only read anew on a full page load).
 */
const ANSWERED_EVENT = "pool-card-answered";

/** Say that this card was answered somewhere other than the corner card. */
export function announcePoolCardAnswered(id: string) {
  window.dispatchEvent(new CustomEvent<string>(ANSWERED_EVENT, { detail: id }));
}

/** Call `onAnswered` when this card is answered elsewhere. Returns the cleanup. */
export function onPoolCardAnswered(id: string, onAnswered: () => void): () => void {
  const listen = (e: Event) => {
    if ((e as CustomEvent<string>).detail === id) onAnswered();
  };
  window.addEventListener(ANSWERED_EVENT, listen);
  return () => window.removeEventListener(ANSWERED_EVENT, listen);
}

/** Cards are behind a flag until the coverage looks good (NEXT_PUBLIC_POOL_CARDS=on). */
export function poolCardsEnabled(): boolean {
  return process.env.NEXT_PUBLIC_POOL_CARDS === "on";
}

/**
 * The card to show now: an open one, or a snoozed one whose snooze ran out. Rows come newest
 * first, so the newest due card wins. Rows with an unknown position are skipped.
 */
export function dueCard(rows: PoolCardRow[], now: number): PoolCard | null {
  const row = rows.find(
    (r) =>
      POSITION_WORDS[r.position] !== undefined &&
      (r.status === "open" || (r.status === "snoozed" && r.snooze_until !== null && Date.parse(r.snooze_until) <= now)),
  );
  return row ? { id: row.id, heroId: row.hero_id, position: row.position, question: row.question, reason: row.reason } : null;
}

/** Every card still waiting for an answer (open or snoozed), for My Heroes, which shows them all. */
export function liveCards(rows: PoolCardRow[]): PoolCard[] {
  return rows
    .filter((r) => POSITION_WORDS[r.position] !== undefined && (r.status === "open" || r.status === "snoozed"))
    .map((r) => ({ id: r.id, heroId: r.hero_id, position: r.position, question: r.question, reason: r.reason }));
}

/**
 * When My Heroes makes its lists anew from the server: after the suggestions switch changes, and after a fill
 * finishes. Never because a card was answered: the page already shows that answer, and a refresh that reads the
 * tables while the answer is being saved would bring back half of it (the hero without its position, or neither).
 */
export function heroListsKey(suggestionsOff: boolean, fillDoneAt: string | null): string {
  return `${suggestionsOff ? "off" : "on"}|${fillDoneAt ?? ""}`;
}
