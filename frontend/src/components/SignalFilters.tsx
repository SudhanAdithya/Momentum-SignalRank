import type { Recommendation, SignalTimeframe } from "../types/app";

interface SignalFiltersProps {
  timeframe: SignalTimeframe;
  benchmarkTicker: string;
  recommendationFilter: Recommendation | "All";
  sectorFilter: string;
  search: string;
  sectors: string[];
  onTimeframeChange: (value: SignalTimeframe) => void;
  onBenchmarkTickerChange: (value: string) => void;
  onRecommendationFilterChange: (value: Recommendation | "All") => void;
  onSectorFilterChange: (value: string) => void;
  onSearchChange: (value: string) => void;
}

function SignalFilters(props: SignalFiltersProps) {
  return (
    <section className="panel p-5">
      <div className="mb-4">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-700">Watchlist Filters</p>
        <h2 className="mt-2 text-xl font-semibold text-slate-900">Signal Dashboard Controls</h2>
      </div>

      <div className="grid gap-4 md:grid-cols-5">
        <label className="text-sm font-medium text-slate-700">
          Timeframe
          <select
            value={props.timeframe}
            onChange={(event) => props.onTimeframeChange(event.target.value as SignalTimeframe)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </label>

        <label className="text-sm font-medium text-slate-700">
          Benchmark
          <input
            value={props.benchmarkTicker}
            onChange={(event) => props.onBenchmarkTickerChange(event.target.value.toUpperCase())}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
          />
        </label>

        <label className="text-sm font-medium text-slate-700">
          Recommendation
          <select
            value={props.recommendationFilter}
            onChange={(event) =>
              props.onRecommendationFilterChange(event.target.value as Recommendation | "All")
            }
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
          >
            <option value="All">All</option>
            <option value="Strong Long">Strong Long</option>
            <option value="Long">Long</option>
            <option value="Neutral">Neutral</option>
            <option value="Short">Short</option>
            <option value="Strong Short">Strong Short</option>
          </select>
        </label>

        <label className="text-sm font-medium text-slate-700">
          Sector
          <select
            value={props.sectorFilter}
            onChange={(event) => props.onSectorFilterChange(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
          >
            <option value="All">All sectors</option>
            {props.sectors.map((sector) => (
              <option key={sector} value={sector}>
                {sector}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm font-medium text-slate-700">
          Search
          <input
            value={props.search}
            onChange={(event) => props.onSearchChange(event.target.value)}
            placeholder="Search ticker"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
          />
        </label>
      </div>
    </section>
  );
}

export default SignalFilters;

