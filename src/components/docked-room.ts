/** The air between the page's last line and a card docked under it, on top of the card's own 16px from the dock. */
const AIR = 12;

/**
 * A ref for a card docked at the bottom of the screen (`fixed bottom-dock`). While the card is up, a phone's page
 * keeps the card's height as room under itself (`--docked` in globals.css), so its last lines can be scrolled clear
 * of the card. Without it a short page ends under the card and whatever is there cannot be reached.
 */
export function dockedRoom(card: HTMLElement | null) {
  if (!card) return;
  const root = document.documentElement;
  const measure = () => root.style.setProperty("--docked", `${Math.ceil(card.getBoundingClientRect().height) + 16 + AIR}px`);
  measure();
  // The card's height changes with its text (the question, then the note that the hero was added).
  const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
  watch?.observe(card);
  return () => {
    watch?.disconnect();
    root.style.removeProperty("--docked");
  };
}
