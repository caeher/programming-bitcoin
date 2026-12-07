import { describe, expect, it } from "vitest";
import { hash256, meetsTarget } from "../miner";
import { createShape, SHAPES } from "../particleShapes";

describe("miner", () => {
  it("computes double SHA-256", async () => {
    expect(await hash256("hello")).toBe(
      "9595c9df90075148eb06860365df33584b75bff782a510c6cd4883a419833d50",
    );
  });

  it("only accepts hashes that meet the target", () => {
    expect(meetsTarget("000abc")).toBe(true);
    expect(meetsTarget("00abc0")).toBe(false);
  });
});

describe("particle shapes", () => {
  it.each(SHAPES)("%s yields finite points near the unit space", (name) => {
    const points = createShape(name, 500);
    expect(points).toHaveLength(2000);
    expect(points.every((v) => Number.isFinite(v) && Math.abs(v) < 1.5)).toBe(true);
  });
});
