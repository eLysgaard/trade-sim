/**
 * Performance Metrics Types
 */

/**
 * Comprehensive performance metrics for a simulation
 */
export interface PerformanceMetrics {
  // Return metrics
  totalReturn: number; // Percentage
  annualizedReturn: number; // CAGR percentage

  // Risk metrics
  volatility: number; // Standard deviation of daily returns
  sharpeRatio: number; // Risk-adjusted return

  // Drawdown metrics
  maxDrawdown: number; // Maximum percentage decline from peak
  maxDrawdownDuration: number; // Days

  // Trade statistics
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number; // Percentage
  avgWin?: number; // Average winning trade amount
  avgLoss?: number; // Average losing trade amount
  profitFactor?: number; // Total wins / Total losses

  // Final values
  finalPortfolioValue: number;
  totalFees: number;

  // Calculation metadata
  calculatedAt: Date;
}

/**
 * Drawdown information
 */
export interface Drawdown {
  startDate: Date;
  endDate: Date;
  recoveryDate?: Date;
  peakValue: number;
  troughValue: number;
  drawdownPercent: number;
  durationDays: number;
}

/**
 * Daily return data point
 */
export interface DailyReturn {
  date: Date;
  portfolioValue: number;
  dailyReturn: number; // Percentage
  cumulativeReturn: number; // Percentage from start
}

/**
 * Trade statistics
 */
export interface TradeStats {
  symbol: string;
  totalTrades: number;
  buyTrades: number;
  sellTrades: number;
  totalQuantity: number;
  avgBuyPrice: number;
  avgSellPrice: number;
  realizedPnl: number;
  totalFees: number;
}
