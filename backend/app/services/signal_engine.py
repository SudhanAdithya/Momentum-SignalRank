from __future__ import annotations

from datetime import date
import copy
import time

import pandas as pd

from app.core.config import DEFAULT_BENCHMARK, DEFAULT_SIGNAL_START_DATE, DEFAULT_UNIVERSE_NAME
from app.services.data_loader import load_market_data_with_benchmark, load_universe_metadata
from app.services.indicators import (
    clean_price_panel,
    clean_volume_panel,
    compute_daily_returns,
    compute_moving_average_features,
    compute_persistence,
    compute_risk_adjusted_momentum,
    compute_relative_strength,
    compute_volume_confirmation,
    cross_sectional_rank,
)


DEFAULT_SIGNAL_SETTINGS = {
    "lookback_days": 126,
    "volatility_window": 63,
    "skip_recent_month": False,
    "short_ma_window": 20,
    "long_ma_window": 100,
    "ma_slope_window": 10,
    "ma_spread_threshold": 0.01,
    "signal_persistence_days": 5,
    "volatility_cap": 0.75,
}

SNAPSHOT_CACHE_TTL_SECONDS = 120
_snapshot_cache: dict[tuple, tuple[float, dict]] = {}


def _timeframe_rule(timeframe: str) -> str | None:
    if timeframe == "weekly":
        return "W-FRI"
    if timeframe == "monthly":
        return "M"
    return None


def _sample_dates(index: pd.DatetimeIndex, timeframe: str) -> list[pd.Timestamp]:
    if timeframe == "daily":
        return [pd.Timestamp(value) for value in index]
    series = index.to_series()
    sampled = series.groupby(index.to_period(_timeframe_rule(timeframe))).last()
    return [pd.Timestamp(value) for value in sampled.tolist()]


def _latest_trading_date(index: pd.DatetimeIndex) -> pd.Timestamp:
    return pd.Timestamp(index.max())


def _compose_notes(row: pd.Series) -> list[str]:
    notes = []
    direction = "bullish" if row["noise_filter_pass_long"] else "bearish" if row["noise_filter_pass_short"] else "mixed"
    notes.append(f"Trend regime is currently {direction}.")
    notes.append(
        f"MA spread threshold {'passed' if row['ma_spread_filter'] else 'failed'} and signal persistence is {'active' if row['signal_persistence_pass'] else 'not yet established'}."
    )
    notes.append(
        f"Relative strength is {row['relative_strength']:.2%} versus the benchmark and relative volume is {row['relative_volume']:.2f}x."
    )
    return notes


def _recommendation_from_row(row: pd.Series) -> str:
    score = row["composite_score"]
    if row["noise_filter_pass_long"] and score >= 0.78:
        return "Strong Long"
    if row["noise_filter_pass_long"] and score >= 0.60:
        return "Long"
    if row["noise_filter_pass_short"] and score <= 0.22:
        return "Strong Short"
    if row["noise_filter_pass_short"] and score <= 0.40:
        return "Short"
    return "Neutral"


def _signal_strength(recommendation: str) -> int:
    mapping = {
        "Strong Long": 5,
        "Long": 4,
        "Neutral": 3,
        "Short": 2,
        "Strong Short": 1,
    }
    return mapping[recommendation]


def build_signal_snapshot(
    universe: str = DEFAULT_UNIVERSE_NAME,
    benchmark_ticker: str = DEFAULT_BENCHMARK,
    timeframe: str = "daily",
    start_date: str | None = None,
    end_date: str | None = None,
    refresh: bool = False,
    settings_override: dict | None = None,
    include_history: bool = True,
) -> dict:
    settings = {**DEFAULT_SIGNAL_SETTINGS, **(settings_override or {})}
    cache_key = (
        universe,
        benchmark_ticker.upper(),
        timeframe,
        start_date or DEFAULT_SIGNAL_START_DATE,
        end_date or date.today().isoformat(),
        refresh,
        include_history,
        tuple(sorted(settings.items())),
    )
    now = time.time()
    if not refresh:
        cached = _snapshot_cache.get(cache_key)
        if cached and now - cached[0] < SNAPSHOT_CACHE_TTL_SECONDS:
            return copy.deepcopy(cached[1])
    universe_metadata = load_universe_metadata(universe)
    tickers = universe_metadata["ticker"].tolist()
    start = start_date or DEFAULT_SIGNAL_START_DATE
    end = end_date or date.today().isoformat()

    prices, volumes, benchmark_prices, data_source = load_market_data_with_benchmark(
        tickers=tickers,
        benchmark_ticker=benchmark_ticker,
        start_date=start,
        end_date=end,
        refresh=refresh,
    )

    min_history = settings["lookback_days"] + settings["long_ma_window"] + 21
    prices, dropped = clean_price_panel(prices, min_history_days=min_history)
    volumes = clean_volume_panel(volumes, prices.columns.tolist())
    universe_metadata = universe_metadata[universe_metadata["ticker"].isin(prices.columns)].reset_index(drop=True)

    trailing_return, rolling_volatility, risk_adjusted_momentum = compute_risk_adjusted_momentum(
        prices=prices,
        lookback_days=settings["lookback_days"],
        volatility_window=settings["volatility_window"],
        skip_recent_month=settings["skip_recent_month"],
    )
    relative_strength, benchmark_lookback_return = compute_relative_strength(
        prices=prices,
        benchmark_prices=benchmark_prices,
        lookback_days=settings["lookback_days"],
        skip_recent_month=settings["skip_recent_month"],
    )
    short_ma, long_ma, ma_spread, ma_slope = compute_moving_average_features(
        prices=prices,
        short_window=settings["short_ma_window"],
        long_window=settings["long_ma_window"],
        slope_window=settings["ma_slope_window"],
    )
    average_volume, relative_volume = compute_volume_confirmation(volumes, window=20)

    ma_spread_filter = ma_spread.abs() >= settings["ma_spread_threshold"]
    bullish_persistence = compute_persistence(ma_spread > settings["ma_spread_threshold"], settings["signal_persistence_days"])
    bearish_persistence = compute_persistence(ma_spread < -settings["ma_spread_threshold"], settings["signal_persistence_days"])
    volatility_filter = rolling_volatility <= settings["volatility_cap"]

    trend_component = 0.7 * cross_sectional_rank(ma_spread, ascending=True) + 0.3 * cross_sectional_rank(ma_slope, ascending=True)
    ram_rank = cross_sectional_rank(risk_adjusted_momentum, ascending=True)
    rs_rank = cross_sectional_rank(relative_strength, ascending=True)
    volume_rank = cross_sectional_rank(relative_volume.clip(upper=5), ascending=True)

    composite_score = (
        0.45 * ram_rank
        + 0.25 * rs_rank
        + 0.20 * trend_component
        + 0.10 * volume_rank
    )
    composite_centered = composite_score * 2.0 - 1.0

    bullish_filters = ma_spread_filter & (ma_slope > 0) & bullish_persistence & volatility_filter
    bearish_filters = ma_spread_filter & (ma_slope < 0) & bearish_persistence & volatility_filter

    sampled_dates = _sample_dates(prices.index, timeframe)
    target_dates = sampled_dates if include_history else sampled_dates[-1:]
    rows: list[dict] = []
    for current_date in target_dates:
        if current_date not in prices.index:
            continue
        date_rows: list[dict] = []
        for ticker in prices.columns:
            row = {
                "date": current_date,
                "ticker": ticker,
                "last_price": float(prices.at[current_date, ticker]) if pd.notna(prices.at[current_date, ticker]) else None,
                "short_ma": float(short_ma.at[current_date, ticker]) if pd.notna(short_ma.at[current_date, ticker]) else None,
                "long_ma": float(long_ma.at[current_date, ticker]) if pd.notna(long_ma.at[current_date, ticker]) else None,
                "ma_spread": float(ma_spread.at[current_date, ticker]) if pd.notna(ma_spread.at[current_date, ticker]) else None,
                "ma_slope": float(ma_slope.at[current_date, ticker]) if pd.notna(ma_slope.at[current_date, ticker]) else None,
                "momentum_return": float(trailing_return.at[current_date, ticker]) if pd.notna(trailing_return.at[current_date, ticker]) else None,
                "risk_adjusted_momentum": float(risk_adjusted_momentum.at[current_date, ticker]) if pd.notna(risk_adjusted_momentum.at[current_date, ticker]) else None,
                "relative_strength": float(relative_strength.at[current_date, ticker]) if pd.notna(relative_strength.at[current_date, ticker]) else None,
                "relative_volume": float(relative_volume.at[current_date, ticker]) if pd.notna(relative_volume.at[current_date, ticker]) else None,
                "rolling_volatility": float(rolling_volatility.at[current_date, ticker]) if pd.notna(rolling_volatility.at[current_date, ticker]) else None,
                "composite_score": float(composite_score.at[current_date, ticker]) if pd.notna(composite_score.at[current_date, ticker]) else None,
                "score_centered": float(composite_centered.at[current_date, ticker]) if pd.notna(composite_centered.at[current_date, ticker]) else None,
                "ram_rank": float(ram_rank.at[current_date, ticker]) if pd.notna(ram_rank.at[current_date, ticker]) else None,
                "rs_rank": float(rs_rank.at[current_date, ticker]) if pd.notna(rs_rank.at[current_date, ticker]) else None,
                "trend_rank": float(trend_component.at[current_date, ticker]) if pd.notna(trend_component.at[current_date, ticker]) else None,
                "volume_rank": float(volume_rank.at[current_date, ticker]) if pd.notna(volume_rank.at[current_date, ticker]) else None,
                "ma_spread_filter": bool(ma_spread_filter.at[current_date, ticker]) if pd.notna(ma_spread_filter.at[current_date, ticker]) else False,
                "signal_persistence_pass": bool(bullish_persistence.at[current_date, ticker] or bearish_persistence.at[current_date, ticker]) if pd.notna(bullish_persistence.at[current_date, ticker]) else False,
                "noise_filter_pass_long": bool(bullish_filters.at[current_date, ticker]) if pd.notna(bullish_filters.at[current_date, ticker]) else False,
                "noise_filter_pass_short": bool(bearish_filters.at[current_date, ticker]) if pd.notna(bearish_filters.at[current_date, ticker]) else False,
            }
            if row["composite_score"] is None:
                continue
            date_rows.append(row)

        if date_rows:
            date_frame = pd.DataFrame(date_rows)
            date_frame["recommendation"] = date_frame.apply(_recommendation_from_row, axis=1)
            date_frame["signal_strength"] = date_frame["recommendation"].map(_signal_strength)
            date_frame["rank"] = date_frame["composite_score"].rank(ascending=False, method="first").astype(int)
            rows.extend(date_frame.to_dict(orient="records"))

    latest_date = sampled_dates[-1] if sampled_dates else _latest_trading_date(prices.index)
    latest_table = pd.DataFrame([row for row in rows if pd.Timestamp(row["date"]) == latest_date])
    latest_table = latest_table.merge(universe_metadata, on="ticker", how="left")
    latest_table["company_name"] = latest_table["company_name"].fillna(latest_table["ticker"])
    latest_table["sector"] = latest_table["sector"].fillna("Unknown")
    latest_table["notes"] = latest_table.apply(_compose_notes, axis=1)
    latest_table = latest_table.sort_values(["composite_score", "ticker"], ascending=[False, True]).reset_index(drop=True)

    history_table = pd.DataFrame(rows)
    if include_history and not history_table.empty:
        history_table = history_table.merge(universe_metadata, on="ticker", how="left")
        history_table["company_name"] = history_table["company_name"].fillna(history_table["ticker"])
        history_table["sector"] = history_table["sector"].fillna("Unknown")
    elif not include_history:
        history_table = pd.DataFrame()

    result = {
        "latest_date": latest_date,
        "latest_table": latest_table,
        "history_table": history_table,
        "prices": prices,
        "volumes": volumes,
        "benchmark_prices": benchmark_prices,
        "dropped_tickers": dropped,
        "data_source": data_source,
        "benchmark_ticker": benchmark_ticker.upper(),
        "settings": settings,
    }
    _snapshot_cache[cache_key] = (now, result)
    return copy.deepcopy(result)
