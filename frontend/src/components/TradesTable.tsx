import type { TradeRow } from "../types/app";

interface TradesTableProps {
  trades: TradeRow[];
}

function TradesTable({ trades }: TradesTableProps) {
  return (
    <div className="panel p-5">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-900">Trades</h2>
        <p className="text-sm text-slate-500">Target weight changes and estimated transaction cost by rebalance.</p>
      </div>

      <div className="table-shell overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Ticker</th>
              <th className="px-4 py-3">Old Weight</th>
              <th className="px-4 py-3">New Weight</th>
              <th className="px-4 py-3">Weight Change</th>
              <th className="px-4 py-3">Turnover Contribution</th>
              <th className="px-4 py-3">Est. Tx Cost</th>
            </tr>
          </thead>
          <tbody>
            {trades.slice(0, 250).map((row, index) => (
              <tr key={`${row.date}-${row.ticker}-${index}`} className="border-t border-slate-100">
                <td className="px-4 py-3">{row.date}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{row.ticker}</td>
                <td className="px-4 py-3">{(row.old_weight * 100).toFixed(2)}%</td>
                <td className="px-4 py-3">{(row.new_weight * 100).toFixed(2)}%</td>
                <td className="px-4 py-3">{(row.weight_change * 100).toFixed(2)}%</td>
                <td className="px-4 py-3">{(row.turnover_contribution * 100).toFixed(2)}%</td>
                <td className="px-4 py-3">{(row.estimated_transaction_cost * 100).toFixed(3)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default TradesTable;
