import { describe, expect, it } from "vitest";
import { isLineFilled, NIGHT_START, nightStages, STAGE_ID, stageInView, type Stage } from "./night-stages";

const byKey = (stages: Stage[]) => Object.fromEntries(stages.map((s) => [s.key, s]));

describe("nightStages", () => {
  it("shows the four stages in the order of the night, numbered from 1", () => {
    const stages = nightStages(NIGHT_START);
    expect(stages.map((s) => s.label)).toEqual(["Draft", "Horn", "Game", "Review"]);
    expect(stages.map((s) => s.step)).toEqual([1, 2, 3, 4]);
  });

  it("opens only Draft on an empty board", () => {
    const { draft, horn, game, review } = byKey(nightStages(NIGHT_START));
    expect(draft).toMatchObject({ caption: "0 of 10 In", done: false, href: `#${STAGE_ID.draft}` });
    expect([horn.href, game.href, review.href]).toEqual([null, null, null]);
  });

  it("counts the heroes that are in, on both teams together", () => {
    expect(byKey(nightStages({ ...NIGHT_START, picked: 4 })).draft).toMatchObject({ caption: "4 of 10 In", done: false });
  });

  it("opens Horn and Game with the game guide, and puts Draft behind", () => {
    const { draft, horn, game, review } = byKey(nightStages({ picked: 10, guide: true, report: null }));
    expect(draft).toMatchObject({ caption: "10 of 10 In", done: true });
    expect(horn).toMatchObject({ done: false, href: `#${STAGE_ID.horn}` });
    expect(game).toMatchObject({ done: false, href: `#${STAGE_ID.game}` });
    expect(review).toMatchObject({ caption: "After the Game", href: null });
  });

  it("keeps Horn and Game closed while ten heroes are in but there is no guide yet", () => {
    const { draft, horn, game } = byKey(nightStages({ picked: 10, guide: false, report: null }));
    expect(draft.done).toBe(true);
    expect([horn.href, game.href]).toEqual([null, null]);
  });

  it("opens Review on the report once the result is saved, with the result as its status", () => {
    const won = byKey(nightStages({ picked: 10, guide: true, report: { href: "/reports/abc", won: true } }));
    expect(won.review).toMatchObject({ caption: "Won, Report Ready", href: "/reports/abc", done: false });
    expect([won.horn.done, won.game.done]).toEqual([true, true]);
    const lost = byKey(nightStages({ picked: 10, guide: true, report: { href: "/reports/abc", won: false } }));
    expect(lost.review.caption).toBe("Lost, Report Ready");
  });
});

describe("isLineFilled", () => {
  it("fills a line once its stage is behind and the next one is open", () => {
    const picking = nightStages({ ...NIGHT_START, picked: 4 });
    expect(picking.slice(0, 3).map((s, i) => isLineFilled(s, picking[i + 1]))).toEqual([false, false, false]);
    const allIn = nightStages({ picked: 10, guide: true, report: null });
    expect(allIn.slice(0, 3).map((s, i) => isLineFilled(s, allIn[i + 1]))).toEqual([true, false, false]);
    const over = nightStages({ picked: 10, guide: true, report: { href: "/reports/abc", won: true } });
    expect(over.slice(0, 3).map((s, i) => isLineFilled(s, over[i + 1]))).toEqual([true, true, true]);
  });

  it("leaves the line empty when ten heroes are in but the guide is not there", () => {
    const stages = nightStages({ picked: 10, guide: false, report: null });
    expect(isLineFilled(stages[0], stages[1])).toBe(false);
  });
});

describe("stageInView", () => {
  const tops = (at: Partial<Record<keyof typeof STAGE_ID, number>>) => (id: string) => {
    const key = (Object.keys(STAGE_ID) as (keyof typeof STAGE_ID)[]).find((k) => STAGE_ID[k] === id);
    return (key && at[key]) ?? null;
  };

  it("is Draft while the game guide is not on the page or still below the line", () => {
    expect(stageInView(tops({}), 160)).toBe("draft");
    expect(stageInView(tops({ horn: 900, game: 2300 }), 160)).toBe("draft");
  });

  it("is Horn once the guide's top has passed the line, and Game once its answers have", () => {
    expect(stageInView(tops({ horn: 128, game: 1500 }), 160)).toBe("horn");
    expect(stageInView(tops({ horn: -1200, game: 144 }), 160)).toBe("game");
    expect(stageInView(tops({ horn: -4000, game: -2600 }), 160)).toBe("game");
  });
});
