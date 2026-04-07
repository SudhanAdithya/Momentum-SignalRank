from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query

from app.core.config import DEFAULT_BENCHMARK, DEFAULT_UNIVERSE_NAME
from app.services.data_loader import load_universe_metadata
from app.services.signal_engine import build_signal_snapshot

router = APIRouter()


def _serialize_dates(records: list[dict]) -> list[dict]:
    serialized: list[dict] = []
    for record in records:
        row = dict(record)
        if "date" in row and hasattr(row["date"], "strftime"):
            row["date"] = row["date"].strftime("%Y-%m-%d")
        serialized.append(row)
    return serialized


@router.get("/health")
def health() -> dict:
    return {"status": "ok"}


@router.get("/universe")
def get_universe(name: str = DEFAULT_UNIVERSE_NAME) -> dict:
    metadata = load_universe_metadata(name)
    return {"name": name, "tickers": metadata.to_dict(orient="records")}


@router.get("/signals/latest")
def get_latest_signals(
    universe: str = DEFAULT_UNIVERSE_NAME,
    benchmark_ticker: str = DEFAULT_BENCHMARK,
    timeframe: str = Query(default="daily", pattern="^(daily|weekly|monthly)$"),
) -> dict:
    snapshot = build_signal_snapshot(
        universe=universe,
        benchmark_ticker=benchmark_ticker,
        timeframe=timeframe,
        include_history=False,
    )
    table = snapshot["latest_table"].copy()

    top_signals = table.head(5)[["ticker", "company_name", "composite_score", "recommendation"]].to_dict(orient="records")
    strongest_shorts = table.sort_values("composite_score", ascending=True).head(5)[
        ["ticker", "company_name", "composite_score", "recommendation"]
    ].to_dict(orient="records")

    explanation = {
        "composite_formula": "0.45 * RAM rank + 0.25 * Relative Strength rank + 0.20 * MA Trend rank + 0.10 * Volume rank",
        "noise_filters": [
            "MA spread threshold filters out tiny short-vs-long MA gaps.",
            "Long MA slope must agree with trend direction.",
            "Signal persistence requires the trend condition to hold for multiple periods.",
            "A volatility cap filters out extremely noisy names.",
        ],
        "recommendation_logic": [
            "Strong Long requires a high composite score plus all bullish confirmation filters.",
            "Long requires a positive composite score with trend confirmation.",
            "Neutral captures mixed or weak signals.",
            "Short and Strong Short require bearish composite scores and bearish confirmation filters.",
        ],
    }

    return {
        "as_of_date": snapshot["latest_date"].strftime("%Y-%m-%d"),
        "benchmark_ticker": snapshot["benchmark_ticker"],
        "data_source": snapshot["data_source"],
        "dropped_tickers": snapshot["dropped_tickers"],
        "rows": _serialize_dates(table.to_dict(orient="records")),
        "top_signals": _serialize_dates(top_signals),
        "strongest_shorts": _serialize_dates(strongest_shorts),
        "explanation": explanation,
    }


@router.get("/signals/{ticker}")
def get_signal_detail(
    ticker: str,
    universe: str = DEFAULT_UNIVERSE_NAME,
    benchmark_ticker: str = DEFAULT_BENCHMARK,
    timeframe: str = Query(default="daily", pattern="^(daily|weekly|monthly)$"),
) -> dict:
    snapshot = build_signal_snapshot(universe=universe, benchmark_ticker=benchmark_ticker, timeframe=timeframe)
    table = snapshot["latest_table"]
    row = table[table["ticker"] == ticker.upper()]
    if row.empty:
        raise HTTPException(status_code=404, detail=f"Ticker {ticker} not found in current signal table.")
    detail = row.iloc[0].to_dict()
    if hasattr(detail.get("date"), "strftime"):
        detail["date"] = detail["date"].strftime("%Y-%m-%d")
    return detail


@router.get("/signals/{ticker}/history")
def get_signal_history(
    ticker: str,
    universe: str = DEFAULT_UNIVERSE_NAME,
    benchmark_ticker: str = DEFAULT_BENCHMARK,
    timeframe: str = Query(default="daily", pattern="^(daily|weekly|monthly)$"),
) -> list[dict]:
    snapshot = build_signal_snapshot(universe=universe, benchmark_ticker=benchmark_ticker, timeframe=timeframe)
    history = snapshot["history_table"]
    ticker_history = history[history["ticker"] == ticker.upper()].sort_values("date")
    if ticker_history.empty:
        raise HTTPException(status_code=404, detail=f"No signal history found for {ticker}.")
    return _serialize_dates(ticker_history.to_dict(orient="records"))
