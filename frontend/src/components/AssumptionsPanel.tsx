interface AssumptionsPanelProps {
  assumptions: Record<string, unknown>;
}

function AssumptionsPanel({ assumptions }: AssumptionsPanelProps) {
  const items: { label: string; value: string }[] = [
    { label: "Universe", value: String(assumptions.universe ?? "n/a") },
    { label: "Benchmark", value: String(assumptions.benchmark_ticker ?? "n/a") },
    { label: "Lookback", value: String(assumptions.lookback_days ?? "n/a") },
    { label: "Skip Recent Month", value: assumptions.skip_recent_month ? "Yes" : "No" },
    { label: "Rebalance Frequency", value: String(assumptions.rebalance_frequency ?? "n/a") },
    { label: "Top N", value: String(assumptions.top_n ?? "n/a") },
    { label: "Weighting", value: String(assumptions.weighting_scheme ?? "n/a") },
    { label: "Transaction Cost", value: `${String(assumptions.transaction_cost_bps ?? "n/a")} bps` },
    { label: "Tickers Used", value: String(assumptions.tickers_used ?? "n/a") },
    { label: "Rebalance Periods", value: String(assumptions.rebalance_periods ?? "n/a") },
    { label: "Data Source", value: String(assumptions.data_source ?? "n/a") },
  ];

  return (
    <div className="panel p-5">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-900">Assumptions & Definitions</h2>
        <p className="text-sm text-slate-500">Portfolio construction and execution assumptions used in the run.</p>
      </div>
      <div className="grid gap-3">
        {items.map((item) => (
          <div key={item.label} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.15em] text-slate-500">{item.label}</p>
            <p className="mt-2 text-sm text-slate-900">{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default AssumptionsPanel;
