import { describe, it, expect } from 'vitest';
import { CsvTradeParser } from '../../../src/data/parsers/CsvTradeParser.js';
import { TradeType } from '../../../src/types/index.js';
import { resolve } from 'path';

describe('CsvTradeParser', () => {
  const parser = new CsvTradeParser();

  describe('parse', () => {
    it('should parse valid CSV content', async () => {
      const csv = `symbol,type,quantity,price,timestamp,fees
AAPL,BUY,100,150.50,2024-01-15,29.00
TSLA,SELL,50,200.00,2024-01-16,29.00`;

      const trades = await parser.parse(csv);

      expect(trades).toHaveLength(2);

      expect(trades[0]?.symbol).toBe('AAPL');
      expect(trades[0]?.type).toBe(TradeType.BUY);
      expect(trades[0]?.quantity).toBe(100);
      expect(trades[0]?.price).toBe(150.50);
      expect(trades[0]?.fees).toBe(29.00);

      expect(trades[1]?.symbol).toBe('TSLA');
      expect(trades[1]?.type).toBe(TradeType.SELL);
    });

    it('should parse CSV with flexible column names', async () => {
      const csv = `ticker,action,shares,pricePerShare,date,commission
aapl,bought,100,150.50,2024-01-15,29.00
tsla,sold,50,200.00,2024-01-16,29.00`;

      const trades = await parser.parse(csv);

      expect(trades).toHaveLength(2);
      expect(trades[0]?.symbol).toBe('AAPL'); // Should uppercase
      expect(trades[0]?.type).toBe(TradeType.BUY);
      expect(trades[0]?.quantity).toBe(100);
    });

    it('should handle CSV with no fees column', async () => {
      const csv = `symbol,type,quantity,price,timestamp
AAPL,BUY,100,150.50,2024-01-15`;

      const trades = await parser.parse(csv);

      expect(trades).toHaveLength(1);
      expect(trades[0]?.fees).toBe(0);
    });

    it('should handle various trade type aliases', async () => {
      const csv = `symbol,type,quantity,price,timestamp
AAPL,B,100,150.50,2024-01-15
TSLA,BOUGHT,50,200,2024-01-16
GOOGL,LONG,25,120,2024-01-17
MSFT,S,75,300,2024-01-18
AMZN,SOLD,10,150,2024-01-19
META,SHORT,5,400,2024-01-20`;

      const trades = await parser.parse(csv);

      expect(trades).toHaveLength(6);
      expect(trades[0]?.type).toBe(TradeType.BUY);
      expect(trades[1]?.type).toBe(TradeType.BUY);
      expect(trades[2]?.type).toBe(TradeType.BUY);
      expect(trades[3]?.type).toBe(TradeType.SELL);
      expect(trades[4]?.type).toBe(TradeType.SELL);
      expect(trades[5]?.type).toBe(TradeType.SELL);
    });

    it('should handle numbers with commas', async () => {
      const csv = `symbol,type,quantity,price,timestamp
AAPL,BUY,1000,1,500.50,2024-01-15`;

      const trades = await parser.parse(csv);

      expect(trades).toHaveLength(1);
      expect(trades[0]?.quantity).toBe(1000);
      expect(trades[0]?.price).toBe(1500.50);
    });

    it('should throw on invalid CSV', async () => {
      const csv = `invalid csv content without proper structure`;

      await expect(parser.parse(csv)).rejects.toThrow();
    });

    it('should throw on missing required fields', async () => {
      const csv = `symbol,type
AAPL,BUY`;

      await expect(parser.parse(csv)).rejects.toThrow();
    });

    it('should throw on invalid trade type', async () => {
      const csv = `symbol,type,quantity,price,timestamp
AAPL,INVALID,100,150.50,2024-01-15`;

      await expect(parser.parse(csv)).rejects.toThrow('Unknown trade type');
    });
  });

  describe('parseFile', () => {
    it('should parse valid CSV file', async () => {
      const filePath = resolve(__dirname, '../../fixtures/trades.csv');
      const trades = await parser.parseFile(filePath);

      expect(trades.length).toBeGreaterThan(0);
      expect(trades[0]?.symbol).toBeDefined();
      expect(trades[0]?.type).toBeDefined();
    });

    it('should parse CSV with flexible column names', async () => {
      const filePath = resolve(__dirname, '../../fixtures/trades-flexible.csv');
      const trades = await parser.parseFile(filePath);

      expect(trades.length).toBeGreaterThan(0);
      expect(trades[0]?.symbol).toBe('AAPL');
    });
  });

  describe('parseWithDetails', () => {
    it('should return detailed results for valid CSV', async () => {
      const csv = `symbol,type,quantity,price,timestamp
AAPL,BUY,100,150.50,2024-01-15
TSLA,SELL,50,200.00,2024-01-16`;

      const result = await parser.parseWithDetails(csv);

      expect(result.validRows).toBe(2);
      expect(result.invalidRows).toBe(0);
      expect(result.totalRows).toBe(2);
      expect(result.errors).toHaveLength(0);
      expect(result.trades).toHaveLength(2);
    });

    it('should collect errors for invalid rows', async () => {
      const csv = `symbol,type,quantity,price,timestamp
AAPL,BUY,100,150.50,2024-01-15
TSLA,INVALID,50,200.00,2024-01-16
GOOGL,SELL,25,120.00,2024-01-17`;

      const result = await parser.parseWithDetails(csv);

      expect(result.validRows).toBe(2);
      expect(result.invalidRows).toBe(1);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]?.message).toContain('trade type');
    });
  });
});
