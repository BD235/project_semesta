export type TierId = "developer" | "startup" | "enterprise";

export interface PricingTier {
  readonly id: TierId;
  readonly name: string;
  readonly priceLabel: string;
  readonly priceMonthly: number | null;
  readonly includedQueries: number | null;
  readonly tagline: string;
  readonly features: ReadonlyArray<string>;
  readonly cta: string;
  readonly badge: string | null;
}

export const QUERY_MIN = 10_000_000;
export const QUERY_MAX = 5_000_000_000;
export const DEFAULT_SLIDER = 72;
export const CPU_MS_SAVED_PER_QUERY = 1.6;
export const VCPU_HOUR_COST_USD = 0.17;

const developerTier: PricingTier = {
  id: "developer",
  name: "Developer",
  priceLabel: "Free",
  priceMonthly: 0,
  includedQueries: 50_000_000,
  tagline: "Single target. Full engine. No card.",
  features: [
    "Deterministic index proposals",
    "7-day plan retention",
    "Local CLI + CI mode",
    "Community support",
  ],
  cta: "Start free",
  badge: null,
};

const startupTier: PricingTier = {
  id: "startup",
  name: "Startup",
  priceLabel: "$49",
  priceMonthly: 49,
  includedQueries: 2_000_000_000,
  tagline: "For teams shipping schema changes daily.",
  features: [
    "Everything in Developer",
    "2B analyzed queries / month",
    "Deterministic CI gate",
    "Slack support, 1 business day",
    "Up to 8 PostgreSQL targets",
  ],
  cta: "Start 14-day trial",
  badge: "MOST DEPLOYED",
};

const enterpriseTier: PricingTier = {
  id: "enterprise",
  name: "Enterprise",
  priceLabel: "Custom",
  priceMonthly: null,
  includedQueries: null,
  tagline: "Your VPC, your keys, your audit trail.",
  features: [
    "Unlimited targets + VPC deploy",
    "SSO / SAML + audit export",
    "Dedicated query architect",
    "99.99% uptime SLA",
    "Managed or self-hosted",
  ],
  cta: "Talk to engineering",
  badge: null,
};

export const PRICING_TIERS: ReadonlyArray<PricingTier> = [
  developerTier,
  startupTier,
  enterpriseTier,
];

export const TIER_BY_ID: Readonly<Record<TierId, PricingTier>> = {
  developer: developerTier,
  startup: startupTier,
  enterprise: enterpriseTier,
};

export interface SavingsEstimate {
  readonly queriesPerMonth: number;
  readonly cpuHours: number;
  readonly monthlyUsd: number;
  readonly netUsd: number | null;
}

const COMPACT_NUMBER = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const USD = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const HOURS = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function sliderToQueries(sliderValue: number): number {
  const ratio = clamp(sliderValue, 0, 100) / 100;
  const minExponent = Math.log10(QUERY_MIN);
  const maxExponent = Math.log10(QUERY_MAX);
  return Math.round(10 ** (minExponent + (maxExponent - minExponent) * ratio));
}

export function queriesToSliderPercent(queries: number): number {
  const minExponent = Math.log10(QUERY_MIN);
  const maxExponent = Math.log10(QUERY_MAX);
  const normalized = clamp(queries, QUERY_MIN, QUERY_MAX);
  return ((Math.log10(normalized) - minExponent) / (maxExponent - minExponent)) * 100;
}

export function formatQueryVolume(queries: number): string {
  return COMPACT_NUMBER.format(queries);
}

export function formatUsd(value: number): string {
  return USD.format(value);
}

export function formatCpuHours(hours: number): string {
  return HOURS.format(hours);
}

export function estimateCpuSavings(queries: number, tier: TierId): SavingsEstimate {
  const normalizedQueries = clamp(queries, 0, Number.MAX_SAFE_INTEGER);
  const cpuHours = (normalizedQueries * CPU_MS_SAVED_PER_QUERY) / 3_600_000;
  const monthlyUsd = cpuHours * VCPU_HOUR_COST_USD;
  const planPrice = TIER_BY_ID[tier].priceMonthly;

  return {
    queriesPerMonth: normalizedQueries,
    cpuHours,
    monthlyUsd,
    netUsd: planPrice === null ? null : monthlyUsd - planPrice,
  };
}

export function recommendedTier(queries: number): TierId {
  const developer = TIER_BY_ID.developer.includedQueries;
  const startup = TIER_BY_ID.startup.includedQueries;
  if (developer !== null && queries <= developer) return "developer";
  if (startup !== null && queries <= startup) return "startup";
  return "enterprise";
}

export function includedVolumeLabel(tier: TierId): string {
  const included = TIER_BY_ID[tier].includedQueries;
  return included === null
    ? "Unlimited analyzed queries"
    : `${formatQueryVolume(included)} analyzed queries / month`;
}
