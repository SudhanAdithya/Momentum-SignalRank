from __future__ import annotations

import uuid

import pandas as pd

from app.models.schemas import PortfolioBacktestRequest
from app.services.metrics import compute_drawdown_series, compute_performance_metrics, compute_rolling_volatility
from app.services.signal_engine import build_signal_snapshot


def _weights_after_returns(weights: pd.Series, asset_returns: pd.DataFrame) -> pd.Series:
    if weights.empty:
        return weights
    growth = (1 + asset_returns.fillna(0.0)).prod()
    updated = weights.mul(growth, fill_value=0.0)
    total = updated.sum()
    if total <= 0:
        return pd.Series(dtype=float)
    return updated / total


def _get_rebalance_dates(index: pd.DatetimeIndex, frequency: str) -> list[pd.Timestamp]:
    if frequency == "weekly":
        sampled = index.to_series().groupby(index.to_period("W-FRI")).last()
    elif frequency == "quarterly":
        sampled = index.to_series().groupby(index.to_period("Q")).last()
    else:
        sampled = index.to_series().groupby(index.to_period("M")).last()
    return [pd.Timestamp(value) for value in sampled.tolist()]


def _score_weights(scores: pd.Series) -> pd.Series:
    normalized = scores.clip(lower=0.0)
    if normalized.sum() <= 0:
        return pd.Series(1.0 / len(scores), index=scores.index)
    return normalized / normalized.sum()


def run_portfolio_backtest(request: PortfolioBacktestRequest) -> dict:
    snapshot = build_signal_snapshot(
        universe=request.universe,
        benchmark_ticker=request.benchmark_ticker,
        timeframe="daily",
        start_date=request.start_date.isoformat(),
        end_date=request.end_date.isoformat(),
        settings_override={
            "lookback_days": request.lookback_days,
            "skip_recent_month": request.skip_recent_month,
        },
    )

    prices = snapshot["prices"]
    benchmark_prices = snapshot["benchmark_prices"]
    history = snapshot["history_table"].sort_values(["date", "rank"])
    daily_returns = prices.pct_change().fillna(0.0)
    benchmark_returns = benchmark_prices.pct_change().fillna(0.0)

    rebalance_dates = [
        current_date
        for current_date in _get_rebalance_dates(prices.index, request.rebalance_frequency)
        if current_date in prices.index and current_date < prices.index.max()
    ]
    if not rebalance_dates:
        raise ValueError("No rebalance dates were generated for the requested date range.")

    target_weights: dict[pd.Timestamp, pd.Series] = {}
    holding_rows: list[dict] = []

    for rebalance_date in rebalance_dates:
        signal_slice = history[history["date"] == rebalance_date].dropna(subset=["composite_score"])
        if signal_slice.empty:
            continue
        selected = signal_slice.sort_values("composite_score", ascending=False).head(request.top_n).copy()
        if selected.empty:
            continue

        if request.weighting_scheme == "score":
            weights = _score_weights(selected.set_index("ticker")["composite_score"])
        else:
            weights = pd.Series(1.0 / len(selected), index=selected["ticker"].tolist())

        target_weights[rebalance_date] = weights
        for _, row in selected.iterrows():
            holding_rows.append(
                {
                    "rebalance_date": rebalance_date,
                    "ticker": row["ticker"],
                    "composite_score": float(row["composite_score"]),
                    "momentum_score": float(row["risk_adjusted_momentum"]),
                    "recommendation": row["recommendation"],
                    "weight": float(weights.loc[row["ticker"]]),
                }
            )

    if not target_weights:
        raise ValueError("No valid holdings were produced for the portfolio backtest.")

    ordered_rebalances = sorted(target_weights)
    current_weights = pd.Series(dtype=float)
    previous_start_index = 0
    cost_rate = request.transaction_cost_bps / 10_000.0

    return_rows: list[dict] = []
    trade_rows: list[dict] = []
    turnover_rows: list[dict] = []
    period_returns: list[float] = []
    holding_period_returns: dict[tuple[pd.Timestamp, str], float] = {}

    for position, rebalance_date in enumerate(ordered_rebalances):
        current_index = prices.index.get_loc(rebalance_date)
        if current_index >= len(prices.index) - 1:
            continue

        next_date = (
            ordered_rebalances[position + 1]
            if position + 1 < len(ordered_rebalances)
            else prices.index[-1]
        )
        next_index = prices.index.get_loc(next_date)

        target = target_weights[rebalance_date].sort_index()
        if position == 0:
            prior_weights = pd.Series(dtype=float)
        else:
            drift_slice = daily_returns.iloc[previous_start_index : current_index + 1]
            prior_weights = _weights_after_returns(current_weights, drift_slice[current_weights.index])

        universe = sorted(list(dict.fromkeys(prior_weights.index.tolist() + target.index.tolist())))
        aligned_old = prior_weights.reindex(universe, fill_value=0.0)
        aligned_new = target.reindex(universe, fill_value=0.0)
        weight_change = aligned_new - aligned_old
        turnover = float(weight_change.abs().sum())
        turnover_rows.append({"date": rebalance_date, "turnover": turnover})

        for ticker in universe:
            contribution = float(abs(weight_change.loc[ticker]))
            trade_rows.append(
                {
                    "date": rebalance_date,
                    "ticker": ticker,
                    "old_weight": float(aligned_old.loc[ticker]),
                    "new_weight": float(aligned_new.loc[ticker]),
                    "weight_change": float(weight_change.loc[ticker]),
                    "turnover_contribution": contribution,
                    "estimated_transaction_cost": contribution * cost_rate,
                }
            )

        holding_slice = daily_returns.iloc[current_index + 1 : next_index + 1]
        if holding_slice.empty:
            previous_start_index = current_index + 1
            current_weights = target
            continue

        holding_slice = holding_slice.reindex(columns=target.index).fillna(0.0)
        gross_daily = holding_slice.mul(target, axis=1).sum(axis=1)
        net_daily = gross_daily.copy()
        first_day = net_daily.index[0]
        net_daily.loc[first_day] = net_daily.loc[first_day] - turnover * cost_rate

        benchmark_slice = benchmark_returns.reindex(net_daily.index).fillna(0.0)
        period_total_return = float((1 + net_daily).prod() - 1.0)
        period_returns.append(period_total_return)

        stock_period_returns = (1 + holding_slice).prod() - 1.0
        for ticker, value in stock_period_returns.items():
            holding_period_returns[(rebalance_date, ticker)] = float(value)

        for current_day in net_daily.index:
            return_rows.append(
                {
                    "date": current_day,
                    "gross_return": float(gross_daily.loc[current_day]),
                    "net_return": float(net_daily.loc[current_day]),
                    "benchmark_return": float(benchmark_slice.loc[current_day]),
                }
            )

        current_weights = target
        previous_start_index = current_index + 1

    returns_df = pd.DataFrame(return_rows).sort_values("date")
    returns_df["date"] = pd.to_datetime(returns_df["date"])
    returns_df["portfolio_cumulative"] = (1 + returns_df["net_return"]).cumprod() - 1.0
    returns_df["portfolio_gross_cumulative"] = (1 + returns_df["gross_return"]).cumprod() - 1.0
    returns_df["benchmark_cumulative"] = (1 + returns_df["benchmark_return"]).cumprod() - 1.0

    drawdown_df = pd.DataFrame(
        {
            "date": returns_df["date"],
            "drawdown": compute_drawdown_series(returns_df["net_return"]),
        }
    )
    turnover_df = pd.DataFrame(turnover_rows)
    turnover_df["date"] = pd.to_datetime(turnover_df["date"])
    rolling_vol_df = pd.DataFrame(
        {
            "date": returns_df["date"],
            "rolling_volatility": compute_rolling_volatility(returns_df["net_return"]).fillna(0.0),
        }
    )

    holdings_df = pd.DataFrame(holding_rows)
    holdings_df["rebalance_date"] = pd.to_datetime(holdings_df["rebalance_date"])
    holdings_df["next_period_return"] = holdings_df.apply(
        lambda row: holding_period_returns.get((row["rebalance_date"], row["ticker"])),
        axis=1,
    )

    trades_df = pd.DataFrame(trade_rows)
    trades_df["date"] = pd.to_datetime(trades_df["date"])

    metrics = compute_performance_metrics(
        returns_df["net_return"],
        benchmark_series=returns_df["benchmark_return"],
        turnover_series=turnover_df["turnover"],
        hit_rate_series=pd.Series(period_returns),
    )

    run_id = uuid.uuid4().hex[:12]
    assumptions = {
        "run_id": run_id,
        "universe": request.universe,
        "benchmark_ticker": request.benchmark_ticker.upper(),
        "lookback_days": request.lookback_days,
        "skip_recent_month": request.skip_recent_month,
        "rebalance_frequency": request.rebalance_frequency,
        "top_n": request.top_n,
        "weighting_scheme": request.weighting_scheme,
        "transaction_cost_bps": request.transaction_cost_bps,
        "tickers_used": int(prices.shape[1]),
        "tickers_dropped_for_history": snapshot["dropped_tickers"],
        "rebalance_periods": len(ordered_rebalances),
        "data_source": snapshot["data_source"],
        "composite_formula": "0.45 * RAM rank + 0.25 * Relative Strength rank + 0.20 * MA Trend rank + 0.10 * Volume rank",
        "turnover_definition": "Sum of absolute target weight changes across consecutive rebalance portfolios.",
    }

    return {
        "run_id": run_id,
        "metrics": metrics,
        "assumptions": assumptions,
        "equity_curve": returns_df[
            [
                "date",
                "portfolio_cumulative",
                "portfolio_gross_cumulative",
                "benchmark_cumulative",
                "net_return",
                "gross_return",
                "benchmark_return",
            ]
        ],
        "drawdown": drawdown_df,
        "holdings": holdings_df.sort_values(["rebalance_date", "composite_score"], ascending=[False, False]),
        "trades": trades_df.sort_values(["date", "turnover_contribution"], ascending=[False, False]),
        "turnover": turnover_df.sort_values("date"),
        "rolling_volatility": rolling_vol_df.sort_values("date"),
    }
