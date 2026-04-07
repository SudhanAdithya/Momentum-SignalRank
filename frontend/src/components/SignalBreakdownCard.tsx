import RecommendationBadge from "./RecommendationBadge";
import type { StockDetailResponse } from "../types/app";

interface SignalBreakdownCardProps {
  detail: StockDetailResponse;
}

function SignalBreakdownCard({ detail }: SignalBreakdownCardProps) {
  const checks = detail.signal_breakdown.noise_filter_pass;
  return (
    <div className="panel p-5">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.18em] text-blue-700">Current Signal</p>
          <h2 className="mt-2 text-xl font-semibold text-slate-900">
            {detail.ticker} <span className="text-slate-400">{detail.company_name}</span>
          </h2>
        </div>
        <RecommendationBadge recommendation={detail.recommendation} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
          <p className="text-xs uppercase tracking-[0.15em] text-slate-500">Risk-Adjusted Momentum</p>
          <p className="mt-2 text-lg font-semibold">{detail.signal_breakdown.risk_adjusted_momentum.toFixed(2)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
          <p className="text-xs uppercase tracking-[0.15em] text-slate-500">Relative Strength</p>
          <p className="mt-2 text-lg font-semibold">{(detail.signal_breakdown.relative_strength * 100).toFixed(2)}%</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
          <p className="text-xs uppercase tracking-[0.15em] text-slate-500">MA Trend Rank</p>
          <p className="mt-2 text-lg font-semibold">{detail.signal_breakdown.ma_trend_score.toFixed(2)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
          <p className="text-xs uppercase tracking-[0.15em] text-slate-500">Relative Volume</p>
          <p className="mt-2 text-lg font-semibold">{detail.signal_breakdown.volume_confirmation.toFixed(2)}x</p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-slate-200 bg-white px-4 py-4">
        <p className="text-sm font-semibold text-slate-900">Noise Filter Checks</p>
        <ul className="mt-3 space-y-2 text-sm text-slate-600">
          <li>MA spread threshold: {checks.ma_spread_threshold ? "Pass" : "Fail"}</li>
          <li>Signal persistence: {checks.signal_persistence ? "Pass" : "Fail"}</li>
          <li>Bullish confirmation: {checks.bullish_confirmation ? "Pass" : "Fail"}</li>
          <li>Bearish confirmation: {checks.bearish_confirmation ? "Pass" : "Fail"}</li>
        </ul>
      </div>
    </div>
  );
}

export default SignalBreakdownCard;

