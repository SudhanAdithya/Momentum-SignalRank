import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DrawdownPoint } from "../types/app";

interface DrawdownChartProps {
  data: DrawdownPoint[];
}

function DrawdownChart({ data }: DrawdownChartProps) {
  return (
    <div className="panel p-5">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-900">Drawdown</h2>
        <p className="text-sm text-slate-500">Peak-to-trough losses on the net equity curve.</p>
      </div>
      <div className="h-72">
        <ResponsiveContainer>
          <AreaChart data={data}>
            <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" />
            <XAxis dataKey="date" minTickGap={32} />
            <YAxis tickFormatter={(value) => `${(value * 100).toFixed(0)}%`} />
            <Tooltip formatter={(value: number) => `${(value * 100).toFixed(2)}%`} />
            <Area type="monotone" dataKey="drawdown" stroke="#dc2626" fill="#fecaca" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default DrawdownChart;
