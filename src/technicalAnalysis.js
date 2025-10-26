// crypto-analyzer-bot/src/technicalAnalysis.js

class TechnicalAnalysis {
  calculateIndicators(klines) {
    const closes = klines.map((k) => k.close);
    const highs = klines.map((k) => k.high);
    const lows = klines.map((k) => k.low);
    const volumes = klines.map((k) => k.volume);

    return {
      rsi: this.calculateRSI(closes, 14),
      macd: this.calculateMACD(closes),
      ma50: this.calculateMA(closes, 50),
      ma200: this.calculateMA(closes, 200),
      volume: volumes[volumes.length - 1],
      volumeMA: this.calculateMA(volumes, 20),
      ema20: this.calculateEMA(closes, 20),
      ema50: this.calculateEMA(closes, 50),
      bollinger: this.calculateBollingerBands(closes, 20, 2),
      atr: this.calculateATR(highs, lows, closes, 14),
    };
  }

  calculateRSI(prices, period = 14) {
    if (prices.length < period + 1) return 50;

    // Calculate initial average gain and loss
    let gains = [];
    let losses = [];

    // Get price changes
    for (let i = 1; i < prices.length; i++) {
      const change = prices[i] - prices[i - 1];
      gains.push(change > 0 ? change : 0);
      losses.push(change < 0 ? Math.abs(change) : 0);
    }

    // Calculate first average (simple average)
    let avgGain =
      gains.slice(0, period).reduce((sum, val) => sum + val, 0) / period;
    let avgLoss =
      losses.slice(0, period).reduce((sum, val) => sum + val, 0) / period;

    // Apply Wilder's Smoothing Method (EMA-like) for remaining values
    for (let i = period; i < gains.length; i++) {
      avgGain = (avgGain * (period - 1) + gains[i]) / period;
      avgLoss = (avgLoss * (period - 1) + losses[i]) / period;
    }

    if (avgLoss === 0) return 100;
    const rs = avgGain / avgLoss;
    return 100 - 100 / (1 + rs);
  }

  calculateMACD(prices, fast = 12, slow = 26, signal = 9) {
    const emaFast = this.calculateEMA(prices, fast);
    const emaSlow = this.calculateEMA(prices, slow);
    const macdLine = emaFast - emaSlow;

    // For signal line, we need MACD history
    const macdHistory = [];
    for (let i = slow; i < prices.length; i++) {
      const fastEMA = this.calculateEMAAt(prices.slice(0, i + 1), fast);
      const slowEMA = this.calculateEMAAt(prices.slice(0, i + 1), slow);
      macdHistory.push(fastEMA - slowEMA);
    }

    const signalLine = this.calculateEMAAt(macdHistory, signal);
    const histogram = macdLine - signalLine;

    return {
      MACD: macdLine,
      signal: signalLine,
      histogram: histogram,
    };
  }

  calculateMA(prices, period) {
    if (prices.length < period) return prices[prices.length - 1];
    const slice = prices.slice(-period);
    return slice.reduce((sum, price) => sum + price, 0) / period;
  }

  calculateEMA(prices, period) {
    return this.calculateEMAAt(prices, period);
  }

  calculateEMAAt(prices, period) {
    if (prices.length < period) return prices[prices.length - 1];

    const k = 2 / (period + 1);
    let ema = this.calculateMA(prices.slice(0, period), period);

    for (let i = period; i < prices.length; i++) {
      ema = prices[i] * k + ema * (1 - k);
    }

    return ema;
  }

  calculateBollingerBands(prices, period = 20, stdDev = 2) {
    const ma = this.calculateMA(prices, period);
    const slice = prices.slice(-period);

    const squaredDiffs = slice.map((price) => Math.pow(price - ma, 2));
    const variance = squaredDiffs.reduce((sum, val) => sum + val, 0) / period;
    const standardDeviation = Math.sqrt(variance);

    return {
      middle: ma,
      upper: ma + standardDeviation * stdDev,
      lower: ma - standardDeviation * stdDev,
    };
  }

  calculateATR(highs, lows, closes, period = 14) {
    const trueRanges = [];

    for (let i = 1; i < highs.length; i++) {
      const tr = Math.max(
        highs[i] - lows[i],
        Math.abs(highs[i] - closes[i - 1]),
        Math.abs(lows[i] - closes[i - 1])
      );
      trueRanges.push(tr);
    }

    return this.calculateMA(trueRanges, period);
  }

  findSupportResistance(klines, lookback = 100) {
    const recentKlines = klines.slice(-lookback);
    const highs = recentKlines.map((k) => k.high);
    const lows = recentKlines.map((k) => k.low);
    const closes = recentKlines.map((k) => k.close);

    // Find local maxima and minima
    const resistanceLevels = [];
    const supportLevels = [];

    for (let i = 5; i < recentKlines.length - 5; i++) {
      // Check for resistance (local maximum)
      let isResistance = true;
      for (let j = i - 5; j < i + 5; j++) {
        if (j !== i && highs[j] > highs[i]) {
          isResistance = false;
          break;
        }
      }
      if (isResistance) resistanceLevels.push(highs[i]);

      // Check for support (local minimum)
      let isSupport = true;
      for (let j = i - 5; j < i + 5; j++) {
        if (j !== i && lows[j] < lows[i]) {
          isSupport = false;
          break;
        }
      }
      if (isSupport) supportLevels.push(lows[i]);
    }

    // Cluster similar levels
    const clusterResistance = this.clusterLevels(resistanceLevels);
    const clusterSupport = this.clusterLevels(supportLevels);

    const currentPrice = closes[closes.length - 1];

    // Get top 3 resistance above current price
    const resistance = clusterResistance
      .filter((level) => level > currentPrice)
      .sort((a, b) => a - b)
      .slice(0, 3);

    // Get top 3 support below current price
    const support = clusterSupport
      .filter((level) => level < currentPrice)
      .sort((a, b) => b - a)
      .slice(0, 3);

    return { resistance, support };
  }

  clusterLevels(levels, threshold = 0.02) {
    if (levels.length === 0) return [];

    const sorted = [...levels].sort((a, b) => a - b);
    const clusters = [];
    let currentCluster = [sorted[0]];

    for (let i = 1; i < sorted.length; i++) {
      const diff = Math.abs(sorted[i] - sorted[i - 1]) / sorted[i - 1];

      if (diff < threshold) {
        currentCluster.push(sorted[i]);
      } else {
        const avg =
          currentCluster.reduce((sum, val) => sum + val, 0) /
          currentCluster.length;
        clusters.push(avg);
        currentCluster = [sorted[i]];
      }
    }

    if (currentCluster.length > 0) {
      const avg =
        currentCluster.reduce((sum, val) => sum + val, 0) /
        currentCluster.length;
      clusters.push(avg);
    }

    return clusters;
  }
}

module.exports = TechnicalAnalysis;
