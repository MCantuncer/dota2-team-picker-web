import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { GamePlan } from "@/lib/engine/game-plan";
import { askAndAnswer, GameStoryPanel } from "./game-story-panel";
import { raceBand } from "./story-timeline";
import { sentence } from "./build-path";

const item = (itemId: number, name: string, minute: number, extra: { reason?: string; lateMinute?: number; count?: number } = {}) => ({
  itemId,
  name,
  img: `/items/${itemId}.png`,
  minute,
  ...extra,
});
const plan: GamePlan = {
  edge: 2.1,
  ourStyle: null,
  theirStyle: null,
  winCondition: "No single style: play around your strongest heroes.",
  lanes: [
    { name: "Safe lane", ours: [1], theirs: [9], edge: -2, verdict: "hard", text: "Hard lane against Hero 9: farm safely." },
    { name: "Mid", ours: [2], theirs: [7], edge: 0.2, verdict: "even", text: "Even lane against Hero 7." },
  ],
  ourCombos: [],
  fears: [],
  danger: ["Hero 8: Black King Bar at 21 min. Strong against Hero 1."],
  roadmap: [],
  players: [
    {
      heroId: 1,
      position: 1,
      job: "Your timing is Black King Bar at 17 min.",
      fallbacks: [],
      enemies: [
        { heroId: 9, inLane: true, laneSure: false, threat: "Tank who soaks your damage", answers: [], tip: "Don't focus them" },
        { heroId: 8, inLane: false, laneSure: true, threat: "Stuns and disables", answers: [116], spell: { key: "lion_voodoo", name: "Hex", line: "No spells, no items", kind: "magic" } },
      ],
      threatRows: [
        { enemies: [{ heroId: 9, inLane: true, laneSure: false, threat: "Tank who soaks your damage" }], tip: "Don't focus them" },
        { enemies: [{ heroId: 8, inLane: false, laneSure: true, threat: "Stuns and disables" }], answer: 116 },
      ],
      build: {
        timings: "rank",
        start: [item(44, "Tango", 0), item(16, "Iron Branch", 0, { count: 2 })],
        lane: [item(75, "Wraith Band", 2), item(36, "Magic Wand", 3)],
        core: [
          { ...item(50, "Phase Boots", 9), phase: "lane" as const },
          { ...item(116, "Black King Bar", 17, { reason: "Against Hero 8: buy it early", lateMinute: 20 }), effect: "Spell immunity for the big fights.", against: [8] },
        ],
        bootsOr: item(63, "Power Treads", 8),
        situational: [{ ...item(145, "Monkey King Bar", 30), draft: true, replaces: 116 }],
      },
    },
    {
      heroId: 2,
      position: 2,
      job: "Your timing is Magic Wand at 8 min.",
      fallbacks: [],
      enemies: [],
      threatRows: [],
      build: { timings: "around", start: [], lane: [], core: [item(36, "Magic Wand", 8)], situational: [] },
    },
  ],
  story: {
    headline: "Fight from 14 min, before Hero 9 has Battle Fury at 18.",
    ready: 17,
    chapters: [
      { phase: "0 to 10 min", from: 0, to: 10, ours: [], theirs: [], action: "Farm and trade evenly.", text: "Farm and trade evenly." },
      {
        phase: "10 to 20 min",
        from: 10,
        to: 20,
        ours: [{ hero: "Hero 1", item: "Black King Bar", minute: 17 }],
        theirs: [{ hero: "Hero 8", item: "Blink Dagger", minute: 19 }],
        action: "Group up and take towers before Hero 8's Blink Dagger.",
        text: "Hero 1 has Black King Bar at 17. Group up and take towers.",
      },
    ],
  },
};

const panel = (step: "horn" | "game" | null, myPosition?: number) => (
  <GameStoryPanel step={step} plan={plan} heroName={(id) => `Hero ${id}`} icons={{}} playerNames={["Can", null]} myPosition={myPosition} />
);
const renderPanel = (myPosition?: number) => render(panel("game", myPosition));

describe("GameStoryPanel", () => {
  it("tells the story under Game Story: headline, chapters and danger heroes", async () => {
    const user = userEvent.setup();
    renderPanel();
    await user.click(screen.getByRole("tab", { name: "Game Story" }));
    const story = screen.getByRole("region", { name: "Your Game" });
    expect(within(story).getByText("Fight from 14 min, before Hero 9 has Battle Fury at 18.")).toBeInTheDocument();
    expect(within(story).getByText(/Group up and take towers/)).toBeInTheDocument();
    expect(within(story).getByText(/Black King Bar at 21 min/)).toBeInTheDocument();
    expect(within(story).queryByText(/Behind at 20\?/)).toBeNull();
  });

  it("puts the game plan against an enemy dangerous core in place of his danger line", async () => {
    const user = userEvent.setup();
    const step = (winRate: number) => ({ games: 1000, winRate });
    render(
      <GameStoryPanel
        step="game"
        plan={plan}
        heroName={(id) => `Hero ${id}`}
        icons={{}}
        playerNames={[]}
        threats={[{
          hero: 8,
          position: 1,
          plan: { hero: 8, answers: [], stair: [step(57.6), step(52.1), step(46)], drop: 10, dropLow: 8, length: [] },
          have: [],
          step: 0,
          open: [],
          lanes: [],
          length: { his: [], group: [] },
        }]}
      />,
    );
    await user.click(screen.getByRole("tab", { name: "Game Story" }));
    expect(screen.getByRole("region", { name: "Game Plan Against Hero 8" })).toBeInTheDocument();
    expect(screen.queryByText(/Black King Bar at 21 min/)).not.toBeInTheDocument();
    expect(screen.queryByText("Danger Heroes")).not.toBeInTheDocument();
  });

  it("draws the Story as a minute line: our items, theirs, the ready mark and one action per chapter", async () => {
    const user = userEvent.setup();
    renderPanel();
    await user.click(screen.getByRole("tab", { name: "Game Story" }));
    const timeline = screen.getByRole("group", { name: /^Item timings:/ });
    expect(timeline).toHaveAccessibleName("Item timings: our Hero 1 Black King Bar at 17, their Hero 8 Blink Dagger at 19, ready to fight at 17.");
    expect(within(timeline).getByText("Ready to Fight")).toBeInTheDocument();
    expect(screen.getByText("Group up and take towers before Hero 8's Blink Dagger.")).toBeInTheDocument();
  });

  it("opens on the viewer's own hero and its Item Build, so the page starts with their items", () => {
    renderPanel(2);
    const players = screen.getByRole("tablist", { name: "Players" });
    const tabs = within(players).getAllByRole("tab");
    expect(tabs[0]).toHaveTextContent("Hero 2");
    expect(tabs[0]).toHaveTextContent("You");
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(within(screen.getByRole("tablist", { name: "Hero 2 view" })).getByRole("tab", { name: "Item Build" })).toHaveAttribute("aria-selected", "true");
    // Item Build holds the items alone: the team's story waits on its own tab.
    expect(screen.getByText("Build Path")).toBeInTheDocument();
    expect(screen.queryByText("The Team")).toBeNull();
  });

  it("starts the team's game clock at 10 minutes, after the lane", async () => {
    const user = userEvent.setup();
    renderPanel(1);
    await user.click(screen.getByRole("tab", { name: "Game Story" }));
    expect(screen.queryByText("0 to 10 min")).toBeNull();
    // The ruler zooms to the items, and it never reaches back into the lane.
    const minutes = within(screen.getByRole("group", { name: /^Item timings:/ })).getAllByText(/^\d+$/).map((n) => Number(n.textContent));
    expect(Math.min(...minutes)).toBeGreaterThanOrEqual(10);
  });

  it("shows each tab's answer on the tab itself, and names it for screen readers", () => {
    renderPanel(1);
    const views = within(screen.getByRole("tablist", { name: "Hero 1 view" })).getAllByRole("tab");
    expect(views.map((t) => t.getAttribute("aria-label"))).toEqual(["Item Build", "Game Story", "Skills and Talents"]);
    expect(views[0]).toHaveAccessibleDescription("Next: Phase Boots at 9 min, Black King Bar at 17 min.");
    expect(views[1]).toHaveAccessibleDescription("Your team is ready at 17 min.");
    expect(views[0]).toHaveAttribute("aria-keyshortcuts", "I");
  });

  it("names the enemy item our ready minute races on the Game Story tab", () => {
    const raced = { ...plan, story: { ...plan.story, race: { ready: 17, theirs: { hero: "Hero 9", item: "Battle Fury", minute: 18, around: true } } } };
    render(<GameStoryPanel step="game" plan={raced} heroName={(id) => `Hero ${id}`} icons={{}} playerNames={[]} myPosition={1} />);
    const views = within(screen.getByRole("tablist", { name: "Hero 1 view" })).getAllByRole("tab");
    expect(views[1]).toHaveAccessibleDescription("Your team is ready at 17 min. Enemy Hero 9's Battle Fury comes around 18 min.");
    expect(views[1]).toHaveTextContent("Battle Fury ~18");
  });

  it("opens a view with its key while focus is inside Your Game, and never while typing elsewhere", async () => {
    const user = userEvent.setup();
    render(
      <>
        <input aria-label="Search" />
        <GameStoryPanel step="game" plan={plan} heroName={(id) => `Hero ${id}`} icons={{}} playerNames={[]} myPosition={1} />
      </>,
    );
    await user.click(screen.getByRole("textbox", { name: "Search" }));
    await user.keyboard("g");
    expect(screen.getByRole("tab", { name: "Item Build" })).toHaveAttribute("aria-selected", "true");
    screen.getByRole("tab", { name: /Hero 1/ }).focus();
    await user.keyboard("g");
    expect(screen.getByRole("tab", { name: "Game Story" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Game Story" })).toHaveFocus();
    await user.keyboard("{Control>}s{/Control}");
    expect(screen.getByRole("tab", { name: "Game Story" })).toHaveAttribute("aria-selected", "true");
    await user.keyboard("s");
    expect(screen.getByRole("tab", { name: "Skills and Talents" })).toHaveAttribute("aria-selected", "true");
  });

  it("shows each step's minute, the minute it is late after, and why it is in this game", async () => {
    const user = userEvent.setup();
    renderPanel(1);
    const path = screen.getByRole("list", { name: "Core items in buy order, with the enemy's key items" });
    expect(within(path).getByText("17")).toBeInTheDocument();
    expect(within(path).getByText("Late After 20")).toBeInTheDocument();
    // The Story's enemy items sit on the same line at their minute.
    expect(within(path).getByText("Hero 8: Blink Dagger")).toBeInTheDocument();
    expect(within(path).getByText("19")).toBeInTheDocument();
    // The draft's answer item opens its card, with why it is in this game and its numbers.
    await user.click(within(path).getByRole("button", { name: "Black King Bar, for Hero 8" }));
    expect(within(path).getByRole("button", { name: "Black King Bar, for Hero 8" })).toHaveAttribute("aria-expanded", "true");
    const card = screen.getByRole("dialog", { name: "Black King Bar" });
    expect(within(card).getByText("Against Hero 8: buy it early. Spell immunity for the big fights.")).toBeInTheDocument();
    // The enemy's item opens its card too.
    await user.click(within(path).getByRole("button", { name: "Enemy Hero 8: Blink Dagger" }));
    expect(within(screen.getByRole("dialog", { name: "Blink Dagger" })).getByText("Enemy Hero 8")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    // The usual lane items are tiles after the start, with no minute; the other boots sit under the boots.
    expect(within(screen.getByRole("list", { name: "Lane items, in buy order" })).getByRole("button", { name: "Wraith Band" })).toBeInTheDocument();
    expect(screen.getByText(/Or Power Treads at/)).toBeInTheDocument();
  });

  it("keeps the viewer's hero open when their position arrives after the first render", () => {
    const { rerender } = renderPanel();
    rerender(<GameStoryPanel step="game" plan={plan} heroName={(id) => `Hero ${id}`} icons={{}} playerNames={["Can", null]} myPosition={2} />);
    expect(screen.getByRole("tab", { name: /Hero 2/ })).toHaveAttribute("aria-selected", "true");
  });

  it("shows the other boots once, under the core boots, and why an If Needed item replaces one", () => {
    renderPanel(1);
    expect(screen.getAllByText(/Or Power Treads at/)).toHaveLength(1);
    expect(screen.getByText("Instead of Black King Bar.")).toBeInTheDocument();
  });

  it("shows the other route under a core item players take instead, with its own minute", () => {
    const [first, ...rest] = plan.players;
    const build = { ...first!.build!, core: first!.build!.core.map((c) => (c.itemId === 116 ? { ...c, or: item(166, "Maelstrom", 15) } : c)) };
    render(<GameStoryPanel step="game" plan={{ ...plan, players: [{ ...first!, build }, ...rest] }} heroName={(id) => `Hero ${id}`} icons={{}} playerNames={["Can", null]} myPosition={1} />);
    expect(screen.getByText(/Or Maelstrom at/)).toHaveTextContent("Or Maelstrom at 15");
  });

  it("shows start items as tiles with their names and copies", () => {
    renderPanel(1);
    const start = screen.getByRole("list", { name: "Start items" });
    expect(within(start).getByRole("button", { name: "2 Iron Branch" })).toBeInTheDocument();
    expect(within(start).getByText("x2")).toBeInTheDocument();
    expect(within(start).getByText("Tango")).toBeInTheDocument();
  });

  it("lists each enemy by their worst spell, with the item that answers it, or what to do", () => {
    renderPanel(1);
    // Closed, the fold says the worst of them; it opens to the tiles.
    const fold = screen.getByRole("button", { name: /^Who Hurts You/ });
    expect(fold).toHaveTextContent("Who Hurts You Tank who soaks your damage in your lane, guessed, and 1 more");
    fireEvent.click(fold);
    const tiles = within(screen.getByRole("region", { name: "Who Hurts You" })).getAllByRole("listitem");
    expect(tiles[0]).toHaveTextContent("Tank who soaks your damageHero 9In Your Lane, GuessedDon't focus them.");
    expect(tiles[1]).toHaveTextContent("HexHero 8No spells, no items.Buy Black King Bar, around 17 min.");
  });

  it("marks rough minutes when there are no real timings", async () => {
    const user = userEvent.setup();
    renderPanel(1);
    await user.click(screen.getByRole("tab", { name: /Hero 2/ }));
    const path = screen.getByRole("list", { name: /^Core items/ });
    await user.click(within(path).getAllByRole("button")[0]!);
    expect(within(screen.getByRole("dialog")).getByText("~8 min")).toBeInTheDocument();
    expect(screen.getByText("Rough minutes from all games")).toBeInTheDocument();
  });

  it("moves between players and views with the arrow keys", async () => {
    const user = userEvent.setup();
    renderPanel(1);
    screen.getByRole("tab", { name: /Hero 1/ }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: /Hero 2/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: /Hero 2/ })).toHaveFocus();
  });

  it("shows the lane as First 10 Minutes on the Horn step, and the player's line under Game Story on the Game step", async () => {
    const user = userEvent.setup();
    const { rerender } = render(panel("horn", 1));
    const lane = screen.getByRole("region", { name: "First 10 Minutes" });
    expect(within(lane).getByText("Lane: Hard")).toBeInTheDocument();
    expect(within(lane).getByText("Mid")).toBeInTheDocument();
    // Horn holds the lane alone: the answers are the Game step, and the lane is not repeated there.
    expect(screen.queryByRole("tab", { name: "Item Build" })).not.toBeInTheDocument();
    rerender(panel("game", 1));
    expect(screen.queryByRole("region", { name: "First 10 Minutes" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Game Story" }));
    expect(screen.getByText("Your timing is Black King Bar at 17 min.")).toBeInTheDocument();
  });

  it("keeps the seat picked on Horn when the Game step opens, and while the Draft step hides the guide", async () => {
    const user = userEvent.setup();
    const { rerender } = render(panel("horn", 1));
    await user.click(screen.getByRole("tab", { name: /Hero 2/ }));
    rerender(panel(null, 1));
    expect(screen.queryByRole("region", { name: "Your Game" })).not.toBeInTheDocument();
    rerender(panel("game", 1));
    expect(screen.getByRole("region", { name: "Your Game" })).toHaveAttribute("id", "stage-game");
    expect(screen.getByRole("tab", { name: /Hero 2/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tablist", { name: "Hero 2 view" })).toBeInTheDocument();
  });

  it("opens the Game step when an answer's key is pressed on Horn", async () => {
    const user = userEvent.setup();
    const { rerender } = render(panel("horn", 1));
    screen.getByRole("tab", { name: /Hero 1/ }).focus();
    await user.keyboard("s");
    expect(window.location.hash).toBe("#stage-game");
    rerender(panel("game", 1));
    expect(screen.getByRole("tab", { name: "Skills and Talents" })).toHaveAttribute("aria-selected", "true");
    window.history.replaceState(null, "", window.location.pathname);
  });

  it("shows the skill plan under Skills and Talents, or says there is none", async () => {
    const user = userEvent.setup();
    const skills = {
      levels: null,
      names: {},
      buildReason: "No high-rank skill builds for this hero in this position yet.",
      talents: [],
      live: "loading" as const,
    };
    const withSkills = { ...plan, players: plan.players.map((p, i) => (i === 0 ? { ...p, skills } : p)) };
    render(<GameStoryPanel step="game" plan={withSkills} heroName={(id) => `Hero ${id}`} icons={{}} playerNames={[]} />);
    await user.click(screen.getByRole("tab", { name: "Skills and Talents" }));
    expect(screen.getByText(skills.buildReason)).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: /Hero 2/ }));
    expect(screen.getByText("No skill data for this hero yet.")).toBeInTheDocument();
  });

  it("never cuts text off", () => {
    const { container } = renderPanel(1);
    expect(container.querySelector(".truncate, [class*='line-clamp'], [class*='text-ellipsis']")).toBeNull();
  });
});

describe("the game clock", () => {
  const clockPlan: GamePlan = {
    ...plan,
    players: plan.players.map((p) =>
      p.position === 1
        ? {
            ...p,
            keyItem: { itemId: 116, name: "Black King Bar", lateMinute: 20 },
            fallbacks: ["No Black King Bar by 20 min? 31 of 48 high-rank wins without it bought Manta Style next, around 19 min."],
            fallbackSituations: ["keyItemLate"],
          }
        : p,
    ),
    story: { ...plan.story, race: { ready: 17, theirs: { hero: "Hero 9", item: "Battle Fury", minute: 18 } } },
  };

  it("draws the fight window when we are ready first, and a hold zone when they are", () => {
    expect(raceBand(clockPlan.story)).toEqual({ from: 17, to: 18, label: "Fight Here, 17 to 18", fight: true });
    expect(raceBand({ ...clockPlan.story, race: { ready: 21, theirs: { hero: "Hero 9", item: "Battle Fury", minute: 18 } } })).toMatchObject({ from: 18, to: 21, label: "Hold Until 21", fight: false });
    expect(raceBand({ ...clockPlan.story, race: undefined })).toBeUndefined();
  });

  it("flags the viewer's key item minute with its measured fallback, and gives the team no hand-written plan at 20", async () => {
    const user = userEvent.setup();
    render(<GameStoryPanel step="game" plan={clockPlan} heroName={(id) => `Hero ${id}`} icons={{}} playerNames={[]} myPosition={1} />);
    await user.click(screen.getByRole("tab", { name: "Game Story" }));
    expect(screen.getByRole("group", { name: /Fight Here, 17 to 18\. No Black King Bar by 20 min\?$/ })).toBeInTheDocument();
    expect(screen.getByText("31 of 48 high-rank wins without it bought Manta Style next, around 19 min.")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "At 20 Min" })).toBeNull();
    expect(screen.queryByText("If the Game Goes Wrong")).toBeNull();
  });

  it("splits a line into its question and answer", () => {
    expect(askAndAnswer("No Blink Dagger by 20 min? 31 of 48 bought Witch Blade.")).toEqual({ question: "No Blink Dagger by 20 min?", answer: "31 of 48 bought Witch Blade." });
    expect(askAndAnswer("31 of 48 bought Witch Blade.")).toEqual({ question: "", answer: "31 of 48 bought Witch Blade." });
  });
});

describe("sentence", () => {
  it("ends a line with one period, and keeps a question or exclamation", () => {
    expect(sentence("Against Hero 8: buy it early")).toBe("Against Hero 8: buy it early.");
    expect(sentence("Spell immunity.")).toBe("Spell immunity.");
    expect(sentence("Behind at 20?")).toBe("Behind at 20?");
    expect(sentence("Fight now: ")).toBe("Fight now.");
  });
});
