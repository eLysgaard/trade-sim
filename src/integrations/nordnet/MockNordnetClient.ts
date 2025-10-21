import type { MarketDataSeries } from '../../types/index.js';
import { startOfDay, addDays, differenceInDays } from 'date-fns';

/**
 * Mock Nordnet client for testing without real API calls
 */
export class MockNordnetMarketDataClient {
  private mockPrices: Map<string, number> = new Map();
  private mockHistoricalData: Map<string, MarketDataSeries> = new Map();

  constructor() {
    // Initialize with some default mock data
    this.setMockPrice('AAPL', 150);
    this.setMockPrice('TSLA', 200);
    this.setMockPrice('GOOGL', 120);
    this.setMockPrice('MSFT', 300);
  }

  /**
   * Set mock current price for a symbol
   */
  setMockPrice(symbol: string, price: number): void {
    this.mockPrices.set(symbol.toUpperCase(), price);
  }

  /**
   * Set mock historical data for a symbol
   */
  setMockHistoricalData(symbol: string, data: MarketDataSeries): void {
    this.mockHistoricalData.set(symbol.toUpperCase(), data);
  }

  /**
   * Find instrument (always succeeds in mock)
   */
  async findInstrument(symbol: string): Promise<{ id: number; symbol: string; name: string }> {
    return {
      id: Math.floor(Math.random() * 100000),
      symbol: symbol.toUpperCase(),
      name: `${symbol.toUpperCase()} Inc.`,
    };
  }

  /**
   * Get current price (from mock data)
   */
  async getCurrentPrice(symbol: string): Promise<number> {
    const price = this.mockPrices.get(symbol.toUpperCase());

    if (price === undefined) {
      throw new Error(`No mock price set for ${symbol}`);
    }

    return price;
  }

  /**
   * Get historical prices (generate mock data if not set)
   */
  async getHistoricalPrices(
    symbol: string,
    startDate: Date,
    endDate: Date
  ): Promise<MarketDataSeries> {
    const symbolUpper = symbol.toUpperCase();
    const existing = this.mockHistoricalData.get(symbolUpper);

    if (existing) {
      return existing;
    }

    // Generate mock data
    const basePrice = this.mockPrices.get(symbolUpper) ?? 100;
    const data = [];

    const days = differenceInDays(endDate, startDate) + 1;

    for (let i = 0; i < days; i++) {
      const date = addDays(startOfDay(startDate), i);

      // Skip weekends (simplified)
      if (date.getDay() === 0 || date.getDay() === 6) {
        continue;
      }

      // Generate random price movements
      const variation = (Math.random() - 0.5) * basePrice * 0.02; // ±1%
      const price = basePrice + variation;

      const open = price + (Math.random() - 0.5) * price * 0.01;
      const close = price + (Math.random() - 0.5) * price * 0.01;
      const high = Math.max(open, close) * (1 + Math.random() * 0.01);
      const low = Math.min(open, close) * (1 - Math.random() * 0.01);

      data.push({
        symbol: symbolUpper,
        date,
        open,
        high,
        low,
        close,
        volume: BigInt(Math.floor(Math.random() * 1000000) + 100000),
      });
    }

    return {
      symbol: symbolUpper,
      data,
      startDate,
      endDate,
      source: 'mock',
    };
  }

  /**
   * Get price for a specific date
   */
  async getPriceForDate(symbol: string, date: Date): Promise<number | null> {
    const series = await this.getHistoricalPrices(symbol, date, date);

    if (series.data.length === 0) {
      return null;
    }

    return series.data[0]!.close;
  }

  /**
   * Always authenticated in mock
   */
  isAuthenticated(): boolean {
    return true;
  }

  /**
   * No underlying client in mock
   */
  getClient(): never {
    throw new Error('No underlying client in mock');
  }
}
