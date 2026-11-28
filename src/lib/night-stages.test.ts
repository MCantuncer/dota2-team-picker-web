import { describe, expect, it } from "vitest";
import { isLineFilled, NIGHT_START, nightStages, STAGE_ID, stepFromHash, type Stage } from "./night-stages";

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

describe("stepFromHash", () => {
  it("reads Horn and Game from the address, and takes anything else as Draft", () => {
    expect(stepFromHash(`#${STAGE_ID.horn}`)).toBe("horn");
    expect(stepFromHash(`#${STAGE_ID.game}`)).toBe("game");
    expect(["", "#", `#${STAGE_ID.draft}`, "#picks-title"].map(stepFromHash)).toEqual(["draft", "draft", "draft", "draft"]);
  });
});
