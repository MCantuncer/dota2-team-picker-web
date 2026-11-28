import { act, render, renderHook, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { STAGE_ID } from "@/lib/night-stages";
import { NightRail, useNightReport } from "./night-rail";

type Result = { draftId: string; won: boolean } | null;
const tell = (picked: number, guide: boolean, result: Result = null) => renderHook(() => useNightReport(picked, guide, result));
const steps = () => within(screen.getByRole("navigation", { name: "Your Night" })).getAllByRole("link");

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("NightRail", () => {
  it("shows the four stages as steps, with only Draft open before the board reports", () => {
    render(<NightRail />);
    expect(steps().map((s) => s.textContent)).toEqual(["1Draft 0 of 10 In", "2Horn First 10 Minutes", "3Game Items, Fights, Skills", "4Review After the Game"]);
    expect(screen.getByRole("link", { name: "Draft 0 of 10 In" })).toHaveAttribute("href", `#${STAGE_ID.draft}`);
    for (const name of ["Horn First 10 Minutes", "Game Items, Fights, Skills", "Review After the Game"]) {
      expect(screen.getByRole("link", { name })).toHaveAttribute("aria-disabled", "true");
      expect(screen.getByRole("link", { name })).not.toHaveAttribute("href");
    }
  });

  it("follows the board: the count while picking, then Horn and Game open with the guide", () => {
    render(<NightRail />);
    const board = tell(4, false);
    expect(screen.getByRole("link", { name: "Draft 4 of 10 In" })).toHaveAttribute("aria-current", "step");
    board.unmount();
    tell(10, true);
    expect(screen.getByRole("link", { name: "Horn First 10 Minutes" })).toHaveAttribute("href", `#${STAGE_ID.horn}`);
    expect(screen.getByRole("link", { name: "Game Items, Fights, Skills" })).toHaveAttribute("href", `#${STAGE_ID.game}`);
    expect(screen.getByRole("link", { name: "Review After the Game" })).toHaveAttribute("aria-disabled", "true");
  });

  it("opens Review on the report once the result is saved", () => {
    render(<NightRail />);
    tell(10, true, { draftId: "abc", won: true });
    expect(screen.getByRole("link", { name: "Review Won, Report Ready" })).toHaveAttribute("href", "/reports/abc");
  });

  it("starts over when the board goes away", () => {
    render(<NightRail />);
    const board = tell(10, true);
    board.unmount();
    expect(screen.getByRole("link", { name: "Draft 0 of 10 In" })).toBeInTheDocument();
  });

  it("moves to a stage's part of the page on a click and puts the keyboard there", () => {
    const part = document.createElement("section");
    part.id = STAGE_ID.horn;
    part.tabIndex = -1;
    part.scrollIntoView = vi.fn();
    document.body.append(part);
    render(<NightRail />);
    tell(10, true);
    act(() => screen.getByRole("link", { name: "Horn First 10 Minutes" }).click());
    expect(part.scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "start" });
    expect(part).toHaveFocus();
  });

  it("lights the stage being read as the page scrolls", () => {
    const part = document.createElement("section");
    part.id = STAGE_ID.horn;
    let top = 900;
    part.getBoundingClientRect = () => ({ top }) as DOMRect; // Only the top is read.
    document.body.append(part);
    render(<NightRail />);
    tell(10, true);
    expect(screen.getByRole("link", { name: "Draft 10 of 10 In" })).toHaveAttribute("aria-current", "step");
    top = 128;
    act(() => void window.dispatchEvent(new Event("scroll")));
    expect(screen.getByRole("link", { name: "Horn First 10 Minutes" })).toHaveAttribute("aria-current", "step");
    expect(screen.getByRole("link", { name: "Draft 10 of 10 In" })).not.toHaveAttribute("aria-current");
  });

  it("lights the last part on screen at the foot of the page, where it cannot rise to the top", () => {
    const part = document.createElement("div");
    part.id = STAGE_ID.game;
    part.getBoundingClientRect = () => ({ top: 400 }) as DOMRect; // Only the top is read.
    document.body.append(part);
    render(<NightRail />);
    tell(10, true);
    expect(screen.getByRole("link", { name: "Draft 10 of 10 In" })).toHaveAttribute("aria-current", "step");
    // A page 2,000px tall, scrolled to its end.
    vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(2000);
    vi.spyOn(window, "scrollY", "get").mockReturnValue(2000 - window.innerHeight);
    act(() => void window.dispatchEvent(new Event("scroll")));
    expect(screen.getByRole("link", { name: "Game Items, Fights, Skills" })).toHaveAttribute("aria-current", "step");
  });
});
