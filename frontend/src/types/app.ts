export type WeightingScheme = "equal" | "score";
export type RebalanceFrequency = "weekly" | "monthly" | "quarterly";
export type SignalTimeframe = "daily" | "weekly" | "monthly";
export type Recommendation =
  | "Strong Long"
  | "Long"
  | "Neutral"
  | "Short"
  | "Strong Short";

export interface SignalRow {
  date: string;
  ticker: string;
  company_name: string;
  sector: string;
  last_price: number;
  short_ma: number;
  long_ma: number;
  ma_spread: number;
  ma_slope: number;
  momentum_return: number;
  risk_adjusted_momentum: number;
  relative_strength: number;
  relative_volume: number;
  rolling_volatility: number;
  composite_score: number;
  score_centered: number;
  ram_rank: number;
  rs_rank: number;
  trend_rank: number;
  volume_rank: number;
  ma_spread_filter: boolean;
  signal_persistence_pass: boolean;
  noise_filter_pass_long: boolean;
  noise_filter_pass_short: boolean;
  recommendation: Recommendation;
  signal_strength: number;
  rank: number;
  notes?: string[];
}

export interface SignalDashboardResponse {
  as_of_date: string;
  benchmark_ticker: string;
  data_source: string;
  dropped_tickers: string[];
  rows: SignalRow[];
  top_signals: Pick<SignalRow, "ticker" | "company_name" | "composite_score" | "recommendation">[];
  strongest_shorts: Pick<SignalRow, "ticker" | "company_name" | "composite_score" | "recommendation">[];
  explanation: {
    composite_formula: string;
    noise_filters: string[];
    recommendation_logic: string[];
  };
}

export interface StockDetailResponse extends SignalRow {
  price_history: { date: string; price: number; short_ma: number; long_ma: number }[];
  volume_history: { date: string; volume: number }[];
  recommendation_history: {
    date: string;
    recommendation: Recommendation;
    composite_score: number;
    risk_adjusted_momentum: number;
    relative_strength: number;
    relative_volume: number;
  }[];
  signal_breakdown: {
    risk_adjusted_momentum: number;
    relative_strength: number;
    ma_trend_score: number;
    volume_confirmation: number;
    noise_filter_pass: {
      ma_spread_threshold: boolean;
      signal_persistence: boolean;
      bullish_confirmation: boolean;
      bearish_confirmation: boolean;
    };
  };
}

export interface StockBacktestResponse {
  ticker: string;
  metrics: MetricPayload;
  equity_curve: {
    date: string;
    strategy_cumulative: number;
    stock_cumulative: number;
    benchmark_cumulative: number;
    position: number;
  }[];
  drawdown: { date: string; drawdown: number }[];
  recommendation_history: {
    date: string;
    recommendation: Recommendation;
    composite_score: number;
    risk_adjusted_momentum: number;
    relative_strength: number;
    relative_volume: number;
  }[];
  positioning_rule: string;
}

export interface PortfolioConfig {
  start_date: string;
  end_date: string;
  universe: string;
  lookback_days: number;
  skip_recent_month: boolean;
  rebalance_frequency: RebalanceFrequency;
  top_n: number;
  weighting_scheme: WeightingScheme;
  transaction_cost_bps: number;
  benchmark_ticker: string;
}

export interface MetricPayload {
  cumulative_return: number;
  annualized_return: number;
  annualized_volatility: number;
  sharpe_ratio: number;
  max_drawdown: number;
  hit_rate: number;
  average_turnover: number;
  benchmark_cumulative_return: number;
  benchmark_annualized_return: number;
  excess_annualized_return: number;
}

export interface SummaryPayload {
  run_id: string;
  metrics: MetricPayload;
  assumptions: Record<string, unknown>;
}

export interface EquityPoint {
  date: string;
  portfolio_cumulative: number;
  portfolio_gross_cumulative: number;
  benchmark_cumulative: number;
  net_return: number;
  gross_return: number;
  benchmark_return: number;
}

export interface DrawdownPoint {
  date: string;
  drawdown: number;
}

export interface TurnoverPoint {
  date: string;
  turnover: number;
}

export interface RollingVolatilityPoint {
  date: string;
  rolling_volatility: number;
}

export interface HoldingRow {
  rebalance_date: string;
  ticker: string;
  composite_score: number;
  momentum_score: number;
  recommendation: Recommendation;
  weight: number;
  next_period_return?: number;
}

export interface TradeRow {
  date: string;
  ticker: string;
  old_weight: number;
  new_weight: number;
  weight_change: number;
  turnover_contribution: number;
  estimated_transaction_cost: number;
}

export interface PortfolioRunResponse {
  run_id: string;
  message: string;
  metrics: MetricPayload;
  assumptions: Record<string, unknown>;
}

export interface PortfolioDashboardData {
  summary: SummaryPayload;
  equityCurve: EquityPoint[];
  drawdown: DrawdownPoint[];
  holdings: HoldingRow[];
  trades: TradeRow[];
  turnover: TurnoverPoint[];
  rollingVolatility: RollingVolatilityPoint[];
}

