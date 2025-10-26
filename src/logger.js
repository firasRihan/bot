// crypto-analyzer-bot/src/logger.js
const fs = require("fs");
const path = require("path");

class Logger {
  constructor() {
    this.logsDir = path.join(__dirname, "..", "logs");
    this.ensureLogDirectory();
  }

  ensureLogDirectory() {
    if (!fs.existsSync(this.logsDir)) {
      fs.mkdirSync(this.logsDir, { recursive: true });
    }
  }

  generateFilename(prefix = "analysis") {
    const now = new Date();
    const timestamp = now.toISOString().replace(/[:.]/g, "-").slice(0, -5);
    return `${prefix}_${timestamp}.txt`;
  }

  formatAnalysis(analysis, holding) {
    const lines = [];
    const divider = "═".repeat(80);
    const minorDivider = "─".repeat(80);

    // Header
    lines.push(divider);
    lines.push(`  CRYPTO ANALYSIS REPORT - ${analysis.symbol}`);
    lines.push(`  Generated: ${new Date().toLocaleString()}`);
    lines.push(divider);
    lines.push("");

    // Market Info
    lines.push("📊 MARKET INFORMATION");
    lines.push(minorDivider);
    lines.push(`Symbol:           ${analysis.symbol}`);
    lines.push(`Current Price:    $${analysis.currentPrice.toFixed(2)}`);
    lines.push(`Timeframe:        ${analysis.timeframe}`);
    lines.push(`Position Status:  ${holding ? "HOLDING" : "NOT HOLDING"}`);
    lines.push("");

    // Technical Indicators
    lines.push("📈 TECHNICAL INDICATORS");
    lines.push(minorDivider);
    lines.push(`RSI (14):         ${analysis.indicators.rsi.toFixed(2)}`);
    lines.push(`MACD:             ${analysis.indicators.macd.MACD.toFixed(4)}`);
    lines.push(
      `MACD Signal:      ${analysis.indicators.macd.signal.toFixed(4)}`
    );
    lines.push(
      `MACD Histogram:   ${analysis.indicators.macd.histogram.toFixed(4)}`
    );
    lines.push(`MA (50):          $${analysis.indicators.ma50.toFixed(2)}`);
    lines.push(`MA (200):         $${analysis.indicators.ma200.toFixed(2)}`);
    lines.push(`EMA (20):         $${analysis.indicators.ema20.toFixed(2)}`);
    lines.push(`EMA (50):         $${analysis.indicators.ema50.toFixed(2)}`);
    lines.push(`ATR:              ${analysis.indicators.atr.toFixed(2)}`);
    lines.push(
      `Volume (24h):     ${this.formatVolume(analysis.indicators.volume)}`
    );
    lines.push(
      `Volume MA (20):   ${this.formatVolume(analysis.indicators.volumeMA)}`
    );
    lines.push("");

    // Bollinger Bands
    lines.push("📊 BOLLINGER BANDS");
    lines.push(minorDivider);
    lines.push(
      `Upper Band:       $${analysis.indicators.bollinger.upper.toFixed(2)}`
    );
    lines.push(
      `Middle Band:      $${analysis.indicators.bollinger.middle.toFixed(2)}`
    );
    lines.push(
      `Lower Band:       $${analysis.indicators.bollinger.lower.toFixed(2)}`
    );
    lines.push("");

    // Support & Resistance
    lines.push("🎯 SUPPORT & RESISTANCE LEVELS");
    lines.push(minorDivider);

    if (analysis.supportResistance.resistance.length > 0) {
      lines.push("Resistance Levels:");
      analysis.supportResistance.resistance.forEach((r, i) => {
        const distance = (
          ((r - analysis.currentPrice) / analysis.currentPrice) *
          100
        ).toFixed(2);
        lines.push(`  R${i + 1}: $${r.toFixed(2)} (+${distance}%)`);
      });
    } else {
      lines.push("Resistance Levels: None detected");
    }

    lines.push("");

    if (analysis.supportResistance.support.length > 0) {
      lines.push("Support Levels:");
      analysis.supportResistance.support.forEach((s, i) => {
        const distance = (
          ((analysis.currentPrice - s) / analysis.currentPrice) *
          100
        ).toFixed(2);
        lines.push(`  S${i + 1}: $${s.toFixed(2)} (-${distance}%)`);
      });
    } else {
      lines.push("Support Levels: None detected");
    }

    lines.push("");

    // Trading Signal
    lines.push("🚨 TRADING SIGNAL");
    lines.push(minorDivider);
    lines.push(`Action:           ${analysis.signal.action.toUpperCase()}`);
    lines.push(`Strength:         ${analysis.signal.strength}/10`);
    lines.push(
      `Confidence:       ${this.getConfidenceLabel(analysis.signal.strength)}`
    );
    lines.push(`Reasoning:        ${analysis.signal.reasoning}`);
    lines.push("");

    // Recommendations
    if (!holding) {
      lines.push("💰 ENTRY STRATEGY (Not Holding)");
      lines.push(minorDivider);
      lines.push("");
      lines.push("Entry Levels:");
      analysis.recommendation.entries.forEach((entry, i) => {
        lines.push(`  Entry ${i + 1}:`);
        lines.push(`    Price:      $${Number(entry.price).toFixed(2)}`);
        lines.push(`    Allocation: ${entry.percentage}% of capital`);
        lines.push(`    Reason:     ${entry.reason || "Strategic entry"}`);
        lines.push("");
      });

      lines.push("Take Profit Targets:");
      analysis.recommendation.takeProfits.forEach((tp, i) => {
        lines.push(`  TP ${i + 1}:`);
        lines.push(`    Price:      $${tp.price.toFixed(2)}`);
        lines.push(`    Sell:       ${tp.percentage}% of position`);
        lines.push(`    Profit:     +${tp.profitPercent.toFixed(2)}%`);
        lines.push("");
      });

      lines.push("Stop Loss Levels:");
      analysis.recommendation.stopLosses.forEach((sl, i) => {
        lines.push(`  SL ${i + 1}:`);
        lines.push(`    Price:      $${sl.price.toFixed(2)}`);
        lines.push(`    Trigger:    ${sl.percentage}% of position`);
        lines.push(`    Loss:       ${sl.lossPercent.toFixed(2)}%`);
        lines.push("");
      });
    } else {
      lines.push("💼 EXIT STRATEGY (Currently Holding)");
      lines.push(minorDivider);
      lines.push("");
      lines.push("Exit Levels:");
      analysis.recommendation.exits.forEach((exit, i) => {
        lines.push(`  Exit ${i + 1}:`);
        lines.push(`    Price:      $${exit.price.toFixed(2)}`);
        lines.push(`    Sell:       ${exit.percentage}% of position`);
        lines.push(`    Reason:     ${exit.reason}`);
        lines.push("");
      });

      lines.push("Trailing Stop Levels:");
      analysis.recommendation.trailingStops.forEach((ts, i) => {
        lines.push(`  Trailing Stop ${i + 1}:`);
        lines.push(`    Price:      $${ts.price.toFixed(2)}`);
        lines.push(`    Reason:     ${ts.reason}`);
        lines.push("");
      });
    }

    // Footer
    lines.push(divider);
    lines.push("");
    lines.push("⚠️  DISCLAIMER:");
    lines.push(
      "This analysis is for informational purposes only. Cryptocurrency trading"
    );
    lines.push(
      "carries significant risk. Always do your own research and never invest more"
    );
    lines.push("than you can afford to lose.");
    lines.push("");
    lines.push(divider);

    return lines.join("\n");
  }

  formatDCA(dca) {
    const lines = [];
    const divider = "═".repeat(80);
    const minorDivider = "─".repeat(80);

    // Header
    lines.push(divider);
    lines.push(`  DOLLAR COST AVERAGING (DCA) STRATEGY`);
    lines.push(`  Generated: ${new Date().toLocaleString()}`);
    lines.push(divider);
    lines.push("");

    // Current Situation
    lines.push("📉 CURRENT SITUATION");
    lines.push(minorDivider);
    lines.push(`Entry Price:      $${dca.entryPrice.toFixed(2)}`);
    lines.push(`Current Price:    $${dca.currentPrice.toFixed(2)}`);
    lines.push(`Drawdown:         ${dca.drawdownPercent.toFixed(2)}%`);
    lines.push(
      `Status:           ${
        dca.drawdownPercent > 0 ? "🔴 IN LOSS" : "🟢 IN PROFIT"
      }`
    );
    lines.push("");

    // DCA Levels
    lines.push("💵 DCA BUY LEVELS");
    lines.push(minorDivider);
    lines.push(`Strategy:         ${dca.strategy}`);
    lines.push("");

    if (dca.dcaLevels.length > 0) {
      lines.push("Recommended Buy Levels:");
      dca.dcaLevels.forEach((level, i) => {
        lines.push(`  DCA Level ${i + 1}:`);
        lines.push(`    Buy Price:  $${level.price.toFixed(2)}`);
        lines.push(
          `    Drop:       -${level.dropPercent.toFixed(2)}% from entry`
        );
        lines.push(`    Allocate:   ${level.percentage}% of remaining capital`);
        lines.push(`    Reason:     ${level.reason || "Strategic DCA point"}`);
        lines.push("");
      });

      // Calculate average entry if all DCAs executed
      const avgEntry = this.calculateAverageDCA(dca.entryPrice, dca.dcaLevels);
      lines.push("📊 IF ALL DCA LEVELS EXECUTED:");
      lines.push(`    New Average Entry: $${avgEntry.toFixed(2)}`);
      lines.push(`    Break-even Point:  $${avgEntry.toFixed(2)}`);
      lines.push(
        `    Required Gain:     ${(
          ((avgEntry - dca.currentPrice) / dca.currentPrice) *
          100
        ).toFixed(2)}%`
      );
    } else {
      lines.push("✅ No DCA needed - Position is profitable!");
    }

    lines.push("");
    lines.push(divider);
    lines.push("");
    lines.push("💡 DCA TIPS:");
    lines.push("- Only invest spare capital you can afford to lock up");
    lines.push("- DCA works best in strong projects during market corrections");
    lines.push(
      "- Set alerts for each DCA level rather than placing orders immediately"
    );
    lines.push("- Reassess the project fundamentals before each DCA purchase");
    lines.push("- Consider market conditions and overall trend");
    lines.push("");
    lines.push(divider);

    return lines.join("\n");
  }

  formatMonitorScan(results, failed) {
    const lines = [];
    const divider = "═".repeat(80);
    const minorDivider = "─".repeat(80);

    // Header
    lines.push(divider);
    lines.push(`  MULTI-COIN MONITORING SCAN`);
    lines.push(`  Generated: ${new Date().toLocaleString()}`);
    lines.push(divider);
    lines.push("");

    // Summary Statistics
    lines.push("📊 SCAN SUMMARY");
    lines.push(minorDivider);
    lines.push(`Total Coins Scanned:  ${results.length + failed.length}`);
    lines.push(`Successful:           ${results.length}`);
    lines.push(`Failed:               ${failed.length}`);
    lines.push("");

    // Categorize by signal
    const strongBuys = results.filter(
      (r) => parseFloat(r.signal.strength) >= 7
    );
    const buys = results.filter(
      (r) =>
        parseFloat(r.signal.strength) >= 5.5 &&
        parseFloat(r.signal.strength) < 7
    );
    const neutral = results.filter(
      (r) =>
        parseFloat(r.signal.strength) >= 4 &&
        parseFloat(r.signal.strength) < 5.5
    );
    const sells = results.filter((r) => parseFloat(r.signal.strength) < 4);

    lines.push(`Strong Buy Signals:   ${strongBuys.length}`);
    lines.push(`Buy Signals:          ${buys.length}`);
    lines.push(`Neutral/Hold:         ${neutral.length}`);
    lines.push(`Sell Signals:         ${sells.length}`);
    lines.push("");

    // Strong Buys
    if (strongBuys.length > 0) {
      lines.push("🟢 STRONG BUY SIGNALS (7.0+)");
      lines.push(minorDivider);
      strongBuys.forEach((coin) => {
        lines.push(this.formatCoinLine(coin));
      });
      lines.push("");
    }

    // Buys
    if (buys.length > 0) {
      lines.push("🟡 BUY SIGNALS (5.5 - 6.9)");
      lines.push(minorDivider);
      buys.forEach((coin) => {
        lines.push(this.formatCoinLine(coin));
      });
      lines.push("");
    }

    // Neutral
    if (neutral.length > 0) {
      lines.push("⚪ NEUTRAL/HOLD (4.0 - 5.4)");
      lines.push(minorDivider);
      neutral.forEach((coin) => {
        lines.push(this.formatCoinLine(coin));
      });
      lines.push("");
    }

    // Sells
    if (sells.length > 0) {
      lines.push("🔴 SELL SIGNALS (<4.0)");
      lines.push(minorDivider);
      sells.forEach((coin) => {
        lines.push(this.formatCoinLine(coin));
      });
      lines.push("");
    }

    // Failed scans
    if (failed.length > 0) {
      lines.push("⚠️  FAILED SCANS");
      lines.push(minorDivider);
      failed.forEach((f) => {
        lines.push(`${f.symbol}: ${f.error}`);
      });
      lines.push("");
    }

    lines.push(divider);

    return lines.join("\n");
  }

  formatCoinLine(coin) {
    const supportDist = coin.nearestSupport
      ? `${(((coin.price - coin.nearestSupport) / coin.price) * 100).toFixed(
          2
        )}%`
      : "N/A";

    const resistanceDist = coin.nearestResistance
      ? `${(((coin.nearestResistance - coin.price) / coin.price) * 100).toFixed(
          2
        )}%`
      : "N/A";

    const rsiStatus =
      coin.rsi < 30 ? "OVERSOLD" : coin.rsi > 70 ? "OVERBOUGHT" : "NORMAL";
    const macdStatus = coin.macdHistogram > 0 ? "BULLISH" : "BEARISH";

    return `${coin.symbol.padEnd(12)} | Price: $${coin.price
      .toFixed(2)
      .padStart(10)} | Signal: ${coin.signal.strength.padEnd(
      4
    )} | RSI: ${coin.rsi
      .toFixed(0)
      .padStart(
        3
      )} (${rsiStatus}) | MACD: ${macdStatus} | Support: ${supportDist.padStart(
      7
    )} | Resistance: ${resistanceDist.padStart(7)}`;
  }

  saveAnalysis(analysis, holding) {
    const content = this.formatAnalysis(analysis, holding);
    const filename = this.generateFilename(`${analysis.symbol}_analysis`);
    const filepath = path.join(this.logsDir, filename);

    fs.writeFileSync(filepath, content, "utf8");

    return filepath;
  }

  saveDCA(dca, symbol) {
    const content = this.formatDCA(dca);
    const filename = this.generateFilename(`${symbol}_dca`);
    const filepath = path.join(this.logsDir, filename);

    fs.writeFileSync(filepath, content, "utf8");

    return filepath;
  }

  saveMonitorScan(results, failed) {
    const content = this.formatMonitorScan(results, failed);
    const filename = this.generateFilename("monitor_scan");
    const filepath = path.join(this.logsDir, filename);

    fs.writeFileSync(filepath, content, "utf8");

    return filepath;
  }

  // Helper methods
  formatVolume(volume) {
    if (volume >= 1e9) return (volume / 1e9).toFixed(2) + "B";
    if (volume >= 1e6) return (volume / 1e6).toFixed(2) + "M";
    if (volume >= 1e3) return (volume / 1e3).toFixed(2) + "K";
    return volume.toFixed(2);
  }

  getConfidenceLabel(strength) {
    const score = parseFloat(strength);
    if (score >= 8) return "VERY HIGH";
    if (score >= 7) return "HIGH";
    if (score >= 5.5) return "MODERATE";
    if (score >= 4) return "LOW";
    return "VERY LOW";
  }

  calculateAverageDCA(entryPrice, dcaLevels) {
    let totalCost = entryPrice * 100; // Assuming 100% initial investment
    let totalUnits = 100;

    dcaLevels.forEach((level) => {
      totalCost += level.price * level.percentage;
      totalUnits += level.percentage;
    });

    return totalCost / totalUnits;
  }

  // For future database integration
  prepareForDB(analysis, holding) {
    return {
      timestamp: new Date(),
      symbol: analysis.symbol,
      timeframe: analysis.timeframe,
      price: analysis.currentPrice,
      holding: holding,
      indicators: {
        rsi: analysis.indicators.rsi,
        macd: analysis.indicators.macd.MACD,
        macdSignal: analysis.indicators.macd.signal,
        macdHistogram: analysis.indicators.macd.histogram,
        ma50: analysis.indicators.ma50,
        ma200: analysis.indicators.ma200,
        ema20: analysis.indicators.ema20,
        ema50: analysis.indicators.ema50,
        atr: analysis.indicators.atr,
        volume: analysis.indicators.volume,
        volumeMA: analysis.indicators.volumeMA,
        bollingerUpper: analysis.indicators.bollinger.upper,
        bollingerMiddle: analysis.indicators.bollinger.middle,
        bollingerLower: analysis.indicators.bollinger.lower,
      },
      supportResistance: {
        resistance: analysis.supportResistance.resistance,
        support: analysis.supportResistance.support,
      },
      signal: {
        action: analysis.signal.action,
        strength: parseFloat(analysis.signal.strength),
        reasoning: analysis.signal.reasoning,
      },
      recommendation: analysis.recommendation,
    };
  }
}

module.exports = Logger;
