import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TurnoverPoint } from "../types/app";

interface TurnoverChartProps {
  data: TurnoverPoint[];
}

function TurnoverChart({ data }: TurnoverChartProps) {
  return (
    <div className="panel p-5">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-900">Turnover by Rebalance</h2>
        <p className="text-sm text-slate-500">Traded notional implied by each rebalance event.</p>
      </div>
      <div className="h-72">
        <ResponsiveContainer>
          <BarChart data={data}>
            <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" />
            <XAxis dataKey="date" minTickGap={32} />
            <YAxis tickFormatter={(value) => `${(value * 100).toFixed(0)}%`} />
            <Tooltip formatter={(value: number) => `${(value * 100).toFixed(2)}%`} />
            <Bar dataKey="turnover" fill="#1d4ed8" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default TurnoverChart;
