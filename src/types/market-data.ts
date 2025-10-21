/**
 * Market Data Types
 */

/**
 * OHLCV price data for a single day
 */
export interface MarketDataPoint {
  symbol: string;
  date: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

/**
 * Time series of market data
 */
export interface MarketDataSeries {
  symbol: string;
  data: MarketDataPoint[];
  startDate: Date;
  endDate: Date;
  source: string;
}

/**
 * Price lookup result
 */
export interface PriceLookup {
  symbol: string;
  date: Date;
  price: number; // Typically closing price
  found: boolean;
}

/**
 * Market data fetch options
 */
export interface MarketDataFetchOptions {
  symbol: string;
  startDate: Date;
  endDate: Date;
  useCache?: boolean;
}
