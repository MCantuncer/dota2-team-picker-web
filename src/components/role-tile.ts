/**
 * The Role tile, where the role switches what a page shows (Meta, My Heroes): the role's symbol over its name. The
 * chosen tile takes the Lane Cut with a copper edge. See docs/design-system.md, "Role and Rank".
 */
const TILE = "grid min-w-0 rounded-lg ring-1 ring-inset transition-colors duration-(--dur-fast)";
const IDLE = "bg-surface text-muted ring-line-strong hover:bg-hover hover:text-fg";
const CHOSEN = "lane-cut [--cut:12px] [--cut-radius:8px] [--cut-edge:var(--accent-deep)] bg-accent-tint text-accent-bright ring-accent-deep";

/**
 * The tile's classes; the caller adds its own gap and padding. A role's symbol and name sit centred; a tile that is
 * read as lines of text (a Finding Tile) starts them at the left.
 */
export function roleTile(isChosen: boolean, align: "center" | "start" = "center"): string {
  return `${TILE} ${align === "center" ? "justify-items-center" : "justify-items-start text-left"} ${isChosen ? CHOSEN : IDLE}`;
}
