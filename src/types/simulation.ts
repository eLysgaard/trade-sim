import { z } from 'zod';

/**
 * Simulation Configuration and Types
 */

/**
 * Configuration for a simulation run
 */
export const SimulationConfigSchema = z.object({
  name: z.string().min(1, 'Simulation name is required'),
  description: z.string().optional(),
  initialCapital: z.number().positive('Initial capital must be positive'),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  transactionFee: z.number().nonnegative('Transaction fee cannot be negative').default(29),
  transactionFeePercent: z.number().nonnegative('Transaction fee percent cannot be negative').default(0.0015),
  riskFreeRate: z.number().nonnegative('Risk-free rate cannot be negative').default(0.04),
});

export type SimulationConfig = z.infer<typeof SimulationConfigSchema>;

/**
 * Complete simulation including config and ID
 */
export interface Simulation extends SimulationConfig {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Fee structure for calculating transaction costs
 */
export interface FeeStructure {
  fixedFee: number; // Fixed fee per transaction
  percentageFee: number; // Percentage of transaction value
}

/**
 * Calculate total fees for a trade
 */
export function calculateTradeFees(
  tradeValue: number,
  feeStructure: FeeStructure
): number {
  const percentageFee = tradeValue * feeStructure.percentageFee;
  return feeStructure.fixedFee + percentageFee;
}

/**
 * Calculate total cost for a buy trade (including fees)
 */
export function calculateBuyTotalCost(
  quantity: number,
  price: number,
  fees: number
): number {
  return quantity * price + fees;
}

/**
 * Calculate net proceeds for a sell trade (after fees)
 */
export function calculateSellNetProceeds(
  quantity: number,
  price: number,
  fees: number
): number {
  return quantity * price - fees;
}
