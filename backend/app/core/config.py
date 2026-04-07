from __future__ import annotations

from pathlib import Path


BASE_DIR = Path(__file__).resolve().parents[2]
DATA_DIR = BASE_DIR / "data"
UNIVERSE_DIR = DATA_DIR / "universes"
CACHE_DIR = DATA_DIR / "cache"
OUTPUT_DIR = BASE_DIR / "outputs"

DEFAULT_UNIVERSE_NAME = "sp100"
DEFAULT_UNIVERSE_FILE = UNIVERSE_DIR / f"{DEFAULT_UNIVERSE_NAME}.csv"
DEFAULT_BENCHMARK = "SPY"
TRADING_DAYS_PER_YEAR = 252
DEFAULT_SIGNAL_START_DATE = "2019-01-01"
MOCK_DATA_SEED = 314159

for directory in (DATA_DIR, UNIVERSE_DIR, CACHE_DIR, OUTPUT_DIR):
    directory.mkdir(parents=True, exist_ok=True)
