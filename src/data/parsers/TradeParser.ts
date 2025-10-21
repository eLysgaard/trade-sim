import type { RawTrade } from '../../types/index.js';
import { RawTradeSchema, TradeType } from '../../types/index.js';

/**
 * Base interface for trade parsers
 */
export interface ITradeParser {
  parse(content: string): Promise<RawTrade[]>;
  parseFile(filePath: string): Promise<RawTrade[]>;
}

/**
 * Parse result with validation info
 */
export interface ParseResult {
  trades: RawTrade[];
  errors: ParseError[];
  totalRows: number;
  validRows: number;
  invalidRows: number;
}

/**
 * Parse error information
 */
export interface ParseError {
  row: number;
  message: string;
  data?: unknown;
}

/**
 * Base trade parser with common functionality
 */
export abstract class BaseTradeParser implements ITradeParser {
  abstract parse(content: string): Promise<RawTrade[]>;
  abstract parseFile(filePath: string): Promise<RawTrade[]>;

  /**
   * Validate and convert raw data to RawTrade
   */
  protected validateTrade(data: unknown, rowNumber: number): { trade?: RawTrade; error?: ParseError } {
    try {
      // Normalize the data
      const normalized = this.normalizeData(data);

      // Validate with Zod schema
      const trade = RawTradeSchema.parse(normalized);

      return { trade };
    } catch (error) {
      return {
        error: {
          row: rowNumber,
          message: error instanceof Error ? error.message : 'Unknown validation error',
          data,
        },
      };
    }
  }

  /**
   * Normalize data to match RawTrade format
   * Handles common variations in field names and formats
   */
  protected normalizeData(data: unknown): unknown {
    if (typeof data !== 'object' || data === null) {
      throw new Error('Trade data must be an object');
    }

    const record = data as Record<string, unknown>;
    const normalized: Record<string, unknown> = {};

    // Normalize symbol (ticker, stock, instrument)
    normalized.symbol = this.findField(record, ['symbol', 'ticker', 'stock', 'instrument']) ?? '';

    // Normalize type (action, side, direction)
    const typeValue = this.findField(record, ['type', 'action', 'side', 'direction']);
    normalized.type = this.normalizeTradeType(typeValue);

    // Normalize quantity (shares, amount, qty, size)
    const quantityValue = this.findField(record, ['quantity', 'shares', 'amount', 'qty', 'size']);
    normalized.quantity = this.parseNumber(quantityValue);

    // Normalize price (price, rate, pricePerShare, unitPrice)
    const priceValue = this.findField(record, ['price', 'rate', 'pricePerShare', 'unitPrice']);
    normalized.price = this.parseNumber(priceValue);

    // Normalize timestamp (timestamp, date, datetime, time, tradeDate)
    const timestampValue = this.findField(record, ['timestamp', 'date', 'datetime', 'time', 'tradeDate']);
    normalized.timestamp = timestampValue;

    // Normalize fees (fees, commission, cost, transactionFee)
    const feesValue = this.findField(record, ['fees', 'commission', 'cost', 'transactionFee']);
    if (feesValue !== undefined) {
      normalized.fees = this.parseNumber(feesValue);
    }

    // Pass through any additional fields as metadata
    const metadataKeys = Object.keys(record).filter(
      key => !['symbol', 'ticker', 'stock', 'instrument', 'type', 'action', 'side', 'direction',
               'quantity', 'shares', 'amount', 'qty', 'size', 'price', 'rate', 'pricePerShare',
               'unitPrice', 'timestamp', 'date', 'datetime', 'time', 'tradeDate', 'fees',
               'commission', 'cost', 'transactionFee'].includes(key.toLowerCase())
    );

    if (metadataKeys.length > 0) {
      const metadata: Record<string, unknown> = {};
      metadataKeys.forEach(key => {
        metadata[key] = record[key];
      });
      normalized.metadata = metadata;
    }

    return normalized;
  }

  /**
   * Find field by multiple possible names (case-insensitive)
   */
  protected findField(record: Record<string, unknown>, fieldNames: string[]): unknown {
    for (const name of fieldNames) {
      const key = Object.keys(record).find(k => k.toLowerCase() === name.toLowerCase());
      if (key && record[key] !== undefined && record[key] !== null) {
        return record[key];
      }
    }
    return undefined;
  }

  /**
   * Normalize trade type to BUY or SELL
   */
  protected normalizeTradeType(value: unknown): TradeType {
    if (typeof value !== 'string') {
      throw new Error(`Invalid trade type: ${value}`);
    }

    const normalized = value.toUpperCase().trim();

    // Handle common variations
    if (['BUY', 'B', 'BOUGHT', 'LONG', 'PURCHASE'].includes(normalized)) {
      return TradeType.BUY;
    }

    if (['SELL', 'S', 'SOLD', 'SHORT', 'SALE'].includes(normalized)) {
      return TradeType.SELL;
    }

    throw new Error(`Unknown trade type: ${value}`);
  }

  /**
   * Parse number from various formats
   */
  protected parseNumber(value: unknown): number {
    if (typeof value === 'number') {
      return value;
    }

    if (typeof value === 'string') {
      // Remove common formatting (commas, spaces)
      const cleaned = value.replace(/[,\s]/g, '');
      const parsed = parseFloat(cleaned);

      if (isNaN(parsed)) {
        throw new Error(`Cannot parse number: ${value}`);
      }

      return parsed;
    }

    throw new Error(`Cannot parse number: ${value}`);
  }

  /**
   * Parse with detailed results including errors
   */
  async parseWithDetails(content: string): Promise<ParseResult> {
    const trades: RawTrade[] = [];
    const errors: ParseError[] = [];

    try {
      const parsedTrades = await this.parse(content);
      trades.push(...parsedTrades);
    } catch (error) {
      // If the entire parsing fails, return it as an error
      errors.push({
        row: 0,
        message: error instanceof Error ? error.message : 'Failed to parse file',
      });
    }

    return {
      trades,
      errors,
      totalRows: trades.length + errors.length,
      validRows: trades.length,
      invalidRows: errors.length,
    };
  }
}
