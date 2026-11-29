import { afterEach, describe, expect, it } from "vitest";
import { closeMetaHero, openMetaHero, screenFromSearch, searchForScreen, showMetaView } from "./meta-view";

afterEach(() => {
  window.history.replaceState(null, "", window.location.pathname);
});

describe("screenFromSearch", () => {
  it("opens Leaders with no hero unless the address names another", () => {
    expect(screenFromSearch("")).toEqual({ view: "leaders", hero: null });
    expect(screenFromSearch("?view=map&hero=82")).toEqual({ view: "map", hero: 82 });
  });

  it("ignores a view or a hero it does not know", () => {
    expect(screenFromSearch("?view=secrets&hero=abc")).toEqual({ view: "leaders", hero: null });
    expect(screenFromSearch("?hero=-3")).toEqual({ view: "leaders", hero: null });
    expect(screenFromSearch("?hero=1.5")).toEqual({ view: "leaders", hero: null });
  });
});

describe("searchForScreen", () => {
  it("names the view and the hero, and leaves Leaders unnamed", () => {
    expect(searchForScreen("", { view: "heroes", hero: null })).toBe("?view=heroes");
    expect(searchForScreen("?view=heroes", { view: "heroes", hero: 5 })).toBe("?view=heroes&hero=5");
    expect(searchForScreen("?view=heroes&hero=5", { view: "leaders", hero: null })).toBe("");
  });

  it("keeps what else the address carries", () => {
    expect(searchForScreen("?ref=mail", { view: "map", hero: null })).toBe("?ref=mail&view=map");
    // A card's chosen tile belongs to that card.
    expect(searchForScreen("?view=heroes&hero=5&part=build", { view: "heroes", hero: 8 })).toBe("?view=heroes&hero=8");
    expect(searchForScreen("?view=heroes&hero=5&part=build", { view: "heroes", hero: null })).toBe("?view=heroes");
  });
});

describe("the address", () => {
  it("changes a view in place and gives a hero card an entry of its own", async () => {
    const before = window.history.length;
    showMetaView("map");
    showMetaView("heroes");
    expect(window.location.search).toBe("?view=heroes");
    expect(window.history.length).toBe(before);

    openMetaHero(5);
    expect(window.location.search).toBe("?view=heroes&hero=5");
    expect(window.history.length).toBe(before + 1);
    // Another hero from inside the card takes the same entry.
    openMetaHero(7);
    expect(window.location.search).toBe("?view=heroes&hero=7");
    expect(window.history.length).toBe(before + 1);

    const back = new Promise((resolve) => window.addEventListener("popstate", resolve, { once: true }));
    closeMetaHero();
    await back;
    expect(window.location.search).toBe("?view=heroes");
  });

  it("closes a card opened by a link in place, since there is no entry to go back to", () => {
    window.history.replaceState(null, "", "?view=map&hero=5");
    const before = window.history.length;
    closeMetaHero();
    expect(window.location.search).toBe("?view=map");
    expect(window.history.length).toBe(before);
  });
});
