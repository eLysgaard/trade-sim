import type { Position } from '../types/index.js';
import { calculatePositionMetrics } from '../types/index.js';

/**
 * Position Domain Model
 * Handles position updates and calculations
 */

export class PositionModel {
  /**
   * Update position after a BUY trade (add shares)
   * Uses weighted average for cost basis
   */
  static addShares(
    existingPosition: Position | undefined,
    quantityAdded: number,
    pricePerShare: number,
    feesPerShare: number = 0
  ): Position {
    const costPerShare = pricePerShare + feesPerShare;

    if (!existingPosition || existingPosition.quantity === 0) {
      // New position
      return calculatePositionMetrics(
        existingPosition?.symbol ?? 'UNKNOWN',
        quantityAdded,
        costPerShare,
        pricePerShare
      );
    }

    // Update existing position with weighted average cost
    const totalQuantity = existingPosition.quantity + quantityAdded;
    const totalCost = existingPosition.totalCost + quantityAdded * costPerShare;
    const newAverageCost = totalCost / totalQuantity;

    return calculatePositionMetrics(
      existingPosition.symbol,
      totalQuantity,
      newAverageCost,
      pricePerShare
    );
  }

  /**
   * Update position after a SELL trade (remove shares)
   * Returns updated position and realized P&L
   */
  static removeShares(
    existingPosition: Position,
    quantitySold: number,
    salePrice: number,
    feesPerShare: number = 0
  ): { position: Position; realizedPnl: number } {
    if (quantitySold > existingPosition.quantity) {
      throw new Error(
        `Cannot sell ${quantitySold} shares, only ${existingPosition.quantity} available`
      );
    }

    // Calculate realized P&L
    const costBasis = quantitySold * existingPosition.averageCost;
    const saleProceeds = quantitySold * (salePrice - feesPerShare);
    const realizedPnl = saleProceeds - costBasis;

    // Update position
    const remainingQuantity = existingPosition.quantity - quantitySold;

    if (remainingQuantity === 0) {
      // Position closed
      return {
        position: calculatePositionMetrics(
          existingPosition.symbol,
          0,
          0,
          salePrice
        ),
        realizedPnl,
      };
    }

    // Partial sell - keep same average cost
    return {
      position: calculatePositionMetrics(
        existingPosition.symbol,
        remainingQuantity,
        existingPosition.averageCost,
        salePrice
      ),
      realizedPnl,
    };
  }

  /**
   * Update position's current price (mark-to-market)
   */
  static updatePrice(position: Position, newPrice: number): Position {
    return calculatePositionMetrics(
      position.symbol,
      position.quantity,
      position.averageCost,
      newPrice
    );
  }

  /**
   * Check if position is empty
   */
  static isEmpty(position: Position): boolean {
    return position.quantity === 0;
  }

  /**
   * Calculate weight of position in portfolio
   */
  static calculateWeight(position: Position, totalPortfolioValue: number): number {
    if (totalPortfolioValue === 0) return 0;
    return position.marketValue / totalPortfolioValue;
  }
}
