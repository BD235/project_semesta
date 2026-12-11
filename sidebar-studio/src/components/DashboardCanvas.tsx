import React, { useState } from 'react';
import { Send } from 'lucide-react';
import { useSidebarConfig } from '../context/SidebarConfigContext';
import { getDashboardPage, DashboardRow } from '../data/menuData';

function isColorDark(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 < 128;
}

const STATUS_DOT: Record<DashboardRow['status'], string> = {
  Completed: '#10B981',
  Active: '#3B82F6',
  Pending: '#F59E0B',
  Review: '#EF4444',
};

export const DashboardCanvas: React.FC = () => {
  const { resolvedColors, activeItemId } = useSidebarConfig();
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiRuns, setAiRuns] = useState<DashboardRow[]>([]);

  const page = getDashboardPage(activeItemId);
  const darkTheme = isColorDark(resolvedColors.bg);

  const surfaceBg = darkTheme ? '#141417' : '#FFFFFF';
  const borderCol = darkTheme ? '#242429' : '#E4E4E7';
  const headingText = darkTheme ? '#F4F4F5' : '#18181B';
  const mutedText = darkTheme ? '#A1A1AA' : '#71717A';
  const subtleBg = darkTheme ? '#1B1B1F' : '#F4F4F5';
  const rowHover = darkTheme ? 'hover:bg-white/[0.02]' : 'hover:bg-zinc-50';

  const maxChartVal = Math.max(...page.chartSeries, 100);
  const isAiPage = activeItemId === 'ai';
  const displayedRows = isAiPage ? [...aiRuns, ...page.rows] : page.rows;

  const handleRunAiPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    const text = aiPrompt.trim();
    if (!text) return;
    setAiRuns((prev) => [
      {
        id: `AI-${205 + prev.length}`,
        subject: text,
        owner: 'Workspace Assistant',
        status: 'Completed',
        amount: '0.8s',
        updated: 'Just now',
      },
      ...prev,
    ]);
    setAiPrompt('');
  };

  return (
    <main className="flex-1 min-w-0 h-full overflow-y-auto studio-scroll px-8 py-7">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Quiet Page Header */}
        <header>
          <div
            className="text-[11px] font-medium tracking-wide uppercase"
            style={{ color: mutedText }}
          >
            {page.breadcrumb}
          </div>
          <h1
            className="text-xl font-semibold tracking-tight mt-1"
            style={{ color: headingText }}
          >
            {page.title}
          </h1>
          <p className="text-[13px] mt-1" style={{ color: mutedText }}>
            {page.description}
          </p>
        </header>

        {/* Optional Interactive AI Prompt Strip (only on AI menu) */}
        {isAiPage && (
          <form
            onSubmit={handleRunAiPrompt}
            className="rounded-xl border p-2 flex items-center gap-2"
            style={{ backgroundColor: surfaceBg, borderColor: borderCol }}
          >
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Ask AI to summarize weekly orders, check refund anomalies, or draft reports..."
              className="flex-1 bg-transparent px-2.5 py-1.5 text-[13px] outline-none"
              style={{ color: headingText }}
            />
            <button
              type="submit"
              className="h-8 px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-opacity hover:opacity-90 cursor-pointer shrink-0"
              style={{
                backgroundColor: resolvedColors.accent,
                color: resolvedColors.accentText,
              }}
            >
              <Send size={12.5} />
              <span>Run</span>
            </button>
          </form>
        )}

        {/* Unified Hairline-Divided 4-Column Metric Strip */}
        <section
          className="rounded-xl border grid grid-cols-4 overflow-hidden"
          style={{
            backgroundColor: surfaceBg,
            borderColor: borderCol,
          }}
        >
          {page.metrics.map((metric, idx) => (
            <div
              key={metric.label}
              className="px-5 py-4"
              style={{
                borderLeft: idx > 0 ? `1px solid ${borderCol}` : undefined,
              }}
            >
              <div className="text-xs font-medium" style={{ color: mutedText }}>
                {metric.label}
              </div>
              <div className="flex items-baseline justify-between gap-2 mt-2">
                <span
                  className="text-xl font-semibold tracking-tight tabular-nums"
                  style={{ color: headingText }}
                >
                  {metric.value}
                </span>
                <span
                  className="text-[11.5px] font-medium tabular-nums"
                  style={{
                    color: metric.positive ? '#10B981' : '#EF4444',
                  }}
                >
                  {metric.delta}
                </span>
              </div>
            </div>
          ))}
        </section>

        {/* Chart + Editorial Table */}
        <section className="grid grid-cols-12 gap-5">
          {/* Weekly Throughput */}
          <div
            className="col-span-5 rounded-xl border p-5 flex flex-col justify-between"
            style={{
              backgroundColor: surfaceBg,
              borderColor: borderCol,
            }}
          >
            <div>
              <h2
                className="text-[13px] font-semibold"
                style={{ color: headingText }}
              >
                7-Day Volume
              </h2>
              <p className="text-xs mt-0.5" style={{ color: mutedText }}>
                Daily throughput for {page.title}
              </p>
            </div>

            <div className="h-44 flex items-end justify-between gap-3 pt-5">
              {page.chartSeries.map((val, idx) => {
                const heightPct = Math.max(
                  12,
                  Math.round((val / maxChartVal) * 100)
                );
                const isPeak = val === Math.max(...page.chartSeries);
                return (
                  <div
                    key={page.chartLabels[idx]}
                    className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                  >
                    <div className="w-full flex-1 flex items-end justify-center">
                      <div
                        className="w-full max-w-[26px] rounded-t transition-all duration-200"
                        style={{
                          height: `${heightPct}%`,
                          backgroundColor: isPeak
                            ? resolvedColors.accent
                            : darkTheme
                              ? '#2A2A30'
                              : '#E4E4E7',
                        }}
                        title={`${page.chartLabels[idx]}: ${val}`}
                      />
                    </div>
                    <span
                      className="text-[11px] font-medium"
                      style={{ color: mutedText }}
                    >
                      {page.chartLabels[idx]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Records Table */}
          <div
            className="col-span-7 rounded-xl border overflow-hidden"
            style={{
              backgroundColor: surfaceBg,
              borderColor: borderCol,
            }}
          >
            <div
              className="px-5 py-3.5 border-b flex items-center justify-between"
              style={{ borderColor: borderCol }}
            >
              <h2
                className="text-[13px] font-semibold"
                style={{ color: headingText }}
              >
                {isAiPage ? 'Assistant Runs' : 'Recent Activity'}
              </h2>
              <span className="text-[11.5px] font-mono" style={{ color: mutedText }}>
                {displayedRows.length} entries
              </span>
            </div>

            <div>
              {displayedRows.map((row, idx) => (
                <div
                  key={row.id}
                  className={`px-5 py-3 flex items-center justify-between gap-3 transition-colors ${rowHover}`}
                  style={{
                    borderTop: idx > 0 ? `1px solid ${borderCol}` : undefined,
                  }}
                >
                  <div className="min-w-0 flex items-center gap-3">
                    <span
                      className="text-[11px] font-mono px-1.5 py-0.5 rounded shrink-0"
                      style={{
                        backgroundColor: subtleBg,
                        color: mutedText,
                      }}
                    >
                      {row.id}
                    </span>
                    <div className="min-w-0">
                      <div
                        className="text-[13px] font-medium truncate"
                        style={{ color: headingText }}
                      >
                        {row.subject}
                      </div>
                      <div className="text-[11.5px]" style={{ color: mutedText }}>
                        {row.owner} · {row.updated}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <span
                      className="inline-flex items-center gap-1.5 text-xs"
                      style={{ color: mutedText }}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: STATUS_DOT[row.status] }}
                      />
                      {row.status}
                    </span>
                    <span
                      className="text-[13px] font-semibold tabular-nums min-w-[56px] text-right"
                      style={{ color: headingText }}
                    >
                      {row.amount}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};
