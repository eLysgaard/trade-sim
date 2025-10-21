import { describe, it, expect } from 'vitest';
import { PositionModel } from '../../../src/domain/Position.js';
import { createEmptyPosition } from '../../../src/types/index.js';

describe('PositionModel', () => {
  describe('addShares', () => {
    it('should create new position when adding to empty position', () => {
      const position = PositionModel.addShares(undefined, 100, 50, 0.29);

      expect(position.symbol).toBe('UNKNOWN');
      expect(position.quantity).toBe(100);
      expect(position.averageCost).toBe(50.29); // 50 + 0.29 fees per share
      expect(position.totalCost).toBe(5029);
    });

    it('should create new position from defined empty position', () => {
      const empty = createEmptyPosition('AAPL', 50);
      const position = PositionModel.addShares(empty, 100, 50, 0.29);

      expect(position.symbol).toBe('AAPL');
      expect(position.quantity).toBe(100);
      expect(position.averageCost).toBe(50.29);
    });

    it('should calculate weighted average cost when adding to existing position', () => {
      const existing = PositionModel.addShares(undefined, 100, 50, 0); // 100 shares @ $50
      existing.symbol = 'AAPL';

      const updated = PositionModel.addShares(existing, 50, 60, 0); // Add 50 @ $60

      expect(updated.quantity).toBe(150);
      // Weighted avg: (100*50 + 50*60) / 150 = 8000/150 = 53.33
      expect(updated.averageCost).toBeCloseTo(53.33, 2);
      expect(updated.totalCost).toBe(8000);
    });

    it('should include fees per share in average cost', () => {
      const existing = PositionModel.addShares(undefined, 100, 50, 0);
      existing.symbol = 'AAPL';

      const updated = PositionModel.addShares(existing, 100, 50, 0.5); // Add 100 @ $50 + $0.50 fees

      expect(updated.quantity).toBe(200);
      // Total cost: (100*50) + (100*50.5) = 5000 + 5050 = 10050
      // Avg: 10050 / 200 = 50.25
      expect(updated.averageCost).toBe(50.25);
    });
  });

  describe('removeShares', () => {
    it('should remove shares and calculate realized P&L', () => {
      const position = PositionModel.addShares(undefined, 100, 50, 0);
      position.symbol = 'AAPL';

      const result = PositionModel.removeShares(position, 50, 60, 0.29);

      expect(result.position.quantity).toBe(50);
      expect(result.position.averageCost).toBe(50); // Same average cost
      // Realized P&L: sold 50 @ $60 - $0.29 fees = $2985.5
      // Cost basis: 50 * $50 = $2500
      // P&L: $2985.5 - $2500 = $485.5
      expect(result.realizedPnl).toBeCloseTo(485.5, 1);
    });

    it('should close position completely when selling all shares', () => {
      const position = PositionModel.addShares(undefined, 100, 50, 0);
      position.symbol = 'AAPL';

      const result = PositionModel.removeShares(position, 100, 60, 0);

      expect(result.position.quantity).toBe(0);
      expect(result.position.averageCost).toBe(0);
      expect(result.realizedPnl).toBe(1000); // Sold 100 @ $60, cost $50: profit $10/share
    });

    it('should calculate realized loss', () => {
      const position = PositionModel.addShares(undefined, 100, 50, 0);
      position.symbol = 'AAPL';

      const result = PositionModel.removeShares(position, 50, 40, 0);

      expect(result.realizedPnl).toBe(-500); // Sold 50 @ $40, cost $50: loss $10/share
    });

    it('should throw when selling more shares than available', () => {
      const position = PositionModel.addShares(undefined, 100, 50, 0);
      position.symbol = 'AAPL';

      expect(() => PositionModel.removeShares(position, 150, 60, 0)).toThrow(
        'Cannot sell 150 shares'
      );
    });
  });

  describe('updatePrice', () => {
    it('should update unrealized P&L based on new price', () => {
      let position = PositionModel.addShares(undefined, 100, 50, 0);
      position.symbol = 'AAPL';

      position = PositionModel.updatePrice(position, 60);

      expect(position.currentPrice).toBe(60);
      expect(position.marketValue).toBe(6000); // 100 * 60
      expect(position.unrealizedPnl).toBe(1000); // 6000 - 5000
      expect(position.unrealizedPnlPercent).toBe(20); // (1000/5000) * 100
    });

    it('should calculate negative unrealized P&L for losses', () => {
      let position = PositionModel.addShares(undefined, 100, 50, 0);
      position.symbol = 'AAPL';

      position = PositionModel.updatePrice(position, 40);

      expect(position.unrealizedPnl).toBe(-1000);
      expect(position.unrealizedPnlPercent).toBe(-20);
    });
  });

  describe('isEmpty', () => {
    it('should return true for empty position', () => {
      const position = createEmptyPosition('AAPL');
      expect(PositionModel.isEmpty(position)).toBe(true);
    });

    it('should return false for position with shares', () => {
      const position = PositionModel.addShares(undefined, 100, 50, 0);
      expect(PositionModel.isEmpty(position)).toBe(false);
    });
  });

  describe('calculateWeight', () => {
    it('should calculate position weight in portfolio', () => {
      let position = PositionModel.addShares(undefined, 100, 50, 0);
      position = PositionModel.updatePrice(position, 60);

      const weight = PositionModel.calculateWeight(position, 10000);

      expect(weight).toBe(0.6); // 6000 / 10000
    });

    it('should return 0 weight when portfolio value is 0', () => {
      const position = PositionModel.addShares(undefined, 100, 50, 0);

      const weight = PositionModel.calculateWeight(position, 0);

      expect(weight).toBe(0);
    });
  });
});
