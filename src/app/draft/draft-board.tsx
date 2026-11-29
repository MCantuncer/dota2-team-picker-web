"use client";

import { Flag } from "@/components/flag";
import { Icon } from "@/components/icon";
import { PositionIcon } from "@/components/position-icon";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { GameStoryPanel } from "@/components/game-story-panel";
import { PositionLabel } from "@/components/position-label";
import { draftVerdictTitle, laneLine } from "@/lib/draft-verdict";
import { focusNightStep, NextStep, useNightReport, useNightStep } from "@/components/night-rail";
import { STAGE_ID } from "@/lib/night-stages";
import { HeroFace } from "@/components/hero-frame";
import { HeroInput } from "@/components/hero-input";
import { readActions } from "@/lib/draft-reader/actions";
import type { Side } from "@/lib/draft-reader/geometry";
import { Kbd } from "@/components/kbd";
import { SteamButton } from "@/components/steam-button";
import { heroesOf, NEW_DRAFT_EVENT, POSITION_NAMES, TEAM_SIZE, type DraftAction, type DraftEntry } from "@/lib/draft";
import { Engine } from "@/lib/engine/score";
import { loadSnapshot } from "@/lib/engine/snapshot";
import { patchNotice } from "@/lib/patch-notice";
import { RankMedal } from "@/components/rank-medal";
import { RankRow, type RankChoice } from "@/components/rank-row";
import { SettingMenu } from "@/components/setting-menu";
import { POSITIONS, type EnemyPositions, type GamesWins, type HeroInfo, type Position, type RankBracket } from "@/lib/engine/types";
import { finishedDraftPlan } from "@/lib/game-plan";
import { matchupRequest } from "@/lib/matchup-games";
import { useMatchupGames } from "@/lib/use-matchup-games";
import { HeroSearch } from "@/lib/hero-search";
import { draftWinRange, edgeParts, pickGain, teamWinChance } from "@/lib/win";
import { draftEdge } from "@/lib/engine/win-chance";
import { verdicts } from "@/lib/engine/verdict";
import {
  type ListRule,
  listRule,
  outsiderText,
  ownHeroes,
  playedHeroes,
  provenOutsider,
  reactingTo,
  toSaved,
  useRankMoves,
  riskHere,
  weakHere,
} from "@/lib/pick-explain";
import { planTeam } from "@/lib/engine/plan";
import type { Party } from "@/lib/party";
import { createClient } from "@/lib/supabase/client";
import { toPlanSlots, type PlanMember } from "@/lib/party-plan";
import { partySeats, type SeatedPlayer } from "@/lib/party-seats";
import { perPlayerColumns } from "@/lib/per-player";
import { positionActions, resolveAllyPositions } from "@/lib/ally-positions";
import { AfterGame } from "./after-game";
import { Announcer, picksSentence } from "./announcer";
import { EmptyPoolNotice } from "./empty-pool-notice";
import { NewPatchNotice, PatchChip } from "./new-patch-notice";
import { SuperTeamPanel } from "./super-team";
import { TeamPlanLane } from "./team-plan";
import { PerPlayerLane } from "./per-player-view";
import { PositionPicker } from "./position-picker";
import { useDotaScreen } from "./screenshot-paste";
import { useLiveParty } from "./use-live-party";
import { usePartyDraft } from "./use-party-draft";
import { PartyPanel } from "./party-panel";
import { saveStartNote, startNoteLines, startPartyFromSeats, takeStartNote } from "@/lib/start-party";
import { PlanForMenu, TeamSeats } from "./team-seats";
import { BanFace, BanLine, EmptySlots, Rail, RailSlot } from "./draft-rails";
import { BetterChance, type DraftOdds } from "./better-chance";
import { useTeamLineup, type PlannableStack } from "./use-team-lineup";
import { DraftDone, type GameControls } from "./start-game";
import { GameOnStage } from "./game-on-stage";
import { PickStrip } from "./pick-strip";
import { ThreatCard } from "./threat-card";
import { draftThreats } from "@/lib/engine/threat-plan";
import { useGameCheckIn } from "./use-game-check-in";
import { useCheckInActions, useDueCheckIn } from "./use-check-in";
import { CheckInCard } from "./check-in-card";
import { CheckInPrompt } from "@/components/check-in-prompt";
import {
  type DueCheckIn,
  forgetSoloBoardKey,
  gameCheckInEnabled,
  isFullBoard,
  soloBoardKey,
  toCheckInBoard,
} from "@/lib/game-check-in";
import { isTeammate, SOLO_ME } from "@/lib/solo-queue";
import { useSoloBoard } from "./use-solo-board";
import { FollowOnPhone } from "./follow-on-phone";
import { FollowPcPanel, PhoneFollowingChip } from "./follow-pc";
import { isPhone } from "@/lib/solo-draft";
import { PageTour } from "@/components/page-tour";

const noSubscribe = () => () => {};

/** What the signed-in player brings to their suggestions. Empty when signed out. */
export interface Player {
  /** Favorite heroes per position; 0 holds heroes for any position. */
  heroes: Record<number, number[]>;
  /** The player's Top 5 per position (1 to 5), hero ids in slot order. */
  top: Record<number, number[]>;
  positions: Position[];
  rank: RankBracket | null;
  personal: Record<number, GamesWins>;
  /** The player's Steam name, as Dota writes it under their slot, to find their side on Watch Dota. */
  steamName?: string | null;
}

/** The signed-in player's party, when they are in one: its draft is shared by everyone in it. */
export interface PartyInfo {
  id: string;
  userId: string;
  /** Display names by user id, to show who entered each hero. */
  names: Record<string, string>;
  /** The position the player chose in the party lobby. */
  myPosition: Position | null;
  /** Everyone in the party with their lobby position, for the team plan. */
  members: PlanMember[];
  /** The party as the page loaded it; the screen keeps it live for the draft captain. */
  party: Party;
  /** Players the leader seated who haven't joined, as the page loaded them. */
  seated: SeatedPlayer[];
}

const RANKS = ["Herald", "Guardian", "Crusader", "Archon", "Legend", "Ancient", "Divine", "Immortal"];
/** The Rank row: no rank first (every rank alone, the planner's own in a party), then the eight medals. */
const ALL_RANKS: RankChoice<RankBracket | null> = { value: null, name: "All Ranks", short: "All" };
const PLANNER_RANK: RankChoice<RankBracket | null> = { value: null, name: "Planner's Rank", short: "Planner" };
const RANK_CHOICES: RankChoice<RankBracket | null>[] = RANKS.map((name, i) => ({ value: (i + 1) as RankBracket, name, medal: i + 1 }));
const POSITION_KEY = "solo-draft-position";
const NO_STACKS: PlannableStack[] = [];

function readStorage<T>(key: string, valid: (v: unknown) => v is T): T | null {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
    return valid(v) ? v : null;
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Not keeping the draft in this browser is fine.
  }
}

const isPosition = (v: unknown): v is Position => POSITIONS.includes(v as Position);

/**
 * One player's draft: both teams and bans typed in as they happen, and 8 heroes for your position.
 * In a party, the draft is shared live with the party and each player gets picks for their own position.
 */
export function DraftBoard({
  player,
  portraits,
  signedIn,
  party,
  userId = null,
  stacks = NO_STACKS,
}: {
  player: Player;
  /** Wide hero portraits (16:9), for the board and the Game Story. */
  portraits: Record<number, string>;
  signedIn: boolean;
  party: PartyInfo | null;
  /** The signed-in player, for the Stack lineup. */
  userId?: string | null;
  /** Stacks the player runs, to plan a draft for when they aren't in a party. */
  stacks?: PlannableStack[];
}) {
  const [engine, setEngine] = useState<Engine | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  // Out of a party: your own draft, on the server while signed in so a phone can follow it.
  const solo = useSoloBoard(signedIn && !party ? userId : null);
  // Known only in the browser; the server renders the PC layout.
  const phone = useSyncExternalStore(noSubscribe, isPhone, () => false);
  // Your side changes every game, so it is chosen each time rather than remembered.
  const [partySide, setPartySide] = useState<Side | null>(null);
  const mySide = party ? partySide : solo.side;
  const setMySide = party ? setPartySide : solo.setSide;
  const [soloPosition, setMyPosition] = useState<Position>(party?.myPosition ?? player.positions[0] ?? 1);
  const shared = usePartyDraft(party?.id ?? null, party?.userId ?? null);
  const live = useLiveParty(party?.party ?? null, party?.seated);
  const router = useRouter();
  // Removed from the party, or it closed: the page loads again as the player's own draft.
  const partyGone = party !== null && live.party === null;
  useEffect(() => {
    if (partyGone) router.refresh();
  }, [partyGone, router]);
  // Just started from planned seats: keep the side, and say once what didn't go through.
  const [startLines, setStartLines] = useState<string[]>([]);
  useEffect(() => {
    if (!party) return;
    const note = takeStartNote();
    if (!note) return;
    // Browser storage is read after mount, so the server and the first render agree.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStartLines(startNoteLines(note));
    if (note.side) setPartySide(note.side);
  }, [party]);
  // Out of a party, the player can plan for a Stack they run, online or not. The party always wins.
  // Team: any mix of Stack mates and friends, online or not; open seats are teammates who can play any hero.
  const lineup = useTeamLineup({
    userId: party ? null : userId,
    enabled: !party,
    stacks: party ? NO_STACKS : stacks,
    myPosition: soloPosition,
    myHeroes: player.heroes,
    myTop: player.top,
    personal: player.personal,
  });
  const lineupPlan = party ? null : lineup.plan;
  // Who the plan is for: the live party, or the Stack lineup. Every member's favorite heroes, so the
  // whole party sees the planner's Team Plan.
  const pool = party ? live.pool : (lineupPlan?.pool ?? null);
  const planPlayers = party ? live.players : (lineupPlan?.players ?? {});
  // In a party: everyone who was, is or is seated in it, so a player who joins later has a name too.
  const planNames = party
    ? { ...party.names, ...Object.fromEntries([...(live.party?.members ?? []), ...live.seated].map((m) => [m.id, m.name])) }
    : (lineupPlan?.names ?? {});
  // In a party the player's position is their seat, kept live; in a lineup, the one they have there.
  const seatPosition = party ? live.party?.members.find((m) => m.id === party.userId)?.position : null;
  const myPosition = lineupPlan?.myPosition ?? (isPosition(seatPosition) ? seatPosition : soloPosition);
  const [roleError, setRoleError] = useState<string | null>(null);
  const captainId = party ? (live.party?.captain.id ?? null) : null;
  // The planner runs the party's screen: the Draft Captain, else the leader. Everyone else watches it.
  const planner = party ? live.planner : null;
  const isPlanner = !party || planner === party.userId;
  const plannerName = planner ? (live.party?.members.find((m) => m.id === planner)?.name ?? "The planner") : null;
  // With a draft captain, only they enter the draft; everyone else watches it fill in.
  const locked = captainId !== null && captainId !== party?.userId;
  const captainName = captainId ? (live.party?.members.find((m) => m.id === captainId)?.name ?? "The captain") : null;
  const [chosenView, setView] = useState<"mine" | "players" | "team">("mine");
  // On a phone one hero's line is open under its row of portraits at a time, on either team.
  const [openSlot, setOpenSlot] = useState<number | null>(null);
  // Planning for a Stack without playing yourself: there are no picks of your own to show.
  const notPlaying = lineupPlan !== null && lineupPlan.myPosition === null;
  const view = notPlaying && chosenView === "mine" ? "players" : chosenView;
  const draft = party ? shared.draft : solo.draft;
  const [soloRank, setSoloRank] = useState<RankBracket | null>(player.rank);
  const [rankError, setRankError] = useState<string | null>(null);
  // In a party every screen uses the party rank: the one the planner set, else the planner's own.
  const rank = party
    ? (live.partyRank ?? (isPlanner ? player.rank : (live.players[planner ?? ""]?.rank ?? null)))
    : soloRank;
  const setRank = async (next: RankBracket | null) => {
    if (!party) return setSoloRank(next);
    if (!isPlanner) return;
    // null goes back to the planner's own rank; the generated types can't mark the argument nullable.
    const { error } = await createClient().rpc("set_party_rank", { bracket: next as number });
    if (error) return setRankError(`Party rank not saved: ${error.message}`);
    setRankError(null);
    await live.refresh();
  };
  const allyRef = useRef<HTMLInputElement>(null);
  const bansRef = useRef<HTMLInputElement>(null);
  const picksTitleRef = useRef<HTMLHeadingElement>(null);
  /**
   * After Picked or Banned removes a card, keep the keyboard path: back to the box for that kind of entry. The My
   * team box is gone once the team is full, so fall back to the picks heading.
   */
  const refocus = (box: "ally" | "bans") =>
    requestAnimationFrame(() => ((box === "ally" ? allyRef.current : bansRef.current) ?? picksTitleRef.current)?.focus());

  useEffect(() => {
    loadSnapshot()
      .then((s) => {
        const saved = readStorage(POSITION_KEY, isPosition);
        if (saved && !party?.myPosition) setMyPosition(saved);
        setEngine(new Engine(s));
      })
      .catch((e: Error) => setLoadError(e.message));
  }, [party?.myPosition]);

  /**
   * The cursor starts in the My team box once the board is ready, so a player who alt-tabs in can type at once. Only
   * with a mouse (a phone would open its keyboard over the page), and never over a box the player already clicked.
   */
  const isReady = engine !== null;
  useEffect(() => {
    if (!isReady || document.activeElement !== document.body || !window.matchMedia("(pointer: fine)").matches) return;
    allyRef.current?.focus({ preventScroll: true });
  }, [isReady]);

  // The data only changes when the page loads it, so the day is the day of the load.
  const newPatch = useMemo(() => (engine ? patchNotice(engine.data, new Date()) : null), [engine]);
  // The patch notice is a chip beside the title; a press opens the full notice under the header.
  const [showPatch, setShowPatch] = useState(false);

  const search = useMemo(() => {
    if (!engine) return null;
    const picks = (id: number) => (engine.data.bracketStats[id]?.picks ?? []).reduce((s, x) => s + x, 0);
    return new HeroSearch(engine.heroes, picks);
  }, [engine]);

  const allies = draft.filter((e) => e.kind === "ally");
  const enemies = heroesOf(draft, "enemy");
  const bans = heroesOf(draft, "ban");
  const mine = allies.find((e) => e.position === myPosition);
  // Heroes the screen reader put in My team (newest last), and those the player said aren't theirs.
  const [screenAllies, setScreenAllies] = useState<number[]>([]);
  const [notMine, setNotMine] = useState<ReadonlySet<number>>(new Set());
  // The reader found your own slot (by your Steam name or its glow), so it knows which hero is yours.
  const [ownSlotFound, setOwnSlotFound] = useState(false);
  // In a party every screen holds the same seats' positions free, so everyone sees the same guesses.
  const lobbyPositions = [...(live.party?.members ?? party?.members ?? []), ...live.seated].flatMap((m) =>
    isPosition(m.position) ? [m.position] : [],
  );
  // Team holds the seated players' positions; teammates in open seats go where their hero fits best.
  const seatedPositions = lineup.seats.map((s) => s.position);
  const reserved = party && lobbyPositions.length ? lobbyPositions : lineupPlan ? seatedPositions : [myPosition];
  const resolved = engine ? resolveAllyPositions(allies, reserved, (id) => engine.fit(id)) : [];
  // Enemies get the same picker: the engine's guess dashed, and only the positions a player set count as known.
  const resolvedEnemies = engine ? resolveAllyPositions(draft.filter((e) => e.kind === "enemy"), [], (id) => engine.fit(id)) : [];
  const enemyPositions: EnemyPositions = Object.fromEntries(resolvedEnemies.flatMap((e) => (e.isGuess ? [] : [[e.heroId, e.position]])));
  // The screen shows heroes but not who plays them, so a hero read into My team goes to a guessed position and your
  // picks go on. Until you have a hero, ask about the newest one read whose position nobody set.
  const askPick = mine || ownSlotFound
    ? undefined
    : screenAllies.findLast((id) => !notMine.has(id) && resolved.some((a) => a.heroId === id && a.isGuess));

  // Typing stays inside each search box, so this runs only when the draft or a setting changes.
  // Your heroes for the position and the heroes you have played, best first; a weak one keeps its place and gets a label.
  const favorites = [...(player.heroes[myPosition] ?? []), ...(player.heroes[0] ?? [])];
  const ranked =
    engine && !mine
      ? engine.suggest({
          myPosition,
          allies: allies.map((e) => ({ heroId: e.heroId, position: e.position ?? undefined })),
          enemies,
          enemyPositions,
          bans,
          rankBracket: rank ?? undefined,
          favorites,
          top: player.top[myPosition],
          personal: player.personal,
          count: engine.heroes.length,
        })
      : [];
  const poolIds = new Set(favorites);
  const picks = ownHeroes(ranked, poolIds, {
    played: engine ? playedHeroes(player.personal, (id) => engine.fit(id), myPosition, poolIds) : undefined,
    weak: weakHere,
  });
  const { list: suggestions, weak, played, fromAll } = picks;
  // Each listed hero against the first: is it a clear best pick, and why is every other one behind it.
  const verdictOf = new Map(engine ? verdicts(suggestions, (id) => engine.hero(id).name, myPosition).map((v) => [v.heroId, v]) : []);
  // Shown after the list and never saved with it: the saved list is the list above.
  const outsider = provenOutsider(ranked, poolIds, picks);

  const allyIds = allies.map((e) => e.heroId);
  const moves = useRankMoves(
    suggestions.map((s) => s.heroId),
    JSON.stringify([allyIds, enemies, enemyPositions, bans]),
    String(myPosition),
  );
  const bracket = rank ?? undefined;
  const chance = engine ? teamWinChance(engine, allyIds, enemies, bracket) : null;
  // Our picks by position once placed, and the live games against these enemies for the talents.
  const picksByPosition = POSITIONS.map((p) => resolved.find((a) => a.position === p)?.heroId ?? null);
  const matchups = useMatchupGames(engine ? matchupRequest(engine.data, picksByPosition, enemies) : null);

  // In a party, save the list this player sees once it settles, for the after-game card and
  // reports. The list as a string, so a re-render with the same list saves nothing.
  const shown =
    party && suggestions.length
      ? JSON.stringify({
          ...toSaved(suggestions),
          chance: chance === null ? null : Math.round(chance * 1000) / 1000,
          rule: listRule(picks),
        })
      : null;
  const { saveSuggestions } = shared;
  useEffect(() => {
    if (!shown) return;
    const { heroes, scores, chance, rule } = JSON.parse(shown) as { heroes: number[]; scores: number[]; chance: number | null; rule: ListRule };
    const timer = setTimeout(() => void saveSuggestions(myPosition, heroes, scores, chance, rule), 1500);
    return () => clearTimeout(timer);
  }, [shown, myPosition, saveSuggestions]);

  // The dangerous enemy cores and their answers: the Dangerous Enemies card while the draft is open, then the Game Story's plans.
  const threats = engine
    ? draftThreats(engine, {
        allies: resolved.map((a) => ({ heroId: a.heroId, position: a.position })),
        enemies,
        enemyPositions,
        bans,
        rankBracket: bracket,
      })
    : null;

  // Once both teams are in with every ally's position, the game plan for our side.
  const gamePlan = engine ? finishedDraftPlan(engine, picksByPosition, enemies, bracket, matchups, enemyPositions) : null;
  // The Night Rail above the page follows the draft: how many heroes are in, the game guide, the saved result.
  useNightReport(allyIds.length + enemies.length, gamePlan !== null, party ? shared.result : null);
  // Game On: once the plan exists the page changes scene by itself, and the picking tools step aside. The night's
  // steps are then views of this page, one at a time, picked on the Night Rail: Draft is the Game On Stage, Horn and
  // Game are Your Game. Edit Draft brings the board back on the Draft step until Back to the Game or another step; a
  // draft that is no longer full is a draft again anyway.
  const step = useNightStep(gamePlan !== null);
  const [isEditing, setEditing] = useState(false);
  if (isEditing && (gamePlan === null || step !== "draft")) setEditing(false);
  const isGameOn = gamePlan !== null && !isEditing;
  const scene = isGameOn ? step : "picking";
  // A new scene opens at the top of the page with the keyboard on it, since what the player last touched is gone.
  // Not when the page loads with a finished draft: nothing changed in front of the player then.
  const lastScene = useRef<typeof scene | null>(null);
  useEffect(() => {
    const was = lastScene.current;
    lastScene.current = scene;
    if (was !== null && was !== scene && scene !== "picking") focusNightStep(scene);
  }, [scene]);

  // The list this player saw last before their pick, kept for the saved game.
  const shownNow = suggestions.slice(0, 8).map((s) => s.heroId);
  const [lastShown, setLastShown] = useState<number[]>([]);
  if (shownNow.length && shownNow.join() !== lastShown.join()) setLastShown(shownNow);
  // A full board is saved as a game for the check-in, while signed in and the flag is on.
  const checkInBoard =
    gameCheckInEnabled() && signedIn && isFullBoard(draft) && (!party || shared.draftId)
      ? toCheckInBoard({
          draft,
          key: party ? null : (solo.boardKey ?? soloBoardKey()),
          partyDraftId: party ? shared.draftId : null,
          myPosition,
          myHero: mine?.heroId ?? null,
          shown: lastShown,
          storyShown: gamePlan !== null,
        })
      : null;
  const game = useGameCheckIn(checkInBoard);

  // The check-in: for this board's game once it is due (20 minutes after Start Game, or the result is in)
  // or the player pressed Game Over; on an empty board, the last unanswered game, opened by Answer Now.
  const checkInOn = gameCheckInEnabled() && signedIn;
  const dueCheckIn = useDueCheckIn(checkInOn, game.startedAt !== null);
  const checkInActions = useCheckInActions();
  const [openCheckIn, setOpenCheckIn] = useState<string | null>(null);
  const [checkInDone, setCheckInDone] = useState(false);
  const due = dueCheckIn.due;
  const thisGame: DueCheckIn | null =
    checkInBoard && game.id && game.startedAt && !game.answered
      ? due?.id === game.id
        ? due
        : {
            id: game.id,
            allies: checkInBoard.allies,
            enemies: checkInBoard.enemies,
            myHero: checkInBoard.my_hero,
            myPosition: checkInBoard.my_position,
            storyShown: checkInBoard.story_shown,
            matchId: party ? (shared.result?.matchId ?? null) : null,
            won: party ? (shared.result?.won ?? null) : null,
          }
      : null;
  const checkInGame =
    thisGame && (openCheckIn === thisGame.id || due?.id === thisGame.id)
      ? thisGame
      : !draft.length && due && openCheckIn === due.id
        ? due
        : null;
  const lastGame = !draft.length && due && openCheckIn !== due.id ? due : null;
  const openCheckInNow = (id: string) => {
    setOpenCheckIn(id);
    requestAnimationFrame(() => document.getElementById("check-in-title")?.scrollIntoView({ behavior: "smooth", block: "center" }));
  };
  const closeCheckIn = (id: string, answered: boolean) => {
    if (id === game.id) game.markAnswered();
    setOpenCheckIn(null);
    dueCheckIn.clear();
    setCheckInDone(answered);
  };

  const act = (...actions: DraftAction[]) => {
    if (locked) return;
    if (party) void shared.act(actions);
    else solo.act(actions);
  };
  // In a party, Undo takes back your own latest entry; the rest of the party keeps theirs.
  const canUndo = party ? shared.lastMine !== null : solo.canUndo;
  const undo = () => {
    if (party) {
      if (shared.lastMine !== null) act({ kind: "remove", heroId: shared.lastMine });
      return;
    }
    solo.undo();
  };
  const startOver = () => {
    setCheckInDone(false);
    setScreenAllies([]);
    setNotMine(new Set());
    setOwnSlotFound(false);
    if (party) {
      setPartySide(null);
      void shared.newDraft();
    } else {
      void solo.startOver();
      forgetSoloBoardKey();
    }
  };
  // New Draft in the header (new-draft-button.tsx): on this page it starts over in place, like the board's own New
  // Draft (the whole party's draft in a party, unless someone else is Draft Captain). From another page the draft is
  // cleared before Draft opens; only if that failed does it open /draft?new=1, and the board starts over once it has
  // loaded, then the address goes back to /draft so a reload keeps the new board. Draft in the menu opens it as it was.
  const newAsked = useSearchParams().has("new");
  const boardLoaded = party ? shared.loaded : solo.ready;
  const startOverIfUsed = useRef(() => {});
  useEffect(() => {
    startOverIfUsed.current = () => {
      if (!locked && (draft.length || mySide)) startOver();
    };
  });
  useEffect(() => {
    const onNew = () => startOverIfUsed.current();
    window.addEventListener(NEW_DRAFT_EVENT, onNew);
    return () => window.removeEventListener(NEW_DRAFT_EVENT, onNew);
  }, []);
  useEffect(() => {
    if (!newAsked || !boardLoaded) return;
    // After this tick, so a board still being read from this browser can't come back over the new one.
    const timer = setTimeout(() => {
      startOverIfUsed.current();
      router.replace("/draft", { scroll: false });
    }, 0);
    return () => clearTimeout(timer);
  }, [newAsked, boardLoaded, router]);
  /** Who entered a hero in the party draft. */
  const enteredBy = (heroId: number) => {
    const actor = party ? shared.actors.get(heroId) : undefined;
    if (!party || !actor) return undefined;
    return actor === party.userId ? "You" : (party.names[actor] ?? "Left the party");
  };
  /** Puts an ally in a position, swapping with whoever held it, so no two allies share one. */
  const placeAlly = (heroId: number, position: Position | null) => act(...positionActions(resolved, heroId, position));
  /** Sets where an enemy plays, swapping with the enemy set there, so the engine stops guessing it. */
  const placeEnemy = (heroId: number, position: Position | null) =>
    act(...positionActions(resolvedEnemies, heroId, position, "enemy"));
  const choosePosition = async (p: Position) => {
    // In a party Role moves the player's seat, swapping with the member there.
    if (party) {
      const { error } = await createClient().rpc("set_party_position", { want: p });
      if (error) return setRoleError(`Position not saved: ${error.message}`);
      setRoleError(null);
      return live.refresh();
    }
    // In Team the player's seat moves too, swapping with whoever sat there.
    if (lineupPlan?.myPosition) lineup.place(SOLO_ME, p);
    setMyPosition(p);
    writeStorage(POSITION_KEY, p);
  };

  // Invite N to Party: the planned seats become the party, and the board moves into its draft.
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const startParty = async () => {
    const mine = lineup.seats.find((s) => s.id === SOLO_ME);
    if (!mine) return;
    setStarting(true);
    const result = await startPartyFromSeats(createClient(), {
      team: lineup.stack,
      mySeat: mine.position,
      planned: lineup.seats
        .filter((s) => s.id !== SOLO_ME)
        .map((s) => ({ id: s.id, name: lineup.people?.find((p) => p.id === s.id)?.name ?? "a player", position: s.position })),
      board: solo.draft,
      side: solo.side,
    });
    if ("error" in result) {
      setStarting(false);
      return setStartError(result.error);
    }
    setStartError(null);
    saveStartNote(result.note);
    // The page loads again as the party's draft.
    router.refresh();
  };

  const taken = new Set(draft.map((e) => e.heroId));
  const [showKeys, setShowKeys] = useState(false);
  const screen = useDotaScreen({
    enabled: !locked && Object.keys(portraits).length > 0,
    heroes: engine?.heroes ?? [],
    portraits,
    draft,
    side: mySide,
    onSideChange: setMySide,
    steamName: player.steamName ?? null,
    following: party ? undefined : { skipLearn: solo.elsewhere, onAlive: () => solo.beat(true) },
    onRead: (read, side) => {
      // With your own slot found, the hero in it goes to your position; without it, ask which hero is yours.
      const actions = readActions(read, side, taken, mine ? null : myPosition);
      if (actions.length) act(...actions);
      if (read.me) {
        if (!ownSlotFound) setOwnSlotFound(true);
        return;
      }
      const allies = actions.flatMap((a) => (a.kind === "ally" ? [a.heroId] : []));
      if (allies.length) setScreenAllies((ids) => [...ids, ...allies]);
    },
  });
  // When Watch Dota stops, the phone hears it at once instead of after the beats run out.
  const watching = screen.watching;
  const soloBeat = solo.beat;
  useEffect(() => {
    if (!watching) soloBeat(false);
  }, [watching, soloBeat]);
  // Start Over on the other device: this tab's notes about the old board go too.
  const [boardKey, setBoardKey] = useState(solo.boardKey);
  if (solo.boardKey !== boardKey) {
    setBoardKey(solo.boardKey);
    setScreenAllies([]);
    setNotMine(new Set());
    setOwnSlotFound(false);
    setCheckInDone(false);
  }

  if (loadError) return <p className="notice notice-error">{loadError}. Reload the page to try again.</p>;
  if (!engine || !search) return <p className="text-sm text-muted">Loading hero data…</p>;

  // Seated players who haven't joined are planned with their own heroes, the same as members.
  const seats = live.party ? partySeats(live.party, live.seated) : null;
  // Seats held for players who haven't joined: Role can't take them.
  const waitingSeats = (seats ?? []).filter((s) => s.status !== "in");
  const rankChoices = [party ? PLANNER_RANK : ALL_RANKS, ...RANK_CHOICES];
  /** The chosen rank, for the Rank menu's button. */
  const rankChoice = rankChoices.find((c) => c.value === rank) ?? rankChoices[0]!;
  const planMembers: PlanMember[] = seats
    ? [
        ...seats.map((s) => ({ id: s.id, position: s.position })),
        // A member without a position yet still gets one of the positions left.
        ...live.party!.members.filter((m) => !seats.some((s) => s.id === m.id)).map((m) => ({ id: m.id, position: null })),
      ]
    : party
      ? party.members
      : (lineupPlan?.members ?? []);
  // Team fills every position, so an ally typed without a position takes its guessed one, the
  // same as on My Team, and never a seated player's.
  const planAllies: DraftEntry[] = lineupPlan
    ? resolved.map((a) => ({ kind: "ally", heroId: a.heroId, position: a.position }))
    : allies;
  const planSlots = pool ? toPlanSlots(planMembers, pool, planAllies, planPlayers) : null;
  // Positions whose player has heroes saved for it, so Team Plan labels only real outsiders.
  const pooled = new Set((planSlots ?? []).flatMap((s) => (s.favorites?.length ? [s.position] : [])));
  // The team plan (WCST) for the whole party, planned only while it or Per Player is on screen (Per Player marks
  // the plan's hero per seat and its Pick First). Watchers always see the planner's Team Plan; the planner switches
  // between it, Per Player and their own picks.
  const plan =
    planSlots && (view === "team" || view === "players" || !isPlanner)
      ? planTeam(engine, {
          slots: planSlots,
          enemies,
          enemyPositions,
          bans,
          rankBracket: bracket,
        })
      : null;
  const teamPlan = view === "team" || !isPlanner ? plan : null;
  // Per Player: what each member who still has to pick should take, one hero per player.
  const playerColumns =
    planSlots && isPlanner && view === "players"
      ? perPlayerColumns(engine, {
          slots: planSlots,
          personal: Object.fromEntries(Object.entries(planPlayers).map(([id, p]) => [id, p.personal])),
          enemies,
          enemyPositions,
          bans,
          rankBracket: bracket,
        })
      : null;
  if (party && !shared.ready) {
    return shared.error ? (
      <p className="notice notice-error">{shared.error}. Reload the page to try again.</p>
    ) : (
      <p className="text-sm text-muted">Opening your party&apos;s draft…</p>
    );
  }

  const hero = (id: number) => engine.hero(id);
  // Players watching the captain's draft hear each hero as it goes in.
  const last = locked ? draft.at(-1) : undefined;
  const entered = last
    ? `${captainName} entered ${hero(last.heroId).name} (${last.kind === "ally" ? "my team" : last.kind === "enemy" ? "enemy" : "ban"}). `
    : "";
  const lastOf = (kind: DraftEntry["kind"]) => draft.filter((e) => e.kind === kind).at(-1)?.heroId;
  const undoLast = (kind: DraftEntry["kind"]) => {
    const id = lastOf(kind);
    if (id != null) act({ kind: "remove", heroId: id });
  };

  // The picks list itself, rather than Start Game or your hero: its title hides behind the view tabs.
  const showsPicks = !isFullBoard(draft) && !mine;
  const picksHeading = (
    <>
      Picks for {POSITION_NAMES[myPosition - 1]}
    </>
  );

  // On Dire the Enemy (Radiant) comes first, as in the top bar in Dota. The DOM follows the screen, so Tab goes
  // from box to box left to right.
  const enemyFirst = mySide === "dire";
  const anyGuess = resolved.some((a) => a.isGuess) || resolvedEnemies.some((e) => e.isGuess);
  const secondRail = "border-line max-lg:border-t lg:border-l";
  const myTeamPanel = (
    <Rail
      title="My Team"
      count={`${allies.length}/5`}
      side={mySide ?? "radiant"}
      isSideKnown={mySide !== null}
      className={enemyFirst ? secondRail : ""}
      aside={screen.sideSwitch}
      input={
        !locked &&
        allies.length < TEAM_SIZE && (
          <HeroInput
            id="ally"
            inputRef={allyRef}
            placeholder="My team pick, e.g. cm5"
            search={search}
            exclude={taken}
            withPosition
            onPick={(picked) =>
              // One act for the whole line: each act starts from the draft as this render saw it.
              act(
                ...picked.flatMap((p) =>
                  p.position === null
                    ? [{ kind: "ally" as const, heroId: p.heroId, position: null }]
                    : positionActions(resolved, p.heroId, p.position),
                ),
              )
            }
            onUndo={() => undoLast("ally")}
          />
        )
      }
    >
      {resolved.map((a) => (
        <RailSlot
          key={a.heroId}
          name={hero(a.heroId).name}
          portrait={portraits[a.heroId]}
          side={mySide ?? "radiant"}
          position={a.position}
          isGuess={a.isGuess}
          by={captainId ? undefined : enteredBy(a.heroId)}
          onRemove={locked ? undefined : () => act({ kind: "remove", heroId: a.heroId })}
          isOpen={openSlot === a.heroId}
          onToggle={(open) => setOpenSlot(open ? a.heroId : null)}
        >
          <PositionPicker
            heroName={hero(a.heroId).name}
            position={a.position}
            isGuess={a.isGuess}
            onChange={locked ? undefined : (p) => placeAlly(a.heroId, p)}
          />
        </RailSlot>
      ))}
      <EmptySlots filled={resolved.length} />
    </Rail>
  );
  const enemyPanel = (
    <Rail
      title="Enemy"
      count={`${enemies.length}/5`}
      side={mySide === "dire" ? "radiant" : "dire"}
      isSideKnown={mySide !== null}
      className={enemyFirst ? "" : secondRail}
      aside={anyGuess && <span className="micro text-muted">Dashed Is a Guess</span>}
      input={
        !locked &&
        enemies.length < TEAM_SIZE && (
          <HeroInput
            id="enemy"
            tour="draft-enemy"
            placeholder="Enemy pick, e.g. sf2"
            search={search}
            exclude={taken}
            withPosition
            onPick={(picked) =>
              act(
                ...picked.flatMap((p) =>
                  p.position === null
                    ? [{ kind: "enemy" as const, heroId: p.heroId, position: null }]
                    : positionActions(resolvedEnemies, p.heroId, p.position, "enemy"),
                ),
              )
            }
            onUndo={() => undoLast("enemy")}
          />
        )
      }
    >
      {resolvedEnemies.map((e) => (
        <RailSlot
          key={e.heroId}
          name={hero(e.heroId).name}
          portrait={portraits[e.heroId]}
          side={mySide === "dire" ? "radiant" : "dire"}
          position={e.position}
          isGuess={e.isGuess}
          by={captainId ? undefined : enteredBy(e.heroId)}
          onRemove={locked ? undefined : () => act({ kind: "remove", heroId: e.heroId })}
          isOpen={openSlot === e.heroId}
          onToggle={(open) => setOpenSlot(open ? e.heroId : null)}
        >
          <PositionPicker
            heroName={hero(e.heroId).name}
            position={e.position}
            isGuess={e.isGuess}
            onChange={locked ? undefined : (p) => placeEnemy(e.heroId, p)}
          />
        </RailSlot>
      ))}
      <EmptySlots filled={resolvedEnemies.length} />
    </Rail>
  );
  // The head of the picks section: its title and the view tabs. On the Team Plan and My Picks it heads the lane,
  // where the selected tab names the view, so the title is only read out; players watching see it, having no tabs.
  const hasTabs = Boolean(pool && isPlanner);
  const viewHead = (
    <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
      <h2
        id={isPlanner ? "picks-title" : "plan-title"}
        ref={isPlanner ? picksTitleRef : undefined}
        tabIndex={-1}
        className={hasTabs && (teamPlan || playerColumns || showsPicks) ? "sr-only" : "section-title"}
      >
        {teamPlan ? "Team Plan" : playerColumns ? "Per Player" : picksHeading}
      </h2>
      {hasTabs && (
        <div className="lane-seg max-md:w-full max-md:[&>button]:flex-1" role="group" aria-label="Suggestions for">
          {!notPlaying && (
            <button aria-pressed={view === "mine"} onClick={() => setView("mine")}>
              My Picks
            </button>
          )}
          <button aria-pressed={view === "players"} onClick={() => setView("players")}>
            Per Player
          </button>
          <button aria-pressed={view === "team"} onClick={() => setView("team")}>
            Team Plan
          </button>
        </div>
      )}
    </div>
  );
  const planHero = (id: number) => ({ name: hero(id).name, portrait: portraits[id] });

  // Your own part of the draft: picks for your position, or your hero once it is in. Its head is the view tabs for
  // the planner and the picks title for players watching: the picks start their lane beside it.
  const myHead = isPlanner ? (
    viewHead
  ) : (
    <h2 id="picks-title" ref={picksTitleRef} tabIndex={-1} className="section-title">
      {picksHeading}
    </h2>
  );
  // All 10 heroes in: both teams in position order as Dota's loading screen shows them, with Start Game when signed in.
  const byPosition = <T extends { position: Position | null }>(list: T[]) =>
    [...list].sort((a, b) => (a.position ?? 6) - (b.position ?? 6));
  const doneOurs = byPosition(resolved).map((a) => {
    const isYou = a.position === myPosition;
    const playerId = a.position ? teamPlan?.slots.find((slot) => slot.position === a.position)?.playerId : undefined;
    return {
      id: a.heroId,
      name: hero(a.heroId).name,
      portrait: portraits[a.heroId],
      isYou,
      player: !isYou && playerId ? (planNames[playerId] ?? null) : null,
    };
  });
  const doneTheirs = byPosition(resolvedEnemies).map((e) => ({ id: e.heroId, name: hero(e.heroId).name, portrait: portraits[e.heroId] }));
  const gameControls: GameControls | null =
    checkInBoard && !game.answered
      ? {
          ready: game.id !== null,
          startedAt: game.startedAt,
          busy: game.busy,
          error: game.error,
          onStart: () => void game.start(),
          onStop: () => void game.stop(),
          onOver: () => {
            if (!game.id) return;
            // In a party, ask the job to look for the result now.
            if (party && !shared.result) void shared.findResult();
            openCheckInNow(game.id);
          },
        }
      : null;
  const draftDone = isFullBoard(draft) ? (
    <DraftDone ours={doneOurs} theirs={doneTheirs} isDire={mySide === null ? null : mySide === "dire"} edge={draftEdge(engine, allyIds, enemies, bracket)} game={gameControls} />
  ) : null;
  // Who Has the Better Chance: the draft now, and with the Team Plan's five when there is a plan.
  const oddsOf = (ours: number[]): DraftOdds => ({
    edge: draftEdge(engine, ours, enemies, bracket),
    parts: edgeParts(engine, ours, enemies, bracket),
    chance: teamWinChance(engine, ours, enemies, bracket),
  });
  const oddsNow = oddsOf(allyIds);
  // What teams with drafts like this won, once all 10 heroes are in and the side is known.
  const winRange = draftWinRange(engine, oddsNow.edge, allyIds.length + enemies.length, mySide);
  // While the player's own picks are on screen it is their Draft Edge view, one of the three under the picks; on
  // every other screen of the board it stands on its own under the plan.
  const edgeCard =
    allyIds.length + enemies.length > 0 ? (
      <BetterChance
        now={oddsNow}
        plan={teamPlan ? oddsOf(teamPlan.slots.map((slot) => slot.heroId)) : null}
        picked={allyIds.length + enemies.length}
        side={mySide ?? "radiant"}
        range={winRange}
        rangeLater={engine.data.winRange !== undefined}
      />
    ) : null;
  const stripHoldsEdge = isPlanner && !teamPlan && !playerColumns && !draftDone && !mine;
  const myPart =
    draftDone ? (
      <>
        {myHead}
        {draftDone}
      </>
    ) : mine ? (
      <>
        {myHead}
        <p className="text-sm text-muted">
          You&apos;re on <span className="text-fg">{hero(mine.heroId).name}</span>. Good luck!
        </p>
      </>
    ) : (
      <PickStrip
        head={myHead}
        notices={[
          askPick !== undefined && !locked && (
            <DidYouPick
              key="did-you-pick"
              hero={hero(askPick)}
              portrait={portraits[askPick]}
              position={myPosition}
              onYes={() => placeAlly(askPick, myPosition)}
              onNo={() => setNotMine((s) => new Set([...s, askPick]))}
            />
          ),
          signedIn && fromAll && suggestions.length > 0 && (
            <EmptyPoolNotice key="empty-pool" position={myPosition} reason={fromAll} />
          ),
        ].filter((n): n is React.JSX.Element => Boolean(n))}
        picks={suggestions.map((s) => ({
          suggestion: s,
          move: moves.get(s.heroId),
          isWeak: weak.has(s.heroId),
          risk: riskHere(engine, s, enemies, myPosition, bracket, enemyPositions),
          verdict: verdictOf.get(s.heroId),
          playedGames: played.has(s.heroId) ? (player.personal[s.heroId]?.games ?? null) : null,
          gain: pickGain(engine, s.heroId, allyIds, enemies, bracket),
        }))}
        outsider={
          outsider && {
            entry: {
              suggestion: outsider.pick,
              risk: riskHere(engine, outsider.pick, enemies, myPosition, bracket, enemyPositions),
              gain: pickGain(engine, outsider.pick.heroId, allyIds, enemies, bracket),
            },
            text: outsiderText(outsider),
          }
        }
        reacting={reactingTo({
          enemies: enemies.map(hero).map((h) => h.name),
          allies: allyIds.map(hero).map((h) => h.name),
          bans: bans.length,
        })}
        edge={edgeCard}
        position={myPosition}
        hero={planHero}
        heroes={engine.heroes}
        enemies={enemies}
        onPicked={
          locked
            ? undefined
            : (heroId) => {
                placeAlly(heroId, myPosition);
                refocus("ally");
              }
        }
        onBanned={
          locked
            ? undefined
            : (heroId) => {
                act({ kind: "ban", heroId });
                refocus("bans");
              }
        }
      />
    );

  const patchName = engine.data.patch?.release?.name ?? engine.data.patch?.name ?? null;

  // A phone that follows a PC (the PC reads Dota, or put heroes on this board) shows the picks before the board: the
  // PC fills the board, the phone is for the answer. A phone the heroes are typed on keeps the boxes on top.
  const picksFirst = !party && phone && (solo.pcWatching || solo.elsewhere.size > 0);

  return (
    <>
      {isGameOn ? (
        step === "draft" && (
          <>
            <GameOnStage
              title={draftVerdictTitle(oddsNow.edge, oddsNow.chance, winRange)}
              line={laneLine(gamePlan.lanes, picksByPosition[myPosition - 1] ?? null, (id) => hero(id).name)}
              facts={
                <>
                  {patchName && <span className="num font-semibold text-accent">{patchName}</span>}
                  {!notPlaying && <PositionLabel position={myPosition} size={14} iconClassName="text-muted" />}
                  <span>{rank ? RANKS[rank - 1] : party ? PLANNER_RANK.name : ALL_RANKS.name}</span>
                  {party && <Flag kind="note">Party</Flag>}
                </>
              }
              ours={doneOurs}
              theirs={doneTheirs}
              side={mySide}
              odds={oddsNow}
              range={winRange}
              game={gameControls}
              actions={
                <>
                  {/* A screen being shared can always be stopped from here. */}
                  {screen.watching && screen.watchControls}
                  <button onClick={() => setEditing(true)} data-tour="game-on-edit" className="btn btn-secondary btn-sm">
                    <Icon name="pencil" />
                    {locked ? "Show Draft" : "Edit Draft"}
                  </button>
                  {!locked && (
                    <button
                      onClick={() => {
                        startOver();
                        refocus("ally");
                      }}
                      className="btn btn-secondary btn-sm"
                    >
                      <Icon name="plus" />
                      New Draft
                    </button>
                  )}
                  <PageTour tour="draft" />
                </>
              }
            />
            <NextStep to="horn" />
          </>
        )
      ) : (
        <div id={STAGE_ID.draft} tabIndex={-1} className={`flex flex-col gap-4 border-b border-line pb-5 outline-none ${picksFirst ? "-order-2" : ""}`}>
          {/* Two lines from a tablet up: the title with the page's buttons, then the settings line, with Role
              open (it changes during a draft) and Rank and Plan For, which are set once, as menus. On a phone
              three lines: Plan For moves up beside the title, the buttons take the second, and Role shares the
              third with Rank. The two wrappers are rows from `md`; below it their children sit straight on
              this grid, in the order given. The grid's last column is as wide as the Rank button and Plan For
              takes the last two, so Role gets all the room Rank leaves it. */}
          <div data-menu-bounds className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 md:flex md:flex-col md:items-stretch lg:gap-y-4">
            <div className="contents md:flex md:flex-wrap md:items-center md:justify-between md:gap-x-8 md:gap-y-3">
              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 max-md:order-1">
                <h1 className="text-xl leading-8 font-semibold tracking-tight text-fg">Draft</h1>
                {party && (
                  <Flag kind="note" className="text-xs">
                    Party
                  </Flag>
                )}
                {newPatch && <PatchChip notice={newPatch} isOpen={showPatch} onToggle={() => setShowPatch(!showPatch)} />}
              </div>
              <div className="flex flex-wrap items-center gap-2 max-md:order-3 max-md:col-span-3 md:justify-end">
                {gamePlan && (
                  <button onClick={() => setEditing(false)} className="btn btn-primary btn-sm">
                    <Icon name="play" />
                    Back to the Game
                  </button>
                )}
                {screen.watchControls}
                {!party && !phone && solo.phoneFollowing && <PhoneFollowingChip />}
                {!party && !phone && signedIn && !solo.phoneFollowing && <FollowOnPhone />}
                <button
                  onClick={() => setShowKeys(!showKeys)}
                  aria-expanded={showKeys}
                  aria-controls="draft-keys"
                  aria-label="Keyboard Shortcuts"
                  title="Keyboard Shortcuts"
                  className="btn btn-secondary btn-sm btn-icon max-md:hidden"
                >
                  <Icon name="keyboard" />
                </button>
                {!locked && (
                  <>
                    <button onClick={undo} disabled={!canUndo} className="btn btn-secondary btn-sm">
                      <Icon name="undo" />
                      {/* The narrowest phones keep the arrow alone, so the five buttons stay one row. */}
                      <span className="max-[374px]:sr-only">Undo</span>
                    </button>
                    <button
                      onClick={() => {
                        startOver();
                        allyRef.current?.focus();
                      }}
                      disabled={!draft.length}
                      className="btn btn-secondary btn-sm"
                    >
                      <Icon name="plus" />
                      New Draft
                    </button>
                  </>
                )}
                <PageTour tour="draft" />
              </div>
            </div>
            <div className="contents md:flex md:flex-wrap md:items-center md:gap-x-4 md:gap-y-3">
              <div className="flex min-w-0 items-center gap-2 max-md:order-4 max-md:col-span-2" data-tour="draft-role">
                <span className="micro text-muted max-md:sr-only" id="my-position">
                  Role
                </span>
                <div
                  className="lane-seg lane-seg-sm max-md:grid max-md:w-full max-md:max-w-md max-md:[&>button]:px-1 max-md:[&>button[aria-pressed=true]]:px-2.5"
                  role="group"
                  aria-labelledby="my-position"
                  // Only a grid below `md`: the chosen role takes the room its name needs, the other four share the rest.
                  style={{ gridTemplateColumns: POSITIONS.map((p) => (p === myPosition ? "auto" : "minmax(0, 1fr)")).join(" ") }}
                >
                  {POSITIONS.map((p) => {
                    const waiting = waitingSeats.find((s) => s.position === p);
                    return (
                      <button
                        key={p}
                        aria-pressed={myPosition === p}
                        aria-label={POSITION_NAMES[p - 1]}
                        title={waiting ? `Seat Waiting for ${waiting.name}` : POSITION_NAMES[p - 1]}
                        disabled={Boolean(waiting)}
                        onClick={() => void choosePosition(p)}
                        className="inline-flex items-center justify-center gap-1.5"
                      >
                        <PositionIcon position={p} size={16} className="shrink-0" />
                        {/* Below lg only the chosen role keeps its name, so the settings stay one line. */}
                        <span className={myPosition === p ? "" : "max-lg:hidden"}>{POSITION_NAMES[p - 1]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              {/* Phones can't hover for the reason a Role is off, so it is written out. */}
              {waitingSeats.length > 0 && (
                <p className="text-xs text-muted max-md:order-6 max-md:col-span-3 sm:hidden">
                  {waitingSeats.map((s) => `${POSITION_NAMES[s.position - 1]} is waiting for ${s.name}.`).join(" ")}
                </p>
              )}
              <SettingMenu
                label="Rank"
                valueName={rankChoice.name}
                note={isPlanner ? undefined : `${plannerName} sets the party rank`}
                className="max-md:order-5 max-md:justify-self-end"
                panelClassName="max-sm:w-[calc(100vw-2rem)]"
                face={
                  rankChoice.medal === undefined ? (
                    <>
                      <span className="md:hidden">{rankChoice.short ?? rankChoice.name}</span>
                      <span className="max-md:hidden">{rankChoice.name}</span>
                    </>
                  ) : (
                    <>
                      <RankMedal rankTier={rankChoice.medal * 10} size={22} />
                      <span className="max-md:hidden">{rankChoice.name}</span>
                    </>
                  )
                }
              >
                {(close) => (
                  <>
                    <span id="draft-rank" className="sr-only">
                      Rank
                    </span>
                    <RankRow
                      labelledBy="draft-rank"
                      choices={rankChoices}
                      value={rank}
                      onChange={(next) => {
                        void setRank(next);
                        close();
                      }}
                      lockedWhy={isPlanner ? undefined : `${plannerName} sets the party rank`}
                    />
                  </>
                )}
              </SettingMenu>
              {party ? (
                <PlanForMenu
                  mode="team"
                  onJustMe={() => {}}
                  onTeam={() => {}}
                  lockedWhy="Leave the Party to Plan Just for You"
                  className="max-md:order-2 max-md:col-span-2 max-md:justify-self-end"
                />
              ) : (
                <PlanForMenu
                  mode={lineup.mode}
                  onJustMe={lineup.justMe}
                  onTeam={() => {
                    lineup.team();
                    // The teammates' picks are what Team adds, so show them straight away.
                    setView("players");
                  }}
                  className="max-md:order-2 max-md:col-span-2 max-md:justify-self-end"
                />
              )}
            </div>
          </div>
          {screen.status}
          {newPatch && showPatch && <NewPatchNotice notice={newPatch} />}
        </div>
      )}
      {isGameOn && screen.status}

      {!party && phone && solo.synced && solo.ready && (
        <FollowPcPanel
          live={solo.pcWatching}
          stopped={solo.pcStopped}
          empty={!draft.length}
          side={mySide}
          justRead={solo.freshHero !== null ? (hero(solo.freshHero)?.name ?? null) : null}
          onAddByHand={() => allyRef.current?.focus()}
          className={picksFirst && !isGameOn ? "-order-2" : ""}
        />
      )}

      {!isPlanner && !isGameOn && (
        <section aria-labelledby="picks-title" className="flex flex-col gap-3">
          {myPart}
        </section>
      )}

      {!isPlanner && (
        <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-surface px-4 py-3">
          <Icon name="users" />
          <span className="font-semibold text-fg">Watching {plannerName}&apos;s Draft</span>
          <span className="text-sm text-muted">The Team Plan and party rank, live. Every screen in the party shows the same numbers.</span>
        </div>
      )}

      {rankError && (
        <p role="alert" className="notice notice-error text-sm">
          {rankError}
        </p>
      )}
      {roleError && (
        <p role="alert" className="notice notice-error text-sm">
          {roleError}
        </p>
      )}
      {startError && (
        <p role="alert" className="notice notice-error text-sm">
          {startError}
        </p>
      )}

      {isGameOn ? null : locked ? (
        <p className="text-xs text-muted">
          {captainName} enters every hero. Tell them which of your picks you want.
        </p>
      ) : (
        showKeys && (
          <p id="draft-keys" className="text-xs text-muted">
            Type 2 or 3 letters and press <Kbd>Enter</Kbd>; <Kbd>Tab</Kbd> moves to the next box. Several at once work too
            (<span className="text-muted">pa sf</span>). Add a digit for a hero&apos;s position (<span className="text-muted">cm5</span>, <span className="text-muted">sf2</span>).
            <Kbd>Backspace</Kbd> in an empty box takes the last hero back out. In an empty box, <Kbd>1</Kbd> to <Kbd>8</Kbd> open a
            pick and <Kbd>Enter</Kbd> then marks it picked. Press <Kbd>PrtScn</Kbd> in Dota, then{" "}
            <Kbd>Ctrl</Kbd>+<Kbd>V</Kbd> here to fill both teams and the bans.
            {party &&
              (captainId
                ? " Your party sees each hero as you enter it."
                : " Everyone in your party sees this draft and can add to it; New draft starts a fresh one for all of you.")}
          </p>
        )
      )}
      {!signedIn && !isGameOn && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">Sign in to use your own heroes and rank.</p>
          <SteamButton next="/draft" small />
        </div>
      )}

      {party && (shared.error ?? live.error) && (
        <p role="alert" className="notice notice-error text-sm">
          {shared.error ?? live.error}
        </p>
      )}

      {!isGameOn && (
        <section
          aria-label="Picks and Bans"
          className="grid rounded-xl bg-surface ring-1 ring-line ring-inset lg:grid-cols-2"
        >
          {enemyFirst ? enemyPanel : myTeamPanel}
          {enemyFirst ? myTeamPanel : enemyPanel}
          <BanLine
            count={bans.length}
            headingId="bans-title"
            input={
              !locked && (
                <HeroInput
                  id="bans"
                  inputRef={bansRef}
                  placeholder="Bans: pa sf am"
                  label="Bans, several at once: pa sf am"
                  search={search}
                  exclude={taken}
                  onPick={(picked) => act(...picked.map(({ heroId }) => ({ kind: "ban" as const, heroId })))}
                  onUndo={() => undoLast("ban")}
                />
              )
            }
          >
            {bans.map((id) => (
              <BanFace
                key={id}
                name={hero(id).name}
                portrait={portraits[id]}
                onUnban={locked ? undefined : () => act({ kind: "remove", heroId: id })}
              />
            ))}
          </BanLine>
        </section>
      )}

      {seats && party && live.party && !isGameOn && (
        <PartyPanel
          party={live.party}
          seats={seats}
          userId={party.userId}
          hero={(id) => ({ name: engine.hero(id)?.name ?? "", image: portraits[id] })}
          heroAt={(p) => picksByPosition[p - 1] ?? teamPlan?.slots.find((slot) => slot.position === p)?.heroId ?? null}
          refresh={live.refresh}
          notes={startLines}
          planner={planner}
          stacks={stacks}
        />
      )}
      {!party && !isGameOn && (
        <TeamSeats
          mode={lineup.mode}
          seats={lineup.seats}
          people={lineup.people}
          stacks={stacks}
          signedIn={signedIn}
          notice={lineup.notice}
          hero={(id) => ({ name: engine.hero(id)?.name ?? "", image: portraits[id] })}
          heroAt={(p) => picksByPosition[p - 1] ?? teamPlan?.slots.find((slot) => slot.position === p)?.heroId ?? null}
          onPlace={lineup.place}
          onRemove={lineup.remove}
          onFill={lineup.fill}
          onStartParty={signedIn ? () => void startParty() : undefined}
          starting={starting}
        />
      )}

      {!isGameOn && (
        <section
          aria-labelledby={isPlanner ? "picks-title" : "plan-title"}
          className={`${picksFirst ? "-order-1" : ""} ${teamPlan ? "grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22.5rem]" : "flex flex-col gap-3"}`}
        >
          {teamPlan ? (
            <>
              <TeamPlanLane
                plan={teamPlan}
                head={viewHead}
                hero={planHero}
                names={planNames}
                myId={party?.userId ?? SOLO_ME}
                pooled={pooled}
                enemies={enemies}
                onPicked={isPlanner ? (heroId, position) => placeAlly(heroId, position) : undefined}
                onBanned={isPlanner ? (heroId) => act({ kind: "ban", heroId }) : undefined}
                onUndo={isPlanner && !locked ? (heroId) => act({ kind: "remove", heroId }) : undefined}
              />
              {/* Beside the lane on a wide screen, level with the first card; under it on smaller ones. */}
              <aside className="flex min-w-0 flex-col gap-4 xl:sticky xl:top-20 xl:pt-[3.375rem]">
                <SuperTeamPanel plan={teamPlan} hero={planHero} enemies={enemies} />
              </aside>
            </>
          ) : playerColumns ? (
            <PerPlayerLane
              head={viewHead}
              columns={playerColumns}
              names={planNames}
              myId={party?.userId ?? SOLO_ME}
              plan={plan}
              draftKey={JSON.stringify([allyIds, enemies, enemyPositions, bans])}
              hero={planHero}
              heroes={engine.heroes}
              enemies={enemies}
              gamesOf={(playerId, heroId) => planPlayers[playerId]?.personal[heroId]?.games ?? null}
              gainOf={(heroId) => pickGain(engine, heroId, allyIds, enemies, bracket)}
              onPicked={(heroId, position) => placeAlly(heroId, position)}
              onBanned={(heroId) => act({ kind: "ban", heroId })}
            />
          ) : !isPlanner ? (
            <>
              {viewHead}
              <p className="text-sm text-muted">Loading the Team Plan…</p>
            </>
          ) : (
            myPart
          )}
        </section>
      )}
      <Announcer
        text={
          entered +
          (isGameOn
            ? `Game on. ${draftVerdictTitle(oddsNow.edge, oddsNow.chance, winRange)}.`
            : (teamPlan || playerColumns) && isPlanner
              ? ""
              : mine
                ? `You're on ${hero(mine.heroId).name}.`
                : picksSentence(suggestions.map((s) => s.name)))
        }
      />

      {threats && threats.length > 0 && allyIds.length + enemies.length < 2 * TEAM_SIZE && (
        <ThreatCard
          threats={threats}
          hero={planHero}
          myPosition={myPosition}
          games={engine.data.threatPlans?.games ?? 0}
        />
      )}

      {!isGameOn && !stripHoldsEdge && edgeCard}

      {gamePlan && resolved.some((a) => a.isGuess) && (
        <p className="notice notice-warn text-sm">
          This game plan uses guessed positions for some of My Team. {isGameOn ? "Open Edit Draft to set them" : "Set them above"} if they are wrong.
        </p>
      )}
      {gamePlan && (
        <GameStoryPanel
          plan={gamePlan}
          step={isGameOn && step !== "draft" ? step : null}
          action={
            <span className="flex flex-wrap items-center gap-2">
              {/* A screen being shared can be stopped from every step. */}
              {screen.watching && screen.watchControls}
              <PageTour tour="draft" />
            </span>
          }
          heroName={(id) => hero(id).name}
          abilities={engine.data.heroAbilities}
          items={engine.data.items}
          neutrals={engine.data.neutrals?.items}
          skillBuilds={engine.data.skillBuilds}
          icons={portraits}
          playerNames={POSITIONS.map((p) => {
            const member = planMembers.find((m) => m.position === p);
            if (!member || isTeammate(member.id)) return null;
            return member.id === (party?.userId ?? SOLO_ME) ? "You" : (planNames[member.id] ?? null);
          })}
          myPosition={myPosition}
          threats={threats ?? []}
          similar={{ picks: picksByPosition, enemies, enemyPositions }}
        />
      )}

      {checkInGame ? (
        <CheckInCard
          key={checkInGame.id}
          game={checkInGame}
          heroOf={hero}
          portraits={portraits}
          onSend={async (answer) => {
            const error = await checkInActions.answer(checkInGame.id, answer);
            if (!error) closeCheckIn(checkInGame.id, true);
            return error;
          }}
          onSkip={async () => {
            const error = await checkInActions.skip(checkInGame.id);
            if (!error) closeCheckIn(checkInGame.id, false);
            return error;
          }}
        />
      ) : (
        party &&
        allies.length === TEAM_SIZE && <AfterGame result={shared.result} checking={shared.checking} onFind={shared.findResult} />
      )}
      {checkInDone && (
        <p role="status" className="notice notice-done text-sm">
          Thanks. Your answers tune the picks and the Game Story.
        </p>
      )}
      {/* The last game still waiting for its answer: the corner card the other pages show, out of the board's order. */}
      {lastGame && (
        <CheckInPrompt
          key={lastGame.id}
          game={lastGame}
          heroName={lastGame.myHero !== null ? hero(lastGame.myHero).name : null}
          heroImage={lastGame.myHero !== null ? (portraits[lastGame.myHero] ?? null) : null}
          isOnDraft
          onDone={dueCheckIn.clear}
        />
      )}
    </>
  );
}

/**
 * Asks whether a hero the screen reader put in My team is your own pick. Dota's top bar shows heroes, not who
 * plays them, so without an answer the hero takes a guessed position and your picks go on.
 */
export function DidYouPick({
  hero,
  portrait,
  position,
  onYes,
  onNo,
}: {
  hero: HeroInfo;
  portrait?: string;
  position: Position;
  onYes: () => void;
  onNo: () => void;
}) {
  return (
    <div
      role="group"
      aria-labelledby="did-you-pick"
      className="flex flex-wrap items-center gap-x-4 gap-y-4 rounded-xl bg-surface p-5 ring-1 ring-inset ring-line"
    >
      {/* Face and question stay side by side; the buttons go under them when the column is narrow. */}
      <span className="flex min-w-0 flex-1 basis-80 items-center gap-4">
        {portrait && <HeroFace portrait={portrait} name={hero.name} size={48} isDecorative />}
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span id="did-you-pick" className="font-medium leading-tight text-fg">
            Did you pick {hero.name}?
          </span>
          <span className="text-sm text-muted">
            Read from your Dota screen into My Team. If it&apos;s yours, it takes your {POSITION_NAMES[position - 1]} spot.
          </span>
        </span>
      </span>
      {/* Secondary, not copper: copper is only for the Best pick. */}
      <span className="flex shrink-0 gap-2">
        <button onClick={onYes} className="btn btn-secondary btn-sm">
          Yes, My Pick
        </button>
        <button onClick={onNo} className="btn btn-secondary btn-sm">
          Not Me
        </button>
      </span>
    </div>
  );
}
