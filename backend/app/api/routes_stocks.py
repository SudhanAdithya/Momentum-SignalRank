from __future__ import annotations

import pandas as pd

from fastapi import APIRouter, HTTPException, Query

from app.core.config import DEFAULT_BENCHMARK
from app.services.signal_engine import build_signal_snapshot
from app.services.stock_backtester import run_stock_signal_backtest

router = APIRouter(prefix="/stocks", tags=["stocks"])


@router.get("/{ticker}")
def get_stock_detail(
    ticker: str,
    benchmark_ticker: str = DEFAULT_BENCHMARK,
    timeframe: str = Query(default="daily", pattern="^(daily|weekly|monthly)$"),
) -> dict:
    snapshot = build_signal_snapshot(benchmark_ticker=benchmark_ticker, timeframe=timeframe)
    table = snapshot["latest_table"]
    row = table[table["ticker"] == ticker.upper()]
    if row.empty:
        raise HTTPException(status_code=404, detail=f"Ticker {ticker} not found.")

    prices = snapshot["prices"][ticker.upper()].dropna().tail(260)
    volumes = snapshot["volumes"][ticker.upper()].dropna().reindex(prices.index).fillna(0.0)
    history = snapshot["history_table"]
    ticker_history = history[history["ticker"] == ticker.upper()].sort_values("date").tail(52)

    short_ma = snapshot["prices"][ticker.upper()].rolling(snapshot["settings"]["short_ma_window"]).mean().reindex(prices.index)
    long_ma = snapshot["prices"][ticker.upper()].rolling(snapshot["settings"]["long_ma_window"]).mean().reindex(prices.index)

    chart = pd.DataFrame(
        {
            "date": prices.index.strftime("%Y-%m-%d"),
            "price": prices.values,
            "short_ma": short_ma.values,
            "long_ma": long_ma.values,
        }
    )
    volume_chart = pd.DataFrame({"date": prices.index.strftime("%Y-%m-%d"), "volume": volumes.values})

    detail = row.iloc[0].to_dict()
    detail["date"] = pd.Timestamp(detail["date"]).strftime("%Y-%m-%d")
    detail["price_history"] = chart.to_dict(orient="records")
    detail["volume_history"] = volume_chart.to_dict(orient="records")
    recommendation_history = ticker_history[
        ["date", "recommendation", "composite_score", "risk_adjusted_momentum", "relative_strength", "relative_volume"]
    ].copy()
    recommendation_history["date"] = pd.to_datetime(recommendation_history["date"]).dt.strftime("%Y-%m-%d")
    detail["recommendation_history"] = recommendation_history.to_dict(orient="records")
    detail["signal_breakdown"] = {
        "risk_adjusted_momentum": detail["risk_adjusted_momentum"],
        "relative_strength": detail["relative_strength"],
        "ma_trend_score": detail["trend_rank"],
        "volume_confirmation": detail["relative_volume"],
        "noise_filter_pass": {
            "ma_spread_threshold": detail["ma_spread_filter"],
            "signal_persistence": detail["signal_persistence_pass"],
            "bullish_confirmation": detail["noise_filter_pass_long"],
            "bearish_confirmation": detail["noise_filter_pass_short"],
        },
    }
    return detail


@router.get("/{ticker}/backtest")
def get_stock_backtest(
    ticker: str,
    benchmark_ticker: str = DEFAULT_BENCHMARK,
    timeframe: str = Query(default="daily", pattern="^(daily|weekly|monthly)$"),
) -> dict:
    try:
        return run_stock_signal_backtest(ticker=ticker.upper(), benchmark_ticker=benchmark_ticker, timeframe=timeframe)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
