import { useMemo, useState } from "react";
import AssumptionsPanel from "../components/AssumptionsPanel";
import DrawdownChart from "../components/DrawdownChart";
import EquityCurveChart from "../components/EquityCurveChart";
import HoldingsTable from "../components/HoldingsTable";
import LatestWeightsChart from "../components/LatestWeightsChart";
import RollingVolatilityChart from "../components/RollingVolatilityChart";
import StrategyForm from "../components/StrategyForm";
import SummaryCards from "../components/SummaryCards";
import TradesTable from "../components/TradesTable";
import TurnoverChart from "../components/TurnoverChart";
import { runPortfolioBacktest } from "../services/api";
import type { PortfolioDashboardData } from "../types/app";

function exportCsv<T extends object>(filename: string, rows: T[]) {
  if (!rows.length) return;
  const firstRow = rows[0] as Record<string, unknown>;
  const headers = Object.keys(firstRow);
  const body = rows.map((row) => {
    const record = row as Record<string, unknown>;
    return headers.map((header) => JSON.stringify(record[header] ?? "")).join(",");
  });
  const blob = new Blob([[headers.join(","), ...body].join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function PortfolioBacktest() {
  const [data, setData] = useState<PortfolioDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedRebalanceDate, setSelectedRebalanceDate] = useState("");

  const latestWeights = useMemo(() => {
    if (!data?.holdings.length) return [];
    const date = selectedRebalanceDate || data.holdings[0].rebalance_date;
    return data.holdings.filter((row) => row.rebalance_date === date);
  }, [data, selectedRebalanceDate]);

  const summaryItems = data
    ? [
        { label: "Annualized Return", value: `${(data.summary.metrics.annualized_return * 100).toFixed(2)}%` },
        { label: "Sharpe Ratio", value: data.summary.metrics.sharpe_ratio.toFixed(2) },
        { label: "Max Drawdown", value: `${(data.summary.metrics.max_drawdown * 100).toFixed(2)}%` },
        { label: "Annualized Volatility", value: `${(data.summary.metrics.annualized_volatility * 100).toFixed(2)}%` },
        { label: "Hit Rate", value: `${(data.summary.metrics.hit_rate * 100).toFixed(2)}%` },
        { label: "Average Turnover", value: `${(data.summary.metrics.average_turnover * 100).toFixed(2)}%` },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <StrategyForm
          isLoading={isLoading}
          onSubmit={async (config) => {
            setError(null);
            setIsLoading(true);
            try {
              const nextData = await runPortfolioBacktest(config);
              setData(nextData);
              setSelectedRebalanceDate(nextData.holdings[0]?.rebalance_date ?? "");
            } catch (submitError) {
              setError(submitError instanceof Error ? submitError.message : "Backtest failed");
            } finally {
              setIsLoading(false);
            }
          }}
        />

        <section className="space-y-6">
          <div className="panel bg-slate-900 px-6 py-5 text-white">
            <p className="text-sm uppercase tracking-[0.24em] text-blue-200">Portfolio Backtest</p>
            <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h2 className="text-2xl font-semibold">Top-ranked long-only portfolio research</h2>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">
                  At each rebalance date the engine computes the composite score for all eligible stocks, selects the top-ranked names, assigns weights, and simulates gross and net returns against the chosen benchmark.
                </p>
              </div>
              {data && (
                <div className="flex flex-wrap gap-3">
                  <button className="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold text-white" onClick={() => exportCsv("portfolio_equity_curve.csv", data.equityCurve)}>
                    Download Equity CSV
                  </button>
                  <button className="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold text-white" onClick={() => exportCsv("portfolio_holdings.csv", data.holdings)}>
                    Download Holdings CSV
                  </button>
                  <button className="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold text-white" onClick={() => exportCsv("portfolio_trades.csv", data.trades)}>
                    Download Trades CSV
                  </button>
                </div>
              )}
            </div>
          </div>

          {error && <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

          {!data ? (
            <div className="panel flex min-h-[420px] items-center justify-center p-8 text-center">
              <div>
                <p className="text-sm uppercase tracking-[0.24em] text-blue-700">Ready to Backtest</p>
                <h2 className="mt-3 text-2xl font-semibold text-slate-900">Run the portfolio module to evaluate the top-ranked basket.</h2>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  This page reuses the same composite signal from the dashboard and converts it into a transparent, interview-ready portfolio backtest with holdings, trades, turnover, and performance metrics.
                </p>
              </div>
            </div>
          ) : (
            <>
              <SummaryCards items={summaryItems} />
              <div className="grid gap-6 2xl:grid-cols-2">
                <EquityCurveChart data={data.equityCurve} />
                <DrawdownChart data={data.drawdown} />
                <RollingVolatilityChart data={data.rollingVolatility} />
                <TurnoverChart data={data.turnover} />
                <LatestWeightsChart data={latestWeights} />
                <AssumptionsPanel assumptions={data.summary.assumptions} />
              </div>
              <HoldingsTable
                holdings={data.holdings}
                rebalanceDate={selectedRebalanceDate}
                onRebalanceDateChange={setSelectedRebalanceDate}
              />
              <TradesTable trades={data.trades} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default PortfolioBacktest;

