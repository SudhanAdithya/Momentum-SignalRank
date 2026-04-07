from __future__ import annotations

import hashlib
from datetime import datetime
from pathlib import Path

import numpy as np
import pandas as pd
import yfinance as yf

from app.core.config import (
    CACHE_DIR,
    DEFAULT_SIGNAL_START_DATE,
    DEFAULT_UNIVERSE_FILE,
    MOCK_DATA_SEED,
    UNIVERSE_DIR,
)


def load_universe(universe_name: str) -> list[str]:
    universe_df = load_universe_metadata(universe_name)
    return universe_df["ticker"].tolist()


def load_universe_metadata(universe_name: str) -> pd.DataFrame:
    universe_path = UNIVERSE_DIR / f"{universe_name}.csv"
    if universe_name == "sp100" and not universe_path.exists():
        universe_path = DEFAULT_UNIVERSE_FILE
    if not universe_path.exists():
        raise FileNotFoundError(f"Universe file not found: {universe_path}")

    universe_df = pd.read_csv(universe_path)
    if "ticker" not in universe_df.columns:
        raise ValueError(f"Universe file must contain a 'ticker' column: {universe_path}")

    metadata = pd.DataFrame()
    metadata["ticker"] = universe_df["ticker"].dropna().astype(str).str.strip().str.upper()
    metadata["company_name"] = (
        universe_df["company_name"].fillna(metadata["ticker"])
        if "company_name" in universe_df.columns
        else metadata["ticker"]
    )
    metadata["sector"] = (
        universe_df["sector"].fillna("Unknown")
        if "sector" in universe_df.columns
        else "Unknown"
    )
    metadata = metadata.drop_duplicates(subset=["ticker"]).sort_values("ticker").reset_index(drop=True)
    return metadata


def parse_manual_universe(ticker_text: str | None) -> list[str]:
    if not ticker_text:
        return []
    return sorted(
        list(
            dict.fromkeys(
                [
                    ticker.strip().upper()
                    for ticker in ticker_text.replace("\n", ",").split(",")
                    if ticker.strip()
                ]
            )
        )
    )


def _cache_path(tickers: list[str], start_date: str, end_date: str) -> Path:
    cache_key = "|".join(sorted(tickers)) + f"|{start_date}|{end_date}|ohlcv"
    cache_hash = hashlib.md5(cache_key.encode("utf-8")).hexdigest()[:12]
    return CACHE_DIR / f"market_{cache_hash}.csv"


def _download_market_data(tickers: list[str], start_date: str, end_date: str) -> pd.DataFrame:
    raw = yf.download(
        tickers=tickers,
        start=start_date,
        end=end_date,
        auto_adjust=True,
        progress=False,
        group_by="ticker",
        threads=True,
        timeout=8,
    )
    if raw.empty:
        raise ValueError("No market data returned from yfinance.")

    records: list[pd.DataFrame] = []
    if len(tickers) == 1:
        ticker = tickers[0]
        ticker_frame = raw.copy()
        if "Close" not in ticker_frame.columns or "Volume" not in ticker_frame.columns:
            raise ValueError("Downloaded market data is missing required Close or Volume columns.")
        ticker_df = ticker_frame[["Close", "Volume"]].reset_index()
        ticker_df.columns = ["date", "adj_close", "volume"]
        ticker_df["ticker"] = ticker
        records.append(ticker_df)
    else:
        for ticker in tickers:
            if ticker not in raw.columns.get_level_values(0):
                continue
            ticker_frame = raw[ticker].copy()
            if "Close" not in ticker_frame.columns or "Volume" not in ticker_frame.columns:
                continue
            ticker_df = ticker_frame[["Close", "Volume"]].reset_index()
            ticker_df.columns = ["date", "adj_close", "volume"]
            ticker_df["ticker"] = ticker
            records.append(ticker_df)

    if not records:
        raise ValueError("Adjusted close and volume fields could not be extracted from yfinance.")

    prices_long = pd.concat(records, ignore_index=True)
    prices_long["date"] = pd.to_datetime(prices_long["date"])
    prices_long["ticker"] = prices_long["ticker"].astype(str)
    prices_long["volume"] = prices_long["volume"].fillna(0.0)
    prices_long = prices_long.dropna(subset=["adj_close"])
    return prices_long


def _generate_mock_market_data(tickers: list[str], start_date: str, end_date: str) -> pd.DataFrame:
    start = pd.to_datetime(start_date or DEFAULT_SIGNAL_START_DATE)
    end = pd.to_datetime(end_date or datetime.utcnow().date().isoformat())
    dates = pd.bdate_range(start=start, end=end)
    records: list[dict] = []

    for order, ticker in enumerate(sorted(tickers)):
        seed = MOCK_DATA_SEED + sum(ord(char) for char in ticker) + order * 17
        rng = np.random.default_rng(seed)
        drift = 0.0002 + ((order % 10) - 4) * 0.00008
        volatility = 0.012 + (order % 5) * 0.002
        base_price = 40 + (order % 20) * 9
        returns = rng.normal(loc=drift, scale=volatility, size=len(dates))
        seasonal = 0.0004 * np.sin(np.arange(len(dates)) / (14 + (order % 6)))
        returns = returns + seasonal
        prices = base_price * np.exp(np.cumsum(returns))
        volume_base = 1_500_000 + (order % 12) * 220_000
        volume_noise = rng.normal(loc=0.0, scale=volume_base * 0.18, size=len(dates))
        volume = np.maximum(volume_base + volume_noise, volume_base * 0.25)

        for idx, date in enumerate(dates):
            records.append(
                {
                    "date": date,
                    "ticker": ticker,
                    "adj_close": float(prices[idx]),
                    "volume": float(volume[idx]),
                }
            )

    return pd.DataFrame(records)


def _load_recent_cached_market_data() -> pd.DataFrame | None:
    cache_files = sorted(CACHE_DIR.glob("market_*.csv"), key=lambda path: path.stat().st_mtime, reverse=True)
    for cache_file in cache_files:
        try:
            market_long = pd.read_csv(cache_file, parse_dates=["date"])
            if {"date", "ticker", "adj_close", "volume"}.issubset(market_long.columns):
                return market_long
        except Exception:  # noqa: BLE001
            continue
    return None


def get_market_data(
    tickers: list[str],
    start_date: str,
    end_date: str,
    refresh: bool = False,
) -> tuple[pd.DataFrame, pd.DataFrame, str]:
    cache_file = _cache_path(tickers, start_date, end_date)
    source = "cache"

    if cache_file.exists() and not refresh:
        market_long = pd.read_csv(cache_file, parse_dates=["date"])
    elif not refresh:
        cached_fallback = _load_recent_cached_market_data()
        if cached_fallback is not None:
            available = cached_fallback[cached_fallback["ticker"].isin(tickers)].copy()
            if not available.empty:
                market_long = available
                source = "cache-fallback"
                prices = market_long.pivot(index="date", columns="ticker", values="adj_close").sort_index()
                volumes = market_long.pivot(index="date", columns="ticker", values="volume").sort_index()
                prices = prices[~prices.index.duplicated(keep="last")]
                volumes = volumes.reindex(prices.index)
                return prices, volumes, source
        try:
            market_long = _download_market_data(tickers, start_date, end_date)
            source = "yfinance"
        except Exception:  # noqa: BLE001
            market_long = _generate_mock_market_data(tickers, start_date, end_date)
            source = "mock"
        market_long.to_csv(cache_file, index=False)
    else:
        try:
            market_long = _download_market_data(tickers, start_date, end_date)
            source = "yfinance"
        except Exception:  # noqa: BLE001
            cached_fallback = _load_recent_cached_market_data()
            if cached_fallback is not None:
                available = cached_fallback[cached_fallback["ticker"].isin(tickers)].copy()
                if not available.empty:
                    market_long = available
                    source = "cache-fallback"
                else:
                    market_long = _generate_mock_market_data(tickers, start_date, end_date)
                    source = "mock"
            else:
                market_long = _generate_mock_market_data(tickers, start_date, end_date)
                source = "mock"
        market_long.to_csv(cache_file, index=False)

    prices = market_long.pivot(index="date", columns="ticker", values="adj_close").sort_index()
    volumes = market_long.pivot(index="date", columns="ticker", values="volume").sort_index()
    prices = prices[~prices.index.duplicated(keep="last")]
    volumes = volumes.reindex(prices.index)
    return prices, volumes, source


def load_market_data_with_benchmark(
    tickers: list[str],
    benchmark_ticker: str,
    start_date: str,
    end_date: str,
    refresh: bool = False,
) -> tuple[pd.DataFrame, pd.DataFrame, pd.Series, str]:
    benchmark = benchmark_ticker.upper()
    all_tickers = sorted(list(dict.fromkeys(tickers + [benchmark])))
    prices, volumes, source = get_market_data(all_tickers, start_date, end_date, refresh=refresh)
    benchmark_prices = prices[benchmark].dropna().copy()
    stock_prices = prices.drop(columns=[benchmark], errors="ignore")
    stock_volumes = volumes.drop(columns=[benchmark], errors="ignore")
    return stock_prices, stock_volumes, benchmark_prices, source
