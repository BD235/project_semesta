<script lang="ts">
  import {
    DEFAULT_SLIDER,
    PRICING_TIERS,
    QUERY_MAX,
    QUERY_MIN,
    TIER_BY_ID,
    estimateCpuSavings,
    formatCpuHours,
    formatQueryVolume,
    formatUsd,
    includedVolumeLabel,
    queriesToSliderPercent,
    recommendedTier,
    sliderToQueries,
    type TierId,
  } from "#lib/pricing.ts";
  import { CONTACT_EMAIL } from "#lib/site.ts";
  import Icon from "./Icon.svelte";

  let tier = $state<TierId>("startup");
  let slider = $state(DEFAULT_SLIDER);

  const queries = $derived(sliderToQueries(slider));
  const selectedPlan = $derived(TIER_BY_ID[tier]);
  const estimate = $derived(estimateCpuSavings(queries, tier));
  const recommended = $derived(recommendedTier(queries));
  const recommendedPlan = $derived(TIER_BY_ID[recommended]);
  const overage = $derived(
    selectedPlan.includedQueries !== null && queries > selectedPlan.includedQueries,
  );
  const fullQueryCount = $derived(queries.toLocaleString("en-US"));
  const ctaHref = $derived(
    tier === "enterprise" ? `mailto:${CONTACT_EMAIL}` : "#quickstart",
  );
  const netTone = $derived(
    estimate.netUsd !== null && estimate.netUsd < 0 ? "negative" : "positive",
  );
  const netValue = $derived.by(() => {
    if (estimate.netUsd === null) return "Custom contract";
    const sign = estimate.netUsd < 0 ? "−" : "+";
    return `${sign}${formatUsd(Math.abs(estimate.netUsd))}`;
  });

  const PRICE_SUFFIX: Readonly<Record<TierId, string>> = {
    developer: "forever",
    startup: "per month",
    enterprise: "scoped",
  };

  const RANGE_TICKS = [
    { value: QUERY_MIN, label: "10M", align: "start" },
    { value: 100_000_000, label: "100M", align: "middle" },
    { value: 1_000_000_000, label: "1B", align: "middle" },
    { value: QUERY_MAX, label: "5B", align: "end" },
  ] as const;

  const ASSUMPTIONS = [
    { label: "CPU reclaimed", value: "1.6ms / query" },
    { label: "Compute rate", value: "$0.17 / vCPU-hr" },
    { label: "Savings window", value: "30 days" },
  ] as const;
</script>

<section class="section section--hairline pricing" id="pricing" aria-labelledby="pricing-title">
  <div class="container">
    <div class="pricing-head">
      <div>
        <span class="eyebrow">Pricing / capacity model</span>
        <h2 class="display-2" id="pricing-title">
          Priced against the CPU you stop burning.
        </h2>
      </div>
      <div class="pricing-intro">
        <p class="lede">
          Every tier includes the full optimization engine. The only variables
          are analyzed query volume, retention, and deployment surface. No
          per-seat tax, no optimizer unlock.
        </p>
      </div>
    </div>

    <fieldset class="plan-selector">
      <legend class="sr-only">Select a PulseAI plan tier</legend>
      {#each PRICING_TIERS as option, index (option.id)}
        <label class="plan-option" class:selected={tier === option.id}>
          <input
            type="radio"
            name="plan-tier"
            value={option.id}
            checked={tier === option.id}
            onchange={() => (tier = option.id)}
          />

          <span class="plan-top">
            <span class="plan-index">0{index + 1}</span>
            {#if option.badge}
              <span class="plan-flag">{option.badge}</span>
            {/if}
            <span class="plan-select" aria-hidden="true"><span></span></span>
          </span>

          <span class="plan-name">{option.name}</span>
          <span class="plan-price">
            {option.priceLabel}
            <span>{PRICE_SUFFIX[option.id]}</span>
          </span>
          <span class="plan-tagline">{option.tagline}</span>
          <span class="plan-included">{includedVolumeLabel(option.id)}</span>
        </label>
      {/each}
    </fieldset>

    <div class="calculator">
      <div class="calculator-main">
        <div class="calculator-head">
          <span class="panel-label">Workload input <span class="panel-scale">/ log scale</span></span>
          <span class="fit-badge" class:fit-badge--warn={recommended !== tier}>
            {recommended === tier ? "Plan fit" : `Best fit: ${recommendedPlan.name}`}
          </span>
        </div>

        <div class="workload-readout">
          <output class="workload-value" for="query-volume">
            {formatQueryVolume(queries)}
          </output>
          <span class="workload-unit">analyzed queries / month</span>
        </div>
        <span class="workload-full">{fullQueryCount} queries</span>

        <div class="range-block">
          <label class="sr-only" for="query-volume">Monthly analyzed database queries</label>
          <input
            id="query-volume"
            type="range"
            min="0"
            max="100"
            step="1"
            bind:value={slider}
            style={`--range-progress: ${slider}%`}
            aria-valuetext={`${formatQueryVolume(queries)} queries per month`}
          />
          <div class="range-ticks" aria-hidden="true">
            {#each RANGE_TICKS as tick (tick.label)}
              <span
                class="range-tick range-tick--{tick.align}"
                style={`left: ${queriesToSliderPercent(tick.value)}%`}
              >
                {tick.label}
              </span>
            {/each}
          </div>
        </div>

        {#if overage}
          <div class="plan-alert">
            <span class="alert-mark" aria-hidden="true">!</span>
            <p>
              This volume exceeds {selectedPlan.name}'s included allowance.
              <button type="button" onclick={() => (tier = recommended)}>
                Switch to {recommendedPlan.name}
              </button>
            </p>
          </div>
        {/if}

        <div class="plan-detail">
          <div class="plan-detail-head">
            <span>Included in {selectedPlan.name}</span>
            <span>{includedVolumeLabel(tier)}</span>
          </div>
          <ul class="feature-list">
            {#each selectedPlan.features as feature (feature)}
              <li>
                <span class="feature-mark" aria-hidden="true">+</span>
                {feature}
              </li>
            {/each}
          </ul>
        </div>
      </div>

      <div class="savings-panel">
        <div class="savings-head">
          <span class="savings-label">
            <span class="status-dot" aria-hidden="true"></span>
            Modeled reclaim / mo
          </span>
          <span class="savings-plan">{selectedPlan.name}</span>
        </div>

        <div class="savings-number">{formatUsd(estimate.monthlyUsd)}</div>
        <p class="savings-hours">
          ≈ <strong>{formatCpuHours(estimate.cpuHours)}</strong> vCPU-hours reclaimed
        </p>

        <dl class="savings-breakdown">
          <div>
            <dt>Query volume</dt>
            <dd>{formatQueryVolume(queries)}</dd>
          </div>
          <div>
            <dt>CPU reclaimed</dt>
            <dd>1.6ms / query</dd>
          </div>
          <div>
            <dt>Compute rate</dt>
            <dd>$0.17 / vCPU-hr</dd>
          </div>
          <div>
            <dt>Plan price</dt>
            <dd>{selectedPlan.priceMonthly === null ? "Custom" : formatUsd(selectedPlan.priceMonthly)}</dd>
          </div>
          <div class="net-row">
            <dt>Net after plan</dt>
            <dd data-tone={netTone}>{netValue}</dd>
          </div>
        </dl>

        <a class="btn btn--accent savings-cta" href={ctaHref}>
          <span>{selectedPlan.cta}</span>
          <Icon name={tier === "enterprise" ? "arrow-up-right" : "arrow-right"} size={14} />
        </a>

        <p class="savings-note">
          Illustrative model. Actual reclaim depends on workload shape, cache
          behavior, and instance pricing. The analysis itself is free.
        </p>
      </div>
    </div>

    <div class="assumption-bar">
      {#each ASSUMPTIONS as assumption (assumption.label)}
        <span>
          <em>{assumption.label}</em>
          {assumption.value}
        </span>
      {/each}
      <span class="assumption-foot">USD · billed monthly · cancel anytime</span>
    </div>
  </div>
</section>

<style>
  .pricing {
    background:
      radial-gradient(ellipse 50% 55% at 50% 30%, rgba(0, 255, 102, 0.028), transparent 70%),
      var(--bg);
  }

  .pricing-head {
    display: grid;
    grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
    gap: 48px;
    align-items: end;
  }

  .pricing-intro {
    max-width: 470px;
    justify-self: end;
    padding-bottom: 4px;
  }

  .plan-selector {
    display: grid;
    padding: 0;
    margin: 52px 0 0;
    border: 0;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
  }

  .plan-option {
    position: relative;
    display: flex;
    min-width: 0;
    padding: 18px 18px 17px;
    flex-direction: column;
    border: 1px solid var(--line);
    border-radius: var(--radius-md);
    background: rgba(15, 17, 15, 0.52);
    cursor: pointer;
    transition:
      border-color 180ms var(--ease-out),
      background-color 180ms var(--ease-out),
      box-shadow 180ms var(--ease-out);
  }

  .plan-option:hover {
    border-color: var(--line-strong);
    background: rgba(250, 250, 250, 0.025);
  }

  .plan-option:focus-within {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  .plan-option.selected {
    border-color: var(--accent-line);
    background:
      linear-gradient(180deg, rgba(0, 255, 102, 0.065), transparent 38%),
      rgba(13, 18, 14, 0.8);
    box-shadow:
      0 0 0 1px rgba(0, 255, 102, 0.06),
      0 22px 50px -38px rgba(0, 255, 102, 0.26);
  }

  .plan-option input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
  }

  .plan-top {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .plan-index {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 7.5px;
    letter-spacing: 0.04em;
  }

  .plan-option.selected .plan-index {
    color: var(--accent);
  }

  .plan-flag {
    padding: 3px 5px;
    border: 1px solid var(--accent-line);
    border-radius: 3px;
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: 6px;
    letter-spacing: 0.06em;
    line-height: 1;
  }

  .plan-select {
    display: grid;
    width: 13px;
    height: 13px;
    margin-left: auto;
    place-items: center;
    border: 1px solid var(--line-strong);
    border-radius: 50%;
  }

  .plan-select span {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: transparent;
  }

  .plan-option.selected .plan-select {
    border-color: var(--accent-line);
  }

  .plan-option.selected .plan-select span {
    background: var(--accent);
    box-shadow: 0 0 7px rgba(0, 255, 102, 0.55);
  }

  .plan-name {
    margin-top: 16px;
    color: var(--text-muted);
    font-family: var(--font-mono);
    font-size: 10px;
    letter-spacing: 0.07em;
    text-transform: uppercase;
  }

  .plan-option.selected .plan-name {
    color: var(--text);
  }

  .plan-price {
    display: flex;
    margin-top: 8px;
    align-items: baseline;
    gap: 7px;
    color: var(--text);
    font-family: var(--font-mono);
    font-size: 27px;
    font-weight: 500;
    letter-spacing: -0.055em;
    line-height: 1;
  }

  .plan-price span {
    color: var(--text-faint);
    font-size: 7px;
    font-weight: 400;
    letter-spacing: 0.015em;
  }

  .plan-tagline {
    margin-top: 12px;
    color: var(--text-muted);
    font-size: 0.78rem;
    line-height: 1.5;
  }

  .plan-included {
    padding-top: 13px;
    margin-top: 14px;
    border-top: 1px solid var(--line);
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 7px;
    letter-spacing: 0.02em;
  }

  .plan-option.selected .plan-included {
    color: #8f978f;
  }

  .calculator {
    display: grid;
    margin-top: 13px;
    overflow: hidden;
    border: 1px solid var(--line);
    border-radius: var(--radius-md);
    background:
      linear-gradient(145deg, rgba(250, 250, 250, 0.03), transparent 30%),
      rgba(14, 16, 14, 0.64);
    box-shadow: var(--shadow-panel);
    grid-template-columns: minmax(0, 1.16fr) minmax(0, 0.84fr);
  }

  .calculator-main {
    padding: 30px;
    border-right: 1px solid var(--line);
  }

  .calculator-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .panel-label {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .panel-scale {
    margin-left: 4px;
    color: #666e66;
    letter-spacing: 0.08em;
  }

  .fit-badge {
    padding: 4px 7px;
    border: 1px solid var(--accent-line);
    border-radius: 3px;
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: 6.5px;
    letter-spacing: 0.06em;
    line-height: 1;
    text-transform: uppercase;
  }

  .fit-badge--warn {
    border-color: var(--line-strong);
    color: #b1b8b1;
  }

  .workload-readout {
    display: flex;
    margin-top: 26px;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 3px 12px;
  }

  .workload-value {
    display: inline-block;
    color: var(--text);
    font-family: var(--font-mono);
    font-size: clamp(3.6rem, 6vw, 5.2rem);
    font-weight: 500;
    letter-spacing: -0.1em;
    line-height: 0.9;
  }

  .workload-unit {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 9px;
    letter-spacing: 0.03em;
  }

  .workload-full {
    display: block;
    margin-top: 9px;
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.02em;
  }

  .range-block {
    margin-top: 32px;
  }

  input[type="range"] {
    display: block;
    width: 100%;
    height: 32px;
    padding: 0;
    margin: 0;
    background: transparent;
    appearance: none;
    -webkit-appearance: none;
    cursor: pointer;
  }

  input[type="range"]::-webkit-slider-runnable-track {
    width: 100%;
    height: 4px;
    border-radius: 999px;
    background: linear-gradient(
      90deg,
      var(--accent) 0%,
      var(--accent) var(--range-progress),
      rgba(250, 250, 250, 0.09) var(--range-progress),
      rgba(250, 250, 250, 0.09) 100%
    );
  }

  input[type="range"]::-moz-range-track {
    width: 100%;
    height: 4px;
    border-radius: 999px;
    background: rgba(250, 250, 250, 0.09);
  }

  input[type="range"]::-moz-range-progress {
    height: 4px;
    border-radius: 999px;
    background: var(--accent);
  }

  input[type="range"]::-webkit-slider-thumb {
    width: 17px;
    height: 17px;
    margin-top: -6.5px;
    border: 3px solid var(--bg);
    border-radius: 50%;
    background: var(--accent);
    box-shadow:
      0 0 0 1px var(--accent),
      0 0 16px rgba(0, 255, 102, 0.42);
    appearance: none;
    -webkit-appearance: none;
  }

  input[type="range"]::-moz-range-thumb {
    width: 13px;
    height: 13px;
    border: 3px solid var(--bg);
    border-radius: 50%;
    background: var(--accent);
    box-shadow:
      0 0 0 1px var(--accent),
      0 0 16px rgba(0, 255, 102, 0.42);
  }

  input[type="range"]:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 4px;
    border-radius: 999px;
  }

  .range-ticks {
    position: relative;
    height: 18px;
    margin-top: 2px;
    border-top: 1px solid rgba(250, 250, 250, 0.055);
  }

  .range-tick {
    position: absolute;
    top: 6px;
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 6.5px;
    transform: translateX(-50%);
    white-space: nowrap;
  }

  .range-tick::before {
    position: absolute;
    top: -7px;
    left: 50%;
    width: 1px;
    height: 3px;
    background: #343b34;
    content: "";
  }

  .range-tick--start {
    transform: translateX(0);
  }

  .range-tick--start::before {
    left: 0;
  }

  .range-tick--end {
    transform: translateX(-100%);
  }

  .range-tick--end::before {
    left: auto;
    right: 0;
  }

  .plan-alert {
    display: flex;
    margin-top: 18px;
    padding: 10px 11px;
    align-items: flex-start;
    gap: 9px;
    border: 1px solid var(--line);
    border-radius: var(--radius-sm);
    background: rgba(250, 250, 250, 0.025);
  }

  .alert-mark {
    display: grid;
    width: 14px;
    height: 14px;
    flex: 0 0 auto;
    place-items: center;
    border: 1px solid #7b837b;
    border-radius: 50%;
    color: #afb6af;
    font-family: var(--font-mono);
    font-size: 7px;
    line-height: 1;
  }

  .plan-alert p {
    color: #8f978f;
    font-size: 0.72rem;
    line-height: 1.5;
  }

  .plan-alert button {
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: 0.7rem;
    text-decoration: underline;
    text-underline-offset: 2px;
    cursor: pointer;
  }

  .plan-detail {
    margin-top: 28px;
    padding-top: 20px;
    border-top: 1px solid var(--line);
  }

  .plan-detail-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 7px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .plan-detail-head span:last-child {
    color: var(--text-faint);
    letter-spacing: 0;
    text-transform: none;
  }

  .feature-list {
    display: grid;
    margin-top: 14px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 9px 20px;
  }

  .feature-list li {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    color: #9aa19a;
    font-size: 0.76rem;
    line-height: 1.45;
  }

  .feature-mark {
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: 0.7rem;
    line-height: 1.45;
  }

  .savings-panel {
    display: flex;
    padding: 30px;
    flex-direction: column;
    background:
      radial-gradient(circle at 100% 0%, rgba(0, 255, 102, 0.07), transparent 46%),
      rgba(8, 10, 9, 0.45);
  }

  .savings-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .savings-label {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    color: var(--text-muted);
    font-family: var(--font-mono);
    font-size: 7.5px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .savings-label .status-dot {
    width: 4px;
    height: 4px;
    box-shadow: none;
  }

  .savings-label .status-dot::after {
    display: none;
  }

  .savings-plan {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 7px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .savings-number {
    margin-top: 26px;
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: clamp(3.1rem, 5vw, 4.5rem);
    font-weight: 500;
    letter-spacing: -0.09em;
    line-height: 0.9;
  }

  .savings-hours {
    margin-top: 11px;
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.015em;
  }

  .savings-hours strong {
    color: #a6ada6;
    font-weight: 500;
  }

  .savings-breakdown {
    padding-top: 18px;
    margin: 24px 0 0;
    border-top: 1px solid var(--line);
  }

  .savings-breakdown div {
    display: flex;
    padding-block: 6px;
    align-items: baseline;
    justify-content: space-between;
    gap: 16px;
  }

  .savings-breakdown dt {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 7.5px;
    letter-spacing: 0.02em;
  }

  .savings-breakdown dd {
    margin: 0;
    color: #9aa19a;
    font-family: var(--font-mono);
    font-size: 8px;
    text-align: right;
  }

  .savings-breakdown .net-row {
    padding-top: 11px;
    margin-top: 7px;
    border-top: 1px solid rgba(250, 250, 250, 0.055);
  }

  .savings-breakdown .net-row dt {
    color: #7c847c;
  }

  .savings-breakdown .net-row dd {
    color: var(--accent);
    font-size: 10px;
  }

  .savings-breakdown .net-row dd[data-tone="negative"] {
    color: #c2c8c2;
  }

  .savings-cta {
    width: 100%;
    margin-top: 22px;
    justify-content: space-between;
  }

  .savings-note {
    margin-top: 14px;
    color: var(--text-faint);
    font-size: 0.68rem;
    line-height: 1.55;
  }

  .assumption-bar {
    display: flex;
    padding-top: 18px;
    margin-top: 22px;
    flex-wrap: wrap;
    align-items: center;
    gap: 9px 24px;
    border-top: 1px solid var(--line);
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
  }

  .assumption-bar span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .assumption-bar em {
    color: var(--text-faint);
    font-style: normal;
  }

  .assumption-foot {
    margin-left: auto;
    color: var(--text-faint);
    letter-spacing: 0.04em;
  }

  @media (max-width: 1080px) {
    .pricing-head {
      grid-template-columns: minmax(0, 1fr);
      gap: 26px;
    }

    .pricing-intro {
      max-width: 560px;
      justify-self: start;
    }

    .calculator {
      grid-template-columns: minmax(0, 1fr);
    }

    .calculator-main {
      border-right: 0;
      border-bottom: 1px solid var(--line);
    }

    .assumption-foot {
      display: none !important;
    }
  }

  @media (max-width: 760px) {
    .plan-selector {
      margin-top: 38px;
      grid-template-columns: minmax(0, 1fr);
    }

    .plan-option {
      padding: 15px 16px;
    }

    .plan-tagline {
      margin-top: 8px;
    }

    .plan-included {
      padding-top: 10px;
      margin-top: 10px;
    }

    .calculator-main,
    .savings-panel {
      padding: 22px;
    }

    .workload-value {
      font-size: clamp(3.1rem, 15vw, 4.2rem);
    }

    .feature-list {
      grid-template-columns: minmax(0, 1fr);
    }

    .savings-number {
      font-size: clamp(3.2rem, 16vw, 4rem);
    }
  }

  @media (max-width: 440px) {
    .calculator-head {
      align-items: flex-start;
      flex-direction: column;
      gap: 9px;
    }

    .plan-detail-head span:last-child {
      display: none;
    }
  }
</style>
