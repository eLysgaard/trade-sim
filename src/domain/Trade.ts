import type { Trade, RawTrade, TradeType } from '../types/index.js';
import { RawTradeSchema } from '../types/index.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * Trade Domain Model
 * Handles trade validation and processing
 */

export class TradeModel {
  /**
   * Create a Trade from raw input data
   */
  static fromRaw(raw: RawTrade, providedFees?: number): Trade {
    // Validate input
    const validated = RawTradeSchema.parse(raw);

    // Use provided fees or default from input
    const fees = providedFees ?? validated.fees ?? 0;

    // Calculate total cost based on trade type
    const totalCost = this.calculateTotalCost(
      validated.type,
      validated.quantity,
      validated.price,
      fees
    );

    return {
      id: uuidv4(),
      symbol: validated.symbol.toUpperCase(),
      type: validated.type,
      quantity: validated.quantity,
      price: validated.price,
      timestamp: validated.timestamp,
      fees,
      totalCost,
      metadata: validated.metadata,
    };
  }

  /**
   * Calculate total cost/proceeds for a trade
   * BUY: quantity * price + fees (money out)
   * SELL: quantity * price - fees (money in)
   */
  static calculateTotalCost(
    type: TradeType,
    quantity: number,
    price: number,
    fees: number
  ): number {
    const baseAmount = quantity * price;
    return type === 'BUY' ? baseAmount + fees : baseAmount - fees;
  }

  /**
   * Calculate fees for a trade based on fee structure
   */
  static calculateFees(
    quantity: number,
    price: number,
    fixedFee: number,
    percentageFee: number
  ): number {
    const tradeValue = quantity * price;
    return fixedFee + tradeValue * percentageFee;
  }

  /**
   * Validate that a trade can be executed
   */
  static validateExecution(
    trade: Trade,
    availableCash: number,
    availableShares: number
  ): { valid: boolean; error?: string } {
    if (trade.type === 'BUY') {
      if (Math.abs(trade.totalCost) > availableCash) {
        return {
          valid: false,
          error: `Insufficient cash: need ${Math.abs(trade.totalCost)}, have ${availableCash}`,
        };
      }
    } else {
      // SELL
      if (trade.quantity > availableShares) {
        return {
          valid: false,
          error: `Insufficient shares: trying to sell ${trade.quantity}, have ${availableShares}`,
        };
      }
    }

    return { valid: true };
  }
}
