import { describe, expect, it } from "vitest";
import {
  appendContentionPoint,
  buildContentionArea,
  buildContentionPath,
  contentionAt,
  createContentionSeries,
} from "./metrics";

describe("lock contention model", () => {
  it("is deterministic for a given tick", () => {
    expect(contentionAt(17)).toEqual(contentionAt(17));
    expect(createContentionSeries(10)).toEqual(createContentionSeries(10));
  });

  it("keeps simulated values inside the chart bounds", () => {
    const series = createContentionSeries(200);
    for (const point of series) {
      expect(point.waitMs).toBeGreaterThanOrEqual(0);
      expect(point.waitMs).toBeLessThanOrEqual(40);
      expect(point.blockedSessions).toBeGreaterThanOrEqual(0);
    }
  });

  it("appends the next tick and trims the window", () => {
    const series = createContentionSeries(4);
    const next = appendContentionPoint(series, 4);
    expect(next).toHaveLength(4);
    expect(next[3]?.tick).toBe(4);
  });

  it("builds closed SVG paths", () => {
    const series = createContentionSeries(12);
    const line = buildContentionPath(series);
    const area = buildContentionArea(series);
    expect(line.startsWith("M")).toBe(true);
    expect(line.includes("L")).toBe(true);
    expect(area.endsWith("Z")).toBe(true);
  });

  it("returns an empty path for an empty series", () => {
    expect(buildContentionPath([])).toBe("");
    expect(buildContentionArea([])).toBe("");
  });
});
