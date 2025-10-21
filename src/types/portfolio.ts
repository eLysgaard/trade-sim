import type { Position } from './position.js';

/**
 * Portfolio Types
 */

/**
 * Complete portfolio state at a point in time
 */
export interface Portfolio {
  timestamp: Date;
  cash: number; // Available cash balance
  positions: Map<string, Position>; // Symbol -> Position
  totalPositionValue: number; // Sum of all position market values
  totalValue: number; // Cash + totalPositionValue
  totalCost: number; // Total amount invested in positions
  totalUnrealizedPnl: number; // Total unrealized profit/loss
  totalUnrealizedPnlPercent: number; // Percentage gain/loss
}

/**
 * Portfolio snapshot for storage
 */
export interface PortfolioSnapshot {
  id?: string;
  simulationId: string;
  timestamp: Date;
  cashBalance: number;
  portfolioValue: number;
  positions: Position[]; // Array for JSON serialization
  dailyReturn?: number;
}

/**
 * Create an initial portfolio
 */
export function createInitialPortfolio(initialCash: number, timestamp: Date = new Date()): Portfolio {
  return {
    timestamp,
    cash: initialCash,
    positions: new Map(),
    totalPositionValue: 0,
    totalValue: initialCash,
    totalCost: 0,
    totalUnrealizedPnl: 0,
    totalUnrealizedPnlPercent: 0,
  };
}

/**
 * Calculate portfolio totals from positions
 */
export function calculatePortfolioTotals(portfolio: Portfolio): Portfolio {
  let totalPositionValue = 0;
  let totalCost = 0;
  let totalUnrealizedPnl = 0;

  for (const position of portfolio.positions.values()) {
    totalPositionValue += position.marketValue;
    totalCost += position.totalCost;
    totalUnrealizedPnl += position.unrealizedPnl;
  }

  const totalValue = portfolio.cash + totalPositionValue;
  const totalUnrealizedPnlPercent = totalCost > 0 ? (totalUnrealizedPnl / totalCost) * 100 : 0;

  return {
    ...portfolio,
    totalPositionValue,
    totalValue,
    totalCost,
    totalUnrealizedPnl,
    totalUnrealizedPnlPercent,
  };
}

/**
 * Convert portfolio to snapshot format for storage
 */
export function portfolioToSnapshot(
  portfolio: Portfolio,
  simulationId: string,
  dailyReturn?: number
): PortfolioSnapshot {
  return {
    simulationId,
    timestamp: portfolio.timestamp,
    cashBalance: portfolio.cash,
    portfolioValue: portfolio.totalValue,
    positions: Array.from(portfolio.positions.values()),
    dailyReturn,
  };
}
