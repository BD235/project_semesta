export interface NavLink {
  readonly label: string;
  readonly href: string;
  readonly sectionId: string;
}

export const NAV_LINKS: ReadonlyArray<NavLink> = [
  { label: "Docs", href: "#docs", sectionId: "docs" },
  { label: "Engine", href: "#engine", sectionId: "engine" },
  { label: "Benchmarks", href: "#benchmarks", sectionId: "benchmarks" },
  { label: "Pricing", href: "#pricing", sectionId: "pricing" },
];

export const GITHUB_URL = "https://github.com/pulseai/pulseai";
export const LICENSE_URL = "https://www.apache.org/licenses/LICENSE-2.0";
export const CONTACT_EMAIL = "engineering@pulseai.dev";

export interface BenchmarkRow {
  readonly workload: string;
  readonly baselineMs: number;
  readonly optimizedMs: number;
  readonly reduction: number;
  readonly queries: string;
}

export const BENCHMARKS: ReadonlyArray<BenchmarkRow> = [
  {
    workload: "Range scans / 7-day retention",
    baselineMs: 412.8,
    optimizedMs: 66.0,
    reduction: 84.0,
    queries: "2.1B replayed",
  },
  {
    workload: "Join fan-out / error triage",
    baselineMs: 1_840,
    optimizedMs: 311,
    reduction: 83.1,
    queries: "1.4B replayed",
  },
  {
    workload: "Hourly rollups / 90-day window",
    baselineMs: 892,
    optimizedMs: 143,
    reduction: 84.0,
    queries: "860M replayed",
  },
];
