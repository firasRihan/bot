// crypto-analyzer-bot/src/signalGenerator.js

class SignalGenerator {
  generateSignal(indicators, supportResistance, currentPrice) {
    let score = 0;
    const reasons = [];

    // RSI Analysis (weight: 2)
    if (indicators.rsi < 30) {
      score += 2;
      reasons.push('RSI oversold (<30)');
    } else if (indicators.rsi < 40) {
      score += 1;
      reasons.push('RSI approaching oversold');
    } else if (indicators.rsi > 70) {
      score -= 2;
      reasons.push('RSI overbought (>70)');
    } else if (indicators.rsi > 60) {
      score -= 1;
      reasons.push('RSI approaching overbought');
    }

    // MACD Analysis (weight: 2)
    if (indicators.macd.histogram > 0 && indicators.macd.MACD > indicators.macd.signal) {
      score += 2;
      reasons.push('MACD bullish crossover');
    } else if (indicators.macd.histogram < 0 && indicators.macd.MACD < indicators.macd.signal) {
      score -= 2;
      reasons.push('MACD bearish crossover');
    }

    // Moving Average Analysis (weight: 2)
    if (currentPrice > indicators.ma50 && currentPrice > indicators.ma200) {
      score += 2;
      reasons.push('Price above MA50 and MA200 (uptrend)');
    } else if (currentPrice < indicators.ma50 && currentPrice < indicators.ma200) {
      score -= 2;
      reasons.push('Price below MA50 and MA200 (downtrend)');
    } else if (currentPrice > indicators.ma50) {
      score += 1;
      reasons.push('Price above MA50');
    }

    // Golden/Death Cross (weight: 2)
    if (indicators.ma50 > indicators.ma200) {
      score += 1;
      reasons.push('Golden cross (MA50 > MA200)');
    } else {
      score -= 1;
      reasons.push('Death cross (MA50 < MA200)');
    }

    // Bollinger Bands Analysis (weight: 1)
    if (currentPrice < indicators.bollinger.lower) {
      score += 1;
      reasons.push('Price below lower Bollinger Band');
    } else if (currentPrice > indicators.bollinger.upper) {
      score -= 1;
      reasons.push('Price above upper Bollinger Band');
    }

    // Support/Resistance Analysis (weight: 1)
    if (supportResistance.support.length > 0) {
      const nearestSupport = supportResistance.support[0];
      const distanceToSupport = ((currentPrice - nearestSupport) / currentPrice) * 100;
      
      if (distanceToSupport < 2) {
        score += 1;
        reasons.push('Price near strong support');
      }
    }

    if (supportResistance.resistance.length > 0) {
      const nearestResistance = supportResistance.resistance[0];
      const distanceToResistance = ((nearestResistance - currentPrice) / currentPrice) * 100;
      
      if (distanceToResistance < 2) {
        score -= 1;
        reasons.push('Price near strong resistance');
      }
    }

    // Volume Analysis (weight: 1)
    if (indicators.volume > indicators.volumeMA * 1.5) {
      if (score > 0) {
        score += 1;
        reasons.push('High volume confirming uptrend');
      } else {
        score -= 1;
        reasons.push('High volume confirming downtrend');
      }
    }

    // Normalize score to 0-10
    const normalizedScore = Math.max(0, Math.min(10, (score + 10) / 2));

    let action;
    if (normalizedScore >= 7) action = 'strong buy';
    else if (normalizedScore >= 5.5) action = 'buy';
    else if (normalizedScore >= 4.5) action = 'hold';
    else if (normalizedScore >= 3) action = 'sell';
    else action = 'strong sell';

    return {
      action,
      strength: normalizedScore.toFixed(1),
      reasoning: reasons.join(', ')
    };
  }

  generateEntryStrategy(currentPrice, supportResistance, indicators) {
    const entries = [];
    const takeProfits = [];
    const stopLosses = [];

    // Calculate entry levels based on support
    const nearestSupport = supportResistance.support[0] || currentPrice * 0.97;
    const atrPercent = (indicators.atr / currentPrice) * 100;

    // Multiple entry strategy
    entries.push({
      price: currentPrice,
      percentage: 30,
      reason: 'Current price entry'
    });

    entries.push({
      price: currentPrice * 0.98,
      percentage: 30,
      reason: '2% dip entry'
    });

    entries.push({
      price: nearestSupport,
      percentage: 40,
      reason: 'Support level entry'
    });

    // Calculate take profit levels based on resistance
    const resistanceLevels = supportResistance.resistance.length > 0 
      ? supportResistance.resistance 
      : [
          currentPrice * 1.05,
          currentPrice * 1.10,
          currentPrice * 1.15
        ];

    resistanceLevels.slice(0, 3).forEach((resistance, i) => {
      const profitPercent = ((resistance - currentPrice) / currentPrice) * 100;
      takeProfits.push({
        price: resistance,
        percentage: i === 0 ? 30 : (i === 1 ? 40 : 30),
        profitPercent
      });
    });

    // Calculate stop loss levels
    const sl1 = nearestSupport * 0.98;
    const sl2 = nearestSupport * 0.96;

    stopLosses.push({
      price: sl1,
      percentage: 50,
      lossPercent: ((sl1 - currentPrice) / currentPrice) * 100
    });

    stopLosses.push({
      price: sl2,
      percentage: 50,
      lossPercent: ((sl2 - currentPrice) / currentPrice) * 100
    });

    return { entries, takeProfits, stopLosses };
  }

  generateExitStrategy(currentPrice, supportResistance, indicators) {
    const exits = [];
    const trailingStops = [];

    // Calculate exit levels based on resistance
    const resistanceLevels = supportResistance.resistance.length > 0 
      ? supportResistance.resistance 
      : [
          currentPrice * 1.03,
          currentPrice * 1.06,
          currentPrice * 1.10
        ];

    resistanceLevels.slice(0, 3).forEach((resistance, i) => {
      exits.push({
        price: resistance,
        percentage: i === 0 ? 30 : (i === 1 ? 40 : 30),
        reason: `Resistance level ${i + 1}`
      });
    });

    // Add immediate exit if bearish
    if (indicators.rsi > 70) {
      exits.unshift({
        price: currentPrice * 0.99,
        percentage: 20,
        reason: 'RSI overbought - partial exit'
      });
    }

    // Calculate trailing stops after each TP
    exits.forEach((exit, i) => {
      const stopPrice = exit.price * 0.97; // 3% trailing stop
      trailingStops.push({
        price: stopPrice,
        reason: `Trailing stop after TP${i + 1}`
      });
    });

    return { exits, trailingStops };
  }

  generateDCALevels(entryPrice, currentPrice, supportResistance) {
    const drawdownPercent = ((entryPrice - currentPrice) / entryPrice) * 100;
    const dcaLevels = [];

    if (drawdownPercent <= 0) {
      return {
        entryPrice,
        currentPrice,
        drawdownPercent: 0,
        dcaLevels: [],
        strategy: 'No DCA needed - position is profitable'
      };
    }

    // Use support levels if available, otherwise use percentage-based levels
    const supportLevels = supportResistance.support.filter(s => s < currentPrice);

    if (supportLevels.length > 0) {
      // DCA at support levels
      supportLevels.slice(0, 3).forEach((support, i) => {
        const dropPercent = ((entryPrice - support) / entryPrice) * 100;
        dcaLevels.push({
          price: support,
          dropPercent,
          percentage: i === 0 ? 25 : (i === 1 ? 35 : 40),
          reason: `Support level ${i + 1}`
        });
      });
    } else {
      // Percentage-based DCA
      const levels = [
        { drop: 10, percentage: 20 },
        { drop: 20, percentage: 30 },
        { drop: 30, percentage: 25 },
        { drop: 40, percentage: 25 }
      ];

      levels.forEach(level => {
        const price = entryPrice * (1 - level.drop / 100);
        if (price < currentPrice) {
          dcaLevels.push({
            price,
            dropPercent: level.drop,
            percentage: level.percentage,
            reason: `${level.drop}% drop from entry`
          });
        }
      });
    }

    return {
      entryPrice,
      currentPrice,
      drawdownPercent,
      dcaLevels,
      strategy: supportLevels.length > 0 
        ? 'DCA at technical support levels' 
        : 'DCA at percentage-based intervals'
    };
  }
}

module.exports = SignalGenerator;