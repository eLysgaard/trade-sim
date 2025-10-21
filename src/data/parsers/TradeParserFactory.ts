import { extname } from 'path';
import type { ITradeParser } from './TradeParser.js';
import { CsvTradeParser } from './CsvTradeParser.js';
import { JsonTradeParser } from './JsonTradeParser.js';

/**
 * Factory for creating appropriate trade parser based on file type
 */
export class TradeParserFactory {
  /**
   * Create parser based on file extension
   */
  static createFromFile(filePath: string): ITradeParser {
    const ext = extname(filePath).toLowerCase();

    switch (ext) {
      case '.csv':
        return new CsvTradeParser();
      case '.json':
        return new JsonTradeParser();
      default:
        throw new Error(`Unsupported file format: ${ext}. Supported formats: .csv, .json`);
    }
  }

  /**
   * Create parser for specific format
   */
  static create(format: 'csv' | 'json'): ITradeParser {
    switch (format) {
      case 'csv':
        return new CsvTradeParser();
      case 'json':
        return new JsonTradeParser();
      default:
        throw new Error(`Unsupported format: ${format}`);
    }
  }
}
