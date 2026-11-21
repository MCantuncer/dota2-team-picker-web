import type { ReactNode } from "react";
import { PageStage } from "@/components/page-stage";
import type { Side } from "@/lib/draft-reader/geometry";
import type { WinRange } from "@/lib/engine/win-range";
import { STAGE_ID } from "@/lib/night-stages";
import { ChanceBar, EdgeParts, type DraftOdds } from "./better-chance";
import { DoneTeam, GameStart, type DoneHero, type GameControls } from "./start-game";

interface GameOnStageProps {
  /** The draft's finding, from its own numbers (draftVerdictTitle). */
  title: string;
  /** The player's lane in one sentence (laneLine); left out when the plan has no lane for them. */
  line: string | null;
  /** Short facts beside the name: the patch, the player's role, the rank. */
  facts: ReactNode;
  /** Both teams in position order. */
  ours: DoneHero[];
  theirs: DoneHero[];
  /** The player's side; null when unknown, so the teams are named Your Team and Enemy. */
  side: Side | null;
  /** The finished draft's odds, for the bar and the edge's three parts. */
  odds: DraftOdds;
  /** What teams with drafts like this won, when the side is known and the snapshot has it. */
  range: WinRange | null;
  /** Start Game for a signed-in player's saved board. */
  game: GameControls | null;
  /** The scene's buttons: Edit Draft, New Draft and the page tour. */
  actions: ReactNode;
}

/**
 * Game On: what the Draft page opens with once all ten heroes are in. The Stage of the reading pages, with the
 * draft's finding as the title, the player's lane as the line, the edge bar and its three parts under it, and the
 * ten heroes in two lines beside it, Radiant first as in Dota. The picking tools step aside for it; Edit Draft
 * brings them back. See docs/design-system.md, Game On.
 */
export function GameOnStage({ title, line, facts, ours, theirs, side, odds, range, game, actions }: GameOnStageProps) {
  const isDire = side === "dire";
  // With the side known the teams carry Dota's names and colours, and say whose they are beside it.
  const ourTeam = <DoneTeam key="ours" name={side === null ? "Your Team" : isDire ? "Dire" : "Radiant"} whose={side === null ? undefined : "Your Team"} heroes={ours} />;
  const theirTeam = (
    <DoneTeam key="theirs" name={side === null ? "Enemy" : isDire ? "Radiant" : "Dire"} whose={side === null ? undefined : "Enemy"} heroes={theirs} isEnemy />
  );
  return (
    <div id={STAGE_ID.draft} tabIndex={-1} className="flex scroll-mt-48 flex-col gap-6 outline-none">
      <PageStage
        name="Game On"
        facts={facts}
        title={title}
        isWideFigure
        // Two lines from a tablet up; on a phone the teams are two lists side by side, with every name in full.
        figure={<div className="grid grid-cols-2 gap-5 sm:max-w-136 sm:grid-cols-1">{isDire ? [theirTeam, ourTeam] : [ourTeam, theirTeam]}</div>}
        detail={
          <div data-tour="game-on-edge" className="mt-3 flex max-w-136 flex-col gap-5">
            <ChanceBar now={odds} side={side ?? "radiant"} range={range} />
            <EdgeParts now={odds} side={side ?? "radiant"} range={range} />
          </div>
        }
        actions={actions}
      >
        {line}
      </PageStage>
      {game && <GameStart game={game} />}
    </div>
  );
}
