import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { HoldingRow } from "../types/app";

interface LatestWeightsChartProps {
  data: HoldingRow[];
}

function LatestWeightsChart({ data }: LatestWeightsChartProps) {
  return (
    <div className="panel p-5">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-900">Latest Portfolio Weights</h2>
        <p className="text-sm text-slate-500">Current selected names and their target allocations.</p>
      </div>
      <div className="h-72">
        <ResponsiveContainer>
          <BarChart data={data}>
            <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" />
            <XAxis dataKey="ticker" />
            <YAxis tickFormatter={(value) => `${(value * 100).toFixed(0)}%`} />
            <Tooltip formatter={(value: number) => `${(value * 100).toFixed(2)}%`} />
            <Bar dataKey="weight" fill="#0f766e" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default LatestWeightsChart;
