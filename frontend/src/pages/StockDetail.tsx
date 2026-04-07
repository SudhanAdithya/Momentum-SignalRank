import { useEffect, useMemo, useState } from "react";
import DrawdownChart from "../components/DrawdownChart";
import PriceMAChart from "../components/PriceMAChart";
import RecommendationBadge from "../components/RecommendationBadge";
import SignalBreakdownCard from "../components/SignalBreakdownCard";
import StockBacktestMetrics from "../components/StockBacktestMetrics";
import VolumeChart from "../components/VolumeChart";
import { getStockBacktestWithSignal, getStockDetailWithSignal } from "../services/api";
import type { SignalTimeframe, StockBacktestResponse, StockDetailResponse } from "../types/app";

interface StockDetailProps {
  ticker: string | null;
  onOpenSignals: () => void;
}

function StockDetail({ ticker, onOpenSignals }: StockDetailProps) {
  const [timeframe, setTimeframe] = useState<SignalTimeframe>("daily");
  const [benchmarkTicker, setBenchmarkTicker] = useState("SPY");
  const [detail, setDetail] = useState<StockDetailResponse | null>(null);
  const [backtest, setBacktest] = useState<StockBacktestResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!ticker) return;
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([
      getStockDetailWithSignal(ticker, timeframe, benchmarkTicker, controller.signal),
      getStockBacktestWithSignal(ticker, timeframe, benchmarkTicker, controller.signal),
    ])
      .then(([detailResponse, backtestResponse]) => {
        if (!active) return;
        setDetail(detailResponse);
        setBacktest(backtestResponse);
      })
      .catch((requestError) => {
        if (!active) return;
        setError(requestError instanceof Error ? requestError.message : "Failed to load stock detail");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [benchmarkTicker, ticker, timeframe]);

  const backtestDrawdown = useMemo(
    () => backtest?.drawdown.map((row) => ({ date: row.date, drawdown: row.drawdown })) ?? [],
    [backtest],
  );

  if (!ticker) {
    return (
      <div className="panel p-8 text-center">
        <h1 className="text-2xl font-semibold text-slate-900">Pick a stock from the Signal Dashboard</h1>
        <p className="mt-3 text-sm text-slate-600">
          The stock detail page shows price and moving averages, volume confirmation, signal decomposition, and a stock-level signal backtest.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="panel bg-slate-900 px-6 py-5 text-white">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <button onClick={onOpenSignals} className="text-sm text-blue-200 underline">
              Back to Signal Dashboard
            </button>
            <h1 className="mt-3 text-3xl font-semibold">{ticker} Stock Detail</h1>
            <p className="mt-2 text-sm text-slate-300">
              Current signal breakdown, recommendation history, and a simple stock-level signal backtest.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-100">
              Timeframe
              <select
                value={timeframe}
                onChange={(event) => setTimeframe(event.target.value as SignalTimeframe)}
                className="mt-1 w-full rounded-xl border border-slate-500 bg-slate-800 px-3 py-2 text-white"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </label>
            <label className="text-sm font-medium text-slate-100">
              Benchmark
              <input
                value={benchmarkTicker}
                onChange={(event) => setBenchmarkTicker(event.target.value.toUpperCase())}
                className="mt-1 w-full rounded-xl border border-slate-500 bg-slate-800 px-3 py-2 text-white"
              />
            </label>
          </div>
        </div>
      </section>

      {loading && <div className="panel p-8 text-sm text-slate-600">Loading stock detail...</div>}
      {error && <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {detail && backtest && (
        <>
          <div className="panel flex flex-col gap-4 px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.18em] text-blue-700">Current Recommendation</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-900">
                {detail.ticker} <span className="text-slate-400">{detail.company_name}</span>
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Last price ${detail.last_price.toFixed(2)} | MA spread {(detail.ma_spread * 100).toFixed(2)}% | Relative volume {detail.relative_volume.toFixed(2)}x
              </p>
            </div>
            <RecommendationBadge recommendation={detail.recommendation} />
          </div>

          <div className="grid gap-6 2xl:grid-cols-2">
            <PriceMAChart data={detail.price_history} />
            <SignalBreakdownCard detail={detail} />
            <VolumeChart data={detail.volume_history} />
            <StockBacktestMetrics metrics={backtest.metrics} />
            <div className="panel p-5">
              <div className="mb-4">
                <h2 className="text-lg font-semibold text-slate-900">Recommendation History</h2>
                <p className="text-sm text-slate-500">Recent signal states for this stock.</p>
              </div>
              <div className="table-shell overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Recommendation</th>
                      <th className="px-4 py-3">Composite Score</th>
                      <th className="px-4 py-3">RAM</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.recommendation_history.slice().reverse().map((row) => (
                      <tr key={`${row.date}-${row.recommendation}`} className="border-t border-slate-100">
                        <td className="px-4 py-3">{row.date}</td>
                        <td className="px-4 py-3">
                          <RecommendationBadge recommendation={row.recommendation} />
                        </td>
                        <td className="px-4 py-3">{row.composite_score.toFixed(3)}</td>
                        <td className="px-4 py-3">{row.risk_adjusted_momentum.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="panel p-5">
              <div className="mb-4">
                <h2 className="text-lg font-semibold text-slate-900">Why This Recommendation</h2>
                <p className="text-sm text-slate-500">Narrative explanation tied to the current signal state.</p>
              </div>
              <div className="space-y-3 text-sm leading-6 text-slate-600">
                {(detail.notes ?? []).map((note) => (
                  <p key={note}>{note}</p>
                ))}
                <p>{backtest.positioning_rule}</p>
              </div>
            </div>
          </div>

          <DrawdownChart data={backtestDrawdown} />
        </>
      )}
    </div>
  );
}

export default StockDetail;
