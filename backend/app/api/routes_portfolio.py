from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.models.schemas import PortfolioBacktestRequest
from app.services.portfolio_backtester import run_portfolio_backtest
from app.services.result_store import load_json, load_table, save_backtest_result

router = APIRouter(prefix="/portfolio/backtest", tags=["portfolio"])


@router.post("/run")
def run_backtest(request: PortfolioBacktestRequest) -> dict:
    try:
        results = run_portfolio_backtest(request)
        save_backtest_result(results["run_id"], results)
        return {
            "run_id": results["run_id"],
            "message": "Portfolio backtest completed successfully.",
            "metrics": results["metrics"],
            "assumptions": results["assumptions"],
        }
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/{run_id}/summary")
def get_summary(run_id: str) -> dict:
    return {
        "run_id": run_id,
        "metrics": load_json(run_id, "metrics.json"),
        "assumptions": load_json(run_id, "assumptions.json"),
    }


@router.get("/{run_id}/equity-curve")
def get_equity_curve(run_id: str) -> list[dict]:
    return load_table(run_id, "equity_curve.csv").to_dict(orient="records")


@router.get("/{run_id}/drawdown")
def get_drawdown(run_id: str) -> list[dict]:
    return load_table(run_id, "drawdown.csv").to_dict(orient="records")


@router.get("/{run_id}/holdings")
def get_holdings(run_id: str) -> list[dict]:
    return load_table(run_id, "holdings.csv").to_dict(orient="records")


@router.get("/{run_id}/trades")
def get_trades(run_id: str) -> list[dict]:
    return load_table(run_id, "trades.csv").to_dict(orient="records")


@router.get("/{run_id}/turnover")
def get_turnover(run_id: str) -> list[dict]:
    return load_table(run_id, "turnover.csv").to_dict(orient="records")


@router.get("/{run_id}/rolling-volatility")
def get_rolling_volatility(run_id: str) -> list[dict]:
    return load_table(run_id, "rolling_volatility.csv").to_dict(orient="records")

