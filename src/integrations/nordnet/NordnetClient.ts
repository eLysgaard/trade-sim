import { NordnetClient as BaseNordnetClient } from 'nordnet-ts';
import type { MarketDataPoint, MarketDataSeries } from '../../types/index.js';
import { startOfDay, endOfDay, parseISO } from 'date-fns';

/**
 * Configuration for Nordnet client
 */
export interface NordnetConfig {
  sessionId?: string;
  baseUrl?: string;
  language?: string;
  timeout?: number;
}

/**
 * Wrapper around nordnet-ts library for market data fetching
 */
export class NordnetMarketDataClient {
  private client: BaseNordnetClient;
  private config: Required<NordnetConfig>;

  constructor(config?: NordnetConfig) {
    this.config = {
      sessionId: config?.sessionId ?? process.env.NORDNET_SESSION_ID ?? '',
      baseUrl: config?.baseUrl ?? process.env.NORDNET_BASE_URL ?? 'https://www.nordnet.no/api/2',
      language: config?.language ?? process.env.NORDNET_LANGUAGE ?? 'no',
      timeout: config?.timeout ?? 30000,
    };

    this.client = new BaseNordnetClient({
      sessionId: this.config.sessionId,
      baseUrl: this.config.baseUrl,
      language: this.config.language,
      timeout: this.config.timeout,
    });
  }

  /**
   * Search for an instrument by symbol
   */
  async findInstrument(symbol: string): Promise<{ id: number; symbol: string; name: string } | null> {
    try {
      const results = await this.client.search.search(symbol, {
        limit: 10,
      });

      // Find exact match or best match
      const exactMatch = results.results?.find(
        (r) => r.symbol?.toUpperCase() === symbol.toUpperCase()
      );

      if (exactMatch) {
        return {
          id: exactMatch.instrument_id ?? 0,
          symbol: exactMatch.symbol ?? symbol,
          name: exactMatch.name ?? '',
        };
      }

      // Return first result if no exact match
      const firstResult = results.results?.[0];
      if (firstResult) {
        return {
          id: firstResult.instrument_id ?? 0,
          symbol: firstResult.symbol ?? symbol,
          name: firstResult.name ?? '',
        };
      }

      return null;
    } catch (error) {
      throw new Error(
        `Failed to find instrument ${symbol}: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Get current price for a symbol
   */
  async getCurrentPrice(symbol: string): Promise<number> {
    const instrument = await this.findInstrument(symbol);

    if (!instrument) {
      throw new Error(`Instrument not found: ${symbol}`);
    }

    try {
      const info = await this.client.instruments.getInstrument(instrument.id);

      // Try different price fields
      const price =
        info.last_price ??
        info.close_price ??
        info.bid_price ??
        info.ask_price;

      if (price === undefined || price === null) {
        throw new Error(`No price available for ${symbol}`);
      }

      return Number(price);
    } catch (error) {
      throw new Error(
        `Failed to get current price for ${symbol}: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Get historical prices for a symbol
   */
  async getHistoricalPrices(
    symbol: string,
    startDate: Date,
    endDate: Date
  ): Promise<MarketDataSeries> {
    const instrument = await this.findInstrument(symbol);

    if (!instrument) {
      throw new Error(`Instrument not found: ${symbol}`);
    }

    try {
      // Nordnet API expects dates in YYYY-MM-DD format
      const fromDate = startOfDay(startDate).toISOString().split('T')[0];
      const toDate = endOfDay(endDate).toISOString().split('T')[0];

      const trades = await this.client.instruments.getInstrumentTrades(instrument.id, {
        from: fromDate!,
        to: toDate!,
      });

      // Convert trades to OHLCV format
      // Group by date and calculate OHLC
      const priceMap = new Map<string, MarketDataPoint>();

      if (trades.trades && Array.isArray(trades.trades)) {
        for (const trade of trades.trades) {
          if (!trade.time || !trade.price || !trade.volume) continue;

          const date = startOfDay(parseISO(trade.time)).toISOString().split('T')[0]!;
          const price = Number(trade.price);
          const volume = Number(trade.volume);

          const existing = priceMap.get(date);

          if (existing) {
            // Update OHLC
            existing.high = Math.max(existing.high, price);
            existing.low = Math.min(existing.low, price);
            existing.close = price; // Last trade of the day
            existing.volume += BigInt(volume);
          } else {
            // New date
            priceMap.set(date, {
              symbol: instrument.symbol,
              date: parseISO(date),
              open: price,
              high: price,
              low: price,
              close: price,
              volume: BigInt(volume),
            });
          }
        }
      }

      const data = Array.from(priceMap.values()).sort((a, b) => a.date.getTime() - b.date.getTime());

      return {
        symbol: instrument.symbol,
        data,
        startDate,
        endDate,
        source: 'nordnet',
      };
    } catch (error) {
      throw new Error(
        `Failed to get historical prices for ${symbol}: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Get price for a specific date (or closest available)
   */
  async getPriceForDate(symbol: string, date: Date): Promise<number | null> {
    // Get prices for a range around the date
    const startDate = new Date(date);
    startDate.setDate(startDate.getDate() - 7); // 7 days before

    const endDate = new Date(date);
    endDate.setDate(endDate.getDate() + 7); // 7 days after

    const series = await this.getHistoricalPrices(symbol, startDate, endDate);

    if (series.data.length === 0) {
      return null;
    }

    // Find closest date
    const targetTime = date.getTime();
    let closest = series.data[0];
    let minDiff = Math.abs(closest!.date.getTime() - targetTime);

    for (const point of series.data) {
      const diff = Math.abs(point.date.getTime() - targetTime);
      if (diff < minDiff) {
        minDiff = diff;
        closest = point;
      }
    }

    return closest!.close;
  }

  /**
   * Check if client is authenticated
   */
  isAuthenticated(): boolean {
    return this.config.sessionId.length > 0;
  }

  /**
   * Get underlying nordnet-ts client for advanced usage
   */
  getClient(): BaseNordnetClient {
    return this.client;
  }
}
