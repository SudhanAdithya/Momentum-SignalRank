# Momentum Trading Automation

Momentum Trading Automation is a student-sized full-stack quant research project that combines a trader-facing momentum ranking dashboard with stock-level signal analytics and a portfolio backtesting layer.

Stocks are ranked using a composite score built from risk-adjusted momentum, moving-average trend confirmation, relative strength, and volume confirmation, while anti-noise filters reduce weak or unstable signals. A separate portfolio backtester evaluates top-ranked portfolios using return, risk, drawdown, and turnover metrics.

This is a research and decision-support prototype, not a live execution or brokerage system.

## What the Project Does

The app has three main modules:

1. Signal Dashboard
   - Ranks S&P 100 stocks by a composite momentum-trend score
   - Labels each stock as `Strong Long`, `Long`, `Neutral`, `Short`, or `Strong Short`
   - Supports timeframe selection for daily, weekly, or monthly signal views
   - Includes search, recommendation filtering, and sector filtering

2. Stock Detail
   - Shows price plus short and long moving averages
   - Shows volume history and signal decomposition
   - Displays recent recommendation history
   - Includes a stock-level signal backtest using a simple signal-following rule

3. Portfolio Backtest
   - Re-ranks the universe at each rebalance date using the same composite score
   - Selects the top `N` names
   - Simulates gross and net returns with transaction costs
   - Displays holdings, trades, weights, turnover, and benchmark comparison

## Product Architecture

```text
backend/
  app/
    api/
      routes_signals.py
      routes_stocks.py
      routes_portfolio.py
    core/
      config.py
    models/
      schemas.py
    services/
      data_loader.py
      indicators.py
      signal_engine.py
      stock_backtester.py
      portfolio_backtester.py
      metrics.py
      result_store.py
  data/
    universes/sp100.csv
    cache/
  outputs/

frontend/
  src/
    components/
      SignalFilters.tsx
      SignalTable.tsx
      RecommendationBadge.tsx
      PriceMAChart.tsx
      VolumeChart.tsx
      SignalBreakdownCard.tsx
      StockBacktestMetrics.tsx
      StrategyForm.tsx
      SummaryCards.tsx
      EquityCurveChart.tsx
      DrawdownChart.tsx
      TurnoverChart.tsx
      LatestWeightsChart.tsx
      HoldingsTable.tsx
      TradesTable.tsx
      AssumptionsPanel.tsx
    pages/
      SignalDashboard.tsx
      StockDetail.tsx
      PortfolioBacktest.tsx
    services/api.ts
    types/app.ts
```

## Signal Logic

The signal engine uses a composite score built from four ranked components plus confirmation filters.

### 1. Risk-adjusted momentum

Default:

- Momentum lookback = `126` trading days
- Volatility window = `63` trading days

Formula:

```text
RAM = trailing_return_126 / rolling_volatility_63
```

If skip-month is enabled, the return leg skips the most recent 21 trading days.

### 2. Moving-average trend confirmation

Default:

- Short MA = `20`
- Long MA = `100`
- Long MA slope window = `10`

The engine computes:

- short MA
- long MA
- normalized MA spread
- long MA slope

This contributes to the trend component of the composite score and also feeds the anti-noise filters.

### 3. Relative strength

Relative strength compares each stock’s lookback return to the chosen benchmark, which defaults to `SPY`.

```text
RS = stock_lookback_return - benchmark_lookback_return
```

### 4. Volume confirmation

Volume is used as confirmation rather than as the core alpha source.

```text
RelVol = current_volume / rolling_average_volume_20
```

### 5. Noise filters

Signals are filtered using:

- minimum MA spread threshold
- long MA slope direction
- signal persistence over multiple periods
- volatility cap to avoid extremely noisy names

## Composite Score Formula

The default composite ranking formula is:

```text
Score =
0.45 * RAM_Rank +
0.25 * RS_Rank +
0.20 * MA_Trend_Rank +
0.10 * Volume_Rank
```

Each component is rank-normalized cross-sectionally so they are comparable across the universe.

## Recommendation Logic

The score is mapped into recommendation labels with confirmation filters:

- `Strong Long`: high composite score and bullish confirmation filters pass
- `Long`: positive score with acceptable bullish confirmation
- `Neutral`: mixed or weak signal
- `Short`: negative score with bearish confirmation
- `Strong Short`: strongly negative score with bearish confirmation

Short labels are informational signal categories in version 1. The stock-level signal backtest does allow a simple short position when the recommendation is bearish.

## Stock Detail vs Portfolio Backtest

These two modules serve different purposes:

- Stock Detail
  - Explains why one stock currently has a given recommendation
  - Shows current signal decomposition and recent recommendation history
  - Includes a stock-level rule-based signal backtest for that single name

- Portfolio Backtest
  - Uses the same composite ranking across the whole universe
  - Selects the top-ranked names at each rebalance
  - Evaluates portfolio-level returns, drawdown, turnover, trading costs, and benchmark-relative performance

## Data Flow

1. The backend loads the S&P 100 universe metadata from `backend/data/universes/sp100.csv`.
2. It requests adjusted close and volume data from `yfinance`.
3. If `yfinance` fails, the backend falls back to a deterministic mock dataset so the UI still works.
4. Market data is cached locally in `backend/data/cache/`.
5. The signal engine computes momentum, volatility, MA features, relative strength, relative volume, and confirmation filters.
6. The Signal Dashboard reads the latest ranked cross-section from `/signals/latest`.
7. The Stock Detail page reads ticker-specific detail from `/stocks/{ticker}` and stock-level signal backtest results from `/stocks/{ticker}/backtest`.
8. The Portfolio Backtest page posts parameters to `/portfolio/backtest/run`, then fetches saved run artifacts from the per-run endpoints.

## API Overview

Core endpoints:

- `GET /health`
- `GET /universe`
- `GET /signals/latest`
- `GET /signals/{ticker}`
- `GET /signals/{ticker}/history`
- `GET /stocks/{ticker}`
- `GET /stocks/{ticker}/backtest`
- `POST /portfolio/backtest/run`
- `GET /portfolio/backtest/{run_id}/summary`
- `GET /portfolio/backtest/{run_id}/equity-curve`
- `GET /portfolio/backtest/{run_id}/drawdown`
- `GET /portfolio/backtest/{run_id}/holdings`
- `GET /portfolio/backtest/{run_id}/trades`
- `GET /portfolio/backtest/{run_id}/turnover`
- `GET /portfolio/backtest/{run_id}/rolling-volatility`

## Running the Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload
```

Backend URL:

- [http://127.0.0.1:8001](http://127.0.0.1:8001)

## Running the Frontend

```bash
cd frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

Frontend URL:

- [http://127.0.0.1:5173](http://127.0.0.1:5173)

## Using the UI

### Signal Dashboard

- Choose daily, weekly, or monthly signal display
- Set a benchmark ticker
- Filter by recommendation or sector
- Search a ticker or company name
- Click a row to open the stock detail page

### Stock Detail

- Inspect price and MA trend overlays
- Review current signal decomposition
- Check the recent recommendation history
- Review the stock-level signal backtest metrics

### Portfolio Backtest

- Choose date range, benchmark, lookback, skip-month behavior, rebalance frequency, top `N`, weighting, and transaction costs
- Run the backtest
- Inspect summary metrics, equity curve, drawdown, turnover, latest weights, holdings, trades, and assumptions
- Export CSVs if needed

## Demo / Fallback Mode

If live Yahoo Finance data is unavailable, the backend automatically switches to a deterministic mock dataset. This gives the app a stable demo mode for interviews, classroom demos, and offline testing. The frontend shows the active data source on the Signal Dashboard and inside the portfolio assumptions panel.

Because the fallback dataset is deterministic, the app can still produce consistent demo rankings and backtest behavior without live connectivity.

## Assumptions and Limitations

- The project is intentionally research-focused and simplified for interview explainability.
- It does not model live execution, slippage beyond a simple transaction-cost approximation, borrow costs, or broker constraints.
- The portfolio module is long-only even though the stock detail page can label bearish signals and simulate a simple stock-level short/flat rule.
- The universe file is static and not automatically refreshed from an index provider.
- The data source relies on Yahoo Finance when available.
- Signal labels are heuristic decision-support outputs, not investment advice.

## Future Extensions

- Add optional sentiment overlay badges for Reddit, Stocktwits, or news
- Save runs to SQLite for side-by-side comparison
- Support custom ticker uploads or manual custom universes in the UI
- Add more advanced risk controls and exposure constraints
- Add rolling Sharpe and attribution breakdowns

## Folder Tree Overview

```text
.
├── README.md
├── backend
│   ├── app
│   │   ├── api
│   │   ├── core
│   │   ├── models
│   │   └── services
│   ├── data
│   │   ├── cache
│   │   └── universes
│   ├── outputs
│   └── requirements.txt
└── frontend
    ├── package.json
    ├── src
    │   ├── components
    │   ├── pages
    │   ├── services
    │   └── types
    └── vite.config.ts
```

## Most Important Files To Study Before an Interview

- `backend/app/services/signal_engine.py`
- `backend/app/services/portfolio_backtester.py`
- `backend/app/services/stock_backtester.py`
- `backend/app/services/indicators.py`
- `backend/app/api/routes_signals.py`
- `frontend/src/pages/SignalDashboard.tsx`
- `frontend/src/pages/StockDetail.tsx`
- `frontend/src/pages/PortfolioBacktest.tsx`
- `frontend/src/components/SignalTable.tsx`
- `frontend/src/services/api.ts`

## Interview Explanation

Use this framing:

> This project combines a trader-facing momentum ranking dashboard with a quant backtesting layer. Stocks are ranked using a composite score built from risk-adjusted momentum, moving-average trend confirmation, relative strength, and volume confirmation, while filters reduce noisy signals. A separate portfolio backtester evaluates top-ranked portfolios using return, risk, drawdown, and turnover metrics.
