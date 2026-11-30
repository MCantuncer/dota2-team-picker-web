import { afterEach, describe, expect, it, vi } from "vitest";
import { dockedRoom } from "./docked-room";

const room = () => document.documentElement.style.getPropertyValue("--docked");

afterEach(() => vi.unstubAllGlobals());

describe("dockedRoom", () => {
  it("keeps the card's height, its gap to the dock and some air as room while the card is up", () => {
    const card = document.createElement("section");
    card.getBoundingClientRect = () => ({ height: 296.4 }) as DOMRect;
    const done = dockedRoom(card);
    expect(room()).toBe("325px");
    done?.();
    expect(room()).toBe("");
  });

  it("follows the card as its height changes", () => {
    let changed = () => {};
    const disconnect = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(onChange: () => void) {
          changed = onChange;
        }
        observe() {}
        disconnect = disconnect;
      },
    );
    const card = document.createElement("section");
    let height = 300;
    card.getBoundingClientRect = () => ({ height }) as DOMRect;
    const done = dockedRoom(card);
    height = 180;
    changed();
    expect(room()).toBe("208px");
    done?.();
    expect(disconnect).toHaveBeenCalled();
  });

  it("does nothing without a card", () => {
    expect(dockedRoom(null)).toBeUndefined();
    expect(room()).toBe("");
  });
});
