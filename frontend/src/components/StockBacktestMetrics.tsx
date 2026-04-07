import type { MetricPayload } from "../types/app";

interface StockBacktestMetricsProps {
  metrics: MetricPayload;
}

function StockBacktestMetrics({ metrics }: StockBacktestMetricsProps) {
  const items = [
    ["Annualized Return", `${(metrics.annualized_return * 100).toFixed(2)}%`],
    ["Annualized Volatility", `${(metrics.annualized_volatility * 100).toFixed(2)}%`],
    ["Sharpe Ratio", metrics.sharpe_ratio.toFixed(2)],
    ["Max Drawdown", `${(metrics.max_drawdown * 100).toFixed(2)}%`],
    ["Hit Rate", `${(metrics.hit_rate * 100).toFixed(2)}%`],
  ];

  return (
    <div className="panel p-5">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-900">Stock-Level Signal Backtest</h2>
        <p className="text-sm text-slate-500">Simple rule-based signal backtest for this individual stock.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.15em] text-slate-500">{label}</p>
            <p className="mt-2 text-lg font-semibold text-slate-900">{value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default StockBacktestMetrics;

