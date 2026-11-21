import { describe, expect, it } from "vitest";
import type { LanePlan } from "./engine/game-plan";
import { draftVerdictTitle, favoredWords, laneLine, rangeText } from "./draft-verdict";

describe("rangeText", () => {
  it("shows the range in whole percents, or one number when both ends round the same", () => {
    expect(rangeText({ won: 0.553, low: 0.541, high: 0.566, games: 1 })).toBe("54% to 57%");
    expect(rangeText({ won: 0.553, low: 0.551, high: 0.554, games: 1 })).toBe("About 55%");
  });
});

describe("draftVerdictTitle", () => {
  it("names the side and the points while there is no checked win chance", () => {
    expect(draftVerdictTitle(-8.04, null, null)).toBe("Enemy Favored by 8.0 Points");
    expect(draftVerdictTitle(3.26, null, null)).toBe("Your Team Favored by 3.3 Points");
  });

  it("calls a draft within half a point even", () => {
    expect(draftVerdictTitle(0.4, null, null)).toBe("Even Draft");
    expect(draftVerdictTitle(2, 0.501, null)).toBe("Even Draft");
  });

  it("gives the favored side's win chance once the model is checked", () => {
    expect(draftVerdictTitle(2, 0.531, null)).toBe("Your Team Favored at 53.1%");
    expect(draftVerdictTitle(-2, 0.462, null)).toBe("Enemy Favored at 53.8%");
  });

  it("leads with what drafts like this won once that is known", () => {
    expect(draftVerdictTitle(-2, null, { won: 0.47, low: 0.46, high: 0.49, games: 900 })).toBe("Enemy Favored: Drafts Like Yours Won 46% to 49%");
    expect(draftVerdictTitle(2, 0.52, { won: 0.553, low: 0.551, high: 0.554, games: 900 })).toBe("Your Team Favored: Drafts Like Yours Won About 55%");
  });
});

describe("favoredWords", () => {
  it("goes by the range first, then the chance, then the edge", () => {
    expect(favoredWords(3, null)).toBe("Your Team Favored");
    expect(favoredWords(3, 0.48)).toBe("Enemy Favored");
    expect(favoredWords(-3, 0.48, { won: 0.5, low: 0.49, high: 0.51, games: 10 })).toBe("Even Draft");
  });
});

describe("laneLine", () => {
  const names: Record<number, string> = { 1: "Invoker", 2: "Shadow Fiend", 3: "Lion", 4: "Mars" };
  const name = (id: number) => names[id] ?? String(id);
  const lane = (over: Partial<LanePlan>): LanePlan => ({ name: "mid", ours: [1], theirs: [2], edge: -1, verdict: "hard", text: "", ...over });

  it("tells the player's own lane with the real lane results against the likeliest enemy", () => {
    const pairs = [
      { hero: 1, enemy: 3, games: 100, won: 60, drawn: 20, lost: 20, weight: 0.2 },
      { hero: 1, enemy: 2, games: 7125, won: 2209, drawn: 1995, lost: 2921, weight: 0.8 },
    ];
    expect(laneLine([lane({ theirs: [2, 3], pairs })], 1, name)).toBe("Your lane is the hard part: Invoker won 31% of 7,125 lanes against Shadow Fiend.");
  });

  it("opens with the lane's verdict", () => {
    const pairs = [{ hero: 1, enemy: 2, games: 200, won: 100, drawn: 50, lost: 50, weight: 1 }];
    expect(laneLine([lane({ verdict: "win", pairs })], 1, name)).toBe("Your lane starts ahead: Invoker won 50% of 200 lanes against Shadow Fiend.");
    expect(laneLine([lane({ verdict: "even", pairs })], 1, name)).toBe("Your lane is even: Invoker won 50% of 200 lanes against Shadow Fiend.");
  });

  it("names the enemy laners when there are no lane results for the pair", () => {
    expect(laneLine([lane({ theirs: [2, 3] })], 1, name)).toBe("Your lane is the hard part, against Shadow Fiend and Lion.");
    expect(laneLine([lane({ theirs: [] })], 1, name)).toBe("Your lane is the hard part.");
  });

  it("says nothing when the hero has no lane in the plan", () => {
    expect(laneLine([lane({})], 4, name)).toBeNull();
    expect(laneLine([lane({})], null, name)).toBeNull();
  });
});
