import type { PlayerPlan } from "@/lib/engine/game-plan";
import type { ItemFork } from "@/lib/item-forks";
import { BuildPath, type EnemyItem } from "./build-path";
import { NeutralItems } from "./neutral-items";
import { WhoHurtsYou } from "./who-hurts-you";

interface Art {
  heroName: (id: number) => string;
  /** Wide hero portraits (16:9) by hero id. */
  icons: Record<number, string>;
}

/**
 * The Item Build tab: the Build Path (kits, the core items on one line, each item opening its card), then two Folds:
 * the Neutral Items per tier and Who Hurts You (each threat with its answer). What high-rank wins did when a key item came late opens in that item's card.
 */
export function PlayerItems({
  player,
  heroName,
  icons,
  laneNote,
  forks = [],
  enemyItems = [],
}: Art & { player: PlayerPlan; laneNote?: string; forks?: ItemFork[]; enemyItems?: EnemyItem[] }) {
  const build = player.build;
  if (!build) return <p className="text-sm text-muted">No item data for this hero yet.</p>;
  return (
    <div className="flex min-w-0 flex-col gap-12">
      <BuildPath build={build} heroName={heroName} icons={icons} note={laneNote} forks={forks} enemyItems={enemyItems} />
      {/* The two folds sit together, as one short list under the path. */}
      <div className="flex flex-col gap-4 empty:hidden">
        {player.neutrals && <NeutralItems tiers={player.neutrals} hero={heroName(player.heroId)} position={player.position} />}
        <WhoHurtsYou player={player} heroName={heroName} icons={icons} />
      </div>
    </div>
  );
}
