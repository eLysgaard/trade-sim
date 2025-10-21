import { describe, it, expect } from 'vitest';
import { TradeModel } from '../../../src/domain/Trade.js';
import { TradeType } from '../../../src/types/index.js';

describe('TradeModel', () => {
  describe('fromRaw', () => {
    it('should create a valid BUY trade', () => {
      const raw = {
        symbol: 'aapl',
        type: TradeType.BUY,
        quantity: 100,
        price: 150.5,
        timestamp: new Date('2024-01-15'),
        fees: 29,
      };

      const trade = TradeModel.fromRaw(raw);

      expect(trade.symbol).toBe('AAPL'); // Should uppercase
      expect(trade.type).toBe(TradeType.BUY);
      expect(trade.quantity).toBe(100);
      expect(trade.price).toBe(150.5);
      expect(trade.fees).toBe(29);
      expect(trade.totalCost).toBe(15050 + 29); // 100 * 150.5 + 29
      expect(trade.id).toBeDefined();
    });

    it('should create a valid SELL trade', () => {
      const raw = {
        symbol: 'TSLA',
        type: TradeType.SELL,
        quantity: 50,
        price: 200,
        timestamp: new Date('2024-01-20'),
        fees: 29,
      };

      const trade = TradeModel.fromRaw(raw);

      expect(trade.type).toBe(TradeType.SELL);
      expect(trade.totalCost).toBe(10000 - 29); // 50 * 200 - 29 (proceeds after fees)
    });

    it('should use provided fees over raw fees', () => {
      const raw = {
        symbol: 'MSFT',
        type: TradeType.BUY,
        quantity: 10,
        price: 300,
        timestamp: new Date('2024-01-10'),
        fees: 10,
      };

      const trade = TradeModel.fromRaw(raw, 50);

      expect(trade.fees).toBe(50);
      expect(trade.totalCost).toBe(3000 + 50);
    });

    it('should default fees to 0 if not provided', () => {
      const raw = {
        symbol: 'GOOGL',
        type: TradeType.BUY,
        quantity: 5,
        price: 100,
        timestamp: new Date('2024-01-01'),
      };

      const trade = TradeModel.fromRaw(raw);

      expect(trade.fees).toBe(0);
      expect(trade.totalCost).toBe(500);
    });

    it('should throw on invalid input', () => {
      expect(() =>
        TradeModel.fromRaw({
          symbol: '',
          type: TradeType.BUY,
          quantity: -10,
          price: 100,
          timestamp: new Date(),
        })
      ).toThrow();
    });
  });

  describe('calculateTotalCost', () => {
    it('should calculate BUY total cost correctly', () => {
      const cost = TradeModel.calculateTotalCost(TradeType.BUY, 100, 50, 29);
      expect(cost).toBe(5029); // 100 * 50 + 29
    });

    it('should calculate SELL net proceeds correctly', () => {
      const proceeds = TradeModel.calculateTotalCost(TradeType.SELL, 100, 50, 29);
      expect(proceeds).toBe(4971); // 100 * 50 - 29
    });
  });

  describe('calculateFees', () => {
    it('should calculate combined fixed and percentage fees', () => {
      const fees = TradeModel.calculateFees(100, 100, 29, 0.0015);
      expect(fees).toBe(44); // 29 + (10000 * 0.0015) = 29 + 15
    });

    it('should calculate only fixed fee when percentage is 0', () => {
      const fees = TradeModel.calculateFees(100, 100, 29, 0);
      expect(fees).toBe(29);
    });

    it('should calculate only percentage fee when fixed is 0', () => {
      const fees = TradeModel.calculateFees(100, 100, 0, 0.001);
      expect(fees).toBe(10); // 10000 * 0.001
    });
  });

  describe('validateExecution', () => {
    it('should validate BUY with sufficient cash', () => {
      const trade = TradeModel.fromRaw({
        symbol: 'AAPL',
        type: TradeType.BUY,
        quantity: 10,
        price: 100,
        timestamp: new Date(),
        fees: 29,
      });

      const result = TradeModel.validateExecution(trade, 2000, 0);

      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should fail BUY with insufficient cash', () => {
      const trade = TradeModel.fromRaw({
        symbol: 'AAPL',
        type: TradeType.BUY,
        quantity: 10,
        price: 100,
        timestamp: new Date(),
        fees: 29,
      });

      const result = TradeModel.validateExecution(trade, 500, 0);

      expect(result.valid).toBe(false);
      expect(result.error).toContain('Insufficient cash');
    });

    it('should validate SELL with sufficient shares', () => {
      const trade = TradeModel.fromRaw({
        symbol: 'AAPL',
        type: TradeType.SELL,
        quantity: 10,
        price: 100,
        timestamp: new Date(),
        fees: 29,
      });

      const result = TradeModel.validateExecution(trade, 0, 20);

      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should fail SELL with insufficient shares', () => {
      const trade = TradeModel.fromRaw({
        symbol: 'AAPL',
        type: TradeType.SELL,
        quantity: 10,
        price: 100,
        timestamp: new Date(),
        fees: 29,
      });

      const result = TradeModel.validateExecution(trade, 0, 5);

      expect(result.valid).toBe(false);
      expect(result.error).toContain('Insufficient shares');
    });
  });
});
