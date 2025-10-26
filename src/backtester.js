// crypto-analyzer-bot/src/backtester.js
const BinanceAPI = require("./binanceAPI");
const TechnicalAnalysis = require("./technicalAnalysis");
const SignalGenerator = require("./signalGenerator");
const Logger = require("./logger");

class Backtester {
  constructor(config = {}) {
    this.binanceAPI = new BinanceAPI();
    this.technicalAnalysis = new TechnicalAnalysis();
    this.signalGenerator = new SignalGenerator();
    this.logger = new Logger();

    // Backtesting configuration
    this.initialCapital = config.initialCapital || 10000;
    this.tradeSize = config.tradeSize || 0.3; // 30% per trade
    this.commission = config.commission || 0.001; // 0.1% Binance fee
    this.slippage = config.slippage || 0.0005; // 0.05% slippage

    // Results tracking
    this.trades = [];
    this.portfolio = {
      cash: this.initialCapital,
      holdings: {},
      totalValue: this.initialCapital,
    };
  }

  async runBacktest(symbol, startDate, endDate, timeframe = "4h") {
    console.log(
      "\n╔════════════════════════════════════════════════════════════════╗"
    );
    console.log(
      "║                     BACKTESTING ENGINE                         ║"
    );
    console.log(
      "╚════════════════════════════════════════════════════════════════╝\n"
    );

    console.log(`Symbol:           ${symbol}`);
    console.log(`Timeframe:        ${timeframe}`);
    console.log(`Start Date:       ${startDate}`);
    console.log(`End Date:         ${endDate}`);
    console.log(`Initial Capital:  $${this.initialCapital.toFixed(2)}`);
    console.log(`Trade Size:       ${(this.tradeSize * 100).toFixed(0)}%`);
    console.log("\nFetching historical data...\n");

    // Fetch historical data
    const historicalData = await this.fetchHistoricalData(
      symbol,
      startDate,
      endDate,
      timeframe
    );

    if (historicalData.length < 200) {
      throw new Error(
        "Insufficient historical data. Need at least 200 candles for MA200."
      );
    }

    console.log(`Loaded ${historicalData.length} candles`);
    console.log("Running simulation...\n");

    // Reset portfolio
    this.portfolio.cash = this.initialCapital;
    this.portfolio.holdings = {};
    this.trades = [];

    // Simulate trading
    for (let i = 200; i < historicalData.length; i++) {
      const currentCandles = historicalData.slice(0, i + 1);
      const currentPrice = currentCandles[i].close;
      const currentDate = new Date(currentCandles[i].closeTime);

      // Calculate indicators
      const indicators =
        this.technicalAnalysis.calculateIndicators(currentCandles);
      const supportResistance =
        this.technicalAnalysis.findSupportResistance(currentCandles);

      // Generate signal
      const signal = this.signalGenerator.generateSignal(
        indicators,
        supportResistance,
        currentPrice
      );

      // Check if we have a position
      const holding = this.portfolio.holdings[symbol] !== undefined;

      // Execute trading logic
      if (!holding) {
        // Look for entry signals
        if (signal.action === "strong buy" || signal.action === "buy") {
          const shouldEnter = this.evaluateEntry(
            signal,
            indicators,
            currentPrice
          );
          if (shouldEnter) {
            this.executeEntry(
              symbol,
              currentPrice,
              currentDate,
              signal,
              indicators
            );
          }
        }
      } else {
        // Look for exit signals
        const shouldExit = this.evaluateExit(
          signal,
          indicators,
          currentPrice,
          symbol
        );
        if (shouldExit) {
          this.executeExit(symbol, currentPrice, currentDate, signal);
        }
      }

      // Update portfolio value
      this.updatePortfolioValue(symbol, currentPrice);
    }

    // Close any remaining positions
    if (this.portfolio.holdings[symbol]) {
      const finalPrice = historicalData[historicalData.length - 1].close;
      const finalDate = new Date(
        historicalData[historicalData.length - 1].closeTime
      );
      this.executeExit(symbol, finalPrice, finalDate, {
        action: "backtest end",
        strength: 0,
      });
    }

    // Generate report
    const report = this.generateReport(symbol, startDate, endDate);

    // Save report to file
    const filepath = this.saveBacktestReport(report, symbol);
    console.log(`\n✅ Backtest report saved to: ${filepath}\n`);

    return report;
  }

  async fetchHistoricalData(symbol, startDate, endDate, timeframe) {
    // Normalize date strings
    const normalizeDate = (dateStr) => {
      if (!dateStr) return null;

      // If only date is provided (no time part)
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
        // Add midnight (local time)
        return new Date(`${dateStr}T00:00:00`);
      }

      // If includes time (allow space or T)
      const cleaned = dateStr.trim().replace(" ", "T");
      return new Date(cleaned);
    };

    const start = normalizeDate(startDate)?.getTime();
    const end = normalizeDate(endDate)?.getTime();

    console.log("Start timestamp:", start);
    console.log("End timestamp:", end);

    const allKlines = [];

    // Binance limits to 1000 candles per request
    let currentStart = start;
    const limit = 1000;

    while (currentStart < end) {
      try {
        const klines = await this.binanceAPI.getKlines(
          symbol,
          timeframe,
          limit
        );
        const filteredKlines = klines.filter(
          (k) => k.openTime >= currentStart && k.openTime <= end
        );

        allKlines.push(...filteredKlines);

        if (filteredKlines.length < limit) break;

        currentStart = filteredKlines[filteredKlines.length - 1].closeTime + 1;

        // Rate limiting
        await new Promise((resolve) => setTimeout(resolve, 100));
      } catch (error) {
        console.error("Error fetching historical data:", error.message);
        break;
      }
    }

    return allKlines;
  }

  evaluateEntry(signal, indicators, currentPrice) {
    const strength = parseFloat(signal.strength);

    // Entry criteria
    const strongSignal = strength >= 6.5;
    const rsiOversold = indicators.rsi < 40;
    const macdBullish = indicators.macd.histogram > 0;
    const aboveMA50 = currentPrice > indicators.ma50 || indicators.rsi < 35;

    return strongSignal && (rsiOversold || (macdBullish && aboveMA50));
  }

  evaluateExit(signal, indicators, currentPrice, symbol) {
    const position = this.portfolio.holdings[symbol];
    const profitPercent =
      ((currentPrice - position.entryPrice) / position.entryPrice) * 100;

    // Exit criteria
    const stopLoss = profitPercent < -8; // 8% stop loss
    const takeProfit = profitPercent > 15; // 15% take profit
    const weakSignal = parseFloat(signal.strength) < 3.5;
    const rsiOverbought = indicators.rsi > 75;
    const macdBearish = indicators.macd.histogram < 0 && profitPercent > 5;

    return (
      stopLoss ||
      takeProfit ||
      (weakSignal && profitPercent > 3) ||
      (rsiOverbought && profitPercent > 8) ||
      macdBearish
    );
  }

  executeEntry(symbol, price, date, signal, indicators) {
    const tradeAmount = this.portfolio.cash * this.tradeSize;
    const actualPrice = price * (1 + this.slippage); // Apply slippage
    const commission = tradeAmount * this.commission;
    const quantity = (tradeAmount - commission) / actualPrice;

    this.portfolio.holdings[symbol] = {
      quantity: quantity,
      entryPrice: actualPrice,
      entryDate: date,
      entrySignal: signal,
      entryIndicators: indicators,
    };

    this.portfolio.cash -= tradeAmount;

    this.trades.push({
      type: "ENTRY",
      symbol: symbol,
      date: date,
      price: actualPrice,
      quantity: quantity,
      value: tradeAmount,
      commission: commission,
      signal: signal.action,
      signalStrength: signal.strength,
      rsi: indicators.rsi.toFixed(2),
      macd: indicators.macd.histogram.toFixed(4),
    });
  }

  executeExit(symbol, price, date, signal) {
    const position = this.portfolio.holdings[symbol];
    const actualPrice = price * (1 - this.slippage); // Apply slippage
    const saleValue = position.quantity * actualPrice;
    const commission = saleValue * this.commission;
    const netProceeds = saleValue - commission;

    const profit = netProceeds - position.quantity * position.entryPrice;
    const profitPercent =
      (profit / (position.quantity * position.entryPrice)) * 100;

    this.portfolio.cash += netProceeds;

    this.trades.push({
      type: "EXIT",
      symbol: symbol,
      date: date,
      price: actualPrice,
      quantity: position.quantity,
      value: saleValue,
      commission: commission,
      profit: profit,
      profitPercent: profitPercent,
      holdingDays: Math.floor(
        (date - position.entryDate) / (1000 * 60 * 60 * 24)
      ),
      signal: signal.action,
      signalStrength: signal.strength,
    });

    delete this.portfolio.holdings[symbol];
  }

  updatePortfolioValue(symbol, currentPrice) {
    let holdingsValue = 0;

    if (this.portfolio.holdings[symbol]) {
      holdingsValue = this.portfolio.holdings[symbol].quantity * currentPrice;
    }

    this.portfolio.totalValue = this.portfolio.cash + holdingsValue;
  }

  generateReport(symbol, startDate, endDate) {
    const entries = this.trades.filter((t) => t.type === "ENTRY");
    const exits = this.trades.filter((t) => t.type === "EXIT");

    const winningTrades = exits.filter((t) => t.profit > 0);
    const losingTrades = exits.filter((t) => t.profit < 0);

    const totalProfit = exits.reduce((sum, t) => sum + t.profit, 0);
    const totalCommissions = this.trades.reduce(
      (sum, t) => sum + t.commission,
      0
    );

    const avgWin =
      winningTrades.length > 0
        ? winningTrades.reduce((sum, t) => sum + t.profit, 0) /
          winningTrades.length
        : 0;

    const avgLoss =
      losingTrades.length > 0
        ? losingTrades.reduce((sum, t) => sum + t.profit, 0) /
          losingTrades.length
        : 0;

    const winRate =
      exits.length > 0 ? (winningTrades.length / exits.length) * 100 : 0;

    const finalValue = this.portfolio.totalValue;
    const totalReturn =
      ((finalValue - this.initialCapital) / this.initialCapital) * 100;

    const avgHoldingDays =
      exits.length > 0
        ? exits.reduce((sum, t) => sum + t.holdingDays, 0) / exits.length
        : 0;

    // Calculate max drawdown
    const maxDrawdown = this.calculateMaxDrawdown();

    // Calculate Sharpe Ratio (simplified)
    const sharpeRatio = this.calculateSharpeRatio(exits);

    return {
      symbol,
      startDate,
      endDate,
      timeframe: "4h",

      // Capital
      initialCapital: this.initialCapital,
      finalValue: finalValue,
      totalReturn: totalReturn,
      totalProfit: totalProfit,
      totalCommissions: totalCommissions,

      // Trades
      totalTrades: exits.length,
      winningTrades: winningTrades.length,
      losingTrades: losingTrades.length,
      winRate: winRate,

      // Performance
      avgWin: avgWin,
      avgLoss: avgLoss,
      profitFactor: Math.abs(avgLoss) > 0 ? avgWin / Math.abs(avgLoss) : 0,
      avgHoldingDays: avgHoldingDays,
      maxDrawdown: maxDrawdown,
      sharpeRatio: sharpeRatio,

      // All trades
      trades: this.trades,
    };
  }

  calculateMaxDrawdown() {
    let peak = this.initialCapital;
    let maxDD = 0;

    // This is simplified - in production you'd track portfolio value at each step
    this.trades.forEach((trade) => {
      if (trade.type === "EXIT") {
        const currentValue = this.portfolio.totalValue;
        if (currentValue > peak) {
          peak = currentValue;
        }
        const drawdown = ((peak - currentValue) / peak) * 100;
        if (drawdown > maxDD) {
          maxDD = drawdown;
        }
      }
    });

    return maxDD;
  }

  calculateSharpeRatio(exits) {
    if (exits.length < 2) return 0;

    const returns = exits.map((t) => t.profitPercent);
    const avgReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length;

    const variance =
      returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) /
      returns.length;
    const stdDev = Math.sqrt(variance);

    if (stdDev === 0) return 0;

    // Simplified Sharpe Ratio (assuming risk-free rate = 0)
    return avgReturn / stdDev;
  }

  saveBacktestReport(report, symbol) {
    const lines = [];
    const divider = "═".repeat(80);
    const minorDivider = "─".repeat(80);

    // Header
    lines.push(divider);
    lines.push(`  BACKTEST REPORT - ${report.symbol}`);
    lines.push(`  Generated: ${new Date().toLocaleString()}`);
    lines.push(divider);
    lines.push("");

    // Test Parameters
    lines.push("📊 TEST PARAMETERS");
    lines.push(minorDivider);
    lines.push(`Symbol:             ${report.symbol}`);
    lines.push(`Start Date:         ${report.startDate}`);
    lines.push(`End Date:           ${report.endDate}`);
    lines.push(`Timeframe:          ${report.timeframe}`);
    lines.push(`Initial Capital:    $${report.initialCapital.toFixed(2)}`);
    lines.push("");

    // Performance Summary
    lines.push("💰 PERFORMANCE SUMMARY");
    lines.push(minorDivider);
    lines.push(`Final Value:        $${report.finalValue.toFixed(2)}`);
    lines.push(`Total Return:       ${report.totalReturn.toFixed(2)}%`);
    lines.push(`Total Profit:       $${report.totalProfit.toFixed(2)}`);
    lines.push(`Total Commissions:  $${report.totalCommissions.toFixed(2)}`);
    lines.push(`Max Drawdown:       ${report.maxDrawdown.toFixed(2)}%`);
    lines.push(`Sharpe Ratio:       ${report.sharpeRatio.toFixed(2)}`);
    lines.push("");

    // Trade Statistics
    lines.push("📈 TRADE STATISTICS");
    lines.push(minorDivider);
    lines.push(`Total Trades:       ${report.totalTrades}`);
    lines.push(
      `Winning Trades:     ${report.winningTrades} (${report.winRate.toFixed(
        1
      )}%)`
    );
    lines.push(
      `Losing Trades:      ${report.losingTrades} (${(
        100 - report.winRate
      ).toFixed(1)}%)`
    );
    lines.push(`Average Win:        $${report.avgWin.toFixed(2)}`);
    lines.push(`Average Loss:       $${report.avgLoss.toFixed(2)}`);
    lines.push(`Profit Factor:      ${report.profitFactor.toFixed(2)}`);
    lines.push(`Avg Holding Days:   ${report.avgHoldingDays.toFixed(1)}`);
    lines.push("");

    // Trade History
    lines.push("📋 TRADE HISTORY");
    lines.push(minorDivider);
    lines.push("");

    for (let i = 0; i < report.trades.length; i += 2) {
      const entry = report.trades[i];
      const exit = report.trades[i + 1];

      if (entry && exit) {
        const tradeNum = Math.floor(i / 2) + 1;
        lines.push(`Trade #${tradeNum}:`);
        lines.push(
          `  Entry:  ${entry.date.toLocaleDateString()} | $${entry.price.toFixed(
            2
          )} | RSI: ${entry.rsi} | Signal: ${entry.signal}`
        );
        lines.push(
          `  Exit:   ${exit.date.toLocaleDateString()} | $${exit.price.toFixed(
            2
          )} | Profit: $${exit.profit.toFixed(2)} (${exit.profitPercent.toFixed(
            2
          )}%) | Days: ${exit.holdingDays}`
        );
        lines.push("");
      }
    }

    lines.push(divider);
    lines.push("");
    lines.push("📊 INTERPRETATION:");
    lines.push("");
    lines.push(
      `Win Rate > 50%:     ${
        report.winRate > 50 ? "✅ Good" : "❌ Needs improvement"
      }`
    );
    lines.push(
      `Profit Factor > 1:  ${
        report.profitFactor > 1
          ? "✅ Profitable strategy"
          : "❌ Losing strategy"
      }`
    );
    lines.push(
      `Max Drawdown < 20%: ${
        report.maxDrawdown < 20 ? "✅ Acceptable risk" : "⚠️  High risk"
      }`
    );
    lines.push(
      `Sharpe Ratio > 1:   ${
        report.sharpeRatio > 1
          ? "✅ Good risk-adjusted returns"
          : "⚠️  Improve strategy"
      }`
    );
    lines.push("");
    lines.push(divider);

    const filename = `backtest_${symbol}_${Date.now()}.txt`;
    const filepath = require("path").join(this.logger.logsDir, filename);
    require("fs").writeFileSync(filepath, lines.join("\n"), "utf8");

    return filepath;
  }
}

module.exports = Backtester;
