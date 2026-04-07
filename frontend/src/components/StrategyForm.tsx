import { useState } from "react";
import type { PortfolioConfig } from "../types/app";

interface StrategyFormProps {
  onSubmit: (config: PortfolioConfig) => Promise<void>;
  isLoading: boolean;
}

const defaultConfig: PortfolioConfig = {
  start_date: "2019-01-01",
  end_date: "2024-12-31",
  universe: "sp100",
  lookback_days: 126,
  skip_recent_month: false,
  rebalance_frequency: "monthly",
  top_n: 10,
  weighting_scheme: "equal",
  transaction_cost_bps: 10,
  benchmark_ticker: "SPY",
};

function StrategyForm({ onSubmit, isLoading }: StrategyFormProps) {
  const [config, setConfig] = useState<PortfolioConfig>(defaultConfig);

  const updateField = <K extends keyof PortfolioConfig>(key: K, value: PortfolioConfig[K]) => {
    setConfig((current) => ({ ...current, [key]: value }));
  };

  return (
    <form
      className="panel p-6"
      onSubmit={async (event) => {
        event.preventDefault();
        await onSubmit(config);
      }}
    >
      <div className="mb-6">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-700">Portfolio Research</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-900">Top-Ranked Portfolio Backtest</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Rank stocks by the composite signal, select the top names at each rebalance, and evaluate net versus gross performance.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="text-sm font-medium text-slate-700">
          Start Date
          <input
            type="date"
            value={config.start_date}
            onChange={(event) => updateField("start_date", event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
          />
        </label>
        <label className="text-sm font-medium text-slate-700">
          End Date
          <input
            type="date"
            value={config.end_date}
            onChange={(event) => updateField("end_date", event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
          />
        </label>
        <label className="text-sm font-medium text-slate-700">
          Universe
          <input
            value={config.universe}
            onChange={(event) => updateField("universe", event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
          />
        </label>
        <label className="text-sm font-medium text-slate-700">
          Benchmark
          <input
            value={config.benchmark_ticker}
            onChange={(event) => updateField("benchmark_ticker", event.target.value.toUpperCase())}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
          />
        </label>
        <label className="text-sm font-medium text-slate-700">
          Lookback Window
          <input
            type="number"
            min={21}
            max={504}
            value={config.lookback_days}
            onChange={(event) => updateField("lookback_days", Number(event.target.value))}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
          />
        </label>
        <label className="text-sm font-medium text-slate-700">
          Top N Stocks
          <input
            type="number"
            min={1}
            max={50}
            value={config.top_n}
            onChange={(event) => updateField("top_n", Number(event.target.value))}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
          />
        </label>
        <label className="text-sm font-medium text-slate-700">
          Rebalance Frequency
          <select
            value={config.rebalance_frequency}
            onChange={(event) =>
              updateField("rebalance_frequency", event.target.value as PortfolioConfig["rebalance_frequency"])
            }
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
          >
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="quarterly">Quarterly</option>
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700">
          Weighting Scheme
          <select
            value={config.weighting_scheme}
            onChange={(event) =>
              updateField("weighting_scheme", event.target.value as PortfolioConfig["weighting_scheme"])
            }
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
          >
            <option value="equal">Equal Weight</option>
            <option value="score">Score Weight</option>
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700 md:col-span-2">
          Transaction Cost (bps)
          <input
            type="number"
            min={0}
            max={1000}
            value={config.transaction_cost_bps}
            onChange={(event) => updateField("transaction_cost_bps", Number(event.target.value))}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
          />
        </label>
      </div>

      <label className="mt-4 flex items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={config.skip_recent_month}
          onChange={(event) => updateField("skip_recent_month", event.target.checked)}
          className="h-4 w-4 rounded border-slate-300"
        />
        Skip the most recent month when computing the risk-adjusted momentum component.
      </label>

      <button
        type="submit"
        disabled={isLoading}
        className="mt-6 w-full rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
      >
        {isLoading ? "Running Backtest..." : "Run Portfolio Backtest"}
      </button>
    </form>
  );
}

export default StrategyForm;

