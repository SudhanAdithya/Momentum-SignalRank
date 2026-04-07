from __future__ import annotations

import pandas as pd

from app.core.config import TRADING_DAYS_PER_YEAR


def clean_price_panel(prices: pd.DataFrame, min_history_days: int) -> tuple[pd.DataFrame, list[str]]:
    dropped: list[str] = []
    usable_columns: list[str] = []

    for ticker in prices.columns:
        non_null_count = prices[ticker].notna().sum()
        if non_null_count < min_history_days:
            dropped.append(ticker)
            continue
        usable_columns.append(ticker)

    cleaned = prices[usable_columns].sort_index().copy()
    return cleaned, dropped


def compute_daily_returns(prices: pd.DataFrame) -> pd.DataFrame:
    return prices.pct_change().replace([float("inf"), float("-inf")], pd.NA)


def compute_momentum_scores(
    prices: pd.DataFrame,
    lookback_days: int,
    skip_recent_month: bool,
) -> pd.DataFrame:
    skip_days = 21 if skip_recent_month else 0
    start_prices = prices.shift(lookback_days + skip_days)
    end_prices = prices.shift(skip_days)
    scores = end_prices.divide(start_prices).subtract(1.0)
    return scores


def compute_rolling_volatility(daily_returns: pd.DataFrame, window: int = 21) -> pd.DataFrame:
    return daily_returns.rolling(window).std() * (TRADING_DAYS_PER_YEAR ** 0.5)

