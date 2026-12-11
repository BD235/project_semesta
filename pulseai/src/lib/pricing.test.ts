import { describe, expect, it } from "vitest";
import {
  CPU_MS_SAVED_PER_QUERY,
  QUERY_MAX,
  QUERY_MIN,
  clamp,
  estimateCpuSavings,
  formatCpuHours,
  formatQueryVolume,
  formatUsd,
  queriesToSliderPercent,
  recommendedTier,
  sliderToQueries,
} from "./pricing";

describe("pricing calculator", () => {
  it("maps the slider endpoints onto the query range", () => {
    expect(sliderToQueries(0)).toBe(QUERY_MIN);
    expect(sliderToQueries(100)).toBe(QUERY_MAX);
  });

  it("clamps values outside the range", () => {
    expect(sliderToQueries(-20)).toBe(QUERY_MIN);
    expect(sliderToQueries(140)).toBe(QUERY_MAX);
    expect(clamp(12, 0, 10)).toBe(10);
  });

  it("uses a monotonic logarithmic scale", () => {
    const samples = [0, 20, 40, 60, 80, 100].map(sliderToQueries);
    for (let index = 1; index < samples.length; index += 1) {
      const previous = samples[index - 1];
      const current = samples[index];
      expect(previous).toBeDefined();
      expect(current).toBeDefined();
      if (previous !== undefined && current !== undefined) {
        expect(current).toBeGreaterThan(previous);
      }
    }
  });

  it("maps query volumes back onto the slider percentages", () => {
    expect(queriesToSliderPercent(QUERY_MIN)).toBeCloseTo(0, 6);
    expect(queriesToSliderPercent(QUERY_MAX)).toBeCloseTo(100, 6);
    expect(queriesToSliderPercent(QUERY_MIN / 2)).toBeCloseTo(0, 6);
    expect(queriesToSliderPercent(QUERY_MAX * 2)).toBeCloseTo(100, 6);
  });

  it("estimates CPU savings from query volume", () => {
    const queries = 1_000_000_000;
    const estimate = estimateCpuSavings(queries, "startup");
    const expectedHours = (queries * CPU_MS_SAVED_PER_QUERY) / 3_600_000;
    expect(estimate.cpuHours).toBeCloseTo(expectedHours, 6);
    expect(estimate.monthlyUsd).toBeCloseTo(expectedHours * 0.17, 6);
    expect(estimate.netUsd).toBeCloseTo(estimate.monthlyUsd - 49, 6);
  });

  it("returns a null net value for custom pricing", () => {
    const estimate = estimateCpuSavings(1_000_000_000, "enterprise");
    expect(estimate.netUsd).toBeNull();
  });

  it("recommends a tier at the inclusion boundaries", () => {
    expect(recommendedTier(50_000_000)).toBe("developer");
    expect(recommendedTier(50_000_001)).toBe("startup");
    expect(recommendedTier(2_000_000_000)).toBe("startup");
    expect(recommendedTier(2_000_000_001)).toBe("enterprise");
  });

  it("formats values for the readout", () => {
    expect(formatQueryVolume(5_000_000_000)).toBe("5B");
    expect(formatUsd(68.42)).toBe("$68");
    expect(formatCpuHours(402.5)).toBe("403");
  });
});
