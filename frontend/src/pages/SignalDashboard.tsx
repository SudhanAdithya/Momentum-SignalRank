import { useEffect, useMemo, useState } from "react";
import RecommendationBadge from "../components/RecommendationBadge";
import SignalFilters from "../components/SignalFilters";
import SignalTable from "../components/SignalTable";
import { getLatestSignalsWithSignal } from "../services/api";
import type { Recommendation, SignalDashboardResponse, SignalRow, SignalTimeframe } from "../types/app";

interface SignalDashboardProps {
  onOpenStock: (ticker: string) => void;
}

function SignalDashboard({ onOpenStock }: SignalDashboardProps) {
  const [timeframe, setTimeframe] = useState<SignalTimeframe>("daily");
  const [benchmarkTicker, setBenchmarkTicker] = useState("SPY");
  const [data, setData] = useState<SignalDashboardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [recommendationFilter, setRecommendationFilter] = useState<Recommendation | "All">("All");
  const [sectorFilter, setSectorFilter] = useState("All");
  const [sortKey, setSortKey] = useState<keyof SignalRow | "none">("composite_score");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError(null);
    getLatestSignalsWithSignal(timeframe, benchmarkTicker, controller.signal)
      .then((response) => {
        if (!active) return;
        setData(response);
      })
      .catch((requestError) => {
        if (!active) return;
        setError(requestError instanceof Error ? requestError.message : "Failed to load signals");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [timeframe, benchmarkTicker]);

  const sectors = useMemo(() => {
    if (!data) return [];
    return Array.from(new Set(data.rows.map((row) => row.sector))).sort();
  }, [data]);

  const filteredRows = useMemo(() => {
    if (!data) return [];
    const base = data.rows.filter((row) => {
      const recommendationPass =
        recommendationFilter === "All" ? true : row.recommendation === recommendationFilter;
      const sectorPass = sectorFilter === "All" ? true : row.sector === sectorFilter;
      const searchPass =
        !search ||
        row.ticker.toLowerCase().includes(search.toLowerCase()) ||
        row.company_name.toLowerCase().includes(search.toLowerCase());
      return recommendationPass && sectorPass && searchPass;
    });
    if (sortKey === "none") return base;

    return [...base].sort((left, right) => {
      const leftValue = left[sortKey];
      const rightValue = right[sortKey];
      if (typeof leftValue === "number" && typeof rightValue === "number") {
        return sortDirection === "asc" ? leftValue - rightValue : rightValue - leftValue;
      }
      return sortDirection === "asc"
        ? String(leftValue).localeCompare(String(rightValue))
        : String(rightValue).localeCompare(String(leftValue));
    });
  }, [data, recommendationFilter, search, sectorFilter, sortDirection, sortKey]);

  return (
    <div className="space-y-6">
      <section className="panel bg-slate-900 px-6 py-5 text-white">
        <p className="text-sm uppercase tracking-[0.24em] text-blue-200">Signal Dashboard</p>
        <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-3xl font-semibold">Momentum + Trend Stock Ranking</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">
              Trader-facing watchlist for S&P 100 names ranked by risk-adjusted momentum, relative strength, MA trend confirmation, and volume confirmation with explicit anti-noise filters.
            </p>
          </div>
          {data && (
            <div className="rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-slate-200">
              <p>As of: {data.as_of_date}</p>
              <p>Benchmark: {data.benchmark_ticker}</p>
              <p>Data source: {data.data_source}</p>
            </div>
          )}
        </div>
      </section>

      <SignalFilters
        timeframe={timeframe}
        benchmarkTicker={benchmarkTicker}
        recommendationFilter={recommendationFilter}
        sectorFilter={sectorFilter}
        search={search}
        sectors={sectors}
        onTimeframeChange={setTimeframe}
        onBenchmarkTickerChange={setBenchmarkTicker}
        onRecommendationFilterChange={setRecommendationFilter}
        onSectorFilterChange={setSectorFilter}
        onSearchChange={setSearch}
      />

      {loading && <div className="panel p-8 text-sm text-slate-600">Loading latest signals...</div>}
      {error && <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {data && (
        <>
          <section className="grid gap-4 xl:grid-cols-3">
            <div className="panel p-5 xl:col-span-2">
              <h2 className="text-lg font-semibold text-slate-900">Strongest Long Candidates</h2>
              <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {data.top_signals.map((row) => (
                  <button
                    key={row.ticker}
                    className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-left"
                    onClick={() => onOpenStock(row.ticker)}
                  >
                    <p className="text-xs uppercase tracking-[0.15em] text-slate-500">{row.ticker}</p>
                    <p className="mt-2 text-lg font-semibold text-slate-900">{row.company_name}</p>
                    <p className="mt-2 text-sm text-slate-600">Composite score {row.composite_score.toFixed(3)}</p>
                    <div className="mt-3">
                      <RecommendationBadge recommendation={row.recommendation} />
                    </div>
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-4">
              <div className="panel p-5">
                <h2 className="text-lg font-semibold text-slate-900">Strongest Short Labels</h2>
                <div className="mt-4 space-y-3">
                  {data.strongest_shorts.map((row) => (
                    <button
                      key={row.ticker}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-left"
                      onClick={() => onOpenStock(row.ticker)}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs uppercase tracking-[0.15em] text-slate-500">{row.ticker}</p>
                          <p className="mt-1 text-sm font-semibold text-slate-900">{row.company_name}</p>
                        </div>
                        <RecommendationBadge recommendation={row.recommendation} />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              <div className="panel p-5">
                <h2 className="text-lg font-semibold text-slate-900">How Recommendation Is Determined</h2>
                <p className="mt-3 text-sm text-slate-600">{data.explanation.composite_formula}</p>
                <div className="mt-4 space-y-2 text-sm text-slate-600">
                  {data.explanation.noise_filters.map((item) => (
                    <p key={item}>{item}</p>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <SignalTable
            rows={filteredRows}
            sortKey={sortKey}
            sortDirection={sortDirection}
            onSort={(nextKey) => {
              if (sortKey === nextKey) {
                setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
              } else {
                setSortKey(nextKey);
                setSortDirection("desc");
              }
            }}
            onSelectTicker={onOpenStock}
          />
        </>
      )}
    </div>
  );
}

export default SignalDashboard;
