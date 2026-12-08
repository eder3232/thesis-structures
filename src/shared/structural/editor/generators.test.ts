import { describe, expect, it } from "vitest";

import { portalFrame, truss } from "./generators";

const restraintCount = (m: ReturnType<typeof truss>, frame = false) =>
  m.nodes.reduce((a, n) => a + +n.restraints.x + +n.restraints.y + (frame ? +n.restraints.z : 0), 0);

const valid = (m: ReturnType<typeof truss>) => {
  const ids = new Set(m.nodes.map((n) => n.id));
  const pairs = new Set<string>();
  for (const e of m.members) {
    expect(ids.has(e.from) && ids.has(e.to)).toBe(true);
    expect(e.from).not.toBe(e.to);
    const key = [e.from, e.to].sort().join("|");
    expect(pairs.has(key)).toBe(false);
    pairs.add(key);
  }
  const names = m.nodes.map((n) => n.name);
  expect(new Set(names).size).toBe(names.length);
};

describe("generadores", () => {
  it("pórtico de 3 vanos × 2 pisos", () => {
    const m = portalFrame({ bays: 3, stories: 2, bayWidth: 5, storyHeight: 3, base: "fixed" });
    valid(m);
    expect(m.nodes).toHaveLength(12);
    expect(m.members).toHaveLength(4 * 2 + 3 * 2);
    expect(m.nodes.filter((n) => n.restraints.z)).toHaveLength(4);
  });

  it.each(["pratt", "howe", "warren"] as const)("armadura %s isostática: m + r = 2j", (type) => {
    const m = truss({ type, panels: 6, panelWidth: 2, height: 2.5 });
    valid(m);
    expect(m.members.length + restraintCount(m)).toBe(2 * m.nodes.length);
  });

  it("Pratt y Howe tienen las diagonales en sentidos opuestos", () => {
    const opts = { panels: 4, panelWidth: 2, height: 2 };
    const slope = (type: "pratt" | "howe") => {
      const m = truss({ type, ...opts });
      const pos = new Map(m.nodes.map((n) => [n.id, n]));
      // segunda diagonal interior (mitad izquierda): de x=2 a x=4
      const d = m.members.find((e) => {
        const a = pos.get(e.from)!;
        const b = pos.get(e.to)!;
        return Math.min(a.x, b.x) === 2 && Math.max(a.x, b.x) === 4 && a.y !== b.y;
      })!;
      const a = pos.get(d.from)!;
      const b = pos.get(d.to)!;
      return Math.sign((b.y - a.y) / (b.x - a.x));
    };
    expect(slope("pratt")).toBe(-1);
    expect(slope("howe")).toBe(1);
  });
});
