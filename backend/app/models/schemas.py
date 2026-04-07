from __future__ import annotations

from datetime import date
from typing import Literal

from pydantic import BaseModel, Field


WeightingScheme = Literal["equal", "score"]
RebalanceFrequency = Literal["weekly", "monthly", "quarterly"]
SignalTimeframe = Literal["daily", "weekly", "monthly"]


class PortfolioBacktestRequest(BaseModel):
    start_date: date = Field(default=date(2019, 1, 1))
    end_date: date = Field(default=date(2024, 12, 31))
    universe: str = Field(default="sp100")
    lookback_days: int = Field(default=126, ge=21, le=504)
    skip_recent_month: bool = Field(default=False)
    rebalance_frequency: RebalanceFrequency = Field(default="monthly")
    top_n: int = Field(default=10, ge=1, le=50)
    weighting_scheme: WeightingScheme = Field(default="equal")
    transaction_cost_bps: float = Field(default=10.0, ge=0.0, le=1000.0)
    benchmark_ticker: str = Field(default="SPY")

