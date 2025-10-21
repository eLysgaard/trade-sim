import { readFile } from 'fs/promises';
import type { RawTrade } from '../../types/index.js';
import { BaseTradeParser, type ParseResult } from './TradeParser.js';

/**
 * JSON Trade Parser
 * Supports both array of trades and object with trades array
 */
export class JsonTradeParser extends BaseTradeParser {
  /**
   * Parse JSON content string
   */
  async parse(content: string): Promise<RawTrade[]> {
    let data: unknown;

    try {
      data = JSON.parse(content);
    } catch (error) {
      throw new Error(`Invalid JSON: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    // Handle different JSON formats
    const rawTrades = this.extractTradesArray(data);
    const trades: RawTrade[] = [];

    for (let i = 0; i < rawTrades.length; i++) {
      const result = this.validateTrade(rawTrades[i], i + 1);

      if (result.trade) {
        trades.push(result.trade);
      } else if (result.error) {
        throw new Error(`Trade ${result.error.row}: ${result.error.message}`);
      }
    }

    return trades;
  }

  /**
   * Parse JSON file
   */
  async parseFile(filePath: string): Promise<RawTrade[]> {
    const content = await readFile(filePath, 'utf-8');
    return this.parse(content);
  }

  /**
   * Parse JSON with detailed error reporting
   */
  async parseWithDetails(content: string): Promise<ParseResult> {
    let data: unknown;
    const trades: RawTrade[] = [];
    const errors: ParseResult['errors'] = [];

    try {
      data = JSON.parse(content);
    } catch (error) {
      return {
        trades: [],
        errors: [{
          row: 0,
          message: `Invalid JSON: ${error instanceof Error ? error.message : 'Unknown error'}`,
        }],
        totalRows: 0,
        validRows: 0,
        invalidRows: 1,
      };
    }

    const rawTrades = this.extractTradesArray(data);

    for (let i = 0; i < rawTrades.length; i++) {
      const result = this.validateTrade(rawTrades[i], i + 1);

      if (result.trade) {
        trades.push(result.trade);
      } else if (result.error) {
        errors.push(result.error);
      }
    }

    return {
      trades,
      errors,
      totalRows: rawTrades.length,
      validRows: trades.length,
      invalidRows: errors.length,
    };
  }

  /**
   * Extract trades array from various JSON formats
   */
  private extractTradesArray(data: unknown): unknown[] {
    // Direct array
    if (Array.isArray(data)) {
      return data;
    }

    // Object with trades property
    if (typeof data === 'object' && data !== null) {
      const obj = data as Record<string, unknown>;

      // Try common property names
      if (Array.isArray(obj.trades)) {
        return obj.trades;
      }
      if (Array.isArray(obj.data)) {
        return obj.data;
      }
      if (Array.isArray(obj.transactions)) {
        return obj.transactions;
      }
      if (Array.isArray(obj.orders)) {
        return obj.orders;
      }
    }

    throw new Error('JSON must be an array of trades or an object with a trades/data/transactions/orders property');
  }
}
