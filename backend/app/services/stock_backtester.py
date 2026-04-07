from __future__ import annotations

import pandas as pd

from app.services.metrics import compute_drawdown_series, compute_performance_metrics
from app.services.signal_engine import build_signal_snapshot


POSITION_MAP = {
    "Strong Long": 1.0,
    "Long": 1.0,
    "Neutral": 0.0,
    "Short": -1.0,
    "Strong Short": -1.0,
}


def run_stock_signal_backtest(
    ticker: str,
    benchmark_ticker: str,
    timeframe: str,
    start_date: str | None = None,
    end_date: str | None = None,
) -> dict:
    snapshot = build_signal_snapshot(
        benchmark_ticker=benchmark_ticker,
        timeframe=timeframe,
        start_date=start_date,
        end_date=end_date,
    )
    prices = snapshot["prices"]
    benchmark_prices = snapshot["benchmark_prices"]
    history = snapshot["history_table"]

    if ticker not in prices.columns:
        raise ValueError(f"Ticker {ticker} is not available in the universe.")

    ticker_history = history[history["ticker"] == ticker].sort_values("date").copy()
    ticker_prices = prices[ticker].dropna().copy()
    ticker_returns = ticker_prices.pct_change().fillna(0.0)
    benchmark_returns = benchmark_prices.reindex(ticker_returns.index).pct_change().fillna(0.0)

    signal_positions = ticker_history.set_index("date")["recommendation"].map(POSITION_MAP)
    signal_positions = signal_positions.reindex(ticker_returns.index).ffill().fillna(0.0)
    strategy_returns = signal_positions.shift(1).fillna(0.0) * ticker_returns

    equity_curve = pd.DataFrame(
        {
            "date": ticker_returns.index,
            "strategy_cumulative": (1 + strategy_returns).cumprod() - 1.0,
            "stock_cumulative": (1 + ticker_returns).cumprod() - 1.0,
            "benchmark_cumulative": (1 + benchmark_returns).cumprod() - 1.0,
            "position": signal_positions.values,
        }
    )
    drawdown = pd.DataFrame(
        {
            "date": ticker_returns.index,
            "drawdown": compute_drawdown_series(strategy_returns).values,
        }
    )
    metrics = compute_performance_metrics(strategy_returns, benchmark_series=benchmark_returns)

    recent_history = (
        ticker_history[["date", "recommendation", "composite_score", "risk_adjusted_momentum", "relative_strength", "relative_volume"]]
        .tail(24)
        .assign(date=lambda frame: pd.to_datetime(frame["date"]).dt.strftime("%Y-%m-%d"))
        .to_dict(orient="records")
    )

    return {
        "ticker": ticker,
        "metrics": metrics,
        "equity_curve": equity_curve.to_dict(orient="records"),
        "drawdown": drawdown.to_dict(orient="records"),
        "recommendation_history": recent_history,
        "positioning_rule": "Long on Long/Strong Long, short on Short/Strong Short, flat on Neutral. Position changes use prior signal to avoid look-ahead bias.",
    }
