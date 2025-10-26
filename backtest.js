// crypto-analyzer-bot/backtest.js
const Backtester = require('./src/backtester');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function prompt(question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer);
    });
  });
}

async function runInteractiveBacktest() {
  console.log('\n╔════════════════════════════════════════════════════════════════╗');
  console.log('║              CRYPTO BACKTESTING - INTERACTIVE MODE             ║');
  console.log('╚════════════════════════════════════════════════════════════════╝\n');

  try {
    // Get parameters from user
    const symbol = await prompt('Enter symbol (e.g., BTCUSDT): ');
    const startDate = await prompt('Enter start date (YYYY-MM-DD): ');
    const endDate = await prompt('Enter end date (YYYY-MM-DD): ');
    const timeframe = await prompt('Enter timeframe (1h/4h/1d) [4h]: ') || '4h';
    const initialCapital = parseFloat(await prompt('Enter initial capital [$10000]: ') || '10000');
    const tradeSize = parseFloat(await prompt('Enter trade size (0.1-1.0) [0.3]: ') || '0.3');

    console.log('\n');

    // Validate inputs
    if (!symbol || !startDate || !endDate) {
      console.error('❌ Invalid input. Please provide all required parameters.');
      rl.close();
      return;
    }

    // Create backtester
    const backtester = new Backtester({
      initialCapital: initialCapital,
      tradeSize: tradeSize,
      commission: 0.001,
      slippage: 0.0005
    });

    // Run backtest
    const report = await backtester.runBacktest(symbol, startDate, endDate, timeframe);

    // Display summary
    displaySummary(report);

    rl.close();
  } catch (error) {
    console.error('\n❌ Backtest failed:', error.message);
    rl.close();
  }
}

function displaySummary(report) {
  console.log('\n╔════════════════════════════════════════════════════════════════╗');
  console.log('║                    BACKTEST RESULTS SUMMARY                    ║');
  console.log('╚════════════════════════════════════════════════════════════════╝\n');

  const returnColor = report.totalReturn > 0 ? '\x1b[32m' : '\x1b[31m';
  const resetColor = '\x1b[0m';

  console.log('💰 PERFORMANCE');
  console.log('─'.repeat(60));
  console.log(`Initial Capital:    $${report.initialCapital.toFixed(2)}`);
  console.log(`Final Value:        $${report.finalValue.toFixed(2)}`);
  console.log(`${returnColor}Total Return:       ${report.totalReturn.toFixed(2)}%${resetColor}`);
  console.log(`Total Profit:       $${report.totalProfit.toFixed(2)}`);
  console.log(`Max Drawdown:       ${report.maxDrawdown.toFixed(2)}%`);
  console.log();

  console.log('📊 STATISTICS');
  console.log('─'.repeat(60));
  console.log(`Total Trades:       ${report.totalTrades}`);
  console.log(`Win Rate:           ${report.winRate.toFixed(1)}%`);
  console.log(`Winning Trades:     ${report.winningTrades}`);
  console.log(`Losing Trades:      ${report.losingTrades}`);
  console.log(`Profit Factor:      ${report.profitFactor.toFixed(2)}`);
  console.log(`Sharpe Ratio:       ${report.sharpeRatio.toFixed(2)}`);
  console.log(`Avg Hold Days:      ${report.avgHoldingDays.toFixed(1)}`);
  console.log();

  console.log('📈 ANALYSIS');
  console.log('─'.repeat(60));
  
  const insights = [];
  
  if (report.totalReturn > 20) {
    insights.push('✅ Excellent returns!');
  } else if (report.totalReturn > 10) {
    insights.push('✅ Good returns');
  } else if (report.totalReturn > 0) {
    insights.push('⚠️  Modest gains - consider optimizing');
  } else {
    insights.push('❌ Strategy needs improvement');
  }

  if (report.winRate > 60) {
    insights.push('✅ High win rate');
  } else if (report.winRate > 50) {
    insights.push('✅ Profitable win rate');
  } else {
    insights.push('⚠️  Low win rate - needs work');
  }

  if (report.profitFactor > 2) {
    insights.push('✅ Excellent profit factor');
  } else if (report.profitFactor > 1.5) {
    insights.push('✅ Good profit factor');
  } else if (report.profitFactor > 1) {
    insights.push('⚠️  Barely profitable');
  } else {
    insights.push('❌ Unprofitable - losing strategy');
  }

  if (report.maxDrawdown < 15) {
    insights.push('✅ Low risk (good drawdown control)');
  } else if (report.maxDrawdown < 25) {
    insights.push('⚠️  Moderate risk');
  } else {
    insights.push('❌ High risk - large drawdowns');
  }

  insights.forEach(insight => console.log(insight));
  
  console.log();
  console.log('═'.repeat(60));
  console.log();
}

// CLI argument parsing for non-interactive mode
if (require.main === module) {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    // Interactive mode
    runInteractiveBacktest();
  } else if (args.length >= 3) {
    // Command line mode
    const [symbol, startDate, endDate, timeframe = '4h', initialCapital = 10000, tradeSize = 0.3] = args;

    const backtester = new Backtester({
      initialCapital: parseFloat(initialCapital),
      tradeSize: parseFloat(tradeSize)
    });

    backtester.runBacktest(symbol, startDate, endDate, timeframe)
      .then(report => {
        displaySummary(report);
      })
      .catch(error => {
        console.error('❌ Backtest failed:', error.message);
        process.exit(1);
      });
  } else {
    console.log('\nUsage:');
    console.log('  Interactive mode: node backtest.js');
    console.log('  Command mode:     node backtest.js <symbol> <startDate> <endDate> [timeframe] [capital] [tradeSize]');
    console.log('\nExamples:');
    console.log('  node backtest.js');
    console.log('  node backtest.js BTCUSDT 2024-01-01 2024-12-31');
    console.log('  node backtest.js ETHUSDT 2024-01-01 2024-12-31 4h 10000 0.3\n');
    process.exit(1);
  }
}

module.exports = { runInteractiveBacktest, displaySummary };