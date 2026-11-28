import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { partFromSearch, ProofFindings, searchForPart, type ProofPart } from "./proof-findings";

const PARTS: ProofPart[] = [
  { view: "rules", label: "Against Simple Rules", finding: { number: "+0.2", unit: "Points Ahead of the Best Simple Rule" }, panel: <section aria-label="Rules panel" /> },
  { view: "time", label: "Over Time", finding: { number: "10 of 10", unit: "Days with a Gain" }, panel: <section aria-label="Time panel" /> },
  { view: "games", label: "Real Games", finding: null, panel: <section aria-label="Games panel" /> },
];
const tiles = () => screen.getByRole("group", { name: "Findings" });
const tile = (name: RegExp) => within(tiles()).getByRole("button", { name });

afterEach(() => {
  window.history.replaceState(null, "", window.location.pathname);
});

describe("partFromSearch", () => {
  it("opens the first part unless the address names another", () => {
    expect(partFromSearch(PARTS, "")?.view).toBe("rules");
    expect(partFromSearch(PARTS, "?view=time")?.view).toBe("time");
    expect(partFromSearch(PARTS, "?view=secrets")?.view).toBe("rules");
    expect(partFromSearch([], "?view=time")).toBeUndefined();
  });
});

describe("searchForPart", () => {
  it("names the part, leaves the first unnamed and keeps what else the address carries", () => {
    expect(searchForPart(PARTS, "", "time")).toBe("?view=time");
    expect(searchForPart(PARTS, "?view=time", "rules")).toBe("");
    expect(searchForPart(PARTS, "?ref=mail", "games")).toBe("?ref=mail&view=games");
  });
});

describe("ProofFindings", () => {
  it("shows every finding as a tile and the first tile's panel", () => {
    render(<ProofFindings parts={PARTS} />);
    expect(tile(/^Against Simple Rules/)).toHaveAccessibleName("Against Simple Rules +0.2 Points Ahead of the Best Simple Rule");
    expect(tile(/^Against Simple Rules/)).toHaveAttribute("aria-pressed", "true");
    expect(tile(/^Over Time/)).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("region", { name: "Rules panel" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Time panel" })).not.toBeInTheDocument();
  });

  it("swaps the panel in place and names it in the address without a new history entry", async () => {
    render(<ProofFindings parts={PARTS} />);
    const entries = window.history.length;
    await userEvent.click(tile(/^Over Time/));
    expect(tile(/^Over Time/)).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("region", { name: "Time panel" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Rules panel" })).not.toBeInTheDocument();
    expect(window.location.search).toBe("?view=time");
    expect(window.history.length).toBe(entries);
    await userEvent.click(tile(/^Against Simple Rules/));
    expect(window.location.search).toBe("");
  });

  it("opens the part a link names", () => {
    window.history.replaceState(null, "", "?view=games");
    render(<ProofFindings parts={PARTS} />);
    expect(tile(/^Real Games/)).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("region", { name: "Games panel" })).toBeInTheDocument();
  });

  it("shows a part without a finding by its name alone", () => {
    render(<ProofFindings parts={PARTS} />);
    expect(tile(/^Real Games/)).toHaveAccessibleName("Real Games");
  });

  it("draws nothing without parts", () => {
    const { container } = render(<ProofFindings parts={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
