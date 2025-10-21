/**
 * Position Types
 */

/**
 * A position represents ownership of a particular stock
 */
export interface Position {
  symbol: string;
  quantity: number; // Total shares held
  averageCost: number; // Average price paid per share
  totalCost: number; // Total amount invested (quantity * averageCost)
  currentPrice: number; // Latest market price
  marketValue: number; // Current total value (quantity * currentPrice)
  unrealizedPnl: number; // Unrealized profit/loss
  unrealizedPnlPercent: number; // Percentage gain/loss
}

/**
 * Helper to create an empty position
 */
export function createEmptyPosition(symbol: string, currentPrice: number = 0): Position {
  return {
    symbol,
    quantity: 0,
    averageCost: 0,
    totalCost: 0,
    currentPrice,
    marketValue: 0,
    unrealizedPnl: 0,
    unrealizedPnlPercent: 0,
  };
}

/**
 * Calculate position metrics
 */
export function calculatePositionMetrics(
  symbol: string,
  quantity: number,
  averageCost: number,
  currentPrice: number
): Position {
  const totalCost = quantity * averageCost;
  const marketValue = quantity * currentPrice;
  const unrealizedPnl = marketValue - totalCost;
  const unrealizedPnlPercent = totalCost > 0 ? (unrealizedPnl / totalCost) * 100 : 0;

  return {
    symbol,
    quantity,
    averageCost,
    totalCost,
    currentPrice,
    marketValue,
    unrealizedPnl,
    unrealizedPnlPercent,
  };
}
