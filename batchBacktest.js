// crypto-analyzer-bot/batchBacktest.js
const Backtester = require('./src/backtester');
const config = require('./config/trading.config');
const fs = require('fs');
const path = require('path');

class BatchBacktester {
  constructor() {
    this.results = [];
  }

  async runBatchBacktest(symbols, startDate, endDate, timeframe = '4h', backtestConfig = {}) {
    console.log('\n╔════════════════════════════════════════════════════════════════╗');
    console.log('║              BATCH BACKTESTING - MULTIPLE COINS                ║');
    console.log('╚════════════════════════════════════════════════════════════════╝\n');

    console.log(`Testing ${symbols.length} coins from ${startDate} to ${endDate}\n`);

    for (let i = 0; i < symbols.length; i++) {
      const symbol = symbols[i];
      console.log(`[${i + 1}/${symbols.length}] Testing ${symbol}...`);

      try {
        const backtester = new Backtester(backtestConfig);
        const report = await backtester.runBacktest(symbol, startDate, endDate, timeframe);
        
        this.results.push({
          symbol: symbol,
          success: true,
          report: report
        });

        console.log(`✅ ${symbol}: Return ${report.totalReturn.toFixed(2)}%, Win Rate ${report.winRate.toFixed(1)}%\n`);
      } catch (error) {
        console.log(`❌ ${symbol}: Failed - ${error.message}\n`);
        this.results.push({
          symbol: symbol,
          success: false,
          error: error.message
        });
      }

      // Rate limiting
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Generate comparison report
    const comparison = this.generateComparisonReport(startDate, endDate, timeframe, backtestConfig);
    this.saveComparisonReport(comparison);

    return this.results;
  }

  generateComparisonReport(startDate, endDate, timeframe, backtestConfig) {
    const successful = this.results.filter(r => r.success);
    
    // Sort by total return
    const byReturn = [...successful].sort((a, b) => b.report.totalReturn - a.report.totalReturn);
    
    // Sort by win rate
    const byWinRate = [...successful].sort((a, b) => b.report.winRate - a.report.winRate);
    
    // Sort by profit factor
    const byProfitFactor = [...successful].sort((a, b) => b.report.profitFactor - a.report.profitFactor);
    
    // Sort by Sharpe ratio
    const bySharpe = [...successful].sort((a, b) => b.report.sharpeRatio - a.report.sharpeRatio);

    // Calculate averages
    const avgReturn = successful.reduce((sum, r) => sum + r.report.totalReturn, 0) / successful.length;
    const avgWinRate = successful.reduce((sum, r) => sum + r.report.winRate, 0) / successful.length;
    const avgProfitFactor = successful.reduce((sum, r) => sum + r.report.profitFactor, 0) / successful.length;
    const avgMaxDD = successful.reduce((sum, r) => sum + r.report.maxDrawdown, 0) / successful.length;

    return {
      startDate,
      endDate,
      timeframe,
      backtestConfig,
      totalTested: this.results.length,
      successful: successful.length,
      failed: this.results.length - successful.length,
      rankings: {
        byReturn: byReturn.slice(0, 10),
        byWinRate: byWinRate.slice(0, 10),
        byProfitFactor: byProfitFactor.slice(0, 10),
        bySharpe: bySharpe.slice(0, 10)
      },
      averages: {
        return: avgReturn,
        winRate: avgWinRate,
        profitFactor: avgProfitFactor,
        maxDrawdown: avgMaxDD
      },
      allResults: successful
    };
  }

  saveComparisonReport(comparison) {
    const lines = [];
    const divider = '═'.repeat(100);
    const minorDivider = '─'.repeat(100);

    // Header
    lines.push(divider);
    lines.push('  BATCH BACKTEST COMPARISON REPORT');
    lines.push(`  Generated: ${new Date().toLocaleString()}`);
    lines.push(divider);
    lines.push('');

    // Test Parameters
    lines.push('📊 TEST PARAMETERS');
    lines.push(minorDivider);
    lines.push(`Period:             ${comparison.startDate} to ${comparison.endDate}`);
    lines.push(`Timeframe:          ${comparison.timeframe}`);
    lines.push(`Initial Capital:    ${comparison.backtestConfig.initialCapital || 10000}`);
    lines.push(`Trade Size:         ${((comparison.backtestConfig.tradeSize || 0.3) * 100).toFixed(0)}%`);
    lines.push(`Total Coins Tested: ${comparison.totalTested}`);
    lines.push(`Successful:         ${comparison.successful}`);
    lines.push(`Failed:             ${comparison.failed}`);
    lines.push('');

    // Overall Performance
    lines.push('📈 OVERALL PERFORMANCE AVERAGES');
    lines.push(minorDivider);
    lines.push(`Average Return:        ${comparison.averages.return.toFixed(2)}%`);
    lines.push(`Average Win Rate:      ${comparison.averages.winRate.toFixed(2)}%`);
    lines.push(`Average Profit Factor: ${comparison.averages.profitFactor.toFixed(2)}`);
    lines.push(`Average Max Drawdown:  ${comparison.averages.maxDrawdown.toFixed(2)}%`);
    lines.push('');

    // Top performers by return
    lines.push('🏆 TOP 10 BY TOTAL RETURN');
    lines.push(minorDivider);
    lines.push('Rank | Symbol        | Return    | Win Rate | Profit Factor | Max DD   | Trades');
    lines.push(minorDivider);
    comparison.rankings.byReturn.forEach((result, i) => {
      const r = result.report;
      lines.push(
        `${(i + 1).toString().padStart(4)} | ` +
        `${result.symbol.padEnd(13)} | ` +
        `${r.totalReturn.toFixed(2).padStart(8)}% | ` +
        `${r.winRate.toFixed(1).padStart(7)}% | ` +
        `${r.profitFactor.toFixed(2).padStart(13)} | ` +
        `${r.maxDrawdown.toFixed(2).padStart(7)}% | ` +
        `${r.totalTrades.toString().padStart(6)}`
      );
    });
    lines.push('');

    // Top performers by win rate
    lines.push('🎯 TOP 10 BY WIN RATE');
    lines.push(minorDivider);
    lines.push('Rank | Symbol        | Win Rate | Return    | Profit Factor | Trades');
    lines.push(minorDivider);
    comparison.rankings.byWinRate.forEach((result, i) => {
      const r = result.report;
      lines.push(
        `${(i + 1).toString().padStart(4)} | ` +
        `${result.symbol.padEnd(13)} | ` +
        `${r.winRate.toFixed(1).padStart(7)}% | ` +
        `${r.totalReturn.toFixed(2).padStart(8)}% | ` +
        `${r.profitFactor.toFixed(2).padStart(13)} | ` +
        `${r.totalTrades.toString().padStart(6)}`
      );
    });
    lines.push('');

    // Top performers by profit factor
    lines.push('💰 TOP 10 BY PROFIT FACTOR');
    lines.push(minorDivider);
    lines.push('Rank | Symbol        | Profit Factor | Win Rate | Return    | Trades');
    lines.push(minorDivider);
    comparison.rankings.byProfitFactor.forEach((result, i) => {
      const r = result.report;
      lines.push(
        `${(i + 1).toString().padStart(4)} | ` +
        `${result.symbol.padEnd(13)} | ` +
        `${r.profitFactor.toFixed(2).padStart(13)} | ` +
        `${r.winRate.toFixed(1).padStart(7)}% | ` +
        `${r.totalReturn.toFixed(2).padStart(8)}% | ` +
        `${r.totalTrades.toString().padStart(6)}`
      );
    });
    lines.push('');

    // Top performers by Sharpe ratio
    lines.push('📊 TOP 10 BY SHARPE RATIO (Risk-Adjusted Returns)');
    lines.push(minorDivider);
    lines.push('Rank | Symbol        | Sharpe    | Return    | Max DD   | Trades');
    lines.push(minorDivider);
    comparison.rankings.bySharpe.forEach((result, i) => {
      const r = result.report;
      lines.push(
        `${(i + 1).toString().padStart(4)} | ` +
        `${result.symbol.padEnd(13)} | ` +
        `${r.sharpeRatio.toFixed(2).padStart(9)} | ` +
        `${r.totalReturn.toFixed(2).padStart(8)}% | ` +
        `${r.maxDrawdown.toFixed(2).padStart(7)}% | ` +
        `${r.totalTrades.toString().padStart(6)}`
      );
    });
    lines.push('');

    // All results summary table
    lines.push('📋 ALL RESULTS SUMMARY');
    lines.push(minorDivider);
    lines.push('Symbol        | Return    | Win Rate | Profit Factor | Max DD   | Sharpe   | Trades');
    lines.push(minorDivider);
    comparison.allResults.forEach(result => {
      const r = result.report;
      lines.push(
        `${result.symbol.padEnd(13)} | ` +
        `${r.totalReturn.toFixed(2).padStart(8)}% | ` +
        `${r.winRate.toFixed(1).padStart(7)}% | ` +
        `${r.profitFactor.toFixed(2).padStart(13)} | ` +
        `${r.maxDrawdown.toFixed(2).padStart(7)}% | ` +
        `${r.sharpeRatio.toFixed(2).padStart(8)} | ` +
        `${r.totalTrades.toString().padStart(6)}`
      );
    });
    lines.push('');

    // Key insights
    lines.push(divider);
    lines.push('💡 KEY INSIGHTS');
    lines.push(divider);
    lines.push('');

    const profitable = comparison.allResults.filter(r => r.report.totalReturn > 0);
    const profitablePercent = (profitable.length / comparison.successful) * 100;

    lines.push(`📊 Strategy Effectiveness: ${profitablePercent.toFixed(1)}% of coins were profitable`);
    lines.push('');

    if (comparison.averages.return > 10) {
      lines.push('✅ Strong average returns - strategy is working well');
    } else if (comparison.averages.return > 0) {
      lines.push('⚠️  Modest average returns - consider optimization');
    } else {
      lines.push('❌ Negative average returns - strategy needs major revision');
    }

    if (comparison.averages.winRate > 55) {
      lines.push('✅ Good average win rate');
    } else if (comparison.averages.winRate > 50) {
      lines.push('⚠️  Marginal win rate - could be improved');
    } else {
      lines.push('❌ Poor win rate - strategy is unreliable');
    }

    if (comparison.averages.profitFactor > 1.5) {
      lines.push('✅ Healthy profit factor - wins outweigh losses');
    } else if (comparison.averages.profitFactor > 1) {
      lines.push('⚠️  Low profit factor - barely profitable');
    } else {
      lines.push('❌ Profit factor below 1 - losing more than winning');
    }

    if (comparison.averages.maxDrawdown < 20) {
      lines.push('✅ Acceptable risk levels');
    } else {
      lines.push('⚠️  High drawdown - consider better risk management');
    }

    lines.push('');
    lines.push('🎯 RECOMMENDATIONS:');
    lines.push('');

    // Best performing coin
    const bestCoin = comparison.rankings.byReturn[0];
    lines.push(`- Best performer: ${bestCoin.symbol} with ${bestCoin.report.totalReturn.toFixed(2)}% return`);
    
    // Most consistent
    const mostConsistent = comparison.rankings.byWinRate[0];
    lines.push(`- Most consistent: ${mostConsistent.symbol} with ${mostConsistent.report.winRate.toFixed(1)}% win rate`);
    
    // Best risk-adjusted
    const bestRiskAdjusted = comparison.rankings.bySharpe[0];
    lines.push(`- Best risk-adjusted: ${bestRiskAdjusted.symbol} with Sharpe ratio of ${bestRiskAdjusted.report.sharpeRatio.toFixed(2)}`);

    lines.push('');
    
    if (profitablePercent < 50) {
      lines.push('⚠️  Less than 50% of coins were profitable. Consider:');
      lines.push('   - Adjusting entry/exit criteria');
      lines.push('   - Changing timeframe');
      lines.push('   - Tightening signal strength requirements');
      lines.push('   - Improving stop loss strategy');
    } else {
      lines.push('✅ Strategy shows promise. Consider:');
      lines.push('   - Focus on top performing coins');
      lines.push('   - Apply strategy to coins with similar characteristics');
      lines.push('   - Fine-tune parameters based on best performers');
    }

    lines.push('');
    lines.push(divider);

    // Save to file
    const filename = `batch_backtest_${Date.now()}.txt`;
    const filepath = path.join(__dirname, 'logs', filename);
    fs.writeFileSync(filepath, lines.join('\n'), 'utf8');

    console.log(`\n✅ Comparison report saved to: ${filepath}\n`);

    return filepath;
  }

  exportToCSV(filename = 'backtest_results.csv') {
    const successful = this.results.filter(r => r.success);
    
    let csv = 'Symbol,Total Return %,Win Rate %,Profit Factor,Sharpe Ratio,Max Drawdown %,Total Trades,Winning Trades,Losing Trades,Avg Win $,Avg Loss $,Avg Hold Days\n';
    
    successful.forEach(result => {
      const r = result.report;
      csv += `${result.symbol},${r.totalReturn.toFixed(2)},${r.winRate.toFixed(2)},${r.profitFactor.toFixed(2)},${r.sharpeRatio.toFixed(2)},${r.maxDrawdown.toFixed(2)},${r.totalTrades},${r.winningTrades},${r.losingTrades},${r.avgWin.toFixed(2)},${r.avgLoss.toFixed(2)},${r.avgHoldingDays.toFixed(1)}\n`;
    });

    const filepath = path.join(__dirname, 'logs', filename);
    fs.writeFileSync(filepath, csv);
    
    console.log(`\n✅ CSV exported to: ${filepath}\n`);
    return filepath;
  }
}

// CLI
if (require.main === module) {
  const args = process.argv.slice(2);

  if (args.length < 2) {
    console.log('\nUsage:');
    console.log('  node batchBacktest.js <startDate> <endDate> [timeframe] [capital] [tradeSize]');
    console.log('\nExample:');
    console.log('  node batchBacktest.js 2024-01-01 2024-12-31 4h 10000 0.3');
    console.log('\nThis will test all coins in your watchlist from config/trading.config.js\n');
    process.exit(1);
  }

  const [startDate, endDate, timeframe = '4h', initialCapital = 10000, tradeSize = 0.3] = args;

  const batchBacktester = new BatchBacktester();
  const symbols = config.watchlist;

  const backtestConfig = {
    initialCapital: parseFloat(initialCapital),
    tradeSize: parseFloat(tradeSize),
    commission: 0.001,
    slippage: 0.0005
  };

  batchBacktester.runBatchBacktest(symbols, startDate, endDate, timeframe, backtestConfig)
    .then(results => {
      console.log('\n✅ Batch backtest completed!\n');
      
      // Export CSV
      batchBacktester.exportToCSV();
    })
    .catch(error => {
      console.error('❌ Batch backtest failed:', error.message);
      process.exit(1);
    });
}

module.exports = BatchBacktester;