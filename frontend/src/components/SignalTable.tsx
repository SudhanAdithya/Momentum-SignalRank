import RecommendationBadge from "./RecommendationBadge";
import type { SignalRow } from "../types/app";

interface SignalTableProps {
  rows: SignalRow[];
  sortKey: keyof SignalRow | "none";
  sortDirection: "asc" | "desc";
  onSort: (key: keyof SignalRow) => void;
  onSelectTicker: (ticker: string) => void;
}

function SignalTable({ rows, sortKey, sortDirection, onSort, onSelectTicker }: SignalTableProps) {
  const columns: { key: keyof SignalRow; label: string }[] = [
    { key: "rank", label: "Rank" },
    { key: "ticker", label: "Ticker" },
    { key: "company_name", label: "Company" },
    { key: "last_price", label: "Last Price" },
    { key: "ma_spread", label: "MA Spread %" },
    { key: "risk_adjusted_momentum", label: "RAM" },
    { key: "relative_strength", label: "Relative Strength" },
    { key: "relative_volume", label: "Rel Volume" },
    { key: "composite_score", label: "Composite Score" },
  ];

  return (
    <div className="panel p-5">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-900">Ranked Momentum Watchlist</h2>
        <p className="text-sm text-slate-500">Composite ranking with trend, relative strength, volume, and noise filters.</p>
      </div>

      <div className="table-shell overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className="cursor-pointer px-4 py-3" onClick={() => onSort(column.key)}>
                  {column.label}
                  {sortKey === column.key ? (sortDirection === "asc" ? " ↑" : " ↓") : ""}
                </th>
              ))}
              <th className="px-4 py-3">Recommendation</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.ticker} className="border-t border-slate-100 hover:bg-slate-50">
                <td className="px-4 py-3">{row.rank}</td>
                <td className="px-4 py-3">
                  <button className="font-semibold text-blue-700" onClick={() => onSelectTicker(row.ticker)}>
                    {row.ticker}
                  </button>
                </td>
                <td className="px-4 py-3 text-slate-700">{row.company_name}</td>
                <td className="px-4 py-3">${row.last_price.toFixed(2)}</td>
                <td className="px-4 py-3">{(row.ma_spread * 100).toFixed(2)}%</td>
                <td className="px-4 py-3">{row.risk_adjusted_momentum.toFixed(2)}</td>
                <td className="px-4 py-3">{(row.relative_strength * 100).toFixed(2)}%</td>
                <td className="px-4 py-3">{row.relative_volume.toFixed(2)}x</td>
                <td className="px-4 py-3">{row.composite_score.toFixed(3)}</td>
                <td className="px-4 py-3">
                  <RecommendationBadge recommendation={row.recommendation} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default SignalTable;

