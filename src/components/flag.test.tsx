import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Flag, type FlagKind } from "./flag";

describe("Flag", () => {
  it("is a mark and the word in the flag's color, with no box behind it", () => {
    render(<Flag kind="up">Rising</Flag>);
    const flag = screen.getByText("Rising");
    expect(flag).toHaveClass("text-radiant");
    expect(flag.className).not.toMatch(/\b(bg-|ring-|border|rounded|shadow|px-|py-)/);
    // The mark is decoration: the word says it all to a screen reader.
    expect(flag.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("gives each kind its own mark, so the kind reads without color", () => {
    const kinds: FlagKind[] = ["best", "up", "down", "steady", "note"];
    const { container } = render(
      <>
        {kinds.map((k) => (
          <Flag key={k} kind={k}>
            {k}
          </Flag>
        ))}
      </>,
    );
    const shapes = [...container.querySelectorAll("svg")].map((s) => s.innerHTML);
    expect(new Set(shapes).size).toBe(kinds.length);
  });

  it("shows a flag's own symbol in place of the kind's mark", () => {
    render(
      <Flag kind="note" tone="warn" icon={<i data-testid="sign" />} title="The worst matchup in this draft">
        Risk
      </Flag>,
    );
    const flag = screen.getByText("Risk");
    expect(flag).toHaveClass("text-warn");
    expect(flag).toHaveAttribute("title", "The worst matchup in this draft");
    expect(screen.getByTestId("sign")).toBeInTheDocument();
    expect(flag.querySelector("svg")).not.toBeInTheDocument();
  });

  it("colors by kind, and takes another color where the kind's own does not fit", () => {
    render(
      <>
        <Flag kind="best">Top Carry</Flag>
        <Flag kind="best" tone="good">
          Highest Win Rate
        </Flag>
        <Flag kind="down">Falling but Strong</Flag>
        <Flag kind="steady">Steady</Flag>
      </>,
    );
    expect(screen.getByText("Top Carry")).toHaveClass("text-accent");
    expect(screen.getByText("Highest Win Rate")).toHaveClass("text-radiant");
    expect(screen.getByText("Falling but Strong")).toHaveClass("text-dire");
    // A steady flag keeps its word in the text color; only its mark is grey.
    expect(screen.getByText("Steady")).toHaveClass("text-fg");
    expect(screen.getByText("Steady").querySelector("svg")).toHaveClass("text-muted");
  });
});
