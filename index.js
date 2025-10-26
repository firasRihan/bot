// crypto-analyzer-bot/index.js
const CryptoAnalyzer = require("./src/analyzer");
const Logger = require("./src/logger");
const readline = require("readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const analyzer = new CryptoAnalyzer();
const logger = new Logger();

async function main() {
  console.log("=== Crypto Analyzer Bot ===");
  console.log("Commands:");
  console.log(
    "  analyze <symbol> <holding?> - Analyze a coin (e.g., analyze BTCUSDT true)"
  );
  console.log(
    "  dca <symbol> <entry> - Get DCA levels after crash (e.g., dca BTCUSDT 50000)"
  );
  console.log("  exit - Exit the bot\n");

  const promptUser = () => {
    rl.question("> ", async (input) => {
      const [command, ...args] = input.trim().split(" ");

      try {
        if (command === "analyze") {
          const symbol = args[0];
          const holding = args[1] === "true";

          if (!symbol) {
            console.log("Usage: analyze <symbol> <holding?>");
          } else {
            console.log(`\nAnalyzing ${symbol}...\n`);
            const analysis = await analyzer.analyzeSymbol(symbol, holding);
            displayAnalysis(analysis, holding);

            // Save to file
            const filepath = logger.saveAnalysis(analysis, holding);
            console.log(`\n✅ Analysis saved to: ${filepath}\n`);
          }
        } else if (command === "dca") {
          const symbol = args[0];
          const entryPrice = parseFloat(args[1]);

          if (!symbol || !entryPrice) {
            console.log("Usage: dca <symbol> <entry_price>");
          } else {
            console.log(`\nCalculating DCA levels for ${symbol}...\n`);
            const dcaLevels = await analyzer.getDCALevels(symbol, entryPrice);
            displayDCALevels(dcaLevels);

            // Save to file
            const filepath = logger.saveDCA(dcaLevels, symbol);
            console.log(`\n✅ DCA strategy saved to: ${filepath}\n`);
          }
        } else if (command === "exit") {
          console.log("Goodbye!");
          rl.close();
          return;
        } else {
          console.log("Unknown command. Type analyze, dca, or exit");
        }
      } catch (error) {
        console.error("Error:", error.message);
      }

      promptUser();
    });
  };

  promptUser();
}

function displayAnalysis(analysis, holding) {
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log(`Symbol: ${analysis.symbol}`);
  console.log(`Current Price: $${analysis.currentPrice}`);
  console.log(`Timeframe: ${analysis.timeframe}`);
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

  console.log("📊 Technical Indicators:");
  console.log(`  RSI (14): ${analysis.indicators.rsi.toFixed(2)}`);
  console.log(`  MACD: ${analysis.indicators.macd.MACD.toFixed(4)}`);
  console.log(`  MACD Signal: ${analysis.indicators.macd.signal.toFixed(4)}`);
  console.log(
    `  MACD Histogram: ${analysis.indicators.macd.histogram.toFixed(4)}`
  );
  console.log(`  MA (50): $${analysis.indicators.ma50.toFixed(2)}`);
  console.log(`  MA (200): $${analysis.indicators.ma200.toFixed(2)}`);
  console.log(`  Volume (24h): ${formatVolume(analysis.indicators.volume)}\n`);

  console.log("📈 Support & Resistance:");
  analysis.supportResistance.resistance.forEach((r, i) => {
    console.log(`  Resistance ${i + 1}: $${r.toFixed(2)}`);
  });
  analysis.supportResistance.support.forEach((s, i) => {
    console.log(`  Support ${i + 1}: $${s.toFixed(2)}`);
  });
  console.log();

  console.log("🎯 Trading Signal:");
  console.log(`  Signal: ${analysis.signal.action.toUpperCase()}`);
  console.log(`  Strength: ${analysis.signal.strength}/10`);
  console.log(`  Reasoning: ${analysis.signal.reasoning}\n`);

  if (!holding) {
    console.log("💰 Entry Strategy (Not Holding):");
    analysis.recommendation.entries.forEach((entry, i) => {
      console.log(
        `  Entry ${i + 1}: $${Number(entry.price).toFixed(2)} (${
          entry.percentage
        }% of capital)`
      );
    });
    console.log();

    console.log("🎯 Take Profit Levels:");
    analysis.recommendation.takeProfits.forEach((tp, i) => {
      console.log(
        `  TP ${i + 1}: $${tp.price.toFixed(2)} (Sell ${
          tp.percentage
        }%, +${tp.profitPercent.toFixed(2)}%)`
      );
    });
    console.log();

    console.log("🛡️ Stop Loss Levels:");
    analysis.recommendation.stopLosses.forEach((sl, i) => {
      console.log(
        `  SL ${i + 1}: $${sl.price.toFixed(2)} (${
          sl.percentage
        }%, -${sl.lossPercent.toFixed(2)}%)`
      );
    });
  } else {
    console.log("💼 Exit Strategy (Currently Holding):");
    analysis.recommendation.exits.forEach((exit, i) => {
      console.log(
        `  Exit ${i + 1}: $${exit.price.toFixed(2)} (Sell ${exit.percentage}%)`
      );
    });
    console.log();

    console.log("🎯 Trailing Stops:");
    analysis.recommendation.trailingStops.forEach((ts, i) => {
      console.log(
        `  Stop ${i + 1}: $${ts.price.toFixed(2)} (After TP${i + 1})`
      );
    });
  }

  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
}

function displayDCALevels(dca) {
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("💵 Dollar Cost Averaging Levels");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

  console.log(`Entry Price: $${dca.entryPrice}`);
  console.log(`Current Price: $${dca.currentPrice}`);
  console.log(`Current Drawdown: ${dca.drawdownPercent.toFixed(2)}%\n`);

  console.log("🎯 DCA Buy Levels:");
  dca.dcaLevels.forEach((level, i) => {
    console.log(
      `  DCA ${i + 1}: $${level.price.toFixed(2)} (-${level.dropPercent.toFixed(
        2
      )}%, invest ${level.percentage}%)`
    );
  });

  console.log(`\n💡 Strategy: ${dca.strategy}\n`);
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
}

function formatVolume(volume) {
  if (volume >= 1e9) return (volume / 1e9).toFixed(2) + "B";
  if (volume >= 1e6) return (volume / 1e6).toFixed(2) + "M";
  if (volume >= 1e3) return (volume / 1e3).toFixed(2) + "K";
  return volume.toFixed(2);
}

main();
