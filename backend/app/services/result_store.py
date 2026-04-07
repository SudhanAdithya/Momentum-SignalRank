from __future__ import annotations

import json
from pathlib import Path

import pandas as pd

from app.core.config import OUTPUT_DIR


def _run_dir(run_id: str) -> Path:
    path = OUTPUT_DIR / run_id
    path.mkdir(parents=True, exist_ok=True)
    return path


def save_backtest_result(run_id: str, payload: dict) -> None:
    run_dir = _run_dir(run_id)

    for key, file_name in (
        ("equity_curve", "equity_curve.csv"),
        ("drawdown", "drawdown.csv"),
        ("holdings", "holdings.csv"),
        ("trades", "trades.csv"),
        ("turnover", "turnover.csv"),
        ("rolling_volatility", "rolling_volatility.csv"),
    ):
        frame = payload[key].copy()
        for column in frame.columns:
            if pd.api.types.is_datetime64_any_dtype(frame[column]):
                frame[column] = frame[column].dt.strftime("%Y-%m-%d")
        frame.to_csv(run_dir / file_name, index=False)

    with open(run_dir / "metrics.json", "w", encoding="utf-8") as handle:
        json.dump(payload["metrics"], handle, indent=2)
    with open(run_dir / "assumptions.json", "w", encoding="utf-8") as handle:
        json.dump(payload["assumptions"], handle, indent=2)


def load_table(run_id: str, file_name: str) -> pd.DataFrame:
    run_dir = OUTPUT_DIR / run_id
    table_path = run_dir / file_name
    if not table_path.exists():
        raise FileNotFoundError(f"Run output not found: {table_path}")
    return pd.read_csv(table_path)


def load_json(run_id: str, file_name: str) -> dict:
    run_dir = OUTPUT_DIR / run_id
    file_path = run_dir / file_name
    if not file_path.exists():
        raise FileNotFoundError(f"Run output not found: {file_path}")
    with open(file_path, "r", encoding="utf-8") as handle:
        return json.load(handle)
