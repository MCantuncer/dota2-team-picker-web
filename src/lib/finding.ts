/**
 * A panel's finding as its Finding Tile shows it: one number and what it counts ("+0.2", "Points Ahead of the Best
 * Simple Rule"). It is the panel's title as a figure, from the same rule, so the tile and the title never disagree.
 */
export interface Finding {
  number: string;
  unit: string;
}
