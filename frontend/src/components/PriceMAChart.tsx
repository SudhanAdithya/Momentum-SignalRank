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

interface PriceMAChartProps {
  data: { date: string; price: number; short_ma: number; long_ma: number }[];
}

function PriceMAChart({ data }: PriceMAChartProps) {
  return (
    <div className="panel p-5">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-900">Price with Trend Overlay</h2>
        <p className="text-sm text-slate-500">Price series with short and long moving averages.</p>
      </div>
      <div className="h-80">
        <ResponsiveContainer>
          <LineChart data={data}>
            <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" />
            <XAxis dataKey="date" minTickGap={32} />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="price" stroke="#0f172a" dot={false} strokeWidth={2.2} />
            <Line type="monotone" dataKey="short_ma" stroke="#1d4ed8" dot={false} strokeWidth={2.2} />
            <Line type="monotone" dataKey="long_ma" stroke="#0f766e" dot={false} strokeWidth={2.2} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default PriceMAChart;

