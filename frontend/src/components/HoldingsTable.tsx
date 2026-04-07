import RecommendationBadge from "./RecommendationBadge";
import type { HoldingRow } from "../types/app";

interface HoldingsTableProps {
  holdings: HoldingRow[];
  rebalanceDate: string;
  onRebalanceDateChange: (value: string) => void;
}

function HoldingsTable({ holdings, rebalanceDate, onRebalanceDateChange }: HoldingsTableProps) {
  const availableDates = Array.from(new Set(holdings.map((row) => row.rebalance_date))).sort().reverse();
  const filteredRows = rebalanceDate ? holdings.filter((row) => row.rebalance_date === rebalanceDate) : holdings;

  return (
    <div className="panel p-5">
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Holdings by Rebalance</h2>
          <p className="text-sm text-slate-500">Composite score, recommendation, and next-period return for each selected holding.</p>
        </div>
        <label className="text-sm font-medium text-slate-700">
          Rebalance Date
          <select
            value={rebalanceDate}
            onChange={(event) => onRebalanceDateChange(event.target.value)}
            className="ml-0 mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 md:ml-3 md:w-56"
          >
            {availableDates.map((date) => (
              <option key={date} value={date}>
                {date}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="table-shell overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-3">Rebalance Date</th>
              <th className="px-4 py-3">Ticker</th>
              <th className="px-4 py-3">Composite Score</th>
              <th className="px-4 py-3">Momentum Score</th>
              <th className="px-4 py-3">Recommendation</th>
              <th className="px-4 py-3">Weight</th>
              <th className="px-4 py-3">Next-Period Return</th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.map((row) => (
              <tr key={`${row.rebalance_date}-${row.ticker}`} className="border-t border-slate-100">
                <td className="px-4 py-3">{row.rebalance_date}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{row.ticker}</td>
                <td className="px-4 py-3">{row.composite_score.toFixed(3)}</td>
                <td className="px-4 py-3">{row.momentum_score.toFixed(2)}</td>
                <td className="px-4 py-3">
                  <RecommendationBadge recommendation={row.recommendation} />
                </td>
                <td className="px-4 py-3">{(row.weight * 100).toFixed(2)}%</td>
                <td className="px-4 py-3">
                  {row.next_period_return !== undefined && row.next_period_return !== null
                    ? `${(row.next_period_return * 100).toFixed(2)}%`
                    : "n/a"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default HoldingsTable;

