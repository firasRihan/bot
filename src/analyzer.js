// crypto-analyzer-bot/src/analyzer.js
const BinanceAPI = require('./binanceAPI');
const TechnicalAnalysis = require('./technicalAnalysis');
const SignalGenerator = require('./signalGenerator');

class CryptoAnalyzer {
  constructor() {
    this.binanceAPI = new BinanceAPI();
    this.technicalAnalysis = new TechnicalAnalysis();
    this.signalGenerator = new SignalGenerator();
  }

  async analyzeSymbol(symbol, holding = false, timeframe = '4h') {
    try {
      // Fetch market data
      const klines = await this.binanceAPI.getKlines(symbol, timeframe, 500);
      const ticker = await this.binanceAPI.getTicker(symbol);
      
      // Calculate technical indicators
      const indicators = this.technicalAnalysis.calculateIndicators(klines);
      
      // Find support and resistance levels
      const supportResistance = this.technicalAnalysis.findSupportResistance(klines);
      
      // Generate trading signal
      const signal = this.signalGenerator.generateSignal(
        indicators,
        supportResistance,
        ticker.lastPrice
      );
      
      // Generate recommendations
      const recommendation = holding
        ? this.signalGenerator.generateExitStrategy(ticker.lastPrice, supportResistance, indicators)
        : this.signalGenerator.generateEntryStrategy(ticker.lastPrice, supportResistance, indicators);
      
      return {
        symbol,
        timeframe,
        currentPrice: parseFloat(ticker.lastPrice),
        indicators,
        supportResistance,
        signal,
        recommendation
      };
    } catch (error) {
      throw new Error(`Analysis failed: ${error.message}`);
    }
  }

  async getDCALevels(symbol, entryPrice) {
    try {
      const ticker = await this.binanceAPI.getTicker(symbol);
      const currentPrice = parseFloat(ticker.lastPrice);
      const klines = await this.binanceAPI.getKlines(symbol, '4h', 500);
      
      const supportResistance = this.technicalAnalysis.findSupportResistance(klines);
      
      return this.signalGenerator.generateDCALevels(
        entryPrice,
        currentPrice,
        supportResistance
      );
    } catch (error) {
      throw new Error(`DCA calculation failed: ${error.message}`);
    }
  }
}

module.exports = CryptoAnalyzer;