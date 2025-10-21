import { z } from 'zod';

/**
 * Trade Types and Validation
 */

export enum TradeType {
  BUY = 'BUY',
  SELL = 'SELL',
}

/**
 * Raw trade data from input files
 */
export const RawTradeSchema = z.object({
  symbol: z.string().min(1, 'Symbol is required'),
  type: z.nativeEnum(TradeType),
  quantity: z.number().positive('Quantity must be positive'),
  price: z.number().positive('Price must be positive'),
  timestamp: z.coerce.date(),
  fees: z.number().nonnegative('Fees cannot be negative').optional().default(0),
  metadata: z.record(z.unknown()).optional(),
});

export type RawTrade = z.infer<typeof RawTradeSchema>;

/**
 * Processed trade with calculated fields
 */
export interface Trade {
  id: string;
  symbol: string;
  type: TradeType;
  quantity: number;
  price: number;
  timestamp: Date;
  fees: number;
  totalCost: number; // For BUY: quantity * price + fees, For SELL: quantity * price - fees
  realizedPnl?: number; // Only for SELL trades
  metadata?: Record<string, unknown>;
}

/**
 * Trade with additional context for simulation
 */
export interface TradeWithContext extends Trade {
  simulationId: string;
  portfolioCashBefore: number;
  portfolioCashAfter: number;
}
