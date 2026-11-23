import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Fold, FoldsProvider } from "./fold";

const fold = (title = "Neutral Items") => (
  <Fold name="neutral" title={title} fact="Tier 1 at 14 min" note="Most chosen first">
    <p>Every tier</p>
  </Fold>
);

describe("Fold", () => {
  it("is closed to its heading and main fact, and opens in place", () => {
    render(fold());
    const line = screen.getByRole("button", { name: "Neutral Items Tier 1 at 14 min" });
    expect(screen.getByRole("heading", { level: 3 })).toContainElement(line);
    expect(line).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Every tier")).not.toBeInTheDocument();
    fireEvent.click(line);
    expect(line).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById(line.getAttribute("aria-controls")!)).toHaveTextContent("Every tier");
    // Open, the fact gives way to what the panel is.
    expect(line).toHaveTextContent("Neutral Items Most chosen first");
    fireEvent.click(line);
    expect(screen.queryByText("Every tier")).not.toBeInTheDocument();
  });

  it("names its part of the page by the title alone", () => {
    render(fold());
    expect(screen.getByRole("region", { name: "Neutral Items" })).toBeInTheDocument();
  });

  it("stays open inside a FoldsProvider when its part of the page goes and comes back", () => {
    const page = (shown: boolean) => <FoldsProvider>{shown && fold()}</FoldsProvider>;
    const { rerender } = render(page(true));
    fireEvent.click(screen.getByRole("button", { name: /^Neutral Items/ }));
    rerender(page(false));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    rerender(page(true));
    expect(screen.getByRole("button", { name: /^Neutral Items/ })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Every tier")).toBeInTheDocument();
  });
});
