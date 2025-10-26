// crypto-analyzer-bot/src/binanceAPI.js
const axios = require("axios");

class BinanceAPI {
  constructor() {
    this.baseURL = "https://api.binance.com/api/v3";
  }

  async getKlines(symbol, interval = "4h", limit = 500) {
    try {
      console.log({ symbol, interval, limit });
      const response = await axios.get(`${this.baseURL}/klines`, {
        params: { symbol, interval, limit },
      });

      return response.data.map((candle) => ({
        openTime: candle[0],
        open: parseFloat(candle[1]),
        high: parseFloat(candle[2]),
        low: parseFloat(candle[3]),
        close: parseFloat(candle[4]),
        volume: parseFloat(candle[5]),
        closeTime: candle[6],
        quoteVolume: parseFloat(candle[7]),
        trades: candle[8],
      }));
    } catch (error) {
      throw new Error(`Failed to fetch klines: ${error.message}`);
    }
  }

  async getTicker(symbol) {
    try {
      const response = await axios.get(`${this.baseURL}/ticker/24hr`, {
        params: { symbol },
      });

      return {
        symbol: response.data.symbol,
        lastPrice: response.data.lastPrice,
        priceChange: response.data.priceChange,
        priceChangePercent: response.data.priceChangePercent,
        volume: response.data.volume,
        quoteVolume: response.data.quoteVolume,
        highPrice: response.data.highPrice,
        lowPrice: response.data.lowPrice,
      };
    } catch (error) {
      throw new Error(`Failed to fetch ticker: ${error.message}`);
    }
  }

  async getSymbolPrice(symbol) {
    try {
      const response = await axios.get(`${this.baseURL}/ticker/price`, {
        params: { symbol },
      });
      return parseFloat(response.data.price);
    } catch (error) {
      throw new Error(`Failed to fetch price: ${error.message}`);
    }
  }
}

module.exports = BinanceAPI;
