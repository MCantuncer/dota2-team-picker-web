import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { SettingMenu } from "./setting-menu";

const SIDES = ["Radiant", "Dire"];

function Menu({ onChange = vi.fn(), note }: { onChange?: (side: string) => void; note?: string }) {
  const [side, setSide] = useState("Dire");
  return (
    <>
      <SettingMenu label="Side" valueName={side} face={side} note={note}>
        {(close) => (
          <div role="group" aria-label="Side">
            {SIDES.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={s === side}
                onClick={() => {
                  setSide(s);
                  onChange(s);
                  close();
                }}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </SettingMenu>
      <button type="button">Elsewhere</button>
    </>
  );
}

const menuButton = () => screen.getByRole("button", { name: /^Side: / });

describe("SettingMenu", () => {
  it("is a button named by the setting and its value, with the values hidden until it is opened", () => {
    render(<Menu />);
    expect(menuButton()).toHaveAccessibleName("Side: Dire");
    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("group", { name: "Side" })).toBeNull();
  });

  it("opens on the chosen value, and a choice closes it and hands focus back to the button", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Menu onChange={onChange} />);
    await user.click(menuButton());
    expect(menuButton()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "Dire" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Radiant" }));
    expect(onChange).toHaveBeenCalledWith("Radiant");
    expect(screen.queryByRole("group", { name: "Side" })).toBeNull();
    expect(menuButton()).toHaveAccessibleName("Side: Radiant");
    expect(menuButton()).toHaveFocus();
  });

  it("works from the keyboard: Enter opens, Tab reaches the values, Esc closes and keeps focus on the button", async () => {
    const user = userEvent.setup();
    render(<Menu />);
    menuButton().focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: "Dire" })).toHaveFocus();
    await user.keyboard("{Shift>}{Tab}{/Shift}");
    expect(screen.getByRole("button", { name: "Radiant" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("group", { name: "Side" })).toBeNull();
    expect(menuButton()).toHaveFocus();
  });

  it("closes on a click outside and on a Tab out of it", async () => {
    const user = userEvent.setup();
    render(<Menu />);
    await user.click(menuButton());
    await user.click(document.body);
    expect(menuButton()).toHaveAttribute("aria-expanded", "false");

    await user.click(menuButton());
    await user.tab();
    expect(screen.getByRole("button", { name: "Elsewhere" })).toHaveFocus();
    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
  });

  it("writes a note under the values, such as why they are locked", async () => {
    const user = userEvent.setup();
    render(<Menu note="Ana sets the side" />);
    await user.click(menuButton());
    expect(screen.getByText("Ana sets the side")).toBeVisible();
  });
});
