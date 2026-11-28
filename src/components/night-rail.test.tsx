import { act, render, renderHook, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { STAGE_ID } from "@/lib/night-stages";
import { NextStep, NightRail, useNightReport, useNightStep } from "./night-rail";

type Result = { draftId: string; won: boolean } | null;
const tell = (picked: number, guide: boolean, result: Result = null) => renderHook(() => useNightReport(picked, guide, result));
const steps = () => within(screen.getByRole("navigation", { name: "Your Night" })).getAllByRole("link");

afterEach(() => {
  document.body.innerHTML = "";
  window.history.replaceState(null, "", window.location.pathname);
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

  it("opens a step on a click: the address names it and the rail lights it", () => {
    render(<NightRail />);
    tell(10, true);
    expect(screen.getByRole("link", { name: "Draft 10 of 10 In" })).toHaveAttribute("aria-current", "step");
    act(() => screen.getByRole("link", { name: "Horn First 10 Minutes" }).click());
    expect(window.location.hash).toBe(`#${STAGE_ID.horn}`);
    expect(screen.getByRole("link", { name: "Horn First 10 Minutes" })).toHaveAttribute("aria-current", "step");
    expect(screen.getByRole("link", { name: "Draft 10 of 10 In" })).not.toHaveAttribute("aria-current");
    act(() => screen.getByRole("link", { name: "Draft 10 of 10 In" }).click());
    expect(window.location.hash).toBe("");
    expect(screen.getByRole("link", { name: "Draft 10 of 10 In" })).toHaveAttribute("aria-current", "step");
  });

  it("follows the address when the browser goes back", () => {
    render(<NightRail />);
    tell(10, true);
    act(() => screen.getByRole("link", { name: "Game Items, Fights, Skills" }).click());
    act(() => {
      window.history.replaceState(null, "", window.location.pathname);
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(screen.getByRole("link", { name: "Draft 10 of 10 In" })).toHaveAttribute("aria-current", "step");
  });

  it("goes back to the top of a step that is open already, with the keyboard on it", () => {
    const part = document.createElement("div");
    part.id = STAGE_ID.draft;
    part.tabIndex = -1;
    document.body.append(part);
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<NightRail />);
    tell(4, false);
    act(() => screen.getByRole("link", { name: "Draft 4 of 10 In" }).click());
    expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
    expect(part).toHaveFocus();
  });

  it("shows only Draft while there is no guide, whatever the address says", () => {
    window.history.replaceState(null, "", `#${STAGE_ID.horn}`);
    render(<NightRail />);
    tell(6, false);
    expect(screen.getByRole("link", { name: "Draft 6 of 10 In" })).toHaveAttribute("aria-current", "step");
  });
});

describe("useNightStep", () => {
  it("gives the step in the address once the guide is there, and Draft again when the guide goes", () => {
    window.history.replaceState(null, "", `#${STAGE_ID.game}`);
    const board = renderHook(({ guide }) => useNightStep(guide), { initialProps: { guide: false } });
    expect(board.result.current).toBe("draft");
    // A reload on a step keeps it: the saved draft arrives after the first draw.
    board.rerender({ guide: true });
    expect(board.result.current).toBe("game");
    expect(window.location.hash).toBe(`#${STAGE_ID.game}`);
    // A hero is taken out: the next finished draft opens on the Draft step.
    board.rerender({ guide: false });
    expect(window.location.hash).toBe("");
    board.rerender({ guide: true });
    expect(board.result.current).toBe("draft");
  });
});

describe("NextStep", () => {
  it("names the next step with the rail's own words and opens it", () => {
    render(<NextStep to="horn" />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    tell(10, true);
    const next = screen.getByRole("link", { name: "Next Horn: First 10 Minutes" });
    expect(next).toHaveAttribute("href", `#${STAGE_ID.horn}`);
    act(() => next.click());
    expect(window.location.hash).toBe(`#${STAGE_ID.horn}`);
  });
});
