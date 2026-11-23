import type { ReactNode } from "react";
import type { GamePlan } from "@/lib/engine/game-plan";
import type { Snapshot } from "@/lib/engine/types";
import { ChapterCards } from "./chapter-cards";
import { keyItemLateLine } from "./lane-board";
import { PlayerView, type SimilarDraft } from "./player-view";
import type { EnemyItem } from "./build-path";
import { itemArt, StoryTimeline } from "./story-timeline";
import { ThreatPlanPanel } from "./threat-plan-panel";
import { FoldsProvider } from "./fold";
import { ItemCardProvider } from "./item-card";
import type { DraftThreat } from "@/lib/engine/threat-plan";
import { STAGE_ID, type NightStep } from "@/lib/night-stages";
import { afterLane } from "@/lib/story-axis";

export interface GameStoryPanelProps {
  plan: GamePlan;
  /**
   * The step of the night on screen: Horn shows the first 10 minutes, Game the four answers. Null while the Draft
   * step is up: the guide stays in the page but hidden, so the seat and the answer picked are kept between steps.
   */
  step: Exclude<NightStep, "draft"> | null;
  heroName: (id: number) => string;
  /** Wide hero portraits (16:9) by hero id; heroes without one show their name only. */
  icons: Record<number, string>;
  /** Who plays each position (index 0 = pos 1), when known. */
  playerNames: (string | null)[];
  /** The viewer's position: their hero's tab comes first and starts open. */
  myPosition?: number;
  /** Shown beside the heading, such as the page's tour. */
  action?: ReactNode;
  /** Each hero's abilities, for the skill order icons. */
  abilities?: Snapshot["heroAbilities"];
  /** Shop items, for the item art on the Story timeline. */
  items?: Snapshot["items"];
  /** Neutral items, for their cards on the Item Build. */
  neutrals?: NonNullable<Snapshot["neutrals"]>["items"];
  /** Skill build slices, for each player's item paths (If It Is Late, in a core item's detail). */
  skillBuilds?: Snapshot["skillBuilds"];
  /** Game plans against the dangerous enemy cores, most dangerous first; each takes his line in Danger Heroes. */
  threats?: DraftThreat[];
  /** The finished draft, for each hero's Similar Games answer. */
  similar?: SimilarDraft;
}

/**
 * Your Game, for a finished draft, as the Horn and Game steps of the night (one on screen at a time, picked on the
 * Night Rail): the viewer's own hero first (Can 2026-11-03), then the first 10 minutes on Horn, or the answer tabs
 * on Game (Can's go on the Your Game mockup, 2026-11-12). Game Story holds how we win and the team's part: the game as a minute
 * line with both teams' key items, the game plans against the enemies who decide it, and the danger heroes. It
 * is on that tab alone, so the other tabs do not repeat it.
 */
export function GameStoryPanel({ plan, step, heroName, icons, playerNames, myPosition, action, abilities, items, neutrals, skillBuilds, threats = [], similar }: GameStoryPanelProps) {
  // The Story names heroes, so its art is found by name among this draft's heroes (names are unique in Dota).
  const heroIds = [...plan.players.map((p) => p.heroId), ...plan.lanes.flatMap((l) => [...l.ours, ...l.theirs])];
  const heroIcons = Object.fromEntries(heroIds.flatMap((id) => (icons[id] ? [[heroName(id), icons[id]]] : [])));
  const itemImg = itemArt(items);
  const enemyItems: EnemyItem[] = plan.story.chapters
    .flatMap((c) => c.theirs)
    .map((s) => ({ hero: s.hero, heroIcon: heroIcons[s.hero], item: s.item, img: itemImg(s.item), minute: s.minute, around: s.around }));
  const story = afterLane(plan.story);
  const laneOf = (heroId: number) => plan.lanes.find((l) => l.ours.includes(heroId));
  // Each danger line starts with its hero's name ("Faceless Void: ..."); the plan replaces his.
  const danger = plan.danger.filter((line) => !threats.some((t) => line.startsWith(`${heroName(t.hero)}:`)));
  // The viewer's checkpoint on the clock: their key item's late minute and their "No X by N min?" line.
  const me = plan.players.find((p) => p.position === myPosition);
  const lateLine = me && keyItemLateLine(me);
  const checkpoint = me?.keyItem?.lateMinute !== undefined && lateLine ? { minute: me.keyItem.lateMinute, ...askAndAnswer(lateLine) } : undefined;
  const team = (
    <>
      <div className="flex flex-col gap-4">
        <h3 className="label-caps">The Team</h3>
        <StoryTimeline story={story} heroIcons={heroIcons} items={items} checkpoint={checkpoint} />
        <ChapterCards story={story} lanes={plan.lanes} heroName={heroName} icons={icons} abilities={abilities} items={items} />
      </div>

      {threats.length > 0 && <ThreatPlanPanel threats={threats} hero={(id) => ({ name: heroName(id), portrait: icons[id] })} items={items} />}

      {/* With a game plan above and no other danger hero, the section has nothing to add. */}
      {(danger.length > 0 || threats.length === 0) && (
        <div className="flex flex-col gap-2">
          <h3 className="label-caps">Danger Heroes</h3>
          {danger.length ? (
            <div className="grid gap-3 lg:grid-cols-2">
              {danger.map((line) => (
                <p key={line} className="notice notice-warn">
                  {line}
                </p>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">No enemy stands out.</p>
          )}
        </div>
      )}
    </>
  );
  return (
    // Every item icon in here opens its card next to itself (item-card.tsx).
    <ItemCardProvider items={items} neutrals={neutrals}>
      <section id={step ? STAGE_ID[step] : undefined} tabIndex={-1} aria-label="Your Game" hidden={!step} className="flex flex-col gap-6 outline-none">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl leading-8 font-semibold tracking-tight text-fg">Your Game</h1>
          {action}
        </div>

        {/* A fold the player opened stays open across seats, answers and steps. */}
        <FoldsProvider>
          <PlayerView
            step={step ?? "horn"}
            players={plan.players}
            heroName={heroName}
            icons={icons}
            playerNames={playerNames}
            myPosition={myPosition}
            laneOf={laneOf}
            lanes={plan.lanes}
            abilities={abilities}
            skillBuilds={skillBuilds}
            items={items}
            headline={plan.story.headline}
            ready={story.ready}
            race={story.race}
            team={team}
            enemyItems={enemyItems}
            similar={similar}
          />
        </FoldsProvider>
      </section>
    </ItemCardProvider>
  );
}

/** "No Blink Dagger by 20 min? 31 of 48 ..." as its question and its answer. A line without a question is all answer. */
export function askAndAnswer(line: string): { question: string; answer: string } {
  const at = line.indexOf("?");
  return at < 0 ? { question: "", answer: line } : { question: line.slice(0, at + 1), answer: line.slice(at + 1).trim() };
}
