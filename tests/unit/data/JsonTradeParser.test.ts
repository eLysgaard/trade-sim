import { describe, it, expect } from 'vitest';
import { JsonTradeParser } from '../../../src/data/parsers/JsonTradeParser.js';
import { TradeType } from '../../../src/types/index.js';
import { resolve } from 'path';

describe('JsonTradeParser', () => {
  const parser = new JsonTradeParser();

  describe('parse', () => {
    it('should parse valid JSON array', async () => {
      const json = JSON.stringify([
        {
          symbol: 'AAPL',
          type: 'BUY',
          quantity: 100,
          price: 150.50,
          timestamp: '2024-01-15',
          fees: 29.00,
        },
        {
          symbol: 'TSLA',
          type: 'SELL',
          quantity: 50,
          price: 200.00,
          timestamp: '2024-01-16',
          fees: 29.00,
        },
      ]);

      const trades = await parser.parse(json);

      expect(trades).toHaveLength(2);
      expect(trades[0]?.symbol).toBe('AAPL');
      expect(trades[0]?.type).toBe(TradeType.BUY);
      expect(trades[1]?.symbol).toBe('TSLA');
      expect(trades[1]?.type).toBe(TradeType.SELL);
    });

    it('should parse JSON with trades property', async () => {
      const json = JSON.stringify({
        trades: [
          {
            symbol: 'AAPL',
            type: 'BUY',
            quantity: 100,
            price: 150.50,
            timestamp: '2024-01-15',
          },
        ],
      });

      const trades = await parser.parse(json);

      expect(trades).toHaveLength(1);
      expect(trades[0]?.symbol).toBe('AAPL');
    });

    it('should parse JSON with data property', async () => {
      const json = JSON.stringify({
        data: [
          {
            symbol: 'AAPL',
            type: 'BUY',
            quantity: 100,
            price: 150.50,
            timestamp: '2024-01-15',
          },
        ],
      });

      const trades = await parser.parse(json);

      expect(trades).toHaveLength(1);
    });

    it('should parse JSON with flexible field names', async () => {
      const json = JSON.stringify([
        {
          ticker: 'aapl',
          action: 'bought',
          shares: 100,
          pricePerShare: 150.50,
          date: '2024-01-15',
          commission: 29.00,
        },
      ]);

      const trades = await parser.parse(json);

      expect(trades).toHaveLength(1);
      expect(trades[0]?.symbol).toBe('AAPL');
      expect(trades[0]?.type).toBe(TradeType.BUY);
      expect(trades[0]?.quantity).toBe(100);
      expect(trades[0]?.fees).toBe(29.00);
    });

    it('should handle trades without fees', async () => {
      const json = JSON.stringify([
        {
          symbol: 'AAPL',
          type: 'BUY',
          quantity: 100,
          price: 150.50,
          timestamp: '2024-01-15',
        },
      ]);

      const trades = await parser.parse(json);

      expect(trades).toHaveLength(1);
      expect(trades[0]?.fees).toBe(0);
    });

    it('should preserve metadata', async () => {
      const json = JSON.stringify([
        {
          symbol: 'AAPL',
          type: 'BUY',
          quantity: 100,
          price: 150.50,
          timestamp: '2024-01-15',
          broker: 'Nordnet',
          orderId: '12345',
        },
      ]);

      const trades = await parser.parse(json);

      expect(trades).toHaveLength(1);
      expect(trades[0]?.metadata).toBeDefined();
      expect(trades[0]?.metadata?.broker).toBe('Nordnet');
      expect(trades[0]?.metadata?.orderId).toBe('12345');
    });

    it('should throw on invalid JSON', async () => {
      const json = 'invalid json content';

      await expect(parser.parse(json)).rejects.toThrow('Invalid JSON');
    });

    it('should throw on missing required fields', async () => {
      const json = JSON.stringify([
        {
          symbol: 'AAPL',
          type: 'BUY',
        },
      ]);

      await expect(parser.parse(json)).rejects.toThrow();
    });

    it('should throw on unsupported JSON structure', async () => {
      const json = JSON.stringify({
        someOtherProperty: 'value',
      });

      await expect(parser.parse(json)).rejects.toThrow('trades/data/transactions/orders');
    });
  });

  describe('parseFile', () => {
    it('should parse valid JSON file', async () => {
      const filePath = resolve(__dirname, '../../fixtures/trades.json');
      const trades = await parser.parseFile(filePath);

      expect(trades.length).toBeGreaterThan(0);
      expect(trades[0]?.symbol).toBeDefined();
    });

    it('should parse JSON file with trades wrapper', async () => {
      const filePath = resolve(__dirname, '../../fixtures/trades-wrapped.json');
      const trades = await parser.parseFile(filePath);

      expect(trades.length).toBeGreaterThan(0);
      expect(trades[0]?.symbol).toBe('AAPL');
    });
  });

  describe('parseWithDetails', () => {
    it('should return detailed results for valid JSON', async () => {
      const json = JSON.stringify([
        {
          symbol: 'AAPL',
          type: 'BUY',
          quantity: 100,
          price: 150.50,
          timestamp: '2024-01-15',
        },
      ]);

      const result = await parser.parseWithDetails(json);

      expect(result.validRows).toBe(1);
      expect(result.invalidRows).toBe(0);
      expect(result.errors).toHaveLength(0);
    });

    it('should collect errors for invalid trades', async () => {
      const json = JSON.stringify([
        {
          symbol: 'AAPL',
          type: 'BUY',
          quantity: 100,
          price: 150.50,
          timestamp: '2024-01-15',
        },
        {
          symbol: 'TSLA',
          type: 'INVALID',
          quantity: 50,
          price: 200,
          timestamp: '2024-01-16',
        },
      ]);

      const result = await parser.parseWithDetails(json);

      expect(result.validRows).toBe(1);
      expect(result.invalidRows).toBe(1);
      expect(result.errors).toHaveLength(1);
    });

    it('should handle invalid JSON', async () => {
      const result = await parser.parseWithDetails('invalid json');

      expect(result.validRows).toBe(0);
      expect(result.invalidRows).toBe(1);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]?.message).toContain('Invalid JSON');
    });
  });
});
