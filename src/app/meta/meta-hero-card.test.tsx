import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import type { HeroRate, MetaExtras } from "@/lib/meta";
import { HeroCard } from "./meta-hero-card";

const JUGG = { id: 8, name: "Juggernaut", image: "/jugg.png", icon: "/jugg-icon.png" };
const HEROES = new Map([
  [8, JUGG],
  [32, { id: 32, name: "Riki", image: "/riki.png", icon: "/riki-icon.png" }],
  [43, { id: 43, name: "Viper", image: "/viper.png", icon: "/viper-icon.png" }],
]);
const ART = {
  1: { name: "Battle Fury", image: "/bf.png" },
  2: { name: "Manta Style", image: "/manta.png" },
  63: { name: "Power Treads", image: "/treads.png" },
};
const item = (cost: number) => ({ key: "", name: "", cost, img: "", components: [] });
const EXTRAS: MetaExtras = {
  buildGames: 500,
  builds: {
    8: {
      0: { games: 200, items: [[63, 180], [1, 134], [2, 118]], neutral: [] },
      1: { games: 100, items: [[1, 80], [63, 70]], neutral: [] },
    },
  },
  newItems: [],
  matchups: { 8: { best: [[43, 53.6, 900]], worst: [[32, 39.2, 300]] } },
  items: { 1: item(4100), 2: item(4650), 63: item(1400) },
};
const RATE: HeroRate = { id: 8, games: 573973, pick: 13.8, win: 48.8, basePick: 12, baseWin: 52.6, days: [48, 49], roles: [1] };
const DAYS = [
  { index: 0, from: "2026-11-19T00:00:00Z", complete: true },
  { index: 1, from: "2026-11-20T00:00:00Z", complete: true },
];

/** `null` is a page whose extras file has not loaded. */
const card = (extras: MetaExtras | null = EXTRAS) =>
  render(
    <HeroCard hero={JUGG} rate={RATE} byRank={[]} days={DAYS as never} slice={0} oldPatch="7.41" patch="7.42" extras={extras ?? undefined} role={0} art={ART} heroes={HEROES} onSelect={() => {}} />,
  );
const tile = (name: RegExp) => within(screen.getByRole("group", { name: "Findings" })).getByRole("button", { name });

afterEach(() => {
  window.history.replaceState(null, "", window.location.pathname);
});

describe("HeroCard", () => {
  it("says each part's finding on a tile and opens on Win Rate", () => {
    card();
    expect(tile(/^Win Rate/)).toHaveAccessibleName("Win Rate 48.8% −3.8 Points vs 7.41");
    expect(tile(/^Win Rate/)).toHaveAttribute("aria-pressed", "true");
    // Boots end most games whatever the build, so the costlier item leads the Build tile.
    expect(tile(/^Build/)).toHaveAccessibleName("Build 67% Finish Battle Fury");
    expect(tile(/^Matchups/)).toHaveAccessibleName("Matchups 39.2% Against Riki, the Worst");
    expect(screen.getByRole("heading", { name: "Win Rate by Day" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Build in 7.42" })).toBeNull();
    expect(screen.getByText(/pick rate/)).toHaveTextContent("13.8% pick rate, 573,973 games this patch");
  });

  it("shows one panel at a time and names the chosen one in the address", async () => {
    card();
    await userEvent.click(tile(/^Build/));
    expect(tile(/^Build/)).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("heading", { name: "Build in 7.42" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Win Rate by Day" })).toBeNull();
    expect(window.location.search).toBe("?part=build");
    await userEvent.click(tile(/^Matchups/));
    expect(screen.getByRole("heading", { name: "Matchups" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Build in 7.42" })).toBeNull();
    // Lane Tactics keeps its own row under every panel.
    expect(screen.getByRole("heading", { name: "Lane Tactics" })).toBeInTheDocument();
  });

  it("keeps the Build tile on the build the panel shows", async () => {
    window.history.replaceState(null, "", "?part=build");
    card();
    await userEvent.click(screen.getByRole("button", { name: "Carry" }));
    expect(screen.getByText("Share of 100 Juggernaut games as Carry that ended with each item")).toBeInTheDocument();
    expect(tile(/^Build/)).toHaveAccessibleName("Build 80% Finish Battle Fury");
  });

  it("has no Matchups tile for a hero without matchups, and no tiles without the extras", () => {
    const { unmount } = card({ ...EXTRAS, matchups: {} });
    expect(within(screen.getByRole("group", { name: "Findings" })).getAllByRole("button")).toHaveLength(2);
    unmount();
    card(null);
    expect(screen.queryByRole("group", { name: "Findings" })).toBeNull();
    expect(screen.getByText("48.8%")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Win Rate by Day" })).toBeInTheDocument();
  });
});
