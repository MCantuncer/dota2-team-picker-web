import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { DraftOdds } from "./better-chance";
import { GameOnStage } from "./game-on-stage";
import type { DoneHero, GameControls } from "./start-game";

const ours: DoneHero[] = [
  { id: 8, name: "Juggernaut" },
  { id: 74, name: "Invoker", isYou: true },
  { id: 129, name: "Mars" },
  { id: 128, name: "Snapfire" },
  { id: 5, name: "Crystal Maiden" },
];
const theirs: DoneHero[] = [
  { id: 44, name: "Phantom Assassin" },
  { id: 11, name: "Shadow Fiend" },
  { id: 2, name: "Axe" },
  { id: 14, name: "Pudge" },
  { id: 26, name: "Lion" },
];
const odds: DraftOdds = { edge: -8, parts: { rates: -4.7, matchups: 1, synergy: -4.3 }, chance: null };
const game: GameControls = { ready: true, startedAt: null, busy: false, error: null, onStart: vi.fn(), onStop: vi.fn(), onOver: vi.fn() };
const stage = (over: Partial<Parameters<typeof GameOnStage>[0]> = {}) => (
  <GameOnStage
    title="Enemy Favored by 8.0 Points"
    line="Your lane is the hard part: Invoker won 31% of 7,125 lanes against Shadow Fiend."
    facts={<span>All Ranks</span>}
    ours={ours}
    theirs={theirs}
    side={null}
    odds={odds}
    range={null}
    game={null}
    actions={<button>Edit Draft</button>}
    {...over}
  />
);

describe("GameOnStage", () => {
  it("opens with the draft's finding as the page's heading, the lane line, the edge and its parts, and both teams", () => {
    render(stage());
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Game On: Enemy Favored by 8.0 Points");
    expect(screen.getByText("Your lane is the hard part: Invoker won 31% of 7,125 lanes against Shadow Fiend.")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Enemy Favored: −8.0 now" })).toBeInTheDocument();
    for (const part of ["Win Rates", "Matchups", "Synergy"]) expect(screen.getByText(part)).toBeInTheDocument();
    // No side yet: the teams are named for whose they are, the player's first.
    const first = screen.getByRole("list", { name: "Your Team" });
    const second = screen.getByRole("list", { name: "Enemy" });
    expect(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(first).getByText("Invoker").parentElement).toHaveTextContent("You");
    expect(within(second).getByText("Phantom Assassin")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit Draft" })).toBeInTheDocument();
    // Signed out: nothing to start.
    expect(screen.queryByRole("button", { name: "Start Game" })).not.toBeInTheDocument();
  });

  it("puts Radiant first as in Dota, and says whose team each side is", () => {
    render(stage({ side: "dire" }));
    const radiant = screen.getByRole("list", { name: "Radiant" });
    const dire = screen.getByRole("list", { name: "Dire" });
    expect(radiant.compareDocumentPosition(dire) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(radiant).getByText("Pudge")).toBeInTheDocument();
    expect(within(dire).getByText("Invoker")).toBeInTheDocument();
    expect(radiant.previousElementSibling).toHaveTextContent("Radiant Enemy");
    expect(dire.previousElementSibling).toHaveTextContent("Dire Your Team");
  });

  it("offers Start Game for a saved board", () => {
    render(stage({ game }));
    expect(screen.getByRole("button", { name: "Start Game" })).toBeEnabled();
  });

  it("leaves the lane line out when the plan has no lane for the player", () => {
    render(stage({ line: null }));
    expect(screen.queryByText(/Your lane/)).not.toBeInTheDocument();
  });
});
