import type {
  DrawdownPoint,
  EquityPoint,
  HoldingRow,
  PortfolioConfig,
  PortfolioDashboardData,
  PortfolioRunResponse,
  RollingVolatilityPoint,
  SignalDashboardResponse,
  SignalTimeframe,
  StockBacktestResponse,
  StockDetailResponse,
  SummaryPayload,
  TradeRow,
  TurnoverPoint,
} from "../types/app";

const API_BASE = "http://127.0.0.1:8001";
const REQUEST_TIMEOUT_MS = 12000;

interface RequestJsonOptions extends RequestInit {
  signal?: AbortSignal;
}

async function requestJson<T>(path: string, options?: RequestJsonOptions): Promise<T> {
  const controller = new AbortController();
  const timeoutSignal = controller.signal;
  const requestSignal = options?.signal;
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: {
        "Content-Type": "application/json",
      },
      ...options,
      signal: requestSignal ?? timeoutSignal,
    });
  } catch (error) {
    window.clearTimeout(timeout);
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("The request took too long. Please refresh and try again.");
    }
    throw error;
  }

  window.clearTimeout(timeout);

  if (!response.ok) {
    const errorPayload = await response.json().catch(() => ({ detail: "Request failed" }));
    throw new Error(errorPayload.detail ?? "Request failed");
  }
  return response.json() as Promise<T>;
}

export function getLatestSignals(timeframe: SignalTimeframe, benchmarkTicker: string) {
  return requestJson<SignalDashboardResponse>(
    `/signals/latest?timeframe=${timeframe}&benchmark_ticker=${encodeURIComponent(benchmarkTicker)}`,
  );
}

export function getLatestSignalsWithSignal(
  timeframe: SignalTimeframe,
  benchmarkTicker: string,
  signal: AbortSignal,
) {
  return requestJson<SignalDashboardResponse>(
    `/signals/latest?timeframe=${timeframe}&benchmark_ticker=${encodeURIComponent(benchmarkTicker)}`,
    { signal },
  );
}

export function getSignalHistory(ticker: string, timeframe: SignalTimeframe, benchmarkTicker: string) {
  return requestJson<StockDetailResponse["recommendation_history"]>(
    `/signals/${ticker}/history?timeframe=${timeframe}&benchmark_ticker=${encodeURIComponent(benchmarkTicker)}`,
  );
}

export function getStockDetail(ticker: string, timeframe: SignalTimeframe, benchmarkTicker: string) {
  return requestJson<StockDetailResponse>(
    `/stocks/${ticker}?timeframe=${timeframe}&benchmark_ticker=${encodeURIComponent(benchmarkTicker)}`,
  );
}

export function getStockDetailWithSignal(
  ticker: string,
  timeframe: SignalTimeframe,
  benchmarkTicker: string,
  signal: AbortSignal,
) {
  return requestJson<StockDetailResponse>(
    `/stocks/${ticker}?timeframe=${timeframe}&benchmark_ticker=${encodeURIComponent(benchmarkTicker)}`,
    { signal },
  );
}

export function getStockBacktest(ticker: string, timeframe: SignalTimeframe, benchmarkTicker: string) {
  return requestJson<StockBacktestResponse>(
    `/stocks/${ticker}/backtest?timeframe=${timeframe}&benchmark_ticker=${encodeURIComponent(benchmarkTicker)}`,
  );
}

export function getStockBacktestWithSignal(
  ticker: string,
  timeframe: SignalTimeframe,
  benchmarkTicker: string,
  signal: AbortSignal,
) {
  return requestJson<StockBacktestResponse>(
    `/stocks/${ticker}/backtest?timeframe=${timeframe}&benchmark_ticker=${encodeURIComponent(benchmarkTicker)}`,
    { signal },
  );
}

export async function runPortfolioBacktest(config: PortfolioConfig): Promise<PortfolioDashboardData> {
  const run = await requestJson<PortfolioRunResponse>("/portfolio/backtest/run", {
    method: "POST",
    body: JSON.stringify(config),
  });

  const [summary, equityCurve, drawdown, holdings, trades, turnover, rollingVolatility] =
    await Promise.all([
      requestJson<SummaryPayload>(`/portfolio/backtest/${run.run_id}/summary`),
      requestJson<EquityPoint[]>(`/portfolio/backtest/${run.run_id}/equity-curve`),
      requestJson<DrawdownPoint[]>(`/portfolio/backtest/${run.run_id}/drawdown`),
      requestJson<HoldingRow[]>(`/portfolio/backtest/${run.run_id}/holdings`),
      requestJson<TradeRow[]>(`/portfolio/backtest/${run.run_id}/trades`),
      requestJson<TurnoverPoint[]>(`/portfolio/backtest/${run.run_id}/turnover`),
      requestJson<RollingVolatilityPoint[]>(`/portfolio/backtest/${run.run_id}/rolling-volatility`),
    ]);

  return { summary, equityCurve, drawdown, holdings, trades, turnover, rollingVolatility };
}
