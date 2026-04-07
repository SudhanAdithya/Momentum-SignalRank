from __future__ import annotations

import numpy as np
import pandas as pd

from app.core.config import TRADING_DAYS_PER_YEAR


def clean_price_panel(prices: pd.DataFrame, min_history_days: int) -> tuple[pd.DataFrame, list[str]]:
    dropped: list[str] = []
    keep: list[str] = []
    for ticker in prices.columns:
        if prices[ticker].notna().sum() < min_history_days:
            dropped.append(ticker)
        else:
            keep.append(ticker)
    return prices[keep].sort_index().copy(), dropped


def clean_volume_panel(volumes: pd.DataFrame, tickers: list[str]) -> pd.DataFrame:
    cleaned = volumes.reindex(columns=tickers).sort_index().copy()
    return cleaned.ffill().fillna(0.0)


def compute_daily_returns(prices: pd.DataFrame) -> pd.DataFrame:
    return prices.pct_change().replace([np.inf, -np.inf], np.nan)


def compute_risk_adjusted_momentum(
    prices: pd.DataFrame,
    lookback_days: int,
    volatility_window: int,
    skip_recent_month: bool,
) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    skip_days = 21 if skip_recent_month else 0
    start_prices = prices.shift(lookback_days + skip_days)
    end_prices = prices.shift(skip_days)
    trailing_return = end_prices.divide(start_prices) - 1.0
    daily_returns = compute_daily_returns(prices)
    rolling_vol = daily_returns.rolling(volatility_window).std() * np.sqrt(TRADING_DAYS_PER_YEAR)
    risk_adjusted_momentum = trailing_return.divide(rolling_vol.replace(0, np.nan))
    return trailing_return, rolling_vol, risk_adjusted_momentum


def compute_relative_strength(
    prices: pd.DataFrame,
    benchmark_prices: pd.Series,
    lookback_days: int,
    skip_recent_month: bool,
) -> tuple[pd.DataFrame, pd.Series]:
    skip_days = 21 if skip_recent_month else 0
    stock_return = prices.shift(skip_days).divide(prices.shift(lookback_days + skip_days)) - 1.0
    benchmark_return = (
        benchmark_prices.shift(skip_days).divide(benchmark_prices.shift(lookback_days + skip_days)) - 1.0
    )
    relative_strength = stock_return.sub(benchmark_return, axis=0)
    return relative_strength, benchmark_return


def compute_moving_average_features(
    prices: pd.DataFrame,
    short_window: int,
    long_window: int,
    slope_window: int,
) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    short_ma = prices.rolling(short_window).mean()
    long_ma = prices.rolling(long_window).mean()
    ma_spread = (short_ma - long_ma).divide(long_ma.replace(0, np.nan))
    ma_slope = long_ma.diff(slope_window).divide(long_ma.shift(slope_window).replace(0, np.nan))
    return short_ma, long_ma, ma_spread, ma_slope


def compute_volume_confirmation(volumes: pd.DataFrame, window: int = 20) -> tuple[pd.DataFrame, pd.DataFrame]:
    avg_volume = volumes.rolling(window).mean()
    relative_volume = volumes.divide(avg_volume.replace(0, np.nan))
    return avg_volume, relative_volume


def cross_sectional_rank(frame: pd.DataFrame, ascending: bool = True) -> pd.DataFrame:
    valid_counts = frame.notna().sum(axis=1).replace(0, np.nan)
    ranks = frame.rank(axis=1, pct=True, ascending=ascending, method="average")
    return ranks.where(valid_counts.notna(), np.nan)


def compute_persistence(condition: pd.DataFrame, periods: int) -> pd.DataFrame:
    persistence = condition.fillna(False).astype(int).rolling(periods).sum()
    return persistence >= periods

