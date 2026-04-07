import { useEffect, useMemo, useState } from "react";
import PortfolioBacktest from "./pages/PortfolioBacktest";
import SignalDashboard from "./pages/SignalDashboard";
import StockDetail from "./pages/StockDetail";

type AppRoute =
  | { page: "signals" }
  | { page: "stock"; ticker: string }
  | { page: "portfolio" };

function parseHashRoute(): AppRoute {
  const hash = window.location.hash.replace(/^#/, "") || "/signals";
  const parts = hash.split("/").filter(Boolean);
  if (parts[0] === "portfolio") return { page: "portfolio" };
  if (parts[0] === "stocks" && parts[1]) return { page: "stock", ticker: parts[1].toUpperCase() };
  return { page: "signals" };
}

function navigate(path: string) {
  window.location.hash = path;
}

function App() {
  const [route, setRoute] = useState<AppRoute>(parseHashRoute());

  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const title = useMemo(() => {
    if (route.page === "signals") return "Signal Dashboard";
    if (route.page === "portfolio") return "Portfolio Backtest";
    return `Stock Detail: ${route.ticker}`;
  }, [route]);

  return (
    <main className="mx-auto flex min-h-screen max-w-[1600px] flex-col gap-6 px-4 py-6 lg:px-8">
      <header className="panel flex flex-col gap-4 px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-blue-700">Momentum Trading Automation</p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900">{title}</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Quant research and trader decision-support prototype combining a momentum ranking dashboard, stock-level signal analytics, and a portfolio backtesting layer.
          </p>
        </div>
        <nav className="flex flex-wrap gap-3">
          <button
            className={`rounded-2xl px-4 py-2 text-sm font-semibold ${route.page === "signals" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"}`}
            onClick={() => navigate("/signals")}
          >
            Signal Dashboard
          </button>
          <button
            className={`rounded-2xl px-4 py-2 text-sm font-semibold ${route.page === "portfolio" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"}`}
            onClick={() => navigate("/portfolio")}
          >
            Portfolio Backtest
          </button>
          <button
            className={`rounded-2xl px-4 py-2 text-sm font-semibold ${route.page === "stock" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"}`}
            onClick={() => navigate(route.page === "stock" ? `/stocks/${route.ticker}` : "/stocks/AAPL")}
          >
            Stock Detail
          </button>
        </nav>
      </header>

      {route.page === "signals" && (
        <SignalDashboard onOpenStock={(ticker) => navigate(`/stocks/${ticker}`)} />
      )}
      {route.page === "stock" && (
        <StockDetail ticker={route.ticker} onOpenSignals={() => navigate("/signals")} />
      )}
      {route.page === "portfolio" && <PortfolioBacktest />}
    </main>
  );
}

export default App;
