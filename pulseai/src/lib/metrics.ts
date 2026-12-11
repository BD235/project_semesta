export interface ContentionPoint {
  readonly tick: number;
  readonly blockedSessions: number;
  readonly waitMs: number;
}

const CHART_MAX_WAIT_MS = 40;

export function contentionAt(tick: number): ContentionPoint {
  const longWave = Math.sin(tick * 0.31) * 6.4;
  const shortWave = Math.sin(tick * 1.17 + 0.8) * 2.1;
  const pulse = tick % 17 === 0 ? 13.5 : 0;
  const waitMs = Math.max(2.4, Math.min(CHART_MAX_WAIT_MS, 13.8 + longWave + shortWave + pulse));
  const blockedSessions = Math.max(
    0,
    Math.round((waitMs - 6) / 2.2 + (tick % 11 === 0 ? 3 : 0)),
  );
  return {
    tick,
    blockedSessions,
    waitMs: Number(waitMs.toFixed(1)),
  };
}

export function createContentionSeries(length = 42): ReadonlyArray<ContentionPoint> {
  return Array.from({ length }, (_, tick) => contentionAt(tick));
}

export function appendContentionPoint(
  series: ReadonlyArray<ContentionPoint>,
  maxLength = 42,
): ReadonlyArray<ContentionPoint> {
  const last = series[series.length - 1];
  const nextTick = last ? last.tick + 1 : 0;
  const next = [...series, contentionAt(nextTick)];
  return next.slice(-maxLength);
}

function pointX(index: number, total: number, width: number, padding: number): number {
  if (total <= 1) return padding;
  return padding + (index / (total - 1)) * (width - padding * 2);
}

function pointY(waitMs: number, height: number, padding: number): number {
  const ratio = Math.min(1, Math.max(0, waitMs / CHART_MAX_WAIT_MS));
  return height - padding - ratio * (height - padding * 2);
}

export function buildContentionPath(
  series: ReadonlyArray<ContentionPoint>,
  width = 640,
  height = 180,
  padding = 12,
): string {
  if (series.length === 0) return "";
  return series
    .map((point, index) => {
      const x = pointX(index, series.length, width, padding).toFixed(2);
      const y = pointY(point.waitMs, height, padding).toFixed(2);
      return `${index === 0 ? "M" : "L"}${x} ${y}`;
    })
    .join(" ");
}

export function buildContentionArea(
  series: ReadonlyArray<ContentionPoint>,
  width = 640,
  height = 180,
  padding = 12,
): string {
  if (series.length === 0) return "";
  const line = buildContentionPath(series, width, height, padding);
  const finalX = pointX(series.length - 1, series.length, width, padding).toFixed(2);
  const firstX = pointX(0, series.length, width, padding).toFixed(2);
  const baseline = (height - padding).toFixed(2);
  return `${line} L${finalX} ${baseline} L${firstX} ${baseline} Z`;
}
