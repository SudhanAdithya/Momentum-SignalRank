from __future__ import annotations

import pandas as pd


def get_rebalance_dates(index: pd.DatetimeIndex, frequency: str) -> list[pd.Timestamp]:
    if frequency == "weekly":
        groups = index.to_series().groupby(index.to_period("W-FRI")).last()
    elif frequency == "quarterly":
        groups = index.to_series().groupby(index.to_period("Q")).last()
    else:
        groups = index.to_series().groupby(index.to_period("M")).last()
    return [pd.Timestamp(value) for value in groups.tolist()]


def _score_weights(selected_scores: pd.Series) -> pd.Series:
    positive_scores = selected_scores.clip(lower=0.0)
    if positive_scores.sum() <= 0:
        return pd.Series(1.0 / len(selected_scores), index=selected_scores.index)
    return positive_scores / positive_scores.sum()


def generate_target_weights(
    momentum_scores: pd.DataFrame,
    rebalance_dates: list[pd.Timestamp],
    top_n: int,
    weighting_scheme: str,
) -> tuple[dict[pd.Timestamp, pd.Series], pd.DataFrame]:
    targets: dict[pd.Timestamp, pd.Series] = {}
    rows: list[dict] = []

    for rebalance_date in rebalance_dates:
        if rebalance_date not in momentum_scores.index:
            continue

        score_row = momentum_scores.loc[rebalance_date].dropna().sort_values(ascending=False)
        if score_row.empty:
            continue

        selected_scores = score_row.head(top_n)
        if weighting_scheme == "score":
            weights = _score_weights(selected_scores)
        else:
            weights = pd.Series(1.0 / len(selected_scores), index=selected_scores.index)

        targets[rebalance_date] = weights
        for ticker, weight in weights.items():
            rows.append(
                {
                    "rebalance_date": rebalance_date,
                    "ticker": ticker,
                    "momentum_score": float(selected_scores.loc[ticker]),
                    "weight": float(weight),
                }
            )

    holdings = pd.DataFrame(rows)
    return targets, holdings

