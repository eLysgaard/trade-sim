import { describe, it, expect, beforeEach } from 'vitest';
import { MockNordnetMarketDataClient } from '../../../src/integrations/nordnet/MockNordnetClient.js';

describe('MockNordnetMarketDataClient', () => {
  let client: MockNordnetMarketDataClient;

  beforeEach(() => {
    client = new MockNordnetMarketDataClient();
  });

  describe('findInstrument', () => {
    it('should always find an instrument', async () => {
      const instrument = await client.findInstrument('AAPL');

      expect(instrument).toBeDefined();
      expect(instrument.symbol).toBe('AAPL');
      expect(instrument.id).toBeGreaterThan(0);
    });
  });

  describe('getCurrentPrice', () => {
    it('should return mock price', async () => {
      client.setMockPrice('AAPL', 150.50);

      const price = await client.getCurrentPrice('AAPL');

      expect(price).toBe(150.50);
    });

    it('should throw if no mock price set', async () => {
      await expect(client.getCurrentPrice('UNKNOWN')).rejects.toThrow('No mock price');
    });
  });

  describe('getHistoricalPrices', () => {
    it('should generate mock historical data', async () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-10');

      const series = await client.getHistoricalPrices('AAPL', startDate, endDate);

      expect(series.symbol).toBe('AAPL');
      expect(series.data.length).toBeGreaterThan(0);
      expect(series.startDate).toEqual(startDate);
      expect(series.endDate).toEqual(endDate);
      expect(series.source).toBe('mock');

      // Check data structure
      const point = series.data[0];
      expect(point?.open).toBeGreaterThan(0);
      expect(point?.high).toBeGreaterThan(0);
      expect(point?.low).toBeGreaterThan(0);
      expect(point?.close).toBeGreaterThan(0);
      expect(point?.volume).toBeGreaterThan(0n);
    });

    it('should return preset historical data if available', async () => {
      const mockData = {
        symbol: 'AAPL',
        data: [
          {
            symbol: 'AAPL',
            date: new Date('2024-01-15'),
            open: 150,
            high: 155,
            low: 148,
            close: 152,
            volume: 1000000n,
          },
        ],
        startDate: new Date('2024-01-15'),
        endDate: new Date('2024-01-15'),
        source: 'test',
      };

      client.setMockHistoricalData('AAPL', mockData);

      const series = await client.getHistoricalPrices('AAPL', new Date('2024-01-15'), new Date('2024-01-15'));

      expect(series).toEqual(mockData);
    });
  });

  describe('getPriceForDate', () => {
    it('should return price for specific date', async () => {
      const date = new Date('2024-01-15');

      const price = await client.getPriceForDate('AAPL', date);

      expect(price).toBeGreaterThan(0);
    });
  });

  describe('isAuthenticated', () => {
    it('should always return true for mock', () => {
      expect(client.isAuthenticated()).toBe(true);
    });
  });
});
