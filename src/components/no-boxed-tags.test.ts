import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * A flag is a mark and a word set as text (`Flag`, Marked Word, Can 2026-11-29: "better flags with no pill design",
 * on every page). These tests fail the build when a boxed or tinted tag comes back in its place.
 */
const SRC = join(__dirname, "..");

function sources(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) sources(path, out);
    else if (/\.tsx$/.test(entry.name) && !/\.test\.tsx$/.test(entry.name)) out.push(path);
  }
  return out;
}

/** Every class list on a tag that only holds text (never a button, link or field), with where it is. */
function textTagClasses(): { where: string; classes: string }[] {
  const found: { where: string; classes: string }[] = [];
  for (const path of sources(SRC)) {
    const text = readFileSync(path, "utf8");
    for (const m of text.matchAll(/<(span|b|i|em|strong|small|p|mark|sup|sub)\b[^<>]*?className=(?:"([^"]*)"|\{`([^`]*)`\})/g)) {
      const line = text.slice(0, m.index).split("\n").length;
      found.push({ where: `${relative(SRC, path)}:${line}`, classes: m[2] ?? m[3] ?? "" });
    }
  }
  return found;
}

const has = (classes: string, token: RegExp) => classes.split(/[\s"'`{}$?:]+/).some((c) => token.test(c));

/**
 * Small boxes that are not flags, each with why. A new entry needs a reason as good as these: the box holds a face
 * or is a control's own face, never a word about a hero or a line.
 */
const NOT_A_FLAG = new Map<string, string>([
  ["app/my-heroes/hero-card.tsx", "Replace is the face of the button that swaps a hero"],
  ["components/stacks/member-list.tsx", "a hero's icon and name as one token in a member's hero list"],
  ["app/draft/draft-rails.tsx", "a banned hero's name where its face is missing: it stands in for the face"],
]);

describe("no boxed tags", () => {
  it("keeps the old chip class out of the stylesheet", () => {
    const css = readFileSync(join(SRC, "app/globals.css"), "utf8");
    // A yes or no, so a failure does not print the whole stylesheet.
    expect(/\.chip\b/.test(css)).toBe(false);
  });

  it("uses the chip class nowhere", () => {
    const users = sources(SRC).filter((path) =>
      [...readFileSync(path, "utf8").matchAll(/className=(?:"([^"]*)"|\{`([^`]*)`\})/g)].some((m) => has(m[1] ?? m[2] ?? "", /^chip(-accent)?$/)),
    );
    expect(users.map((path) => relative(SRC, path))).toEqual([]);
  });

  it("puts no tinted or outlined box behind a short word", () => {
    const tags = textTagClasses().filter((t) => {
      if ([...NOT_A_FLAG.keys()].some((file) => t.where.startsWith(file))) return false;
      const small = has(t.classes, /^(text-xs|text-sm|micro)$/);
      // A tag hugs its word: up to 10px at each side. More room than that is a note or a panel.
      const padded = has(t.classes, /^p[xlr]-(0\.5|1|1\.5|2|2\.5)$/);
      const rounded = has(t.classes, /^rounded(-|$)/) && !has(t.classes, /^rounded-full$/);
      const tinted = has(t.classes, /^bg-(accent|radiant|dire|warn)(-tint|\/\d+)$/) || has(t.classes, /^bg-(raised|hover)$/);
      const outlined = has(t.classes, /^(ring-1|ring-inset|border|border-dashed)$/);
      return small && padded && rounded && (tinted || outlined);
    });
    expect(tags.map((t) => `${t.where}: ${t.classes}`)).toEqual([]);
  });
});
