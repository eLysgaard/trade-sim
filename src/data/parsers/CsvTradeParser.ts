import Papa from 'papaparse';
import { readFile } from 'fs/promises';
import type { RawTrade } from '../../types/index.js';
import { BaseTradeParser, type ParseResult } from './TradeParser.js';

/**
 * CSV Trade Parser
 * Supports flexible CSV formats with automatic column mapping
 */
export class CsvTradeParser extends BaseTradeParser {
  /**
   * Parse CSV content string
   */
  async parse(content: string): Promise<RawTrade[]> {
    const parseResult = Papa.parse(content, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: false, // Keep as strings, we'll parse manually
      transformHeader: (header: string) => header.trim(),
    });

    if (parseResult.errors.length > 0) {
      const firstError = parseResult.errors[0];
      throw new Error(`CSV parsing error at row ${firstError?.row}: ${firstError?.message}`);
    }

    const trades: RawTrade[] = [];

    for (let i = 0; i < parseResult.data.length; i++) {
      const row = parseResult.data[i];
      const result = this.validateTrade(row, i + 2); // +2 for header + 1-based indexing

      if (result.trade) {
        trades.push(result.trade);
      } else if (result.error) {
        // In strict mode, throw on first error
        // In lenient mode, we could collect errors and continue
        throw new Error(`Row ${result.error.row}: ${result.error.message}`);
      }
    }

    return trades;
  }

  /**
   * Parse CSV file
   */
  async parseFile(filePath: string): Promise<RawTrade[]> {
    const content = await readFile(filePath, 'utf-8');
    return this.parse(content);
  }

  /**
   * Parse CSV with detailed error reporting
   */
  async parseWithDetails(content: string): Promise<ParseResult> {
    const parseResult = Papa.parse(content, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: false,
      transformHeader: (header: string) => header.trim(),
    });

    const trades: RawTrade[] = [];
    const errors: ParseResult['errors'] = [];

    // Add Papa parse errors
    parseResult.errors.forEach(error => {
      errors.push({
        row: error.row ?? 0,
        message: error.message,
      });
    });

    // Validate each row
    for (let i = 0; i < parseResult.data.length; i++) {
      const row = parseResult.data[i];
      const result = this.validateTrade(row, i + 2);

      if (result.trade) {
        trades.push(result.trade);
      } else if (result.error) {
        errors.push(result.error);
      }
    }

    return {
      trades,
      errors,
      totalRows: parseResult.data.length,
      validRows: trades.length,
      invalidRows: errors.length,
    };
  }
}
