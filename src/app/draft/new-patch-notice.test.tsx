import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { NewPatchNotice, PATCH_NOTICE_ID, PatchChip } from "./new-patch-notice";

describe("NewPatchNotice", () => {
  it("names the patch and its day, the patch games, and the share of pick data from it", () => {
    render(
      <NewPatchNotice
        notice={{ name: "7.42", day: 3, patchGames: 884555, share: 0.643 }}
      />,
    );
    expect(
      screen.getByRole("region", { name: "New Patch 7.42" }),
    ).toBeInTheDocument();
    expect(screen.getByText("New Patch, Day 3")).toBeInTheDocument();
    expect(screen.getByText("884,555")).toBeInTheDocument();
    expect(
      screen.getByRole("meter", { name: "Pick data from 7.42" }),
    ).toHaveAttribute("aria-valuenow", "64");
  });

  it("leads with the letter patch and its day, and says its games weigh more", () => {
    const { container } = render(
      <NewPatchNotice
        notice={{
          name: "7.42",
          day: 9,
          patchGames: 997075,
          share: 0.67,
          release: { name: "7.42a", day: 3 },
        }}
      />,
    );
    expect(
      screen.getByRole("region", { name: "New Patch 7.42a" }),
    ).toBeInTheDocument();
    expect(screen.getByText("New Patch, Day 3")).toBeInTheDocument();
    expect(container.textContent).toContain(
      "ranked games from 7.42, weighing 7.42a games more.",
    );
    expect(
      screen.getByRole("meter", { name: "Pick data from 7.42" }),
    ).toHaveAttribute("aria-valuenow", "67");
  });
});

describe("PatchChip", () => {
  const notice = { name: "7.42", day: 9, patchGames: 997075, share: 0.67, release: { name: "7.42a", day: 3 } };

  it("says the newest patch and its day, and opens the notice it names", () => {
    const onToggle = vi.fn();
    const { rerender } = render(<PatchChip notice={notice} isOpen={false} onToggle={onToggle} />);
    const chip = screen.getByRole("button", { name: "New Patch 7.42a Day 3" });
    expect(chip).toHaveAttribute("aria-expanded", "false");
    expect(chip).toHaveAttribute("aria-controls", PATCH_NOTICE_ID);
    fireEvent.click(chip);
    expect(onToggle).toHaveBeenCalledTimes(1);
    rerender(
      <>
        <PatchChip notice={notice} isOpen onToggle={onToggle} />
        <NewPatchNotice notice={notice} />
      </>,
    );
    expect(chip).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("region", { name: "New Patch 7.42a" })).toHaveAttribute("id", PATCH_NOTICE_ID);
  });
});
