// crypto-analyzer-bot/config/trading.config.js

module.exports = {
  // Trading Preferences
  trading: {
    defaultTimeframe: "4h", // Default analysis timeframe
    supportedTimeframes: ["1h", "4h", "1d", "3d", "1w"],
    minTimeframeForTrade: "4h", // Minimum timeframe for trade signals

    // Position Sizing
    maxPositionSize: 1000, // Max $ per position (set to your preference)
    entryAllocation: {
      first: 30, // % for first entry
      second: 30, // % for second entry
      third: 40, // % for third entry (at support)
    },

    // Take Profit Distribution
    takeProfitAllocation: {
      first: 30, // % to sell at TP1
      second: 40, // % to sell at TP2
      third: 30, // % to sell at TP3
    },
  },

  // Risk Management
  riskManagement: {
    maxDrawdown: 20, // Max % drawdown before stopping trades
    stopLossPercent: 8, // Default stop loss %
    trailingStopPercent: 3, // Trailing stop after profit %
    riskRewardRatio: 2, // Minimum risk/reward ratio

    // DCA Settings
    dcaEnabled: true,
    maxDCALevels: 4,
    dcaPercentages: [20, 30, 25, 25], // % allocation for each DCA level
    dcaDropLevels: [10, 20, 30, 40], // % drop from entry for each DCA
  },

  // Technical Indicators Settings
  indicators: {
    rsi: {
      period: 14,
      oversold: 30,
      overbought: 70,
      weight: 2, // Weight in signal calculation
    },

    macd: {
      fast: 12,
      slow: 26,
      signal: 9,
      weight: 2,
    },

    movingAverages: {
      ma50: 50,
      ma200: 200,
      ema20: 20,
      ema50: 50,
      weight: 2,
    },

    bollinger: {
      period: 20,
      stdDev: 2,
      weight: 1,
    },

    atr: {
      period: 14,
    },

    volume: {
      period: 20,
      highVolumeMultiplier: 1.5, // Volume spike threshold
      weight: 1,
    },
  },

  // Signal Generation
  signals: {
    strongBuyThreshold: 7, // Score >= 7 = Strong Buy
    buyThreshold: 5.5, // Score >= 5.5 = Buy
    holdThreshold: 4.5, // 4.5 <= Score < 5.5 = Hold
    sellThreshold: 3, // Score < 3 = Sell

    // Minimum conditions for trade
    requireMultipleConfirmations: true,
    minConfirmations: 3, // Need 3+ bullish indicators

    // Filters
    filterLowVolume: true,
    minVolumeThreshold: 1000000, // Min 24h volume in quote currency
  },

  // Support/Resistance Detection
  supportResistance: {
    lookbackPeriod: 100, // Candles to analyze
    clusterThreshold: 0.02, // 2% price proximity for clustering
    minTouches: 2, // Min touches to confirm level
    proximityThreshold: 0.02, // 2% proximity to be "near" level
  },

  // Binance API Configuration (for future automation)
  binance: {
    // DO NOT commit these to git! Use environment variables instead
    apiKey: process.env.BINANCE_API_KEY || "",
    apiSecret: process.env.BINANCE_API_SECRET || "",

    testnet: true, // Use testnet for testing
    testnetUrl: "https://testnet.binance.vision/api",
    productionUrl: "https://api.binance.com/api/v3",

    // Rate Limiting
    maxRequestsPerMinute: 1200,
    maxOrdersPerSecond: 10,
  },

  // Automation Settings (for future use)
  automation: {
    enabled: false, // MUST be manually enabled
    requireConfirmation: true, // Require manual confirmation before trades
    dryRun: true, // Log trades but don't execute

    maxTradesPerDay: 5,
    tradingHours: {
      start: 0, // 24h trading (0 = midnight UTC)
      end: 24,
    },

    // Emergency stops
    emergencyStop: {
      dailyLossLimit: 5, // Stop if lose 5% in a day
      consecutiveLosses: 3, // Stop after 3 losses in a row
    },
  },

  // Notification Settings (for future use)
  notifications: {
    telegram: {
      enabled: false,
      botToken: process.env.TELEGRAM_BOT_TOKEN || "",
      chatId: process.env.TELEGRAM_CHAT_ID || "",
    },

    email: {
      enabled: false,
      smtp: {
        host: "smtp.gmail.com",
        port: 587,
        secure: false,
        user: process.env.EMAIL_USER || "",
        pass: process.env.EMAIL_PASS || "",
      },
      to: process.env.EMAIL_TO || "",
    },
  },

  // Logging
  logging: {
    level: "info", // debug, info, warn, error
    saveToFile: true,
    logDirectory: "./logs",
    maxLogFiles: 30, // Keep 30 days of logs
  },

  // Watchlist (coins to monitor)
  watchlist: [
    "BTCUSDT",
    "ETHUSDT",
    "BNBUSDT",
    "SOLUSDT",
    "ADAUSDT",
    "XRPUSDT",
    "DOGEUSDT",
    "MATICUSDT",
    "DOTUSDT",
    "AVAXUSDT",
  ],

  // Backtesting (for future use)
  backtesting: {
    enabled: false,
    startDate: "2024-01-01",
    endDate: "2024-12-31",
    initialCapital: 10000,
  },
};

// Validation function
function validateConfig(config) {
  const errors = [];

  // Validate percentages add up to 100
  const entrySum = Object.values(config.trading.entryAllocation).reduce(
    (a, b) => a + b,
    0
  );
  if (entrySum !== 100) {
    errors.push(`Entry allocation must sum to 100% (currently ${entrySum}%)`);
  }

  const tpSum = Object.values(config.trading.takeProfitAllocation).reduce(
    (a, b) => a + b,
    0
  );
  if (tpSum !== 100) {
    errors.push(
      `Take profit allocation must sum to 100% (currently ${tpSum}%)`
    );
  }

  const dcaSum = config.riskManagement.dcaPercentages.reduce(
    (a, b) => a + b,
    0
  );
  if (dcaSum !== 100) {
    errors.push(`DCA allocation must sum to 100% (currently ${dcaSum}%)`);
  }

  // Validate automation safety
  if (
    config.automation.enabled &&
    !config.automation.requireConfirmation &&
    !config.automation.dryRun
  ) {
    errors.push(
      "⚠️  WARNING: Full automation enabled without confirmation or dry-run mode!"
    );
  }

  return errors;
}

// Run validation
const errors = validateConfig(module.exports);
if (errors.length > 0) {
  console.error("Configuration Errors:");
  errors.forEach((err) => console.error(`  - ${err}`));
  if (errors.some((e) => e.includes("WARNING"))) {
    console.warn("\nPlease review your automation settings carefully!");
  } else {
    process.exit(1);
  }
}
