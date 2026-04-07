import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { EquityPoint } from "../types/app";

interface EquityCurveChartProps {
  data: EquityPoint[];
}

function EquityCurveChart({ data }: EquityCurveChartProps) {
  return (
    <div className="panel p-5">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-900">Cumulative Return</h2>
        <p className="text-sm text-slate-500">Net and gross strategy performance versus benchmark.</p>
      </div>
      <div className="h-80">
        <ResponsiveContainer>
          <LineChart data={data}>
            <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" />
            <XAxis dataKey="date" minTickGap={32} />
            <YAxis tickFormatter={(value) => `${(value * 100).toFixed(0)}%`} />
            <Tooltip formatter={(value: number) => `${(value * 100).toFixed(2)}%`} />
            <Legend />
            <Line type="monotone" dataKey="portfolio_cumulative" stroke="#0f766e" dot={false} name="Portfolio Net" strokeWidth={2.5} />
            <Line type="monotone" dataKey="portfolio_gross_cumulative" stroke="#1d4ed8" dot={false} name="Portfolio Gross" strokeWidth={2.5} />
            <Line type="monotone" dataKey="benchmark_cumulative" stroke="#c2410c" dot={false} name="Benchmark" strokeWidth={2.5} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default EquityCurveChart;
