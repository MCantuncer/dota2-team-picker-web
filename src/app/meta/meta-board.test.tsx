import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MetaDay, MetaFile } from "@/lib/meta";
import { MetaBoard } from "./meta-board";

/** A hero's day: `games` in every rank (all in rank group 3) with `wins`. */
const hero = (games: number, wins: number) => [games, wins, 0, 0, 0, 0, games, wins, 0, 0];

function day(index: number, heroes: Record<string, number[]>, games: number): MetaDay {
  const from = new Date(Date.parse("2026-11-18T21:28:07Z") + index * 86_400_000).toISOString();
  return { index, from, to: from, complete: true, games: [games, 0, 0, games, 0], heroes };
}

const META: MetaFile = {
  computedAt: "2026-11-21T14:00:00Z",
  patch: { name: "7.42", startedAt: "2026-11-18T21:28:07Z" },
  days: [day(0, { 32: hero(6000, 3400), 1: hero(3000, 1400) }, 50_000), day(1, { 32: hero(6000, 3480), 1: hero(3000, 1450) }, 50_000)],
  base: [day(-1, { 32: hero(5000, 2650), 1: hero(5000, 2600) }, 100_000)],
  roles: { 32: [37, 25, 13, 14, 11], 1: [90, 5, 5, 0, 0] },
};
const HEROES = [
  { id: 32, name: "Riki", image: "/riki.png", icon: "/riki-icon.png" },
  { id: 1, name: "Anti-Mage", image: "/am.png", icon: "/am-icon.png" },
];
const board = () => render(<MetaBoard meta={META} heroes={HEROES} art={{}} release={{ name: "7.42", day: 3, isNew: true, reach: "so far" }} />);
const views = () => screen.getByRole("group", { name: "Show" });
const view = (name: string | RegExp) => within(views()).getByRole("button", { name });

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollTo = vi.fn();
});

afterEach(() => {
  window.history.replaceState(null, "", window.location.pathname);
  vi.restoreAllMocks();
});

describe("MetaBoard", () => {
  it("shows one view at a time, Leaders first, and names the view in the address", async () => {
    board();
    expect(within(views()).getAllByRole("button").map((b) => b.getAttribute("aria-pressed"))).toEqual(["true", "false", "false", "false"]);
    expect(screen.getByText("The Meta at a Glance")).toBeInTheDocument();
    expect(screen.queryByText("Winners and Losers")).toBeNull();
    expect(screen.queryByText("Meta Map")).toBeNull();

    await userEvent.click(view("Movers"));
    expect(screen.getByText("Winners and Losers")).toBeInTheDocument();
    expect(screen.queryByText("The Meta at a Glance")).toBeNull();
    expect(view("Movers")).toHaveAttribute("aria-pressed", "true");
    expect(window.location.search).toBe("?view=movers");

    await userEvent.click(view("Map"));
    expect(screen.getByText("Meta Map")).toBeInTheDocument();
    expect(screen.queryByText("Winners and Losers")).toBeNull();
  });

  it("leaves New Items off the switch when the patch has none", () => {
    board();
    expect(within(views()).queryByRole("button", { name: /Items/ })).toBeNull();
  });

  it("opens a picked hero as a screen of its own and goes back to the view it was picked on", async () => {
    board();
    await userEvent.click(view(/Every Hero/));
    const list = screen.getByRole("heading", { name: /Every Hero/ }).closest("section")!;
    await userEvent.click(within(list).getAllByRole("button", { name: /Riki/ })[0]!);

    expect(screen.getByRole("region", { name: "Riki" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Show" })).toBeNull();
    // Meta's own opening steps aside for the card; the page keeps its name.
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/^Meta$/);
    expect(window.location.search).toBe("?view=heroes&hero=32");
    const back = screen.getByRole("button", { name: "Back to Every Hero" });
    expect(back).toHaveFocus();
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();

    await userEvent.click(back);
    expect(await screen.findByRole("group", { name: "Show" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Riki" })).toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).not.toHaveTextContent(/^Meta$/);
    expect(view(/Every Hero/)).toHaveAttribute("aria-pressed", "true");
    expect(window.location.search).toBe("?view=heroes");
    // The hero stays marked in the table, and the keyboard is back on the switch.
    expect(view(/Every Hero/)).toHaveFocus();
  });

  it("opens the view and the hero a link names", () => {
    window.history.replaceState(null, "", "?view=map&hero=1");
    board();
    expect(screen.getByRole("region", { name: "Anti-Mage" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back to Map" })).not.toHaveFocus();
  });
});
