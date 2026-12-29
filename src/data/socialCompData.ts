/* ==========================================================================
   XM Copy Trading Data — 1:1 Match to https://my.xm.com/copy-trading/strategies?tab=featured
   ========================================================================== */

export type StrategyCategoryTabId =
  | 'featured'
  | 'bestPerformers'
  | 'highWinRatio'
  | 'highOwnFunds'
  | 'lowRisk'
  | 'lowDrawdown'
  | 'lowFees'
  | 'mostPopular'
  | 'mostInvested'
  | 'watchlist'
  | 'all';

export interface StrategyCategoryTabMeta {
  id: StrategyCategoryTabId;
  label: string;
  hasInfoTooltip: boolean;
  infoDescription?: string;
}

export const STRATEGY_CATEGORY_TABS: readonly StrategyCategoryTabMeta[] = [
  {
    id: 'featured',
    label: 'Featured',
    hasInfoTooltip: false,
  },
  {
    id: 'bestPerformers',
    label: 'Best Performers',
    hasInfoTooltip: true,
    infoDescription: 'Strategies ranked by highest 1-month return performance.',
  },
  {
    id: 'highWinRatio',
    label: 'High Win Ratio',
    hasInfoTooltip: true,
    infoDescription: 'Strategies with consistently high percentage of profitable closed trades.',
  },
  {
    id: 'highOwnFunds',
    label: 'High Own Funds',
    hasInfoTooltip: true,
    infoDescription: 'Strategy Managers trading with the highest personal equity committed.',
  },
  {
    id: 'lowRisk',
    label: 'Low Risk',
    hasInfoTooltip: true,
    infoDescription: 'Strategies maintaining a Low Risk score based on volatility and exposure.',
  },
  {
    id: 'lowDrawdown',
    label: 'Low Drawdown',
    hasInfoTooltip: true,
    infoDescription: 'Strategies with minimal historical peak-to-trough equity drawdown.',
  },
  {
    id: 'lowFees',
    label: 'Low Fees',
    hasInfoTooltip: true,
    infoDescription: 'Strategies charging the lowest performance fee share on profitable trades.',
  },
  {
    id: 'mostPopular',
    label: 'Most Popular',
    hasInfoTooltip: true,
    infoDescription: 'Strategies followed and copied by the largest number of active investors.',
  },
  {
    id: 'mostInvested',
    label: 'Most Invested',
    hasInfoTooltip: true,
    infoDescription: 'Strategies managing the largest total investor capital.',
  },
  {
    id: 'watchlist',
    label: 'Watchlist',
    hasInfoTooltip: false,
  },
  {
    id: 'all',
    label: 'All',
    hasInfoTooltip: false,
  },
] as const;

export type StrategyAssetClass =
  | 'Forex'
  | 'Indices'
  | 'Crypto'
  | 'Commodities'
  | 'Algorithmic';

export type StrategyAssetFilter = 'All Assets' | StrategyAssetClass;

export const STRATEGY_ASSET_OPTIONS: readonly StrategyAssetClass[] = [
  'Forex',
  'Indices',
  'Crypto',
  'Commodities',
  'Algorithmic',
] as const;

export type RiskLevel = 'Low Risk' | 'Medium Risk' | 'High Risk';
export type StrategyExecutionType = 'Human' | 'Algo' | 'Supervised Algo';
export type TradingFrequencyLevel = 'Low' | 'Medium' | 'High';

export type AvatarVariant =
  | 'raccoon'
  | 'chest'
  | 'koidragon'
  | 'shield'
  | 'phoenix'
  | 'winbot'
  | 'hcla3';

export interface StrategyClosedTrade {
  symbol: string;
  type: 'BUY' | 'SELL';
  volume: string;
  openPrice: string;
  closePrice: string;
  openTime: string;
  closeTime: string;
  swaps: string;
  profit: number;
}

export interface StrategyManager {
  id: string;
  featuredRank?: number; // present on Featured tab in exact live order
  name: string;
  handle: string;
  avatarUrl?: string; // official https://cloud.xm-cdn.com/avatars/... asset
  avatarVariant: AvatarVariant;
  strategyType: StrategyExecutionType;
  tradingFrequency: TradingFrequencyLevel;
  riskLevel: RiskLevel;
  riskScore: number; // 1-10
  return1M: number; // e.g. 43.75 -> 43.75%, -6.02 -> -6.02%
  return30D?: number; // e.g. 43.34 -> 43.34% shown on 30 Days chart header
  returnAllTime: number;
  ownFunds: number;
  minInvestment: number;
  invested: number;
  fee: number; // %
  investors: number;
  drawdown: number; // %
  winRate: number; // %
  leverage: number;
  activeDays: number;
  assetClasses: StrategyAssetClass[];
  primaryInstruments: string[];
  managerBio: string;
  description: string;
  equityCurve: number[];
  // Strategy Detail analytics
  totalTrades: number;
  tradesWon: number;
  bestTrade: number;
  tradesLost: number;
  worstTrade: number;
  sharpeRatio: number;
  avgDuration: string;
  maxDrawdownDate: string;
  avgProfitPerTrade: string;
  avgLossPerTrade: string;
  monthlyReturns2026: number[]; // Jan..Dec
  topWinners: { symbol: string; pct: number; color: string }[];
  topLosers: { symbol: string; pct: number; color: string }[];
  closedTrades: StrategyClosedTrade[];
}

export interface CopiedStrategy {
  id: string;
  strategyId: string;
  allocatedAmount: number;
  stopLossPercent: number;
  copyMode: 'Proportional' | 'Fixed Multiplier';
  status: 'Active' | 'Paused';
  currentPnl: number;
  currentPnlPercent: number;
  copiedSince: string;
  accountId: string;
}

const DEFAULT_CLOSED_GOLD_TRADES: StrategyClosedTrade[] = [
  {
    symbol: 'GOLD.c',
    type: 'SELL',
    volume: '0.020',
    openPrice: '3,659.18',
    closePrice: '3,650.57',
    openTime: '24/12/2026, 11:52',
    closeTime: '24/12/2026, 12:39',
    swaps: '0.00',
    profit: 17.22,
  },
  {
    symbol: 'GOLD.c',
    type: 'SELL',
    volume: '0.020',
    openPrice: '3,655.52',
    closePrice: '3,650.57',
    openTime: '24/12/2026, 11:43',
    closeTime: '24/12/2026, 12:39',
    swaps: '0.00',
    profit: 9.9,
  },
  {
    symbol: 'GOLD.c',
    type: 'SELL',
    volume: '0.010',
    openPrice: '3,651.81',
    closePrice: '3,650.57',
    openTime: '24/12/2026, 11:37',
    closeTime: '24/12/2026, 12:39',
    swaps: '0.00',
    profit: 1.24,
  },
  {
    symbol: 'GOLD.c',
    type: 'SELL',
    volume: '0.010',
    openPrice: '3,648.21',
    closePrice: '3,650.57',
    openTime: '24/12/2026, 11:07',
    closeTime: '24/12/2026, 12:39',
    swaps: '0.00',
    profit: -2.36,
  },
  {
    symbol: 'GOLD.c',
    type: 'SELL',
    volume: '0.010',
    openPrice: '3,644.62',
    closePrice: '3,650.57',
    openTime: '24/12/2026, 10:31',
    closeTime: '24/12/2026, 12:39',
    swaps: '0.00',
    profit: -5.95,
  },
  {
    symbol: 'GOLD.c',
    type: 'SELL',
    volume: '0.010',
    openPrice: '3,641.05',
    closePrice: '3,650.57',
    openTime: '24/12/2026, 10:24',
    closeTime: '24/12/2026, 12:39',
    swaps: '0.00',
    profit: -9.52,
  },
  {
    symbol: 'GOLD.c',
    type: 'SELL',
    volume: '0.010',
    openPrice: '3,638.68',
    closePrice: '3,637.54',
    openTime: '24/12/2026, 10:04',
    closeTime: '24/12/2026, 10:15',
    swaps: '0.00',
    profit: 1.14,
  },
  {
    symbol: 'GOLD.c',
    type: 'BUY',
    volume: '0.010',
    openPrice: '3,583.84',
    closePrice: '3,585.35',
    openTime: '23/12/2026, 10:25',
    closeTime: '23/12/2026, 10:36',
    swaps: '0.00',
    profit: 1.51,
  },
  {
    symbol: 'GOLD.c',
    type: 'BUY',
    volume: '0.010',
    openPrice: '3,570.47',
    closePrice: '3,573.63',
    openTime: '22/12/2026, 18:33',
    closeTime: '22/12/2026, 18:35',
    swaps: '0.00',
    profit: 3.16,
  },
  {
    symbol: 'GOLD.c',
    type: 'BUY',
    volume: '0.010',
    openPrice: '3,569.83',
    closePrice: '3,572.11',
    openTime: '22/12/2026, 18:32',
    closeTime: '22/12/2026, 18:32',
    swaps: '0.00',
    profit: 2.28,
  },
];

export const STRATEGY_MANAGERS: StrategyManager[] = [
  {
    id: '111588',
    featuredRank: 1,
    name: 'fortune66666666',
    handle: '@uO2yn',
    avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_1.png',
    avatarVariant: 'hcla3',
    strategyType: 'Human',
    tradingFrequency: 'Medium',
    riskLevel: 'Low Risk',
    riskScore: 2,
    return1M: 43.75,
    return30D: 43.34,
    returnAllTime: 224.6,
    ownFunds: 1008,
    minInvestment: 110,
    invested: 299996,
    fee: 18,
    investors: 542,
    drawdown: 42,
    winRate: 74.0,
    leverage: 500,
    activeDays: 214,
    assetClasses: ['Commodities', 'Forex'],
    primaryInstruments: ['GOLD#', 'GOLD.c#'],
    managerBio: "The Strategy Manager hasn't provided a BIO",
    description: 'fortune',
    equityCurve: [
      22, 23.1, 24.0, 25.0, 26.8, 28.5, 30.4, 30.4, 31.2, 34.2, 34.9, 35.7, 36.4, 37.1, 38.1, 39.2,
      40.5, 42.4, 42.5, 43.4, 43.6, 43.75,
    ],
    totalTrades: 1263,
    tradesWon: 930,
    bestTrade: 53.28,
    tradesLost: 332,
    worstTrade: -47.61,
    sharpeRatio: 0.49,
    avgDuration: '20 minutes',
    maxDrawdownDate: '04.11.2026',
    avgProfitPerTrade: '$4.34',
    avgLossPerTrade: '-$5.15',
    monthlyReturns2026: [0.4, 0.3, 0.4, 0.3, 0.5, 4.2, 42.0, 56.4, 50.1, 77.8, 2.8, 43.75],
    topWinners: [
      { symbol: 'GOLD#', pct: 91, color: '#1570ef' },
      { symbol: 'GOLD.c#', pct: 9, color: '#c4b5fd' },
    ],
    topLosers: [
      { symbol: 'GOLD#', pct: 92, color: '#1570ef' },
      { symbol: 'GOLD.c#', pct: 8, color: '#17b26a' },
    ],
    closedTrades: DEFAULT_CLOSED_GOLD_TRADES,
  },
  {
    id: 'goldminer-ai',
    featuredRank: 2,
    name: 'GoldMinerAi',
    handle: '@GoldMinerAi',
    avatarUrl: 'https://cloud.xm-cdn.com/avatars/661166998/a54621d3f567b5113f5572324c92f0aa.jpeg',
    avatarVariant: 'winbot',
    strategyType: 'Algo',
    tradingFrequency: 'Medium',
    riskLevel: 'Low Risk',
    riskScore: 2,
    return1M: 24.6,
    returnAllTime: 186.3,
    ownFunds: 3008,
    minInvestment: 50,
    invested: 270235,
    fee: 33,
    investors: 657,
    drawdown: 12,
    winRate: 81.5,
    leverage: 500,
    activeDays: 410,
    assetClasses: ['Commodities', 'Algorithmic'],
    primaryInstruments: ['GOLD#', 'SILVER#'],
    managerBio: 'Quantitative automated bullion momentum system.',
    description: 'Low-drawdown algorithmic spot gold trend system with strict equity risk caps.',
    equityCurve: [
      22, 23.2, 24.8, 25.4, 27.6, 29.0, 31.2, 33.4, 34.8, 36.5, 38.0, 39.6, 41.0, 42.1, 42.8, 43.2,
      43.5, 43.6, 43.8, 44.0,
    ],
    totalTrades: 1890,
    tradesWon: 1540,
    bestTrade: 62.1,
    tradesLost: 350,
    worstTrade: -28.4,
    sharpeRatio: 1.12,
    avgDuration: '42 minutes',
    maxDrawdownDate: '12.09.2026',
    avgProfitPerTrade: '$6.18',
    avgLossPerTrade: '-$4.95',
    monthlyReturns2026: [8.4, 11.2, 9.8, 14.5, 12.1, 16.4, 19.8, 22.4, 17.9, 25.1, 21.0, 24.6],
    topWinners: [
      { symbol: 'GOLD#', pct: 94, color: '#1570ef' },
      { symbol: 'SILVER#', pct: 6, color: '#c4b5fd' },
    ],
    topLosers: [
      { symbol: 'GOLD#', pct: 89, color: '#1570ef' },
      { symbol: 'SILVER#', pct: 11, color: '#17b26a' },
    ],
    closedTrades: DEFAULT_CLOSED_GOLD_TRADES,
  },
  {
    id: 'whites-no01',
    featuredRank: 3,
    name: "White's 🐎 NO.01",
    handle: '@White1688',
    avatarUrl: '/avatars/white1688.png',
    avatarVariant: 'raccoon',
    strategyType: 'Human',
    tradingFrequency: 'Medium',
    riskLevel: 'Medium Risk',
    riskScore: 5,
    return1M: 22.36,
    returnAllTime: 164.8,
    ownFunds: 1000,
    minInvestment: 500,
    invested: 7117,
    fee: 10,
    investors: 8,
    drawdown: 26,
    winRate: 73.8,
    leverage: 500,
    activeDays: 246,
    assetClasses: ['Forex', 'Commodities'],
    primaryInstruments: ['EURUSD#', 'GBPUSD#', 'GOLD#'],
    managerBio: "The Strategy Manager hasn't provided a BIO",
    description: 'Steady multi-session currency and spot gold swing trading with low 10% fee.',
    equityCurve: [
      22, 22.4, 23.5, 31.0, 38.2, 40.5, 40.8, 40.0, 38.2, 37.6, 38.5, 40.1, 42.8, 43.2, 43.0, 42.5,
      43.0, 41.2, 40.4, 40.0,
    ],
    totalTrades: 684,
    tradesWon: 505,
    bestTrade: 84.5,
    tradesLost: 179,
    worstTrade: -41.2,
    sharpeRatio: 0.68,
    avgDuration: '1 hour 15 minutes',
    maxDrawdownDate: '19.10.2026',
    avgProfitPerTrade: '$8.92',
    avgLossPerTrade: '-$7.40',
    monthlyReturns2026: [2.1, 4.8, 6.2, 11.4, 8.9, 14.2, 18.5, 21.0, 15.6, 28.4, 19.2, 22.36],
    topWinners: [
      { symbol: 'EURUSD#', pct: 64, color: '#1570ef' },
      { symbol: 'GOLD#', pct: 36, color: '#c4b5fd' },
    ],
    topLosers: [
      { symbol: 'EURUSD#', pct: 71, color: '#1570ef' },
      { symbol: 'GBPUSD#', pct: 29, color: '#17b26a' },
    ],
    closedTrades: DEFAULT_CLOSED_GOLD_TRADES,
  },
  {
    id: 'akc-golden-group',
    featuredRank: 4,
    name: 'AKC Golden Group',
    handle: '@AKC_GG',
    avatarUrl: 'https://cloud.xm-cdn.com/avatars/661176612/9482c2aa1047450b72aabd86e13ae997.jpeg',
    avatarVariant: 'shield',
    strategyType: 'Human',
    tradingFrequency: 'Medium',
    riskLevel: 'Low Risk',
    riskScore: 3,
    return1M: 21.62,
    returnAllTime: 128.4,
    ownFunds: 1316,
    minInvestment: 250,
    invested: 3110,
    fee: 25,
    investors: 15,
    drawdown: 40,
    winRate: 70.4,
    leverage: 500,
    activeDays: 175,
    assetClasses: ['Commodities'],
    primaryInstruments: ['GOLD#'],
    managerBio: 'AKC Golden Group precious metals desk.',
    description: 'Intraday XAUUSD price-action and key liquidity zone execution.',
    equityCurve: [
      24, 24.2, 24.6, 25.0, 25.5, 25.8, 26.2, 26.9, 27.8, 27.5, 25.6, 23.8, 24.5, 27.4, 30.8, 34.5,
      38.9, 41.6, 42.2, 42.2,
    ],
    totalTrades: 518,
    tradesWon: 365,
    bestTrade: 59.4,
    tradesLost: 153,
    worstTrade: -44.1,
    sharpeRatio: 0.47,
    avgDuration: '50 minutes',
    maxDrawdownDate: '14.11.2026',
    avgProfitPerTrade: '$5.75',
    avgLossPerTrade: '-$6.10',
    monthlyReturns2026: [0, 0, 2.4, 6.8, 9.2, 11.5, 14.0, 19.2, 13.8, 22.4, 15.1, 21.62],
    topWinners: [
      { symbol: 'GOLD#', pct: 95, color: '#1570ef' },
      { symbol: 'SILVER#', pct: 5, color: '#c4b5fd' },
    ],
    topLosers: [
      { symbol: 'GOLD#', pct: 96, color: '#1570ef' },
      { symbol: 'SILVER#', pct: 4, color: '#17b26a' },
    ],
    closedTrades: DEFAULT_CLOSED_GOLD_TRADES,
  },
  {
    id: 'gold-hunter-mt5',
    featuredRank: 5,
    name: 'Gold Hunter MT5',
    handle: '@x9ti3',
    avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_4.png',
    avatarVariant: 'hcla3',
    strategyType: 'Human',
    tradingFrequency: 'Medium',
    riskLevel: 'Medium Risk',
    riskScore: 5,
    return1M: 17.87,
    returnAllTime: 142.5,
    ownFunds: 1134,
    minInvestment: 200,
    invested: 5044,
    fee: 25,
    investors: 14,
    drawdown: 34,
    winRate: 71.2,
    leverage: 500,
    activeDays: 192,
    assetClasses: ['Commodities', 'Forex'],
    primaryInstruments: ['GOLD#', 'EURUSD#'],
    managerBio: "The Strategy Manager hasn't provided a BIO",
    description: 'London and New York session gold breakout hunter on MT5.',
    equityCurve: [
      22, 23.0, 24.5, 24.2, 26.8, 27.1, 27.5, 27.9, 34.2, 35.0, 35.6, 36.2, 38.4, 39.8, 37.2, 35.1,
      34.0, 32.8, 32.2, 32.4,
    ],
    totalTrades: 742,
    tradesWon: 528,
    bestTrade: 48.9,
    tradesLost: 214,
    worstTrade: -39.5,
    sharpeRatio: 0.54,
    avgDuration: '35 minutes',
    maxDrawdownDate: '28.10.2026',
    avgProfitPerTrade: '$5.12',
    avgLossPerTrade: '-$5.84',
    monthlyReturns2026: [3.2, 5.4, 4.1, 9.8, 12.6, 7.4, 15.2, 18.9, 14.3, 21.6, 16.0, 17.87],
    topWinners: [
      { symbol: 'GOLD#', pct: 88, color: '#1570ef' },
      { symbol: 'EURUSD#', pct: 12, color: '#c4b5fd' },
    ],
    topLosers: [
      { symbol: 'GOLD#', pct: 90, color: '#1570ef' },
      { symbol: 'EURUSD#', pct: 10, color: '#17b26a' },
    ],
    closedTrades: DEFAULT_CLOSED_GOLD_TRADES,
  },
  {
    id: 'elliott-wave-master',
    featuredRank: 6,
    name: 'Elliott Wave Master 3x',
    handle: '@10S89',
    avatarUrl: 'https://cloud.xm-cdn.com/avatars/602724058/d0e5b9be1e35846a0a2721c36d524418.png',
    avatarVariant: 'shield',
    strategyType: 'Supervised Algo',
    tradingFrequency: 'Low',
    riskLevel: 'Medium Risk',
    riskScore: 5,
    return1M: 16.06,
    returnAllTime: 92.9,
    ownFunds: 1101,
    minInvestment: 150,
    invested: 1050,
    fee: 20,
    investors: 7,
    drawdown: 38,
    winRate: 74.0,
    leverage: 500,
    activeDays: 365,
    assetClasses: ['Commodities', 'Crypto', 'Indices'],
    primaryInstruments: ['GOLD#', 'BTCUSD#', 'US100Cash#'],
    managerBio: 'Elliott Wave structure specialist across Gold, Crypto, and US100.',
    description: 'Impulse-wave technical structure strategy executing high-R:R macro setups.',
    equityCurve: [
      22, 22.2, 23.8, 36.4, 41.2, 41.5, 38.0, 34.8, 32.5, 31.8, 34.6, 38.2, 41.0, 41.8, 37.5, 35.9,
      39.2, 40.1, 40.2, 40.4,
    ],
    totalTrades: 412,
    tradesWon: 305,
    bestTrade: 72.4,
    tradesLost: 107,
    worstTrade: -51.0,
    sharpeRatio: 0.58,
    avgDuration: '2 hours 10 minutes',
    maxDrawdownDate: '02.10.2026',
    avgProfitPerTrade: '$7.40',
    avgLossPerTrade: '-$6.80',
    monthlyReturns2026: [4.2, 6.1, 5.8, 8.4, 11.2, 9.5, 13.4, 15.8, 12.6, 18.4, 14.2, 16.06],
    topWinners: [
      { symbol: 'GOLD#', pct: 72, color: '#1570ef' },
      { symbol: 'BTCUSD#', pct: 28, color: '#c4b5fd' },
    ],
    topLosers: [
      { symbol: 'GOLD#', pct: 68, color: '#1570ef' },
      { symbol: 'US100Cash#', pct: 32, color: '#17b26a' },
    ],
    closedTrades: DEFAULT_CLOSED_GOLD_TRADES,
  },
  {
    id: 'gold3-chillin',
    featuredRank: 7,
    name: "Gold3_chillin'",
    handle: '@ZmbIN',
    avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_5.png',
    avatarVariant: 'phoenix',
    strategyType: 'Human',
    tradingFrequency: 'Low',
    riskLevel: 'Medium Risk',
    riskScore: 4,
    return1M: 5.9,
    returnAllTime: 84.2,
    ownFunds: 3302,
    minInvestment: 170,
    invested: 28416,
    fee: 23,
    investors: 15,
    drawdown: 26,
    winRate: 75.4,
    leverage: 500,
    activeDays: 260,
    assetClasses: ['Commodities'],
    primaryInstruments: ['GOLD#'],
    managerBio: "The Strategy Manager hasn't provided a BIO",
    description: 'Relaxed low-frequency spot gold swing trading.',
    equityCurve: [
      24, 24.5, 25.2, 26.0, 26.4, 27.1, 28.0, 28.5, 29.4, 30.2, 31.0, 31.8, 32.5, 33.1, 34.0, 34.6,
      35.2, 35.8, 36.1, 36.5,
    ],
    totalTrades: 328,
    tradesWon: 247,
    bestTrade: 44.2,
    tradesLost: 81,
    worstTrade: -31.8,
    sharpeRatio: 0.62,
    avgDuration: '1 hour 45 minutes',
    maxDrawdownDate: '09.11.2026',
    avgProfitPerTrade: '$6.20',
    avgLossPerTrade: '-$5.40',
    monthlyReturns2026: [3.1, 4.4, 5.2, 6.8, 7.1, 6.4, 8.2, 9.5, 7.8, 8.9, 6.4, 5.9],
    topWinners: [
      { symbol: 'GOLD#', pct: 100, color: '#1570ef' },
    ],
    topLosers: [
      { symbol: 'GOLD#', pct: 100, color: '#1570ef' },
    ],
    closedTrades: DEFAULT_CLOSED_GOLD_TRADES,
  },
  {
    id: 'basem-lowrisk',
    featuredRank: 8,
    name: 'Basem LowRisk',
    handle: '@605697141',
    avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_3.png',
    avatarVariant: 'shield',
    strategyType: 'Human',
    tradingFrequency: 'Low',
    riskLevel: 'Low Risk',
    riskScore: 2,
    return1M: 5.88,
    returnAllTime: 68.5,
    ownFunds: 1141,
    minInvestment: 100,
    invested: 32468,
    fee: 15,
    investors: 36,
    drawdown: 35,
    winRate: 77.2,
    leverage: 400,
    activeDays: 290,
    assetClasses: ['Forex', 'Commodities'],
    primaryInstruments: ['EURUSD#', 'GOLD#'],
    managerBio: "The Strategy Manager hasn't provided a BIO",
    description: 'Conservative position sizing on major FX pairs and spot gold.',
    equityCurve: [
      25, 25.4, 26.0, 26.8, 27.2, 27.9, 28.4, 29.0, 29.8, 30.5, 31.1, 31.8, 32.4, 33.0, 33.6, 34.2,
      34.9, 35.4, 35.9, 36.2,
    ],
    totalTrades: 490,
    tradesWon: 378,
    bestTrade: 38.0,
    tradesLost: 112,
    worstTrade: -27.5,
    sharpeRatio: 0.71,
    avgDuration: '55 minutes',
    maxDrawdownDate: '21.08.2026',
    avgProfitPerTrade: '$4.80',
    avgLossPerTrade: '-$4.15',
    monthlyReturns2026: [2.8, 3.6, 4.9, 5.4, 6.2, 5.8, 7.1, 6.9, 5.5, 7.4, 6.1, 5.88],
    topWinners: [
      { symbol: 'EURUSD#', pct: 62, color: '#1570ef' },
      { symbol: 'GOLD#', pct: 38, color: '#c4b5fd' },
    ],
    topLosers: [
      { symbol: 'EURUSD#', pct: 58, color: '#1570ef' },
      { symbol: 'GOLD#', pct: 42, color: '#17b26a' },
    ],
    closedTrades: DEFAULT_CLOSED_GOLD_TRADES,
  },
  {
    id: 'gold-block-master-ai',
    featuredRank: 9,
    name: 'Gold Block Master AI',
    handle: '@600370732',
    avatarVariant: 'chest',
    strategyType: 'Supervised Algo',
    tradingFrequency: 'Low',
    riskLevel: 'Medium Risk',
    riskScore: 4,
    return1M: 4.03,
    returnAllTime: 52.4,
    ownFunds: 40762,
    minInvestment: 1500,
    invested: 0,
    fee: 10,
    investors: 0,
    drawdown: 30,
    winRate: 76.0,
    leverage: 500,
    activeDays: 180,
    assetClasses: ['Commodities', 'Algorithmic'],
    primaryInstruments: ['GOLD#'],
    managerBio: 'Institutional order-block AI assistance with $40k+ own capital.',
    description: 'High own-equity supervised algorithmic gold allocation.',
    equityCurve: [
      26, 26.2, 26.8, 27.1, 27.5, 28.0, 28.4, 28.9, 29.2, 29.8, 30.2, 30.6, 31.0, 31.5, 32.0, 32.4,
      32.9, 33.2, 33.5, 33.8,
    ],
    totalTrades: 215,
    tradesWon: 163,
    bestTrade: 112.4,
    tradesLost: 52,
    worstTrade: -84.0,
    sharpeRatio: 0.64,
    avgDuration: '3 hours',
    maxDrawdownDate: '17.10.2026',
    avgProfitPerTrade: '$18.40',
    avgLossPerTrade: '-$15.20',
    monthlyReturns2026: [2.1, 3.4, 4.0, 4.8, 5.2, 4.6, 5.9, 6.2, 4.5, 5.1, 3.8, 4.03],
    topWinners: [{ symbol: 'GOLD#', pct: 100, color: '#1570ef' }],
    topLosers: [{ symbol: 'GOLD#', pct: 100, color: '#1570ef' }],
    closedTrades: DEFAULT_CLOSED_GOLD_TRADES,
  },
  {
    id: 'capital-shield',
    featuredRank: 10,
    name: 'CapitalShield',
    handle: '@L0WR1SK',
    avatarVariant: 'shield',
    strategyType: 'Algo',
    tradingFrequency: 'Low',
    riskLevel: 'Low Risk',
    riskScore: 1,
    return1M: 2.74,
    returnAllTime: 44.8,
    ownFunds: 1237,
    minInvestment: 50,
    invested: 20107,
    fee: 15,
    investors: 112,
    drawdown: 4,
    winRate: 84.2,
    leverage: 200,
    activeDays: 420,
    assetClasses: ['Forex', 'Indices', 'Algorithmic'],
    primaryInstruments: ['EURUSD#', 'US500Cash#'],
    managerBio: 'Capital preservation first — ultra-low 4% max drawdown.',
    description: 'Systematic low-leverage FX and US500 portfolio protection model.',
    equityCurve: [
      28, 28.3, 28.6, 28.9, 29.2, 29.5, 29.8, 30.1, 30.4, 30.8, 31.1, 31.4, 31.8, 32.1, 32.4, 32.7,
      33.0, 33.3, 33.6, 34.0,
    ],
    totalTrades: 610,
    tradesWon: 514,
    bestTrade: 24.6,
    tradesLost: 96,
    worstTrade: -14.2,
    sharpeRatio: 1.45,
    avgDuration: '1 hour 10 minutes',
    maxDrawdownDate: '05.07.2026',
    avgProfitPerTrade: '$3.20',
    avgLossPerTrade: '-$2.60',
    monthlyReturns2026: [2.4, 2.9, 3.1, 2.8, 3.4, 3.0, 3.6, 3.2, 2.9, 3.5, 2.8, 2.74],
    topWinners: [
      { symbol: 'EURUSD#', pct: 74, color: '#1570ef' },
      { symbol: 'US500Cash#', pct: 26, color: '#c4b5fd' },
    ],
    topLosers: [
      { symbol: 'EURUSD#', pct: 70, color: '#1570ef' },
      { symbol: 'US500Cash#', pct: 30, color: '#17b26a' },
    ],
    closedTrades: DEFAULT_CLOSED_GOLD_TRADES,
  },
  {
    id: 'mtrader-pro',
    featuredRank: 11,
    name: 'MtraderPro',
    handle: '@MTRADER',
    avatarUrl: 'https://cloud.xm-cdn.com/avatars/603940009/1ddd2725f12bbe47fa84573f46f4d75d.png',
    avatarVariant: 'winbot',
    strategyType: 'Human',
    tradingFrequency: 'Medium',
    riskLevel: 'Low Risk',
    riskScore: 2,
    return1M: 0.77,
    returnAllTime: 61.2,
    ownFunds: 4372,
    minInvestment: 50,
    invested: 33321,
    fee: 20,
    investors: 185,
    drawdown: 26,
    winRate: 74.8,
    leverage: 500,
    activeDays: 380,
    assetClasses: ['Commodities', 'Forex'],
    primaryInstruments: ['OILCash#', 'EURUSD#', 'GOLD#'],
    managerBio: "The Strategy Manager hasn't provided a BIO",
    description: 'Energy and major currency multi-asset tactical positioning.',
    equityCurve: [
      30, 30.4, 30.1, 30.8, 31.2, 31.0, 31.5, 31.9, 31.6, 32.1, 32.4, 32.0, 32.3, 32.6, 32.5, 32.8,
      33.0, 32.9, 33.1, 33.2,
    ],
    totalTrades: 920,
    tradesWon: 688,
    bestTrade: 41.5,
    tradesLost: 232,
    worstTrade: -33.0,
    sharpeRatio: 0.59,
    avgDuration: '48 minutes',
    maxDrawdownDate: '11.09.2026',
    avgProfitPerTrade: '$4.10',
    avgLossPerTrade: '-$3.95',
    monthlyReturns2026: [4.1, 5.2, 3.8, 6.0, 4.9, 5.4, 6.8, 4.2, 5.1, 4.6, 3.2, 0.77],
    topWinners: [
      { symbol: 'GOLD#', pct: 68, color: '#1570ef' },
      { symbol: 'EURUSD#', pct: 32, color: '#c4b5fd' },
    ],
    topLosers: [
      { symbol: 'GOLD#', pct: 73, color: '#1570ef' },
      { symbol: 'EURUSD#', pct: 27, color: '#17b26a' },
    ],
    closedTrades: DEFAULT_CLOSED_GOLD_TRADES,
  },
  {
    id: 'garanganation',
    featuredRank: 12,
    name: 'Garanganation',
    handle: '@Garanganfx',
    avatarUrl: '/avatars/garanganation.png',
    avatarVariant: 'koidragon',
    strategyType: 'Human',
    tradingFrequency: 'Medium',
    riskLevel: 'Low Risk',
    riskScore: 3,
    return1M: -6.02,
    returnAllTime: 54.0,
    ownFunds: 1607,
    minInvestment: 200,
    invested: 28700,
    fee: 30,
    investors: 34,
    drawdown: 21,
    winRate: 68.4,
    leverage: 500,
    activeDays: 275,
    assetClasses: ['Forex'],
    primaryInstruments: ['GBPUSD#', 'EURUSD#'],
    managerBio: "The Strategy Manager hasn't provided a BIO",
    description: 'FX majors mean-reversion and session range trading.',
    equityCurve: [
      44, 41.2, 42.5, 43.6, 42.1, 39.0, 39.0, 38.8, 40.2, 33.1, 34.8, 29.8, 28.0, 24.5, 29.2, 29.8,
      32.1, 33.2, 33.3, 34.4,
    ],
    totalTrades: 540,
    tradesWon: 369,
    bestTrade: 39.2,
    tradesLost: 171,
    worstTrade: -42.8,
    sharpeRatio: 0.41,
    avgDuration: '1 hour 05 minutes',
    maxDrawdownDate: '18.12.2026',
    avgProfitPerTrade: '$4.50',
    avgLossPerTrade: '-$5.60',
    monthlyReturns2026: [5.4, 6.2, 4.8, 7.1, 5.9, 6.4, 4.2, 5.8, 6.1, 4.9, 3.2, -6.02],
    topWinners: [
      { symbol: 'GBPUSD#', pct: 66, color: '#1570ef' },
      { symbol: 'EURUSD#', pct: 34, color: '#c4b5fd' },
    ],
    topLosers: [
      { symbol: 'GBPUSD#', pct: 74, color: '#1570ef' },
      { symbol: 'EURUSD#', pct: 26, color: '#17b26a' },
    ],
    closedTrades: DEFAULT_CLOSED_GOLD_TRADES,
  },
  // === Sibling Category Leaders (Best Performers, High Win Ratio, High Own Funds, Low Risk) ===
  {
    id: 'ascend-star',
    name: 'Ascend*',
    handle: '@g9jAm',
    avatarVariant: 'phoenix',
    strategyType: 'Human',
    tradingFrequency: 'High',
    riskLevel: 'High Risk',
    riskScore: 8,
    return1M: 4999.99,
    returnAllTime: 5420.0,
    ownFunds: 1009,
    minInvestment: 50,
    invested: 6734,
    fee: 30,
    investors: 38,
    drawdown: 7,
    winRate: 88.4,
    leverage: 1000,
    activeDays: 94,
    assetClasses: ['Commodities', 'Crypto'],
    primaryInstruments: ['GOLD#', 'BTCUSD#'],
    managerBio: "The Strategy Manager hasn't provided a BIO",
    description: 'High-conviction momentum compounding on XAUUSD and BTCUSD.',
    equityCurve: [
      20, 20.5, 21.2, 22.0, 24.5, 28.0, 32.4, 38.0, 44.5, 51.2, 56.0, 61.4, 66.8, 72.0, 76.5, 81.0,
      84.2, 87.5, 90.0, 92.0,
    ],
    totalTrades: 840,
    tradesWon: 742,
    bestTrade: 142.0,
    tradesLost: 98,
    worstTrade: -38.5,
    sharpeRatio: 1.84,
    avgDuration: '18 minutes',
    maxDrawdownDate: '03.12.2026',
    avgProfitPerTrade: '$12.80',
    avgLossPerTrade: '-$6.10',
    monthlyReturns2026: [0, 0, 0, 0, 0, 0, 0, 0, 120, 480, 920, 4999.99],
    topWinners: [{ symbol: 'GOLD#', pct: 86, color: '#1570ef' }, { symbol: 'BTCUSD#', pct: 14, color: '#c4b5fd' }],
    topLosers: [{ symbol: 'GOLD#', pct: 90, color: '#1570ef' }, { symbol: 'BTCUSD#', pct: 10, color: '#17b26a' }],
    closedTrades: DEFAULT_CLOSED_GOLD_TRADES,
  },
  {
    id: 'big-short-gold',
    name: '大空头来了丶🥇',
    handle: '@dyXCLIbIA1',
    avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_10.png',
    avatarVariant: 'hcla3',
    strategyType: 'Human',
    tradingFrequency: 'High',
    riskLevel: 'Low Risk',
    riskScore: 3,
    return1M: 4999.99,
    returnAllTime: 5120.0,
    ownFunds: 1013,
    minInvestment: 50,
    invested: 5980,
    fee: 40,
    investors: 31,
    drawdown: 5,
    winRate: 92.6,
    leverage: 1000,
    activeDays: 112,
    assetClasses: ['Commodities'],
    primaryInstruments: ['GOLD#'],
    managerBio: "The Strategy Manager hasn't provided a BIO",
    description: 'High win-ratio intraday gold macro reversal execution.',
    equityCurve: [
      22, 22.1, 22.2, 22.4, 22.5, 22.6, 22.8, 23.0, 23.2, 23.5, 42.0, 44.2, 44.5, 44.6, 44.8, 44.9,
      45.0, 45.1, 45.2, 45.2,
    ],
    totalTrades: 615,
    tradesWon: 569,
    bestTrade: 118.4,
    tradesLost: 46,
    worstTrade: -24.0,
    sharpeRatio: 2.05,
    avgDuration: '14 minutes',
    maxDrawdownDate: '08.12.2026',
    avgProfitPerTrade: '$11.40',
    avgLossPerTrade: '-$4.90',
    monthlyReturns2026: [0, 0, 0, 0, 0, 0, 0, 45, 110, 340, 780, 4999.99],
    topWinners: [{ symbol: 'GOLD#', pct: 100, color: '#1570ef' }],
    topLosers: [{ symbol: 'GOLD#', pct: 100, color: '#1570ef' }],
    closedTrades: DEFAULT_CLOSED_GOLD_TRADES,
  },
  {
    id: 'sojourn',
    name: 'Sojourn',
    handle: '@g9jAm',
    avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_1.png',
    avatarVariant: 'hcla3',
    strategyType: 'Human',
    tradingFrequency: 'High',
    riskLevel: 'Medium Risk',
    riskScore: 5,
    return1M: 4999.9,
    returnAllTime: 5040.0,
    ownFunds: 1018,
    minInvestment: 50,
    invested: 3967,
    fee: 25,
    investors: 41,
    drawdown: 14,
    winRate: 89.2,
    leverage: 1000,
    activeDays: 88,
    assetClasses: ['Commodities', 'Forex'],
    primaryInstruments: ['GOLD#', 'EURUSD#'],
    managerBio: "The Strategy Manager hasn't provided a BIO",
    description: 'Precision intraday gold & FX breakout scaling.',
    equityCurve: [
      22, 26.5, 31.0, 34.8, 37.2, 39.0, 40.5, 41.8, 42.6, 43.2, 43.8, 44.1, 44.3, 44.5, 44.6, 44.7,
      44.8, 44.9, 45.0, 45.0,
    ],
    totalTrades: 520,
    tradesWon: 464,
    bestTrade: 96.2,
    tradesLost: 56,
    worstTrade: -31.0,
    sharpeRatio: 1.72,
    avgDuration: '22 minutes',
    maxDrawdownDate: '10.12.2026',
    avgProfitPerTrade: '$9.85',
    avgLossPerTrade: '-$5.50',
    monthlyReturns2026: [0, 0, 0, 0, 0, 0, 0, 0, 95, 290, 640, 4999.9],
    topWinners: [{ symbol: 'GOLD#', pct: 93, color: '#1570ef' }, { symbol: 'EURUSD#', pct: 7, color: '#c4b5fd' }],
    topLosers: [{ symbol: 'GOLD#', pct: 91, color: '#1570ef' }, { symbol: 'EURUSD#', pct: 9, color: '#17b26a' }],
    closedTrades: DEFAULT_CLOSED_GOLD_TRADES,
  },
  {
    id: 'inspiration-fx',
    name: '$Inspiration$',
    handle: '@X8Q98n6p7l',
    avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_1.png',
    avatarVariant: 'hcla3',
    strategyType: 'Human',
    tradingFrequency: 'High',
    riskLevel: 'High Risk',
    riskScore: 8,
    return1M: 3864.13,
    returnAllTime: 4110.0,
    ownFunds: 1290,
    minInvestment: 50,
    invested: 4377,
    fee: 25,
    investors: 39,
    drawdown: 46,
    winRate: 86.5,
    leverage: 1000,
    activeDays: 102,
    assetClasses: ['Commodities', 'Indices'],
    primaryInstruments: ['GOLD#', 'US100Cash#'],
    managerBio: "The Strategy Manager hasn't provided a BIO",
    description: 'Aggressive momentum scalping during US market open.',
    equityCurve: [
      22, 22.4, 23.0, 23.8, 25.0, 26.5, 28.2, 30.0, 31.5, 31.8, 34.0, 36.2, 38.5, 40.2, 42.0, 43.5,
      44.2, 44.8, 45.0, 45.1,
    ],
    totalTrades: 780,
    tradesWon: 675,
    bestTrade: 134.0,
    tradesLost: 105,
    worstTrade: -64.2,
    sharpeRatio: 1.31,
    avgDuration: '16 minutes',
    maxDrawdownDate: '29.11.2026',
    avgProfitPerTrade: '$10.20',
    avgLossPerTrade: '-$8.40',
    monthlyReturns2026: [0, 0, 0, 0, 0, 0, 0, 0, 64, 210, 520, 3864.13],
    topWinners: [{ symbol: 'GOLD#', pct: 84, color: '#1570ef' }, { symbol: 'US100Cash#', pct: 16, color: '#c4b5fd' }],
    topLosers: [{ symbol: 'GOLD#', pct: 81, color: '#1570ef' }, { symbol: 'US100Cash#', pct: 19, color: '#17b26a' }],
    closedTrades: DEFAULT_CLOSED_GOLD_TRADES,
  },
  {
    id: 'algomimic',
    name: 'AlgoMimic',
    handle: '@SRV3f',
    avatarVariant: 'chest',
    strategyType: 'Algo',
    tradingFrequency: 'Medium',
    riskLevel: 'Low Risk',
    riskScore: 1,
    return1M: 748.88,
    returnAllTime: 890.0,
    ownFunds: 1001,
    minInvestment: 50,
    invested: 931,
    fee: 35,
    investors: 16,
    drawdown: 1,
    winRate: 87.0,
    leverage: 500,
    activeDays: 134,
    assetClasses: ['Algorithmic', 'Forex'],
    primaryInstruments: ['EURUSD#', 'USDJPY#'],
    managerBio: 'Automated low-risk FX trend replication engine.',
    description: '1% maximum historical drawdown algorithmic execution.',
    equityCurve: [
      22, 22.1, 22.1, 22.2, 22.3, 22.3, 41.5, 42.8, 43.0, 43.2, 43.4, 43.5, 43.6, 43.6, 43.7, 43.8,
      43.8, 43.9, 44.0, 44.0,
    ],
    totalTrades: 410,
    tradesWon: 357,
    bestTrade: 68.4,
    tradesLost: 53,
    worstTrade: -9.2,
    sharpeRatio: 2.4,
    avgDuration: '28 minutes',
    maxDrawdownDate: '15.11.2026',
    avgProfitPerTrade: '$7.90',
    avgLossPerTrade: '-$2.10',
    monthlyReturns2026: [0, 0, 0, 0, 0, 0, 12, 28, 44, 86, 140, 748.88],
    topWinners: [{ symbol: 'EURUSD#', pct: 78, color: '#1570ef' }, { symbol: 'USDJPY#', pct: 22, color: '#c4b5fd' }],
    topLosers: [{ symbol: 'EURUSD#', pct: 75, color: '#1570ef' }, { symbol: 'USDJPY#', pct: 25, color: '#17b26a' }],
    closedTrades: DEFAULT_CLOSED_GOLD_TRADES,
  },
  {
    id: 'flash-share',
    name: 'Flash Share',
    handle: '@W7gmOCXr8Q',
    avatarVariant: 'koidragon',
    strategyType: 'Algo',
    tradingFrequency: 'Medium',
    riskLevel: 'Low Risk',
    riskScore: 2,
    return1M: 365.58,
    returnAllTime: 412.0,
    ownFunds: 1337,
    minInvestment: 50,
    invested: 460,
    fee: 25,
    investors: 5,
    drawdown: 9,
    winRate: 83.4,
    leverage: 500,
    activeDays: 118,
    assetClasses: ['Algorithmic', 'Indices'],
    primaryInstruments: ['US500Cash#', 'US100Cash#'],
    managerBio: "The Strategy Manager hasn't provided a BIO",
    description: 'Fast index breakout capture with tight trailing protection.',
    equityCurve: [
      22, 22.2, 22.4, 42.6, 43.2, 43.1, 43.0, 43.1, 43.2, 43.2, 43.3, 43.3, 43.4, 43.4, 43.5, 43.5,
      43.6, 43.6, 43.6, 43.7,
    ],
    totalTrades: 295,
    tradesWon: 246,
    bestTrade: 54.0,
    tradesLost: 49,
    worstTrade: -16.4,
    sharpeRatio: 1.62,
    avgDuration: '31 minutes',
    maxDrawdownDate: '22.11.2026',
    avgProfitPerTrade: '$6.40',
    avgLossPerTrade: '-$3.40',
    monthlyReturns2026: [0, 0, 0, 0, 0, 0, 8, 19, 32, 64, 98, 365.58],
    topWinners: [{ symbol: 'US100Cash#', pct: 82, color: '#1570ef' }, { symbol: 'US500Cash#', pct: 18, color: '#c4b5fd' }],
    topLosers: [{ symbol: 'US100Cash#', pct: 80, color: '#1570ef' }, { symbol: 'US500Cash#', pct: 20, color: '#17b26a' }],
    closedTrades: DEFAULT_CLOSED_GOLD_TRADES,
  },
  {
    id: 'chicken-toktok',
    name: 'Chicken TokTok',
    handle: '@KingFX',
    avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_6.png',
    avatarVariant: 'phoenix',
    strategyType: 'Human',
    tradingFrequency: 'Medium',
    riskLevel: 'Low Risk',
    riskScore: 2,
    return1M: 301.92,
    returnAllTime: 388.4,
    ownFunds: 1050,
    minInvestment: 350,
    invested: 4120,
    fee: 20,
    investors: 24,
    drawdown: 8,
    winRate: 82.0,
    leverage: 500,
    activeDays: 156,
    assetClasses: ['Forex', 'Commodities'],
    primaryInstruments: ['GOLD#', 'EURUSD#'],
    managerBio: "The Strategy Manager hasn't provided a BIO",
    description: 'Consistent low-risk FX and Gold trend continuation.',
    equityCurve: [
      22, 22.3, 22.6, 23.0, 26.8, 31.4, 34.2, 36.8, 38.9, 40.2, 41.0, 41.6, 42.1, 42.6, 43.0, 43.3,
      43.6, 43.8, 44.0, 44.2,
    ],
    totalTrades: 368,
    tradesWon: 302,
    bestTrade: 49.5,
    tradesLost: 66,
    worstTrade: -18.0,
    sharpeRatio: 1.54,
    avgDuration: '39 minutes',
    maxDrawdownDate: '06.11.2026',
    avgProfitPerTrade: '$5.95',
    avgLossPerTrade: '-$3.80',
    monthlyReturns2026: [0, 0, 0, 0, 14, 22, 31, 45, 52, 74, 112, 301.92],
    topWinners: [{ symbol: 'GOLD#', pct: 76, color: '#1570ef' }, { symbol: 'EURUSD#', pct: 24, color: '#c4b5fd' }],
    topLosers: [{ symbol: 'GOLD#', pct: 72, color: '#1570ef' }, { symbol: 'EURUSD#', pct: 28, color: '#17b26a' }],
    closedTrades: DEFAULT_CLOSED_GOLD_TRADES,
  },
  {
    id: 'gold-miner-teo',
    name: 'Gold Miner Teo',
    handle: '@svDI9',
    avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_6.png',
    avatarVariant: 'chest',
    strategyType: 'Human',
    tradingFrequency: 'High',
    riskLevel: 'High Risk',
    riskScore: 9,
    return1M: 1377.42,
    returnAllTime: 1840.0,
    ownFunds: 110791,
    minInvestment: 200,
    invested: 720,
    fee: 30,
    investors: 3,
    drawdown: 70,
    winRate: 79.4,
    leverage: 1000,
    activeDays: 164,
    assetClasses: ['Commodities'],
    primaryInstruments: ['GOLD#'],
    managerBio: '$110,000+ personal equity committed in live XAUUSD trading.',
    description: 'High-own-funds Gold conviction swing & intraday Desk.',
    equityCurve: [
      20, 22, 19, 25, 31, 28, 36, 42, 39, 48, 55, 62, 58, 67, 73, 78, 82, 85, 88, 91,
    ],
    totalTrades: 912,
    tradesWon: 724,
    bestTrade: 420.0,
    tradesLost: 188,
    worstTrade: -260.0,
    sharpeRatio: 0.94,
    avgDuration: '26 minutes',
    maxDrawdownDate: '19.11.2026',
    avgProfitPerTrade: '$38.50',
    avgLossPerTrade: '-$29.10',
    monthlyReturns2026: [18, 24, 32, 45, 60, 48, 85, 110, 140, 220, 390, 1377.42],
    topWinners: [{ symbol: 'GOLD#', pct: 100, color: '#1570ef' }],
    topLosers: [{ symbol: 'GOLD#', pct: 100, color: '#1570ef' }],
    closedTrades: DEFAULT_CLOSED_GOLD_TRADES,
  },
  {
    id: 'edamame-gold',
    name: 'Edamame Gold',
    handle: '@W4LOPmJkCR',
    avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_3.png',
    avatarVariant: 'shield',
    strategyType: 'Human',
    tradingFrequency: 'Low',
    riskLevel: 'Low Risk',
    riskScore: 2,
    return1M: -4.64,
    returnAllTime: 64.2,
    ownFunds: 104567,
    minInvestment: 2000,
    invested: 0,
    fee: 30,
    investors: 0,
    drawdown: 8,
    winRate: 72.5,
    leverage: 200,
    activeDays: 310,
    assetClasses: ['Commodities'],
    primaryInstruments: ['GOLD#'],
    managerBio: "The Strategy Manager hasn't provided a BIO",
    description: 'High own-funds ($104k+) low-leverage institutional bullion portfolio.',
    equityCurve: [
      42, 41.8, 41.2, 40.6, 41.0, 40.2, 39.5, 38.8, 39.1, 38.0, 37.2, 36.8, 36.0, 35.4, 36.1, 35.8,
      35.2, 34.9, 34.6, 34.4,
    ],
    totalTrades: 280,
    tradesWon: 203,
    bestTrade: 185.0,
    tradesLost: 77,
    worstTrade: -140.0,
    sharpeRatio: 0.82,
    avgDuration: '4 hours 20 minutes',
    maxDrawdownDate: '16.12.2026',
    avgProfitPerTrade: '$42.00',
    avgLossPerTrade: '-$36.50',
    monthlyReturns2026: [6.2, 5.8, 7.1, 6.4, 5.9, 8.2, 7.4, 6.8, 5.2, 6.0, 4.1, -4.64],
    topWinners: [{ symbol: 'GOLD#', pct: 100, color: '#1570ef' }],
    topLosers: [{ symbol: 'GOLD#', pct: 100, color: '#1570ef' }],
    closedTrades: DEFAULT_CLOSED_GOLD_TRADES,
  },
];

export const INITIAL_COPIED_STRATEGIES: CopiedStrategy[] = [];

/* ==========================================================================
   XM Competitions Data — Exact 1:1 match to my.xm.com/competitions/*
   ========================================================================== */

export type CompetitionStatusFilter =
  | 'Participating'
  | 'In Progress'
  | 'Upcoming'
  | 'Ended';

export type CompetitionArtTheme = 'demo-weekly' | 'daily-arena';

export type CompetitionRuleIconKey =
  | 'dollar-circle'
  | 'clock-fast-forward'
  | 'layers'
  | 'alert-hexagon'
  | 'eye'
  | 'shield';

export interface CompetitionRuleCard {
  icon: CompetitionRuleIconKey;
  title: string;
  value?: string;
  description: string;
  fullWidth?: boolean;
}

export interface CompetitionPrizeRunnerUp {
  rankLabel: string;
  reward: string;
}

export interface CompetitionItem {
  id: string;
  title: string;
  description: string;
  status: 'in-progress' | 'upcoming' | 'ended';
  theme: CompetitionArtTheme;
  bannerUrl: string;
  videoUrl: string;
  gradientColor: string;
  entryBadge: string; // 'FREE ENTRY' | 'ENTRY FEE $5'
  entryFeeAmount: number;
  initialSecondsLeft: number;
  countdownPrefix: 'ENDS IN' | 'STARTS IN' | 'ENDED';
  dateRange: string;
  prizePool: string;
  prizePoolNumeric: number;
  participants: number;
  maxParticipants?: number; // 1335 on $5,000 Daily Arena; undefined on unlimited DEMO WEEKLY
  featuredSymbol: string;
  accountDetails: {
    accountType: string;
    initialEquity: string;
    leverage: string;
  };
  rules: CompetitionRuleCard[];
  prizes: {
    first: string;
    second: string;
    third: string;
    paidCountLabel: string; // 'Top 100 Paid' | 'Top 10 Paid'
    runnersUp: CompetitionPrizeRunnerUp[];
  };
}

export interface JoinedCompetition {
  competitionId: string;
  joinedAt: string;
  rank: number;
  returnPercent: number;
  trades: number;
  prizeEstimate: string;
}

export interface HallOfFamePodiumTrader {
  rank: 1 | 2 | 3;
  handle: string;
  joinedLabel: string;
  prizes: number;
  winsDisplay: string;
  earningsDisplay: string;
  podiums: number;
  avatarVariant: 'zhuan' | 'diamond' | 'bitcoin';
  avatarUrl?: string;
}

export interface HallOfFameRow {
  rank: number;
  trader: string;
  wins: number | null; // null renders '-' matching live XM
  prizes: number;
  earnings: number;
  podiums: number;
  joined: string;
  avatarVariant:
    | 'zhuan'
    | 'diamond'
    | 'bitcoin'
    | 'fox'
    | 'thai'
    | 'bull'
    | 'lion'
    | 'eagle'
    | 'astronaut'
    | 'wolf';
  avatarUrl?: string;
}

export const DEMO_WEEKLY_BANNER_URL =
  'https://apigw.tp-serv.com/pubapi/social-competitions/v1/public/images/competitions/banners/aLDUzUFrdAbay9NE2ZSJW0k6bGmOzvF31Xg6kTYk.png';
export const DAILY_ARENA_BANNER_URL =
  'https://apigw.tp-serv.com/pubapi/social-competitions/v1/public/images/competitions/banners/QK7qsUejN4iaduSecw7wDGVSGzqY7YBMTlYvAAn6.png';

export const DEMO_WEEKLY_VIDEO_URL =
  'https://cloud.xm-cdn.com/static/pwa/xm_competitions/Demo_NEW_AUG.mp4?v=d801c56aea054871938f6b1962a50ee6';
export const DAILY_ARENA_VIDEO_URL =
  'https://cloud.xm-cdn.com/static/pwa/xm_competitions/Clock_1_Blue-1.mp4?v=80c25975d65073909cb8ae23b17d4ea8';

const DEMO_WEEKLY_RULES: CompetitionRuleCard[] = [
  {
    icon: 'dollar-circle',
    title: 'Entry Fee',
    value: 'Free',
    description: 'Initial payment required to join the competition.',
  },
  {
    icon: 'clock-fast-forward',
    title: 'Re-entry Fee',
    value: '$5.00',
    description: 'Fee required for each additional entry into the competition.',
  },
  {
    icon: 'layers',
    title: 'Re-Entries',
    value: '5',
    description: 'Maximum number of re-entries allowed per user.',
  },
  {
    icon: 'alert-hexagon',
    title: 'Maximum Loss',
    value: '20% Hard Stop',
    description: 'Maximum drawdown allowed before disqualification.',
  },
  {
    icon: 'shield',
    title: 'Verified Profile',
    description: 'To join this competition, your profile must be verified.',
    fullWidth: true,
  },
];

const DAILY_ARENA_RULES: CompetitionRuleCard[] = [
  {
    icon: 'dollar-circle',
    title: 'Entry Fee',
    value: '$5.00',
    description: 'Initial payment required to join the competition.',
  },
  {
    icon: 'clock-fast-forward',
    title: 'Re-entry Fee',
    value: '$5.00',
    description: 'Fee required for each additional entry into the competition.',
  },
  {
    icon: 'layers',
    title: 'Re-Entries',
    value: '10',
    description: 'Maximum number of re-entries allowed per user.',
  },
  {
    icon: 'eye',
    title: 'Unlock Stats Fee',
    value: '$1.00',
    description: 'Fee required to unlock detailed statistics for opponents’ trading activity.',
  },
  {
    icon: 'shield',
    title: 'Verified Profile',
    description: 'To join this competition, your profile must be verified.',
    fullWidth: true,
  },
];

function buildDemoWeeklyRunnersUp(): CompetitionPrizeRunnerUp[] {
  const list: CompetitionPrizeRunnerUp[] = [
    { rankLabel: '#4', reward: '$1,000' },
    { rankLabel: '#5', reward: '$750' },
  ];
  for (let r = 6; r <= 10; r++) list.push({ rankLabel: `#${r}`, reward: '$450' });
  for (let r = 11; r <= 20; r++) list.push({ rankLabel: `#${r}`, reward: '$375' });
  for (let r = 21; r <= 40; r++) list.push({ rankLabel: `#${r}`, reward: '$250' });
  for (let r = 41; r <= 70; r++) list.push({ rankLabel: `#${r}`, reward: '$150' });
  for (let r = 71; r <= 100; r++) list.push({ rankLabel: `#${r}`, reward: '$100' });
  return list;
}

const DEMO_WEEKLY_PRIZES: CompetitionItem['prizes'] = {
  first: '$2,000',
  second: '$1,500',
  third: '$1,250',
  paidCountLabel: 'Top 100 Paid',
  runnersUp: buildDemoWeeklyRunnersUp(),
};

const DAILY_ARENA_PRIZES: CompetitionItem['prizes'] = {
  first: '30%',
  second: '20%',
  third: '15%',
  paidCountLabel: 'Top 10 Paid',
  runnersUp: [
    { rankLabel: '#4', reward: '5%' },
    { rankLabel: '#5', reward: '5%' },
    { rankLabel: '#6', reward: '5%' },
    { rankLabel: '#7', reward: '5%' },
    { rankLabel: '#8', reward: '5%' },
    { rankLabel: '#9', reward: '5%' },
    { rankLabel: '#10', reward: '5%' },
  ],
};

const DEFAULT_ACCOUNT_DETAILS = {
  accountType: 'Bonus',
  initialEquity: '$1,000',
  leverage: '100:1',
};

const DEMO_WEEKLY_DESCRIPTION =
  'Compete every week by trading virtual funds for a chance to win real cash prizes. Join for free and compete 100% risk-free. Top performing winners will be awarded cash prizes, paid directly into their Wallets.';

const DAILY_ARENA_DESCRIPTION =
  'Compete every weekday, Monday – Friday, with virtual funds for a guaranteed $1,000 minimum prize pool, growing to $5,000 based on participation. Prize pool resets every day. Top 10 win. Limited spots. $5 entry.';

/* Live XM In Progress Tab — 2 active competition cards (step_95_shot_1.png) */
export const IN_PROGRESS_COMPETITIONS: CompetitionItem[] = [
  {
    id: 'a34a33f7-b4f1-4731-aa24-c3e6acdb481c',
    title: 'DEMO WEEKLY',
    description: DEMO_WEEKLY_DESCRIPTION,
    status: 'in-progress',
    theme: 'demo-weekly',
    bannerUrl: DEMO_WEEKLY_BANNER_URL,
    videoUrl: DEMO_WEEKLY_VIDEO_URL,
    gradientColor: '#260864',
    entryBadge: 'FREE ENTRY',
    entryFeeAmount: 0,
    initialSecondsLeft: 19 * 3600 + 22 * 60 + 53,
    countdownPrefix: 'ENDS IN',
    dateRange: '23 Dec 17:30 - 30 Dec 17:30',
    prizePool: '$25,000',
    prizePoolNumeric: 25000,
    participants: 7400,
    featuredSymbol: 'GOLD.i#',
    accountDetails: DEFAULT_ACCOUNT_DETAILS,
    rules: DEMO_WEEKLY_RULES,
    prizes: DEMO_WEEKLY_PRIZES,
  },
  {
    id: 'a34a3990-7712-4c11-9b82-c912d84a9102',
    title: '$5,000 Daily Arena',
    description: DAILY_ARENA_DESCRIPTION,
    status: 'in-progress',
    theme: 'daily-arena',
    bannerUrl: DAILY_ARENA_BANNER_URL,
    videoUrl: DAILY_ARENA_VIDEO_URL,
    gradientColor: '#000000',
    entryBadge: 'ENTRY FEE $5',
    entryFeeAmount: 5,
    initialSecondsLeft: 22 * 3600 + 22 * 60 + 53,
    countdownPrefix: 'ENDS IN',
    dateRange: '29 Dec 20:30 - 30 Dec 20:30',
    prizePool: '$1,000',
    prizePoolNumeric: 1000,
    participants: 197,
    maxParticipants: 1335,
    featuredSymbol: 'BTCUSD#',
    accountDetails: DEFAULT_ACCOUNT_DETAILS,
    rules: DAILY_ARENA_RULES,
    prizes: DAILY_ARENA_PRIZES,
  },
];

/* Live XM Upcoming Tab — 2 upcoming competition cards (step_95_shot_2.png) */
export const UPCOMING_COMPETITIONS: CompetitionItem[] = [
  {
    id: 'a34a3f92-6210-4b88-9a51-f7c218d0441e',
    title: 'DEMO WEEKLY',
    description: DEMO_WEEKLY_DESCRIPTION,
    status: 'upcoming',
    theme: 'demo-weekly',
    bannerUrl: DEMO_WEEKLY_BANNER_URL,
    videoUrl: DEMO_WEEKLY_VIDEO_URL,
    gradientColor: '#260864',
    entryBadge: 'FREE ENTRY',
    entryFeeAmount: 0,
    initialSecondsLeft: 19 * 3600 + 22 * 60 + 52,
    countdownPrefix: 'STARTS IN',
    dateRange: '30 Dec 17:30 - 06 Jan 17:30',
    prizePool: '$25,000',
    prizePoolNumeric: 25000,
    participants: 517,
    featuredSymbol: 'GOLD.i#',
    accountDetails: DEFAULT_ACCOUNT_DETAILS,
    rules: DEMO_WEEKLY_RULES,
    prizes: DEMO_WEEKLY_PRIZES,
  },
  {
    id: 'a34a3b16-8491-475e-86c9-dd7e898ad372',
    title: '$5,000 Daily Arena',
    description: DAILY_ARENA_DESCRIPTION,
    status: 'upcoming',
    theme: 'daily-arena',
    bannerUrl: DAILY_ARENA_BANNER_URL,
    videoUrl: DAILY_ARENA_VIDEO_URL,
    gradientColor: '#000000',
    entryBadge: 'ENTRY FEE $5',
    entryFeeAmount: 5,
    initialSecondsLeft: 22 * 3600 + 22 * 60 + 52,
    countdownPrefix: 'STARTS IN',
    dateRange: '30 Dec 20:30 - 31 Dec 20:30',
    prizePool: '$1,000',
    prizePoolNumeric: 1000,
    participants: 3,
    maxParticipants: 1335,
    featuredSymbol: 'BTCUSD#',
    accountDetails: DEFAULT_ACCOUNT_DETAILS,
    rules: DAILY_ARENA_RULES,
    prizes: DAILY_ARENA_PRIZES,
  },
];

/* Live XM Ended Tab — Real historical cards extracted from step_95_shot_3.png & step_23.json */
const ENDED_CARD_SPECS: ReadonlyArray<{
  id: string;
  theme: CompetitionArtTheme;
  prizePool: string;
  prizePoolNumeric: number;
  participants: number;
  maxParticipants?: number;
  gradientColor: string;
}> = [
  { id: 'ended-00', theme: 'daily-arena', prizePool: '$1,534', prizePoolNumeric: 1534, participants: 317, maxParticipants: 1335, gradientColor: '#000000' },
  { id: 'ended-01', theme: 'daily-arena', prizePool: '$1,646', prizePoolNumeric: 1646, participants: 237, maxParticipants: 1335, gradientColor: '#000000' },
  { id: 'ended-02', theme: 'daily-arena', prizePool: '$1,646', prizePoolNumeric: 1646, participants: 300, maxParticipants: 1335, gradientColor: '#000000' },
  { id: 'ended-03', theme: 'daily-arena', prizePool: '$1,905', prizePoolNumeric: 1905, participants: 320, maxParticipants: 1335, gradientColor: '#000000' },
  { id: 'ended-04', theme: 'demo-weekly', prizePool: '$25,000', prizePoolNumeric: 25000, participants: 9143, gradientColor: '#260864' },
  { id: 'ended-05', theme: 'daily-arena', prizePool: '$1,826', prizePoolNumeric: 1826, participants: 333, maxParticipants: 1335, gradientColor: '#000000' },
  { id: 'ended-06', theme: 'daily-arena', prizePool: '$1,785', prizePoolNumeric: 1785, participants: 318, maxParticipants: 1335, gradientColor: '#000000' },
  { id: 'ended-07', theme: 'daily-arena', prizePool: '$1,826', prizePoolNumeric: 1826, participants: 331, maxParticipants: 1335, gradientColor: '#000000' },
  { id: 'ended-08', theme: 'daily-arena', prizePool: '$1,800', prizePoolNumeric: 1800, participants: 329, maxParticipants: 1335, gradientColor: '#000000' },
  { id: 'ended-09', theme: 'demo-weekly', prizePool: '$25,000', prizePoolNumeric: 25000, participants: 10022, gradientColor: '#260864' },
  { id: 'ended-10', theme: 'daily-arena', prizePool: '$1,841', prizePoolNumeric: 1841, participants: 369, maxParticipants: 1335, gradientColor: '#102A56' },
  { id: 'ended-11', theme: 'daily-arena', prizePool: '$1,830', prizePoolNumeric: 1830, participants: 304, maxParticipants: 1335, gradientColor: '#000000' },
  { id: 'ended-12', theme: 'daily-arena', prizePool: '$1,976', prizePoolNumeric: 1976, participants: 372, maxParticipants: 1335, gradientColor: '#000000' },
  { id: 'ended-13', theme: 'daily-arena', prizePool: '$1,946', prizePoolNumeric: 1946, participants: 350, maxParticipants: 1335, gradientColor: '#000000' },
  { id: 'ended-14', theme: 'demo-weekly', prizePool: '$25,000', prizePoolNumeric: 25000, participants: 10774, gradientColor: '#260864' },
  { id: 'ended-15', theme: 'daily-arena', prizePool: '$1,901', prizePoolNumeric: 1901, participants: 348, maxParticipants: 1335, gradientColor: '#000000' },
  { id: 'ended-16', theme: 'daily-arena', prizePool: '$2,014', prizePoolNumeric: 2014, participants: 351, maxParticipants: 1335, gradientColor: '#000000' },
  { id: 'ended-17', theme: 'daily-arena', prizePool: '$1,804', prizePoolNumeric: 1804, participants: 370, maxParticipants: 1335, gradientColor: '#000000' },
  { id: 'ended-18', theme: 'demo-weekly', prizePool: '$25,000', prizePoolNumeric: 25000, participants: 10845, gradientColor: '#260864' },
];

export const ENDED_COMPETITIONS: CompetitionItem[] = ENDED_CARD_SPECS.map((spec) => {
  const isDemo = spec.theme === 'demo-weekly';
  return {
    id: spec.id,
    title: isDemo ? 'DEMO WEEKLY' : '$5,000 Daily Arena',
    description: isDemo ? DEMO_WEEKLY_DESCRIPTION : DAILY_ARENA_DESCRIPTION,
    status: 'ended',
    theme: spec.theme,
    bannerUrl: isDemo ? DEMO_WEEKLY_BANNER_URL : DAILY_ARENA_BANNER_URL,
    videoUrl: isDemo ? DEMO_WEEKLY_VIDEO_URL : DAILY_ARENA_VIDEO_URL,
    gradientColor: spec.gradientColor,
    entryBadge: isDemo ? 'FREE ENTRY' : 'ENTRY FEE $5',
    entryFeeAmount: isDemo ? 0 : 5,
    initialSecondsLeft: 0,
    countdownPrefix: 'ENDED',
    dateRange: 'Ended',
    prizePool: spec.prizePool,
    prizePoolNumeric: spec.prizePoolNumeric,
    participants: spec.participants,
    maxParticipants: spec.maxParticipants,
    featuredSymbol: isDemo ? 'GOLD.i#' : 'BTCUSD#',
    accountDetails: DEFAULT_ACCOUNT_DETAILS,
    rules: isDemo ? DEMO_WEEKLY_RULES : DAILY_ARENA_RULES,
    prizes: isDemo ? DEMO_WEEKLY_PRIZES : DAILY_ARENA_PRIZES,
  };
});

export const INITIAL_JOINED_COMPETITIONS: JoinedCompetition[] = [];

/* Live XM Hall of Fame Podium (#2 left, #1 center, #3 right — step_26.png & step_30.json) */
export const HALL_OF_FAME_PODIUM: HallOfFamePodiumTrader[] = [
  {
    rank: 2,
    handle: '@600706523',
    joinedLabel: '26 Mar 2025',
    prizes: 33,
    winsDisplay: '2/46',
    earningsDisplay: '48.8K',
    podiums: 10,
    avatarVariant: 'diamond',
  },
  {
    rank: 1,
    handle: '@zhuan',
    joinedLabel: '26 Mar 2025',
    prizes: 27,
    winsDisplay: '9/46',
    earningsDisplay: '51.9K',
    podiums: 12,
    avatarVariant: 'zhuan',
  },
  {
    rank: 3,
    handle: '@BN3fd',
    joinedLabel: '26 Mar 2025',
    prizes: 26,
    winsDisplay: '6/44',
    earningsDisplay: '45.7K',
    podiums: 11,
    avatarVariant: 'bitcoin',
    avatarUrl: 'https://cloud.xm-cdn.com/avatars/601156415/6040e942628dccbff0e84f633a278941.png',
  },
];

/* Live XM Hall of Fame Table Rows (step_52.json & step_30.png) */
export const HALL_OF_FAME_ROWS: HallOfFameRow[] = [
  { rank: 1, trader: 'zhuan', wins: 9, prizes: 27, earnings: 51900, podiums: 12, joined: '26/03/25', avatarVariant: 'zhuan' },
  { rank: 2, trader: '600706523', wins: 2, prizes: 33, earnings: 48822, podiums: 10, joined: '26/03/25', avatarVariant: 'diamond' },
  { rank: 3, trader: 'BN3fd', wins: 6, prizes: 26, earnings: 45663, podiums: 11, joined: '26/03/25', avatarVariant: 'bitcoin', avatarUrl: 'https://cloud.xm-cdn.com/avatars/601156415/6040e942628dccbff0e84f633a278941.png' },
  { rank: 4, trader: '1rQDr', wins: 3, prizes: 14, earnings: 34245, podiums: 7, joined: '26/03/25', avatarVariant: 'fox' },
  { rank: 5, trader: 'Amonette', wins: 1, prizes: 22, earnings: 30850, podiums: 7, joined: '26/03/25', avatarVariant: 'thai', avatarUrl: 'https://cloud.xm-cdn.com/avatars/600379257/c38173978c943ae1272a9f913359342a.png' },
  { rank: 6, trader: 'tong', wins: 2, prizes: 2, earnings: 25000, podiums: 2, joined: '26/03/25', avatarVariant: 'bull', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_1.png' },
  { rank: 7, trader: '0B95L', wins: 2, prizes: 9, earnings: 24419, podiums: 2, joined: '26/03/25', avatarVariant: 'lion', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_2.png' },
  { rank: 8, trader: 'GrandFreedom', wins: 4, prizes: 9, earnings: 23700, podiums: 6, joined: '26/03/25', avatarVariant: 'eagle', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_3.png' },
  { rank: 9, trader: 'ABCD_1', wins: 2, prizes: 10, earnings: 22550, podiums: 5, joined: '26/03/25', avatarVariant: 'astronaut', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_4.png' },
  { rank: 10, trader: '0301', wins: 1, prizes: 2, earnings: 21000, podiums: 1, joined: '26/03/25', avatarVariant: 'wolf', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_5.png' },
  { rank: 11, trader: 'ZaaMq', wins: 1, prizes: 3, earnings: 20600, podiums: 2, joined: '26/03/25', avatarVariant: 'fox', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_6.png' },
  { rank: 12, trader: 'Cdongliang', wins: 1, prizes: 25, earnings: 20322, podiums: 6, joined: '26/03/25', avatarVariant: 'bull', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_7.png' },
  { rank: 13, trader: 'EAaWR', wins: 1, prizes: 11, earnings: 19750, podiums: 3, joined: '26/03/25', avatarVariant: 'lion', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_8.png' },
  { rank: 14, trader: 'XY8Mf', wins: 1, prizes: 4, earnings: 19000, podiums: 1, joined: '26/03/25', avatarVariant: 'eagle', avatarUrl: 'https://cloud.xm-cdn.com/avatars/601731570/66cb7762ae6dca332ceb0efde4d31668.png' },
  { rank: 15, trader: 'samo_1', wins: 3, prizes: 4, earnings: 17600, podiums: 3, joined: '26/03/25', avatarVariant: 'astronaut', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_9.png' },
  { rank: 16, trader: '604018647', wins: 1, prizes: 14, earnings: 17388, podiums: 3, joined: '26/03/25', avatarVariant: 'wolf', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_10.png' },
  { rank: 17, trader: '9htXy', wins: 1, prizes: 6, earnings: 17300, podiums: 4, joined: '26/03/25', avatarVariant: 'fox', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_1.png' },
  { rank: 18, trader: 'zhang', wins: 2, prizes: 6, earnings: 17000, podiums: 2, joined: '26/03/25', avatarVariant: 'bull', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_2.png' },
  { rank: 19, trader: 'ab1077', wins: null, prizes: 7, earnings: 15200, podiums: 4, joined: '26/03/25', avatarVariant: 'lion', avatarUrl: 'https://cloud.xm-cdn.com/avatars/600741308/4b5ed6acdcf06db4a19b788b07a734b4.png' },
  { rank: 20, trader: 'iOWWh', wins: 1, prizes: 1, earnings: 15000, podiums: 1, joined: '26/03/25', avatarVariant: 'eagle', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_3.png' },
  { rank: 21, trader: 'XFlaR', wins: 3, prizes: 9, earnings: 14600, podiums: 6, joined: '26/03/25', avatarVariant: 'astronaut', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_4.png' },
  { rank: 22, trader: 'abulajiang', wins: null, prizes: 5, earnings: 14500, podiums: 3, joined: '26/03/25', avatarVariant: 'wolf', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_5.png' },
  { rank: 23, trader: 'Umow4', wins: 1, prizes: 13, earnings: 14450, podiums: 1, joined: '26/03/25', avatarVariant: 'fox', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_6.png' },
  { rank: 24, trader: '0T0W0', wins: 2, prizes: 5, earnings: 13700, podiums: 4, joined: '26/03/25', avatarVariant: 'bull', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_7.png' },
  { rank: 25, trader: 'EWM6W', wins: null, prizes: 12, earnings: 13500, podiums: 1, joined: '26/03/25', avatarVariant: 'lion', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_8.png' },
  { rank: 26, trader: '2E8Zm', wins: null, prizes: 6, earnings: 13350, podiums: 3, joined: '26/03/25', avatarVariant: 'eagle', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_9.png' },
  { rank: 27, trader: '600482644', wins: null, prizes: 2, earnings: 13000, podiums: 2, joined: '26/03/25', avatarVariant: 'astronaut', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_10.png' },
  { rank: 28, trader: 'VUnjR', wins: 1, prizes: 8, earnings: 12550, podiums: 2, joined: '26/03/25', avatarVariant: 'wolf', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_1.png' },
  { rank: 29, trader: 'T5S3c', wins: 1, prizes: 12, earnings: 12439, podiums: 2, joined: '26/03/25', avatarVariant: 'fox', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_2.png' },
  { rank: 30, trader: 'SxWYD', wins: 1, prizes: 15, earnings: 12430, podiums: 3, joined: '26/03/25', avatarVariant: 'bull', avatarUrl: 'https://cloud.xm-cdn.com/avatars/default/default_avatar_3.png' },
];

/* Live XM Competitions History Table Rows (step_97_shot_3.png & step_97.json) */
export interface CompetitionHistoryRow {
  id: string;
  competition: string;
  startDate: string;
  endDate: string;
  accountType: string;
  rank: number;
  prize: string;
}

export const COMPETITION_HISTORY_ROWS: CompetitionHistoryRow[] = [
  {
    id: 'hist-1',
    competition: 'DEMO WEEKLY',
    startDate: '05/08/26, 16:30',
    endDate: '12/08/26, 16:30',
    accountType: 'Standard',
    rank: 4907,
    prize: '$0',
  },
  {
    id: 'hist-2',
    competition: 'Tradearn Pro League',
    startDate: '29/09/25, 14:30',
    endDate: '04/10/25, 05:29',
    accountType: 'Standard',
    rank: 0,
    prize: '$0',
  },
];
