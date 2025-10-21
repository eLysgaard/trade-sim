import { describe, it, expect } from 'vitest';
import { TradeParserFactory } from '../../../src/data/parsers/TradeParserFactory.js';
import { CsvTradeParser } from '../../../src/data/parsers/CsvTradeParser.js';
import { JsonTradeParser } from '../../../src/data/parsers/JsonTradeParser.js';

describe('TradeParserFactory', () => {
  describe('createFromFile', () => {
    it('should create CSV parser for .csv files', () => {
      const parser = TradeParserFactory.createFromFile('trades.csv');
      expect(parser).toBeInstanceOf(CsvTradeParser);
    });

    it('should create JSON parser for .json files', () => {
      const parser = TradeParserFactory.createFromFile('trades.json');
      expect(parser).toBeInstanceOf(JsonTradeParser);
    });

    it('should handle uppercase extensions', () => {
      const parser = TradeParserFactory.createFromFile('trades.CSV');
      expect(parser).toBeInstanceOf(CsvTradeParser);
    });

    it('should handle paths with directories', () => {
      const parser = TradeParserFactory.createFromFile('/path/to/trades.json');
      expect(parser).toBeInstanceOf(JsonTradeParser);
    });

    it('should throw for unsupported file types', () => {
      expect(() => TradeParserFactory.createFromFile('trades.xlsx')).toThrow('Unsupported file format');
    });
  });

  describe('create', () => {
    it('should create CSV parser', () => {
      const parser = TradeParserFactory.create('csv');
      expect(parser).toBeInstanceOf(CsvTradeParser);
    });

    it('should create JSON parser', () => {
      const parser = TradeParserFactory.create('json');
      expect(parser).toBeInstanceOf(JsonTradeParser);
    });
  });
});
