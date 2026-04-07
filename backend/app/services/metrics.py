from __future__ import annotations

import numpy as np
import pandas as pd

from app.core.config import TRADING_DAYS_PER_YEAR


def compute_drawdown_series(return_series: pd.Series) -> pd.Series:
    cumulative = (1 + return_series.fillna(0.0)).cumprod()
    running_max = cumulative.cummax()
    return cumulative / running_max - 1.0


def compute_rolling_volatility(return_series: pd.Series, window: int = 21) -> pd.Series:
    return return_series.fillna(0.0).rolling(window).std() * np.sqrt(TRADING_DAYS_PER_YEAR)


def compute_performance_metrics(
    return_series: pd.Series,
    benchmark_series: pd.Series | None = None,
    turnover_series: pd.Series | None = None,
    hit_rate_series: pd.Series | None = None,
) -> dict[str, float]:
    returns = return_series.fillna(0.0)
    cumulative = (1 + returns).prod() - 1.0
    annualized_return = (1 + cumulative) ** (TRADING_DAYS_PER_YEAR / max(len(returns), 1)) - 1.0
    annualized_volatility = returns.std(ddof=0) * np.sqrt(TRADING_DAYS_PER_YEAR)
    sharpe_ratio = annualized_return / annualized_volatility if annualized_volatility > 0 else 0.0
    drawdown = compute_drawdown_series(returns)

    if benchmark_series is not None:
        benchmark = benchmark_series.reindex(returns.index).fillna(0.0)
        benchmark_cumulative = (1 + benchmark).prod() - 1.0
        benchmark_annualized_return = (1 + benchmark_cumulative) ** (
            TRADING_DAYS_PER_YEAR / max(len(benchmark), 1)
        ) - 1.0
    else:
        benchmark_cumulative = 0.0
        benchmark_annualized_return = 0.0

    hit_source = hit_rate_series if hit_rate_series is not None else returns
    hit_rate = float((hit_source.fillna(0.0) > 0).mean()) if not hit_source.empty else 0.0

    return {
        "cumulative_return": float(cumulative),
        "annualized_return": float(annualized_return),
        "annualized_volatility": float(annualized_volatility),
        "sharpe_ratio": float(sharpe_ratio),
        "max_drawdown": float(drawdown.min()),
        "hit_rate": hit_rate,
        "average_turnover": float(turnover_series.mean() if turnover_series is not None and not turnover_series.empty else 0.0),
        "benchmark_cumulative_return": float(benchmark_cumulative),
        "benchmark_annualized_return": float(benchmark_annualized_return),
        "excess_annualized_return": float(annualized_return - benchmark_annualized_return),
    }

