import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { RollingVolatilityPoint } from "../types/app";

interface RollingVolatilityChartProps {
  data: RollingVolatilityPoint[];
}

function RollingVolatilityChart({ data }: RollingVolatilityChartProps) {
  return (
    <div className="panel p-5">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-900">Rolling Volatility</h2>
        <p className="text-sm text-slate-500">Average 21-day annualized volatility across the portfolio universe.</p>
      </div>
      <div className="h-72">
        <ResponsiveContainer>
          <LineChart data={data}>
            <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" />
            <XAxis dataKey="date" minTickGap={32} />
            <YAxis tickFormatter={(value) => `${(value * 100).toFixed(0)}%`} />
            <Tooltip formatter={(value: number) => `${(value * 100).toFixed(2)}%`} />
            <Line type="monotone" dataKey="rolling_volatility" stroke="#7c3aed" dot={false} strokeWidth={2.5} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default RollingVolatilityChart;
