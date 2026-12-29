import React, { useEffect, useMemo, useState } from 'react';
import {
  HistogramSeries,
  LineSeries,
  LineStyle,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts';

/* ==========================================================================
   Parameterized Multi-Pane & Volume Technical Indicator Engine
   Powered by lightweight-charts@^5.4.0 native multi-pane API (chart.addPane)
   ========================================================================== */

export interface StudyBar {
  time: UTCTimestamp;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export type StudyPriceSource =
  | 'close'
  | 'open'
  | 'high'
  | 'low'
  | 'hl2'
  | 'hlc3'
  | 'ohlc4';

export type BuiltInStudyId =
  | 'vol'
  | 'ema'
  | 'sma'
  | 'wma'
  | 'vwap'
  | 'bb'
  | 'dc'
  | 'kc'
  | 'env'
  | 'ichimoku'
  | 'psar'
  | 'supertrend'
  | 'pivots'
  | 'rsi'
  | 'macd'
  | 'stoch'
  | 'atr'
  | 'adx'
  | 'cci'
  | 'mom'
  | 'willr'
  | 'obv'
  | 'mfi'
  | 'ao'
  | 'roc';

export type StudyCategory =
  | 'Volume'
  | 'Trend'
  | 'Volatility'
  | 'Oscillators'
  | 'Momentum';

export interface StudyInputSpec {
  key: string;
  label: string;
  type: 'number' | 'source' | 'boolean';
  defaultValue: number | string | boolean;
  min?: number;
  max?: number;
  step?: number;
}

export interface StudyPlotSpec {
  key: string;
  label: string;
  defaultColor: string;
  defaultWidth?: 1 | 2 | 3 | 4;
  defaultDash?: 'solid' | 'dashed' | 'dotted';
}

export interface BuiltInStudyCatalogItem {
  id: BuiltInStudyId;
  name: string;
  shortTitle: string;
  category: StudyCategory;
  pane: 'main' | 'sub';
  formula: string;
  inputs: StudyInputSpec[];
  plots: StudyPlotSpec[];
}

export interface ActiveStudyPlotStyle {
  color: string;
  lineWidth: 1 | 2 | 3 | 4;
  dash: 'solid' | 'dashed' | 'dotted';
  visible?: boolean;
}

export interface ActiveStudyInstance {
  instanceId: string;
  studyId: BuiltInStudyId;
  visible: boolean;
  inputs: Record<string, number | string | boolean>;
  styles: Record<string, ActiveStudyPlotStyle>;
}

export interface SavedStudyTemplate {
  id: string;
  name: string;
  studies: Omit<ActiveStudyInstance, 'instanceId'>[];
}

export interface StudyReadoutPoint {
  label: string;
  value: string;
  color: string;
}

export const FAV_STUDIES_STORAGE_KEY = 'xm_tv_fav_studies_v1';
export const USER_STUDY_TEMPLATES_KEY = 'xm_tv_study_templates_v1';

/* ==========================================================================
   Catalog of 25+ Parameterized Built-In Studies (Main Pane + v5 Sub-Panes)
   ========================================================================== */

export const BUILTIN_STUDIES: BuiltInStudyCatalogItem[] = [
  {
    id: 'vol',
    name: 'Volume',
    shortTitle: 'Vol',
    category: 'Volume',
    pane: 'main',
    formula: 'Bar volume histogram anchored to bottom 22% of main chart + optional SMA(Volume, length).',
    inputs: [
      { key: 'showMa', label: 'Show Volume MA', type: 'boolean', defaultValue: true },
      { key: 'maLength', label: 'MA Length', type: 'number', defaultValue: 20, min: 2, max: 200, step: 1 },
    ],
    plots: [
      { key: 'up', label: 'Growing Volume', defaultColor: '#089981', defaultWidth: 2 },
      { key: 'down', label: 'Falling Volume', defaultColor: '#f23645', defaultWidth: 2 },
      { key: 'ma', label: 'Volume MA', defaultColor: '#38bdf8', defaultWidth: 1 },
    ],
  },
  {
    id: 'ema',
    name: 'Moving Average Exponential',
    shortTitle: 'EMA',
    category: 'Trend',
    pane: 'main',
    formula: 'EMA_t = Price_t * k + EMA_{t-1} * (1 - k), where k = 2 / (length + 1).',
    inputs: [
      { key: 'length', label: 'Length', type: 'number', defaultValue: 9, min: 1, max: 500, step: 1 },
      { key: 'source', label: 'Source', type: 'source', defaultValue: 'close' },
    ],
    plots: [{ key: 'ema', label: 'EMA', defaultColor: '#2962ff', defaultWidth: 2 }],
  },
  {
    id: 'sma',
    name: 'Moving Average Simple',
    shortTitle: 'SMA',
    category: 'Trend',
    pane: 'main',
    formula: 'Arithmetic mean of source price over the last N bars.',
    inputs: [
      { key: 'length', label: 'Length', type: 'number', defaultValue: 20, min: 1, max: 500, step: 1 },
      { key: 'source', label: 'Source', type: 'source', defaultValue: 'close' },
    ],
    plots: [{ key: 'sma', label: 'SMA', defaultColor: '#f59e0b', defaultWidth: 2 }],
  },
  {
    id: 'wma',
    name: 'Moving Average Weighted',
    shortTitle: 'WMA',
    category: 'Trend',
    pane: 'main',
    formula: 'Linearly weighted moving average giving highest weight N to most recent bar.',
    inputs: [
      { key: 'length', label: 'Length', type: 'number', defaultValue: 20, min: 1, max: 500, step: 1 },
      { key: 'source', label: 'Source', type: 'source', defaultValue: 'close' },
    ],
    plots: [{ key: 'wma', label: 'WMA', defaultColor: '#a855f7', defaultWidth: 2 }],
  },
  {
    id: 'vwap',
    name: 'Volume Weighted Average Price',
    shortTitle: 'VWAP',
    category: 'Volume',
    pane: 'main',
    formula: 'Cumulative sum((High + Low + Close)/3 * Volume) / sum(Volume), reset per UTC day.',
    inputs: [
      { key: 'showBands', label: 'Show ±1σ Bands', type: 'boolean', defaultValue: false },
      { key: 'bandMult', label: 'Band Multiplier', type: 'number', defaultValue: 1, min: 0.5, max: 4, step: 0.5 },
    ],
    plots: [
      { key: 'vwap', label: 'VWAP', defaultColor: '#fbbf24', defaultWidth: 2 },
      { key: 'upper', label: 'Upper Band', defaultColor: '#38bdf8', defaultWidth: 1, defaultDash: 'dashed' },
      { key: 'lower', label: 'Lower Band', defaultColor: '#38bdf8', defaultWidth: 1, defaultDash: 'dashed' },
    ],
  },
  {
    id: 'bb',
    name: 'Bollinger Bands',
    shortTitle: 'BB',
    category: 'Volatility',
    pane: 'main',
    formula: 'Basis = SMA(source, length); Upper/Lower = Basis ± mult * StdDev(source, length).',
    inputs: [
      { key: 'length', label: 'Length', type: 'number', defaultValue: 20, min: 2, max: 300, step: 1 },
      { key: 'mult', label: 'StdDev', type: 'number', defaultValue: 2, min: 0.5, max: 5, step: 0.25 },
      { key: 'source', label: 'Source', type: 'source', defaultValue: 'close' },
    ],
    plots: [
      { key: 'basis', label: 'Basis', defaultColor: '#f59e0b', defaultWidth: 1, defaultDash: 'dashed' },
      { key: 'upper', label: 'Upper', defaultColor: '#60a5fa', defaultWidth: 1 },
      { key: 'lower', label: 'Lower', defaultColor: '#60a5fa', defaultWidth: 1 },
    ],
  },
  {
    id: 'dc',
    name: 'Donchian Channels',
    shortTitle: 'DC',
    category: 'Volatility',
    pane: 'main',
    formula: 'Upper = Highest(High, length); Lower = Lowest(Low, length); Basis = (Upper + Lower)/2.',
    inputs: [
      { key: 'length', label: 'Length', type: 'number', defaultValue: 20, min: 2, max: 300, step: 1 },
    ],
    plots: [
      { key: 'upper', label: 'Upper', defaultColor: '#2dd4bf', defaultWidth: 1 },
      { key: 'basis', label: 'Basis', defaultColor: '#fb923c', defaultWidth: 1, defaultDash: 'dotted' },
      { key: 'lower', label: 'Lower', defaultColor: '#2dd4bf', defaultWidth: 1 },
    ],
  },
  {
    id: 'kc',
    name: 'Keltner Channels',
    shortTitle: 'KC',
    category: 'Volatility',
    pane: 'main',
    formula: 'Basis = EMA(close, length); Upper/Lower = Basis ± mult * ATR(length).',
    inputs: [
      { key: 'length', label: 'Length', type: 'number', defaultValue: 20, min: 2, max: 200, step: 1 },
      { key: 'mult', label: 'ATR Multiplier', type: 'number', defaultValue: 1.5, min: 0.5, max: 5, step: 0.25 },
    ],
    plots: [
      { key: 'upper', label: 'Upper', defaultColor: '#38bdf8', defaultWidth: 1 },
      { key: 'basis', label: 'Basis', defaultColor: '#2962ff', defaultWidth: 1 },
      { key: 'lower', label: 'Lower', defaultColor: '#38bdf8', defaultWidth: 1 },
    ],
  },
  {
    id: 'env',
    name: 'Moving Average Envelopes',
    shortTitle: 'ENV',
    category: 'Trend',
    pane: 'main',
    formula: 'Upper/Lower = SMA(close, length) * (1 ± percent / 100).',
    inputs: [
      { key: 'length', label: 'Length', type: 'number', defaultValue: 20, min: 2, max: 200, step: 1 },
      { key: 'percent', label: 'Percent (%)', type: 'number', defaultValue: 0.5, min: 0.05, max: 20, step: 0.05 },
    ],
    plots: [
      { key: 'upper', label: 'Upper', defaultColor: '#818cf8', defaultWidth: 1 },
      { key: 'basis', label: 'Basis', defaultColor: '#cbd5e1', defaultWidth: 1, defaultDash: 'dotted' },
      { key: 'lower', label: 'Lower', defaultColor: '#818cf8', defaultWidth: 1 },
    ],
  },
  {
    id: 'ichimoku',
    name: 'Ichimoku Cloud',
    shortTitle: 'Ichimoku',
    category: 'Trend',
    pane: 'main',
    formula: 'Tenkan (9), Kijun (26), Senkou Span A, Senkou Span B (52).',
    inputs: [
      { key: 'convLen', label: 'Conversion Line Length', type: 'number', defaultValue: 9, min: 2, max: 120, step: 1 },
      { key: 'baseLen', label: 'Base Line Length', type: 'number', defaultValue: 26, min: 2, max: 200, step: 1 },
      { key: 'spanBLen', label: 'Leading Span B Length', type: 'number', defaultValue: 52, min: 5, max: 300, step: 1 },
    ],
    plots: [
      { key: 'tenkan', label: 'Conversion', defaultColor: '#2962ff', defaultWidth: 1 },
      { key: 'kijun', label: 'Base', defaultColor: '#f23645', defaultWidth: 1 },
      { key: 'spanA', label: 'Span A', defaultColor: '#089981', defaultWidth: 1 },
      { key: 'spanB', label: 'Span B', defaultColor: '#ef5350', defaultWidth: 1 },
    ],
  },
  {
    id: 'psar',
    name: 'Parabolic SAR',
    shortTitle: 'SAR',
    category: 'Trend',
    pane: 'main',
    formula: 'SAR_{t+1} = SAR_t + AF * (EP - SAR_t) with step & maximum acceleration factor.',
    inputs: [
      { key: 'start', label: 'Start AF', type: 'number', defaultValue: 0.02, min: 0.005, max: 0.2, step: 0.005 },
      { key: 'maximum', label: 'Max AF', type: 'number', defaultValue: 0.2, min: 0.05, max: 0.5, step: 0.01 },
    ],
    plots: [{ key: 'sar', label: 'SAR', defaultColor: '#38bdf8', defaultWidth: 2, defaultDash: 'dotted' }],
  },
  {
    id: 'supertrend',
    name: 'SuperTrend',
    shortTitle: 'SuperTrend',
    category: 'Trend',
    pane: 'main',
    formula: 'HL2 ± factor * ATR(atrLength) dynamic trailing support/resistance flip.',
    inputs: [
      { key: 'atrLength', label: 'ATR Length', type: 'number', defaultValue: 10, min: 2, max: 100, step: 1 },
      { key: 'factor', label: 'Factor', type: 'number', defaultValue: 3, min: 0.5, max: 10, step: 0.25 },
    ],
    plots: [
      { key: 'up', label: 'Up Trend', defaultColor: '#089981', defaultWidth: 2 },
      { key: 'down', label: 'Down Trend', defaultColor: '#f23645', defaultWidth: 2 },
    ],
  },
  {
    id: 'pivots',
    name: 'Pivot Points Standard',
    shortTitle: 'Pivots',
    category: 'Trend',
    pane: 'main',
    formula: 'Classic Floor Pivots: P = (H + L + C)/3, R1 = 2P - L, S1 = 2P - H.',
    inputs: [
      { key: 'lookback', label: 'Session Bars', type: 'number', defaultValue: 48, min: 10, max: 300, step: 1 },
    ],
    plots: [
      { key: 'p', label: 'Pivot (P)', defaultColor: '#fbbf24', defaultWidth: 1 },
      { key: 'r1', label: 'R1', defaultColor: '#f23645', defaultWidth: 1, defaultDash: 'dashed' },
      { key: 's1', label: 'S1', defaultColor: '#089981', defaultWidth: 1, defaultDash: 'dashed' },
    ],
  },

  /* --- LOWER SUB-PANE OSCILLATORS --- */
  {
    id: 'rsi',
    name: 'Relative Strength Index',
    shortTitle: 'RSI',
    category: 'Oscillators',
    pane: 'sub',
    formula: '100 - 100 / (1 + WilderAvgGain / WilderAvgLoss) + optional RSI-based SMA.',
    inputs: [
      { key: 'length', label: 'RSI Length', type: 'number', defaultValue: 14, min: 2, max: 120, step: 1 },
      { key: 'maLength', label: 'Signal SMA', type: 'number', defaultValue: 14, min: 2, max: 120, step: 1 },
      { key: 'showMa', label: 'Show Signal SMA', type: 'boolean', defaultValue: true },
    ],
    plots: [
      { key: 'rsi', label: 'RSI', defaultColor: '#a855f7', defaultWidth: 2 },
      { key: 'ma', label: 'RSI-based MA', defaultColor: '#facc15', defaultWidth: 1 },
    ],
  },
  {
    id: 'macd',
    name: 'Moving Average Convergence Divergence',
    shortTitle: 'MACD',
    category: 'Oscillators',
    pane: 'sub',
    formula: 'MACD = EMA(fast) - EMA(slow); Signal = EMA(MACD, signal); Hist = MACD - Signal.',
    inputs: [
      { key: 'fastLength', label: 'Fast Length', type: 'number', defaultValue: 12, min: 2, max: 120, step: 1 },
      { key: 'slowLength', label: 'Slow Length', type: 'number', defaultValue: 26, min: 3, max: 200, step: 1 },
      { key: 'signalLength', label: 'Signal Smoothing', type: 'number', defaultValue: 9, min: 2, max: 100, step: 1 },
    ],
    plots: [
      { key: 'hist', label: 'Histogram', defaultColor: '#26a69a', defaultWidth: 2 },
      { key: 'macd', label: 'MACD', defaultColor: '#2962ff', defaultWidth: 2 },
      { key: 'signal', label: 'Signal', defaultColor: '#ff6d00', defaultWidth: 2 },
    ],
  },
  {
    id: 'stoch',
    name: 'Stochastic',
    shortTitle: 'Stoch',
    category: 'Oscillators',
    pane: 'sub',
    formula: '%K = SMA(100 * (Close - LowestLow) / (HighestHigh - LowestLow), smoothK); %D = SMA(%K, periodD).',
    inputs: [
      { key: 'periodK', label: '%K Length', type: 'number', defaultValue: 14, min: 2, max: 120, step: 1 },
      { key: 'smoothK', label: '%K Smoothing', type: 'number', defaultValue: 1, min: 1, max: 30, step: 1 },
      { key: 'periodD', label: '%D Smoothing', type: 'number', defaultValue: 3, min: 1, max: 30, step: 1 },
    ],
    plots: [
      { key: 'k', label: '%K', defaultColor: '#2962ff', defaultWidth: 2 },
      { key: 'd', label: '%D', defaultColor: '#ff6d00', defaultWidth: 1 },
    ],
  },
  {
    id: 'atr',
    name: 'Average True Range',
    shortTitle: 'ATR',
    category: 'Volatility',
    pane: 'sub',
    formula: 'Wilder RMA of True Range = max(H - L, |H - C_{t-1}|, |L - C_{t-1}|).',
    inputs: [
      { key: 'length', label: 'Length', type: 'number', defaultValue: 14, min: 1, max: 150, step: 1 },
    ],
    plots: [{ key: 'atr', label: 'ATR', defaultColor: '#f43f5e', defaultWidth: 2 }],
  },
  {
    id: 'adx',
    name: 'Average Directional Index',
    shortTitle: 'ADX',
    category: 'Trend',
    pane: 'sub',
    formula: 'Wilder smoothed +DI, -DI, and ADX = RMA(100 * |+DI - -DI| / (+DI + -DI), length).',
    inputs: [
      { key: 'length', label: 'ADX Smoothing', type: 'number', defaultValue: 14, min: 2, max: 100, step: 1 },
    ],
    plots: [
      { key: 'adx', label: 'ADX', defaultColor: '#f43f5e', defaultWidth: 2 },
      { key: 'plusDi', label: '+DI', defaultColor: '#089981', defaultWidth: 1 },
      { key: 'minusDi', label: '-DI', defaultColor: '#f59e0b', defaultWidth: 1 },
    ],
  },
  {
    id: 'cci',
    name: 'Commodity Channel Index',
    shortTitle: 'CCI',
    category: 'Oscillators',
    pane: 'sub',
    formula: '(TypicalPrice - SMA(TP, length)) / (0.015 * MeanDeviation(TP, length)).',
    inputs: [
      { key: 'length', label: 'Length', type: 'number', defaultValue: 20, min: 2, max: 150, step: 1 },
    ],
    plots: [{ key: 'cci', label: 'CCI', defaultColor: '#38bdf8', defaultWidth: 2 }],
  },
  {
    id: 'mom',
    name: 'Momentum',
    shortTitle: 'Mom',
    category: 'Momentum',
    pane: 'sub',
    formula: 'Close_t - Close_{t - length}.',
    inputs: [
      { key: 'length', label: 'Length', type: 'number', defaultValue: 10, min: 1, max: 150, step: 1 },
    ],
    plots: [{ key: 'mom', label: 'MOM', defaultColor: '#60a5fa', defaultWidth: 2 }],
  },
  {
    id: 'willr',
    name: 'Williams %R',
    shortTitle: '%R',
    category: 'Oscillators',
    pane: 'sub',
    formula: '-100 * (HighestHigh - Close) / (HighestHigh - LowestLow).',
    inputs: [
      { key: 'length', label: 'Length', type: 'number', defaultValue: 14, min: 2, max: 150, step: 1 },
    ],
    plots: [{ key: 'willr', label: '%R', defaultColor: '#c084fc', defaultWidth: 2 }],
  },
  {
    id: 'obv',
    name: 'On Balance Volume',
    shortTitle: 'OBV',
    category: 'Volume',
    pane: 'sub',
    formula: 'Cumulative signed volume (+Vol when Close > prevClose, -Vol when Close < prevClose).',
    inputs: [
      { key: 'maLength', label: 'Smoothing SMA', type: 'number', defaultValue: 20, min: 2, max: 120, step: 1 },
    ],
    plots: [
      { key: 'obv', label: 'OBV', defaultColor: '#2962ff', defaultWidth: 2 },
      { key: 'ma', label: 'SMA', defaultColor: '#f59e0b', defaultWidth: 1 },
    ],
  },
  {
    id: 'mfi',
    name: 'Money Flow Index',
    shortTitle: 'MFI',
    category: 'Volume',
    pane: 'sub',
    formula: '100 - 100 / (1 + PositiveRawMoneyFlow / NegativeRawMoneyFlow).',
    inputs: [
      { key: 'length', label: 'Length', type: 'number', defaultValue: 14, min: 2, max: 120, step: 1 },
    ],
    plots: [{ key: 'mfi', label: 'MFI', defaultColor: '#10b981', defaultWidth: 2 }],
  },
  {
    id: 'ao',
    name: 'Awesome Oscillator',
    shortTitle: 'AO',
    category: 'Momentum',
    pane: 'sub',
    formula: 'SMA((High + Low)/2, 5) - SMA((High + Low)/2, 34).',
    inputs: [
      { key: 'fast', label: 'Fast SMA', type: 'number', defaultValue: 5, min: 2, max: 50, step: 1 },
      { key: 'slow', label: 'Slow SMA', type: 'number', defaultValue: 34, min: 5, max: 150, step: 1 },
    ],
    plots: [{ key: 'ao', label: 'AO', defaultColor: '#089981', defaultWidth: 2 }],
  },
  {
    id: 'roc',
    name: 'Rate Of Change',
    shortTitle: 'ROC',
    category: 'Momentum',
    pane: 'sub',
    formula: '100 * (Close_t - Close_{t - length}) / Close_{t - length}.',
    inputs: [
      { key: 'length', label: 'Length', type: 'number', defaultValue: 9, min: 1, max: 150, step: 1 },
    ],
    plots: [{ key: 'roc', label: 'ROC', defaultColor: '#38bdf8', defaultWidth: 2 }],
  },
];

export const BUILTIN_STUDIES_MAP: Record<BuiltInStudyId, BuiltInStudyCatalogItem> =
  Object.fromEntries(BUILTIN_STUDIES.map((s) => [s.id, s])) as Record<
    BuiltInStudyId,
    BuiltInStudyCatalogItem
  >;

export function createStudyInstance(
  studyId: BuiltInStudyId,
  overrideInputs?: Record<string, number | string | boolean>,
  overridePrimaryColor?: string
): ActiveStudyInstance {
  const spec = BUILTIN_STUDIES_MAP[studyId];
  const inputs: Record<string, number | string | boolean> = {};
  for (const inp of spec.inputs) {
    inputs[inp.key] =
      overrideInputs && inp.key in overrideInputs ? overrideInputs[inp.key] : inp.defaultValue;
  }
  const styles: Record<string, ActiveStudyPlotStyle> = {};
  spec.plots.forEach((p, idx) => {
    styles[p.key] = {
      color: idx === 0 && overridePrimaryColor ? overridePrimaryColor : p.defaultColor,
      lineWidth: p.defaultWidth ?? 2,
      dash: p.defaultDash ?? 'solid',
      visible: true,
    };
  });
  return {
    instanceId: `st-${studyId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    studyId,
    visible: true,
    inputs,
    styles,
  };
}

export function formatStudyTitle(inst: ActiveStudyInstance, showInputs = true): string {
  const spec = BUILTIN_STUDIES_MAP[inst.studyId];
  if (!spec) return inst.studyId.toUpperCase();
  if (!showInputs) return spec.shortTitle;
  const nums = spec.inputs
    .filter((i) => i.type === 'number')
    .map((i) => inst.inputs[i.key]);
  return nums.length > 0 ? `${spec.shortTitle} (${nums.join(', ')})` : spec.shortTitle;
}

export function formatCompactVolume(vol: number): string {
  const abs = Math.abs(vol);
  if (abs >= 1e9) return `${(vol / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${(vol / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${(vol / 1e3).toFixed(1)}K`;
  return Math.round(vol).toString();
}

export function deriveBarVolume(bar: StudyBar, idx: number): number {
  if (typeof bar.volume === 'number' && Number.isFinite(bar.volume) && bar.volume > 0) {
    return bar.volume;
  }
  const range = Math.max(Math.abs(bar.high - bar.low), Math.abs(bar.close) * 0.00025, 1e-5);
  const body = Math.abs(bar.close - bar.open);
  const wave = 0.72 + 0.55 * Math.abs(Math.sin(bar.time * 0.013 + idx * 0.7));
  const norm = (range + body * 0.85) / Math.max(Math.abs(bar.close) * 0.0012, 1e-6);
  return Math.max(120, Math.round(18_500 * Math.min(18, Math.max(0.25, norm)) * wave));
}

function getSourceVal(b: StudyBar, src: StudyPriceSource): number {
  switch (src) {
    case 'open':
      return b.open;
    case 'high':
      return b.high;
    case 'low':
      return b.low;
    case 'hl2':
      return (b.high + b.low) / 2;
    case 'hlc3':
      return (b.high + b.low + b.close) / 3;
    case 'ohlc4':
      return (b.open + b.high + b.low + b.close) / 4;
    case 'close':
    default:
      return b.close;
  }
}

/* ==========================================================================
   Pure Mathematical Evaluators (Exported for Unit Assertion Suite)
   ========================================================================== */

export function computeEmaArray(values: number[], period: number): number[] {
  if (values.length === 0) return [];
  const p = Math.max(1, Math.round(period));
  const k = 2 / (p + 1);
  const out: number[] = new Array(values.length);
  let ema = values[0];
  for (let i = 0; i < values.length; i++) {
    ema = i === 0 ? values[0] : values[i] * k + ema * (1 - k);
    out[i] = ema;
  }
  return out;
}

export function computeSmaArray(values: number[], period: number): (number | null)[] {
  const p = Math.max(1, Math.round(period));
  const out: (number | null)[] = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= p) sum -= values[i - p];
    if (i >= p - 1) out[i] = sum / p;
  }
  return out;
}

export function computeWmaArray(values: number[], period: number): (number | null)[] {
  const p = Math.max(1, Math.round(period));
  const denom = (p * (p + 1)) / 2;
  const out: (number | null)[] = new Array(values.length).fill(null);
  for (let i = p - 1; i < values.length; i++) {
    let acc = 0;
    for (let j = 0; j < p; j++) {
      acc += values[i - p + 1 + j] * (j + 1);
    }
    out[i] = acc / denom;
  }
  return out;
}

export function computeRsiSeries(
  bars: StudyBar[],
  length = 14,
  maLength = 14
): {
  rsi: { time: UTCTimestamp; value: number }[];
  ma: { time: UTCTimestamp; value: number }[];
} {
  const p = Math.max(2, Math.round(length));
  const rsiVals: (number | null)[] = new Array(bars.length).fill(null);
  if (bars.length > p) {
    let avgGain = 0;
    let avgLoss = 0;
    for (let i = 1; i <= p; i++) {
      const diff = bars[i].close - bars[i - 1].close;
      if (diff >= 0) avgGain += diff;
      else avgLoss -= diff;
    }
    avgGain /= p;
    avgLoss /= p;
    rsiVals[p] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
    for (let i = p + 1; i < bars.length; i++) {
      const diff = bars[i].close - bars[i - 1].close;
      const gain = diff > 0 ? diff : 0;
      const loss = diff < 0 ? -diff : 0;
      avgGain = (avgGain * (p - 1) + gain) / p;
      avgLoss = (avgLoss * (p - 1) + loss) / p;
      rsiVals[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
    }
  }

  const rsi: { time: UTCTimestamp; value: number }[] = [];
  const cleanNums: number[] = [];
  const cleanTimes: UTCTimestamp[] = [];
  rsiVals.forEach((v, idx) => {
    if (v !== null && Number.isFinite(v)) {
      rsi.push({ time: bars[idx].time, value: v });
      cleanNums.push(v);
      cleanTimes.push(bars[idx].time);
    }
  });

  const maArr = computeSmaArray(cleanNums, maLength);
  const ma: { time: UTCTimestamp; value: number }[] = [];
  maArr.forEach((v, idx) => {
    if (v !== null) ma.push({ time: cleanTimes[idx], value: v });
  });
  return { rsi, ma };
}

export function computeMacdSeries(
  bars: StudyBar[],
  fastLen = 12,
  slowLen = 26,
  sigLen = 9
): {
  macd: { time: UTCTimestamp; value: number }[];
  signal: { time: UTCTimestamp; value: number }[];
  hist: { time: UTCTimestamp; value: number; color: string }[];
} {
  if (bars.length === 0) return { macd: [], signal: [], hist: [] };
  const closes = bars.map((b) => b.close);
  const fast = computeEmaArray(closes, fastLen);
  const slow = computeEmaArray(closes, slowLen);
  const macdRaw = closes.map((_, i) => fast[i] - slow[i]);
  const sigRaw = computeEmaArray(macdRaw, sigLen);

  const macd: { time: UTCTimestamp; value: number }[] = [];
  const signal: { time: UTCTimestamp; value: number }[] = [];
  const hist: { time: UTCTimestamp; value: number; color: string }[] = [];

  for (let i = Math.max(1, slowLen - 1); i < bars.length; i++) {
    const m = macdRaw[i];
    const s = sigRaw[i];
    const h = m - s;
    const prevH = i > 0 ? macdRaw[i - 1] - sigRaw[i - 1] : h;
    const color =
      h >= 0
        ? h >= prevH
          ? '#26a69a'
          : '#b2dfdb'
        : h <= prevH
          ? '#ef5350'
          : '#ffcdd2';
    macd.push({ time: bars[i].time, value: m });
    signal.push({ time: bars[i].time, value: s });
    hist.push({ time: bars[i].time, value: h, color });
  }
  return { macd, signal, hist };
}

export function computeStochSeries(
  bars: StudyBar[],
  periodK = 14,
  smoothK = 1,
  periodD = 3
): {
  k: { time: UTCTimestamp; value: number }[];
  d: { time: UTCTimestamp; value: number }[];
} {
  const pk = Math.max(2, Math.round(periodK));
  const rawK: number[] = [];
  const rawTimes: UTCTimestamp[] = [];
  for (let i = pk - 1; i < bars.length; i++) {
    let hh = -Infinity;
    let ll = Infinity;
    for (let j = i - pk + 1; j <= i; j++) {
      if (bars[j].high > hh) hh = bars[j].high;
      if (bars[j].low < ll) ll = bars[j].low;
    }
    const span = Math.max(1e-9, hh - ll);
    rawK.push(((bars[i].close - ll) / span) * 100);
    rawTimes.push(bars[i].time);
  }
  const smK = computeSmaArray(rawK, smoothK);
  const kClean: number[] = [];
  const kTimes: UTCTimestamp[] = [];
  const kOut: { time: UTCTimestamp; value: number }[] = [];
  smK.forEach((v, idx) => {
    if (v !== null) {
      kClean.push(v);
      kTimes.push(rawTimes[idx]);
      kOut.push({ time: rawTimes[idx], value: v });
    }
  });
  const smD = computeSmaArray(kClean, periodD);
  const dOut: { time: UTCTimestamp; value: number }[] = [];
  smD.forEach((v, idx) => {
    if (v !== null) dOut.push({ time: kTimes[idx], value: v });
  });
  return { k: kOut, d: dOut };
}

export function computeAtrSeries(bars: StudyBar[], length = 14): number[] {
  if (bars.length === 0) return [];
  const p = Math.max(1, Math.round(length));
  const tr: number[] = new Array(bars.length);
  for (let i = 0; i < bars.length; i++) {
    if (i === 0) tr[i] = Math.max(1e-8, bars[i].high - bars[i].low);
    else {
      const pc = bars[i - 1].close;
      tr[i] = Math.max(
        bars[i].high - bars[i].low,
        Math.abs(bars[i].high - pc),
        Math.abs(bars[i].low - pc)
      );
    }
  }
  const atr: number[] = new Array(bars.length);
  let acc = 0;
  const initLen = Math.min(p, tr.length);
  for (let i = 0; i < initLen; i++) {
    acc += tr[i];
    atr[i] = acc / (i + 1);
  }
  let cur = acc / Math.max(1, initLen);
  for (let i = initLen; i < tr.length; i++) {
    cur = (cur * (p - 1) + tr[i]) / p;
    atr[i] = cur;
  }
  return atr;
}

export function computeAdxSeries(
  bars: StudyBar[],
  length = 14
): {
  adx: { time: UTCTimestamp; value: number }[];
  plusDi: { time: UTCTimestamp; value: number }[];
  minusDi: { time: UTCTimestamp; value: number }[];
} {
  const p = Math.max(2, Math.round(length));
  if (bars.length <= p) return { adx: [], plusDi: [], minusDi: [] };
  const tr: number[] = [0];
  const pdm: number[] = [0];
  const mdm: number[] = [0];
  for (let i = 1; i < bars.length; i++) {
    const up = bars[i].high - bars[i - 1].high;
    const dn = bars[i - 1].low - bars[i].low;
    pdm.push(up > dn && up > 0 ? up : 0);
    mdm.push(dn > up && dn > 0 ? dn : 0);
    tr.push(
      Math.max(
        bars[i].high - bars[i].low,
        Math.abs(bars[i].high - bars[i - 1].close),
        Math.abs(bars[i].low - bars[i - 1].close)
      )
    );
  }
  let sTr = 0;
  let sP = 0;
  let sM = 0;
  for (let i = 1; i <= p; i++) {
    sTr += tr[i];
    sP += pdm[i];
    sM += mdm[i];
  }
  const plusDi: { time: UTCTimestamp; value: number }[] = [];
  const minusDi: { time: UTCTimestamp; value: number }[] = [];
  const dxArr: { time: UTCTimestamp; value: number }[] = [];

  for (let i = p; i < bars.length; i++) {
    if (i > p) {
      sTr = sTr - sTr / p + tr[i];
      sP = sP - sP / p + pdm[i];
      sM = sM - sM / p + mdm[i];
    }
    const pdi = sTr > 0 ? (100 * sP) / sTr : 0;
    const mdi = sTr > 0 ? (100 * sM) / sTr : 0;
    const dx = pdi + mdi > 0 ? (100 * Math.abs(pdi - mdi)) / (pdi + mdi) : 0;
    plusDi.push({ time: bars[i].time, value: pdi });
    minusDi.push({ time: bars[i].time, value: mdi });
    dxArr.push({ time: bars[i].time, value: dx });
  }

  const adx: { time: UTCTimestamp; value: number }[] = [];
  let curAdx = 0;
  for (let i = 0; i < dxArr.length; i++) {
    if (i < p) {
      curAdx += dxArr[i].value / Math.min(p, dxArr.length);
      if (i === p - 1) adx.push({ time: dxArr[i].time, value: curAdx });
    } else {
      curAdx = (curAdx * (p - 1) + dxArr[i].value) / p;
      adx.push({ time: dxArr[i].time, value: curAdx });
    }
  }
  return { adx, plusDi, minusDi };
}

export function computeSuperTrendSeries(
  bars: StudyBar[],
  atrLength = 10,
  factor = 3
): {
  up: { time: UTCTimestamp; value: number }[];
  down: { time: UTCTimestamp; value: number }[];
  dir: (1 | -1)[];
} {
  const atr = computeAtrSeries(bars, atrLength);
  const up: { time: UTCTimestamp; value: number }[] = [];
  const down: { time: UTCTimestamp; value: number }[] = [];
  const dir: (1 | -1)[] = [];
  let prevFinalUpper = 0;
  let prevFinalLower = 0;
  let prevDir: 1 | -1 = 1;

  for (let i = 0; i < bars.length; i++) {
    const hl2 = (bars[i].high + bars[i].low) / 2;
    const basicUpper = hl2 + factor * atr[i];
    const basicLower = hl2 - factor * atr[i];

    const finalUpper =
      i === 0 || basicUpper < prevFinalUpper || bars[i - 1].close > prevFinalUpper
        ? basicUpper
        : prevFinalUpper;
    const finalLower =
      i === 0 || basicLower > prevFinalLower || bars[i - 1].close < prevFinalLower
        ? basicLower
        : prevFinalLower;

    let curDir: 1 | -1 = prevDir;
    if (i > 0) {
      if (prevDir === -1 && bars[i].close > finalUpper) curDir = 1;
      else if (prevDir === 1 && bars[i].close < finalLower) curDir = -1;
    }

    if (curDir === 1) up.push({ time: bars[i].time, value: finalLower });
    else down.push({ time: bars[i].time, value: finalUpper });

    dir.push(curDir);
    prevFinalUpper = finalUpper;
    prevFinalLower = finalLower;
    prevDir = curDir;
  }
  return { up, down, dir };
}

/* ==========================================================================
   Chart Series & Native v5 Sub-Pane Mounter
   ========================================================================== */

export interface MountedStudiesResult {
  cleanup: () => void;
  readoutsByInstance: Record<string, Map<number, StudyReadoutPoint[]>>;
  subPaneOrder: ActiveStudyInstance[];
}

function toLineStyle(dash?: 'solid' | 'dashed' | 'dotted'): LineStyle {
  if (dash === 'dashed') return LineStyle.Dashed;
  if (dash === 'dotted') return LineStyle.Dotted;
  return LineStyle.Solid;
}

export function mountStudiesOnChart(params: {
  chart: IChartApi;
  bars: StudyBar[];
  studies: ActiveStudyInstance[];
  hideIndicators: boolean;
  decimals: number;
  formatPriceFn: (val: number, dec: number) => string;
}): MountedStudiesResult {
  const { chart, bars, studies, hideIndicators, decimals, formatPriceFn } = params;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const createdSeries: ISeriesApi<any>[] = [];
  const createdPriceLines: { series: ISeriesApi<any>; line: IPriceLine }[] = [];
  let createdSubPaneCount = 0;

  const readoutsByInstance: Record<string, Map<number, StudyReadoutPoint[]>> = {};
  const subPaneOrder: ActiveStudyInstance[] = [];

  const cleanup = () => {
    for (const item of createdPriceLines) {
      try {
        item.series.removePriceLine(item.line);
      } catch {
        // detached
      }
    }
    for (const s of createdSeries) {
      try {
        chart.removeSeries(s);
      } catch {
        // detached
      }
    }
    // Remove any extra panes above index 0 in reverse order
    try {
      const panes = chart.panes();
      for (let idx = panes.length - 1; idx >= 1; idx--) {
        chart.removePane(idx);
      }
    } catch {
      // chart already removed
    }
  };

  if (bars.length === 0 || hideIndicators) {
    return { cleanup, readoutsByInstance, subPaneOrder };
  }

  const vols = bars.map((b, idx) => deriveBarVolume(b, idx));
  const recordReadout = (
    instId: string,
    time: UTCTimestamp,
    pt: StudyReadoutPoint
  ) => {
    let map = readoutsByInstance[instId];
    if (!map) {
      map = new Map();
      readoutsByInstance[instId] = map;
    }
    const list = map.get(time) ?? [];
    list.push(pt);
    map.set(time, list);
  };

  const fmtP = (v: number) => formatPriceFn(v, decimals);
  const fmtOsc = (v: number) => v.toFixed(2);

  for (const inst of studies) {
    const spec = BUILTIN_STUDIES_MAP[inst.studyId];
    if (!spec) continue;

    // Track sub-pane ordering even when hidden via eye so legend row stays accessible
    if (spec.pane === 'sub') {
      subPaneOrder.push(inst);
    }

    if (!inst.visible) continue;

    const addMainLine = (
      data: { time: UTCTimestamp; value: number }[],
      plotKey: string,
      opts?: { priceScaleId?: string; lastValueVisible?: boolean }
    ) => {
      const st = inst.styles[plotKey] ?? {
        color: '#2962ff',
        lineWidth: 2 as const,
        dash: 'solid' as const,
      };
      if (st.visible === false) return null;
      const s = chart.addSeries(LineSeries, {
        color: st.color,
        lineWidth: st.lineWidth,
        lineStyle: toLineStyle(st.dash),
        priceScaleId: opts?.priceScaleId ?? 'right',
        priceLineVisible: false,
        lastValueVisible: opts?.lastValueVisible ?? false,
        crosshairMarkerVisible: false,
      });
      s.setData(data);
      createdSeries.push(s);
      return s;
    };

    /* --- 1. MAIN-PANE VOLUME OVERLAY --- */
    if (inst.studyId === 'vol') {
      const upCol = inst.styles.up?.color ?? '#089981';
      const dnCol = inst.styles.down?.color ?? '#f23645';
      const volSeries = chart.addSeries(HistogramSeries, {
        priceFormat: { type: 'volume' },
        priceScaleId: 'vol',
        priceLineVisible: false,
        lastValueVisible: true,
      });
      chart.priceScale('vol').applyOptions({
        scaleMargins: { top: 0.78, bottom: 0 },
      });
      const histData = bars.map((b, i) => {
        const bull = i === 0 ? b.close >= b.open : b.close >= bars[i - 1].close;
        const v = vols[i];
        const c = bull ? upCol : dnCol;
        recordReadout(inst.instanceId, b.time, {
          label: 'Vol',
          value: formatCompactVolume(v),
          color: c,
        });
        return {
          time: b.time,
          value: v,
          color: bull ? `${upCol}75` : `${dnCol}75`,
        };
      });
      volSeries.setData(histData);
      createdSeries.push(volSeries);

      if (inst.inputs.showMa !== false) {
        const maLen = Number(inst.inputs.maLength ?? 20);
        const maArr = computeSmaArray(vols, maLen);
        const maData: { time: UTCTimestamp; value: number }[] = [];
        maArr.forEach((v, i) => {
          if (v !== null) {
            maData.push({ time: bars[i].time, value: v });
            recordReadout(inst.instanceId, bars[i].time, {
              label: 'MA',
              value: formatCompactVolume(v),
              color: inst.styles.ma?.color ?? '#38bdf8',
            });
          }
        });
        addMainLine(maData, 'ma', { priceScaleId: 'vol', lastValueVisible: false });
      }
      continue;
    }

    /* --- 2. MAIN-PANE TECHNICAL OVERLAYS --- */
    if (inst.studyId === 'ema' || inst.studyId === 'sma' || inst.studyId === 'wma') {
      const len = Number(inst.inputs.length ?? 20);
      const src = (inst.inputs.source as StudyPriceSource) ?? 'close';
      const vals = bars.map((b) => getSourceVal(b, src));
      const raw =
        inst.studyId === 'ema'
          ? computeEmaArray(vals, len)
          : inst.studyId === 'sma'
            ? computeSmaArray(vals, len)
            : computeWmaArray(vals, len);
      const plotKey = inst.studyId;
      const data: { time: UTCTimestamp; value: number }[] = [];
      raw.forEach((v, i) => {
        if (v !== null && Number.isFinite(v)) {
          data.push({ time: bars[i].time, value: v });
          recordReadout(inst.instanceId, bars[i].time, {
            label: inst.studyId.toUpperCase(),
            value: fmtP(v),
            color: inst.styles[plotKey]?.color ?? '#2962ff',
          });
        }
      });
      addMainLine(data, plotKey);
      continue;
    }

    if (inst.studyId === 'vwap') {
      const showBands = Boolean(inst.inputs.showBands);
      const mult = Number(inst.inputs.bandMult ?? 1);
      const vwapData: { time: UTCTimestamp; value: number }[] = [];
      const upData: { time: UTCTimestamp; value: number }[] = [];
      const dnData: { time: UTCTimestamp; value: number }[] = [];
      let cumPV = 0;
      let cumP2V = 0;
      let cumV = 0;
      let curDay = -1;

      bars.forEach((b, i) => {
        const dayIdx = Math.floor(b.time / 86400);
        if (dayIdx !== curDay && bars.length > 40) {
          curDay = dayIdx;
          cumPV = 0;
          cumP2V = 0;
          cumV = 0;
        }
        const tp = (b.high + b.low + b.close) / 3;
        const v = vols[i];
        cumPV += tp * v;
        cumP2V += tp * tp * v;
        cumV += v;
        const vw = cumPV / Math.max(1, cumV);
        const variance = Math.max(0, cumP2V / Math.max(1, cumV) - vw * vw);
        const std = Math.sqrt(variance);
        vwapData.push({ time: b.time, value: vw });
        recordReadout(inst.instanceId, b.time, {
          label: 'VWAP',
          value: fmtP(vw),
          color: inst.styles.vwap?.color ?? '#fbbf24',
        });
        if (showBands) {
          upData.push({ time: b.time, value: vw + mult * std });
          dnData.push({ time: b.time, value: vw - mult * std });
        }
      });
      addMainLine(vwapData, 'vwap');
      if (showBands) {
        addMainLine(upData, 'upper');
        addMainLine(dnData, 'lower');
      }
      continue;
    }

    if (inst.studyId === 'bb') {
      const len = Math.max(2, Math.round(Number(inst.inputs.length ?? 20)));
      const mult = Number(inst.inputs.mult ?? 2);
      const src = (inst.inputs.source as StudyPriceSource) ?? 'close';
      const vals = bars.map((b) => getSourceVal(b, src));
      const basis: { time: UTCTimestamp; value: number }[] = [];
      const upper: { time: UTCTimestamp; value: number }[] = [];
      const lower: { time: UTCTimestamp; value: number }[] = [];

      for (let i = len - 1; i < bars.length; i++) {
        let mean = 0;
        for (let j = i - len + 1; j <= i; j++) mean += vals[j];
        mean /= len;
        let vari = 0;
        for (let j = i - len + 1; j <= i; j++) vari += (vals[j] - mean) ** 2;
        const sd = Math.sqrt(vari / len);
        const u = mean + mult * sd;
        const l = mean - mult * sd;
        basis.push({ time: bars[i].time, value: mean });
        upper.push({ time: bars[i].time, value: u });
        lower.push({ time: bars[i].time, value: l });
        recordReadout(inst.instanceId, bars[i].time, {
          label: 'Basis',
          value: fmtP(mean),
          color: inst.styles.basis?.color ?? '#f59e0b',
        });
        recordReadout(inst.instanceId, bars[i].time, {
          label: 'Upper',
          value: fmtP(u),
          color: inst.styles.upper?.color ?? '#60a5fa',
        });
        recordReadout(inst.instanceId, bars[i].time, {
          label: 'Lower',
          value: fmtP(l),
          color: inst.styles.lower?.color ?? '#60a5fa',
        });
      }
      addMainLine(upper, 'upper');
      addMainLine(basis, 'basis');
      addMainLine(lower, 'lower');
      continue;
    }

    if (inst.studyId === 'dc') {
      const len = Math.max(2, Math.round(Number(inst.inputs.length ?? 20)));
      const upper: { time: UTCTimestamp; value: number }[] = [];
      const basis: { time: UTCTimestamp; value: number }[] = [];
      const lower: { time: UTCTimestamp; value: number }[] = [];
      for (let i = len - 1; i < bars.length; i++) {
        let hi = -Infinity;
        let lo = Infinity;
        for (let j = i - len + 1; j <= i; j++) {
          if (bars[j].high > hi) hi = bars[j].high;
          if (bars[j].low < lo) lo = bars[j].low;
        }
        const mid = (hi + lo) / 2;
        upper.push({ time: bars[i].time, value: hi });
        basis.push({ time: bars[i].time, value: mid });
        lower.push({ time: bars[i].time, value: lo });
        recordReadout(inst.instanceId, bars[i].time, {
          label: 'Upper',
          value: fmtP(hi),
          color: inst.styles.upper?.color ?? '#2dd4bf',
        });
        recordReadout(inst.instanceId, bars[i].time, {
          label: 'Lower',
          value: fmtP(lo),
          color: inst.styles.lower?.color ?? '#2dd4bf',
        });
      }
      addMainLine(upper, 'upper');
      addMainLine(basis, 'basis');
      addMainLine(lower, 'lower');
      continue;
    }

    if (inst.studyId === 'kc') {
      const len = Math.max(2, Math.round(Number(inst.inputs.length ?? 20)));
      const mult = Number(inst.inputs.mult ?? 1.5);
      const ema = computeEmaArray(
        bars.map((b) => b.close),
        len
      );
      const atr = computeAtrSeries(bars, len);
      const upper = bars.map((b, i) => ({ time: b.time, value: ema[i] + mult * atr[i] }));
      const basis = bars.map((b, i) => ({ time: b.time, value: ema[i] }));
      const lower = bars.map((b, i) => ({ time: b.time, value: ema[i] - mult * atr[i] }));
      bars.forEach((b, i) => {
        recordReadout(inst.instanceId, b.time, {
          label: 'KC',
          value: `${fmtP(upper[i].value)} / ${fmtP(lower[i].value)}`,
          color: inst.styles.upper?.color ?? '#38bdf8',
        });
      });
      addMainLine(upper, 'upper');
      addMainLine(basis, 'basis');
      addMainLine(lower, 'lower');
      continue;
    }

    if (inst.studyId === 'env') {
      const len = Math.max(2, Math.round(Number(inst.inputs.length ?? 20)));
      const pct = Number(inst.inputs.percent ?? 0.5) / 100;
      const sma = computeSmaArray(
        bars.map((b) => b.close),
        len
      );
      const upper: { time: UTCTimestamp; value: number }[] = [];
      const basis: { time: UTCTimestamp; value: number }[] = [];
      const lower: { time: UTCTimestamp; value: number }[] = [];
      sma.forEach((v, i) => {
        if (v !== null) {
          upper.push({ time: bars[i].time, value: v * (1 + pct) });
          basis.push({ time: bars[i].time, value: v });
          lower.push({ time: bars[i].time, value: v * (1 - pct) });
          recordReadout(inst.instanceId, bars[i].time, {
            label: 'ENV',
            value: fmtP(v),
            color: inst.styles.upper?.color ?? '#818cf8',
          });
        }
      });
      addMainLine(upper, 'upper');
      addMainLine(basis, 'basis');
      addMainLine(lower, 'lower');
      continue;
    }

    if (inst.studyId === 'ichimoku') {
      const convLen = Math.max(2, Math.round(Number(inst.inputs.convLen ?? 9)));
      const baseLen = Math.max(2, Math.round(Number(inst.inputs.baseLen ?? 26)));
      const spanBLen = Math.max(5, Math.round(Number(inst.inputs.spanBLen ?? 52)));
      const midHL = (idx: number, period: number): number | null => {
        if (idx < period - 1) return null;
        let hi = -Infinity;
        let lo = Infinity;
        for (let j = idx - period + 1; j <= idx; j++) {
          if (bars[j].high > hi) hi = bars[j].high;
          if (bars[j].low < lo) lo = bars[j].low;
        }
        return (hi + lo) / 2;
      };
      const tenkan: { time: UTCTimestamp; value: number }[] = [];
      const kijun: { time: UTCTimestamp; value: number }[] = [];
      const spanA: { time: UTCTimestamp; value: number }[] = [];
      const spanB: { time: UTCTimestamp; value: number }[] = [];
      bars.forEach((b, i) => {
        const t = midHL(i, convLen);
        const k = midHL(i, baseLen);
        const sb = midHL(i, spanBLen);
        if (t !== null) {
          tenkan.push({ time: b.time, value: t });
          recordReadout(inst.instanceId, b.time, {
            label: 'Tenkan',
            value: fmtP(t),
            color: inst.styles.tenkan?.color ?? '#2962ff',
          });
        }
        if (k !== null) {
          kijun.push({ time: b.time, value: k });
          recordReadout(inst.instanceId, b.time, {
            label: 'Kijun',
            value: fmtP(k),
            color: inst.styles.kijun?.color ?? '#f23645',
          });
        }
        if (t !== null && k !== null) {
          spanA.push({ time: b.time, value: (t + k) / 2 });
        }
        if (sb !== null) {
          spanB.push({ time: b.time, value: sb });
        }
      });
      addMainLine(tenkan, 'tenkan');
      addMainLine(kijun, 'kijun');
      addMainLine(spanA, 'spanA');
      addMainLine(spanB, 'spanB');
      continue;
    }

    if (inst.studyId === 'psar') {
      const afStart = Number(inst.inputs.start ?? 0.02);
      const afMax = Number(inst.inputs.maximum ?? 0.2);
      if (bars.length >= 2) {
        let bull = bars[1].close >= bars[0].close;
        let af = afStart;
        let ep = bull ? bars[0].high : bars[0].low;
        let sar = bull ? bars[0].low : bars[0].high;
        const data: { time: UTCTimestamp; value: number }[] = [];
        for (let i = 1; i < bars.length; i++) {
          sar = sar + af * (ep - sar);
          if (bull) {
            if (bars[i].low < sar) {
              bull = false;
              sar = ep;
              ep = bars[i].low;
              af = afStart;
            } else if (bars[i].high > ep) {
              ep = bars[i].high;
              af = Math.min(afMax, af + afStart);
            }
          } else {
            if (bars[i].high > sar) {
              bull = true;
              sar = ep;
              ep = bars[i].high;
              af = afStart;
            } else if (bars[i].low < ep) {
              ep = bars[i].low;
              af = Math.min(afMax, af + afStart);
            }
          }
          data.push({ time: bars[i].time, value: sar });
          recordReadout(inst.instanceId, bars[i].time, {
            label: 'SAR',
            value: fmtP(sar),
            color: inst.styles.sar?.color ?? '#38bdf8',
          });
        }
        addMainLine(data, 'sar');
      }
      continue;
    }

    if (inst.studyId === 'supertrend') {
      const atrLen = Number(inst.inputs.atrLength ?? 10);
      const fac = Number(inst.inputs.factor ?? 3);
      const st = computeSuperTrendSeries(bars, atrLen, fac);
      st.up.forEach((pt) =>
        recordReadout(inst.instanceId, pt.time, {
          label: 'ST',
          value: fmtP(pt.value),
          color: inst.styles.up?.color ?? '#089981',
        })
      );
      st.down.forEach((pt) =>
        recordReadout(inst.instanceId, pt.time, {
          label: 'ST',
          value: fmtP(pt.value),
          color: inst.styles.down?.color ?? '#f23645',
        })
      );
      addMainLine(st.up, 'up');
      addMainLine(st.down, 'down');
      continue;
    }

    if (inst.studyId === 'pivots') {
      const lb = Math.max(10, Math.round(Number(inst.inputs.lookback ?? 48)));
      const pArr: { time: UTCTimestamp; value: number }[] = [];
      const r1Arr: { time: UTCTimestamp; value: number }[] = [];
      const s1Arr: { time: UTCTimestamp; value: number }[] = [];
      for (let i = lb; i < bars.length; i++) {
        const blockStart = Math.floor((i - lb) / lb) * lb;
        let hi = -Infinity;
        let lo = Infinity;
        for (let j = blockStart; j < blockStart + lb; j++) {
          if (bars[j].high > hi) hi = bars[j].high;
          if (bars[j].low < lo) lo = bars[j].low;
        }
        const cl = bars[blockStart + lb - 1].close;
        const p = (hi + lo + cl) / 3;
        const r1 = 2 * p - lo;
        const s1 = 2 * p - hi;
        pArr.push({ time: bars[i].time, value: p });
        r1Arr.push({ time: bars[i].time, value: r1 });
        s1Arr.push({ time: bars[i].time, value: s1 });
        recordReadout(inst.instanceId, bars[i].time, {
          label: 'P',
          value: fmtP(p),
          color: inst.styles.p?.color ?? '#fbbf24',
        });
      }
      addMainLine(pArr, 'p');
      addMainLine(r1Arr, 'r1');
      addMainLine(s1Arr, 's1');
      continue;
    }

    /* --- 3. NATIVE LIGHTWEIGHT-CHARTS v5 LOWER SUB-PANE OSCILLATORS --- */
    const subPane = chart.addPane();
    createdSubPaneCount++;
    try {
      chart.panes()[0]?.setStretchFactor(1);
      subPane.setStretchFactor(Math.max(0.22, 0.34 - Math.min(2, createdSubPaneCount - 1) * 0.04));
    } catch {
      // ignore stretch fallback
    }

    const addSubLine = (
      data: { time: UTCTimestamp; value: number }[],
      plotKey: string,
      refLevels?: number[]
    ) => {
      const st = inst.styles[plotKey] ?? {
        color: '#a855f7',
        lineWidth: 2 as const,
        dash: 'solid' as const,
      };
      const s = subPane.addSeries(LineSeries, {
        color: st.color,
        lineWidth: st.lineWidth,
        lineStyle: toLineStyle(st.dash),
        priceLineVisible: false,
        lastValueVisible: true,
        crosshairMarkerVisible: true,
      });
      s.setData(data);
      createdSeries.push(s);
      if (refLevels) {
        for (const lv of refLevels) {
          const pl = s.createPriceLine({
            price: lv,
            color: 'rgba(148, 163, 184, 0.32)',
            lineWidth: 1,
            lineStyle: LineStyle.Dashed,
            axisLabelVisible: false,
            title: '',
          });
          createdPriceLines.push({ series: s, line: pl });
        }
      }
      return s;
    };

    if (inst.studyId === 'rsi') {
      const len = Number(inst.inputs.length ?? 14);
      const maLen = Number(inst.inputs.maLength ?? 14);
      const { rsi, ma } = computeRsiSeries(bars, len, maLen);
      rsi.forEach((pt) =>
        recordReadout(inst.instanceId, pt.time, {
          label: 'RSI',
          value: fmtOsc(pt.value),
          color: inst.styles.rsi?.color ?? '#a855f7',
        })
      );
      addSubLine(rsi, 'rsi', [70, 50, 30]);
      if (inst.inputs.showMa !== false) {
        ma.forEach((pt) =>
          recordReadout(inst.instanceId, pt.time, {
            label: 'MA',
            value: fmtOsc(pt.value),
            color: inst.styles.ma?.color ?? '#facc15',
          })
        );
        addSubLine(ma, 'ma');
      }
    } else if (inst.studyId === 'macd') {
      const fast = Number(inst.inputs.fastLength ?? 12);
      const slow = Number(inst.inputs.slowLength ?? 26);
      const sig = Number(inst.inputs.signalLength ?? 9);
      const { macd, signal, hist } = computeMacdSeries(bars, fast, slow, sig);
      const hs = subPane.addSeries(HistogramSeries, {
        priceLineVisible: false,
        lastValueVisible: false,
      });
      hs.setData(hist);
      createdSeries.push(hs);
      addSubLine(macd, 'macd', [0]);
      addSubLine(signal, 'signal');
      macd.forEach((pt, idx) => {
        recordReadout(inst.instanceId, pt.time, {
          label: 'Hist',
          value: fmtOsc(hist[idx]?.value ?? 0),
          color: hist[idx]?.color ?? '#26a69a',
        });
        recordReadout(inst.instanceId, pt.time, {
          label: 'MACD',
          value: fmtOsc(pt.value),
          color: inst.styles.macd?.color ?? '#2962ff',
        });
        recordReadout(inst.instanceId, pt.time, {
          label: 'Signal',
          value: fmtOsc(signal[idx]?.value ?? 0),
          color: inst.styles.signal?.color ?? '#ff6d00',
        });
      });
    } else if (inst.studyId === 'stoch') {
      const pk = Number(inst.inputs.periodK ?? 14);
      const sk = Number(inst.inputs.smoothK ?? 1);
      const pd = Number(inst.inputs.periodD ?? 3);
      const { k, d } = computeStochSeries(bars, pk, sk, pd);
      k.forEach((pt) =>
        recordReadout(inst.instanceId, pt.time, {
          label: '%K',
          value: fmtOsc(pt.value),
          color: inst.styles.k?.color ?? '#2962ff',
        })
      );
      d.forEach((pt) =>
        recordReadout(inst.instanceId, pt.time, {
          label: '%D',
          value: fmtOsc(pt.value),
          color: inst.styles.d?.color ?? '#ff6d00',
        })
      );
      addSubLine(k, 'k', [80, 50, 20]);
      addSubLine(d, 'd');
    } else if (inst.studyId === 'atr') {
      const len = Number(inst.inputs.length ?? 14);
      const atr = computeAtrSeries(bars, len);
      const data = bars.map((b, i) => ({ time: b.time, value: atr[i] }));
      data.forEach((pt) =>
        recordReadout(inst.instanceId, pt.time, {
          label: 'ATR',
          value: fmtP(pt.value),
          color: inst.styles.atr?.color ?? '#f43f5e',
        })
      );
      addSubLine(data, 'atr');
    } else if (inst.studyId === 'adx') {
      const len = Number(inst.inputs.length ?? 14);
      const { adx, plusDi, minusDi } = computeAdxSeries(bars, len);
      adx.forEach((pt) =>
        recordReadout(inst.instanceId, pt.time, {
          label: 'ADX',
          value: fmtOsc(pt.value),
          color: inst.styles.adx?.color ?? '#f43f5e',
        })
      );
      plusDi.forEach((pt) =>
        recordReadout(inst.instanceId, pt.time, {
          label: '+DI',
          value: fmtOsc(pt.value),
          color: inst.styles.plusDi?.color ?? '#089981',
        })
      );
      minusDi.forEach((pt) =>
        recordReadout(inst.instanceId, pt.time, {
          label: '-DI',
          value: fmtOsc(pt.value),
          color: inst.styles.minusDi?.color ?? '#f59e0b',
        })
      );
      addSubLine(adx, 'adx', [20]);
      addSubLine(plusDi, 'plusDi');
      addSubLine(minusDi, 'minusDi');
    } else if (inst.studyId === 'cci') {
      const len = Math.max(2, Math.round(Number(inst.inputs.length ?? 20)));
      const tps = bars.map((b) => (b.high + b.low + b.close) / 3);
      const data: { time: UTCTimestamp; value: number }[] = [];
      for (let i = len - 1; i < bars.length; i++) {
        let mean = 0;
        for (let j = i - len + 1; j <= i; j++) mean += tps[j];
        mean /= len;
        let md = 0;
        for (let j = i - len + 1; j <= i; j++) md += Math.abs(tps[j] - mean);
        md /= len;
        const cci = md > 0 ? (tps[i] - mean) / (0.015 * md) : 0;
        data.push({ time: bars[i].time, value: cci });
        recordReadout(inst.instanceId, bars[i].time, {
          label: 'CCI',
          value: fmtOsc(cci),
          color: inst.styles.cci?.color ?? '#38bdf8',
        });
      }
      addSubLine(data, 'cci', [100, 0, -100]);
    } else if (inst.studyId === 'mom') {
      const len = Math.max(1, Math.round(Number(inst.inputs.length ?? 10)));
      const data: { time: UTCTimestamp; value: number }[] = [];
      for (let i = len; i < bars.length; i++) {
        const v = bars[i].close - bars[i - len].close;
        data.push({ time: bars[i].time, value: v });
        recordReadout(inst.instanceId, bars[i].time, {
          label: 'MOM',
          value: fmtP(v),
          color: inst.styles.mom?.color ?? '#60a5fa',
        });
      }
      addSubLine(data, 'mom', [0]);
    } else if (inst.studyId === 'willr') {
      const len = Math.max(2, Math.round(Number(inst.inputs.length ?? 14)));
      const data: { time: UTCTimestamp; value: number }[] = [];
      for (let i = len - 1; i < bars.length; i++) {
        let hh = -Infinity;
        let ll = Infinity;
        for (let j = i - len + 1; j <= i; j++) {
          if (bars[j].high > hh) hh = bars[j].high;
          if (bars[j].low < ll) ll = bars[j].low;
        }
        const wr = hh > ll ? (-100 * (hh - bars[i].close)) / (hh - ll) : -50;
        data.push({ time: bars[i].time, value: wr });
        recordReadout(inst.instanceId, bars[i].time, {
          label: '%R',
          value: fmtOsc(wr),
          color: inst.styles.willr?.color ?? '#c084fc',
        });
      }
      addSubLine(data, 'willr', [-20, -50, -80]);
    } else if (inst.studyId === 'obv') {
      const maLen = Math.max(2, Math.round(Number(inst.inputs.maLength ?? 20)));
      let acc = 0;
      const obvNums: number[] = [];
      const obvData = bars.map((b, i) => {
        if (i > 0) {
          if (b.close > bars[i - 1].close) acc += vols[i];
          else if (b.close < bars[i - 1].close) acc -= vols[i];
        }
        obvNums.push(acc);
        recordReadout(inst.instanceId, b.time, {
          label: 'OBV',
          value: formatCompactVolume(acc),
          color: inst.styles.obv?.color ?? '#2962ff',
        });
        return { time: b.time, value: acc };
      });
      const maArr = computeSmaArray(obvNums, maLen);
      const maData: { time: UTCTimestamp; value: number }[] = [];
      maArr.forEach((v, i) => {
        if (v !== null) maData.push({ time: bars[i].time, value: v });
      });
      addSubLine(obvData, 'obv');
      addSubLine(maData, 'ma');
    } else if (inst.studyId === 'mfi') {
      const len = Math.max(2, Math.round(Number(inst.inputs.length ?? 14)));
      const tps = bars.map((b) => (b.high + b.low + b.close) / 3);
      const data: { time: UTCTimestamp; value: number }[] = [];
      for (let i = len; i < bars.length; i++) {
        let pos = 0;
        let neg = 0;
        for (let j = i - len + 1; j <= i; j++) {
          const mf = tps[j] * vols[j];
          if (tps[j] >= tps[j - 1]) pos += mf;
          else neg += mf;
        }
        const mfi = neg === 0 ? 100 : 100 - 100 / (1 + pos / neg);
        data.push({ time: bars[i].time, value: mfi });
        recordReadout(inst.instanceId, bars[i].time, {
          label: 'MFI',
          value: fmtOsc(mfi),
          color: inst.styles.mfi?.color ?? '#10b981',
        });
      }
      addSubLine(data, 'mfi', [80, 50, 20]);
    } else if (inst.studyId === 'ao') {
      const fast = Math.max(2, Math.round(Number(inst.inputs.fast ?? 5)));
      const slow = Math.max(5, Math.round(Number(inst.inputs.slow ?? 34)));
      const hl2 = bars.map((b) => (b.high + b.low) / 2);
      const fSma = computeSmaArray(hl2, fast);
      const sSma = computeSmaArray(hl2, slow);
      const histData: { time: UTCTimestamp; value: number; color: string }[] = [];
      let prevAo = 0;
      for (let i = 0; i < bars.length; i++) {
        if (fSma[i] !== null && sSma[i] !== null) {
          const ao = (fSma[i] as number) - (sSma[i] as number);
          const c = ao >= prevAo ? '#089981' : '#f23645';
          histData.push({ time: bars[i].time, value: ao, color: c });
          recordReadout(inst.instanceId, bars[i].time, {
            label: 'AO',
            value: fmtP(ao),
            color: c,
          });
          prevAo = ao;
        }
      }
      const hs = subPane.addSeries(HistogramSeries, {
        priceLineVisible: false,
        lastValueVisible: true,
      });
      hs.setData(histData);
      createdSeries.push(hs);
    } else if (inst.studyId === 'roc') {
      const len = Math.max(1, Math.round(Number(inst.inputs.length ?? 9)));
      const data: { time: UTCTimestamp; value: number }[] = [];
      for (let i = len; i < bars.length; i++) {
        const prev = Math.max(1e-8, bars[i - len].close);
        const roc = ((bars[i].close - prev) / prev) * 100;
        data.push({ time: bars[i].time, value: roc });
        recordReadout(inst.instanceId, bars[i].time, {
          label: 'ROC',
          value: `${roc.toFixed(2)}%`,
          color: inst.styles.roc?.color ?? '#38bdf8',
        });
      }
      addSubLine(data, 'roc', [0]);
    }
  }

  return { cleanup, readoutsByInstance, subPaneOrder };
}

/* ==========================================================================
   Interactive TradingView Study Legend Rows (Eye, Gear, Formula, Move, Remove)
   ========================================================================== */

export const TvInteractiveStudyRow: React.FC<{
  study: ActiveStudyInstance;
  readouts: StudyReadoutPoint[];
  showTitle: boolean;
  showInputs: boolean;
  showValues: boolean;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onToggleVisible: (instanceId: string) => void;
  onOpenSettings: (instanceId: string) => void;
  onShowFormula: (study: ActiveStudyInstance) => void;
  onDuplicate: (study: ActiveStudyInstance) => void;
  onMoveOrder?: (instanceId: string, dir: -1 | 1) => void;
  onRemove: (instanceId: string) => void;
}> = ({
  study,
  readouts,
  showTitle,
  showInputs,
  showValues,
  canMoveUp,
  canMoveDown,
  onToggleVisible,
  onOpenSettings,
  onShowFormula,
  onDuplicate,
  onMoveOrder,
  onRemove,
}) => {
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <div
      onMouseLeave={() => setMoreOpen(false)}
      className="pointer-events-auto group relative inline-flex items-center gap-[6px] h-[20px] px-[5px] -ml-[5px] rounded-[4px] hover:bg-[#1e2638]/95 transition-colors text-[12px] leading-[18px]"
    >
      {showTitle && (
        <span
          className={`font-medium whitespace-nowrap ${
            study.visible ? 'text-[#d1d4dc]' : 'text-[#64748b] line-through'
          }`}
        >
          {formatStudyTitle(study, showInputs)}
        </span>
      )}

      {showValues && study.visible && readouts.length > 0 && (
        <span className="inline-flex items-center gap-[6px] tabular-nums whitespace-nowrap">
          {readouts.map((r, idx) => (
            <span key={`${r.label}-${idx}`} style={{ color: r.color }} className="font-medium">
              {readouts.length > 1 ? `${r.label} ${r.value}` : r.value}
            </span>
          ))}
        </span>
      )}

      {/* Hover Action Strip matching gDhQWGng (Eye | Gear | {} | ... | X) */}
      <span className="hidden group-hover:inline-flex items-center gap-[2px] pl-[3px] text-[#94a3b8]">
        <button
          type="button"
          title={study.visible ? 'Hide' : 'Show'}
          onClick={(e) => {
            e.stopPropagation();
            onToggleVisible(study.instanceId);
          }}
          className="w-[19px] h-[18px] rounded-[3px] hover:bg-[#323232] hover:text-white flex items-center justify-center cursor-pointer"
        >
          {study.visible ? (
            <svg viewBox="0 0 18 18" className="w-[13px] h-[13px]" fill="none">
              <path d="M2 9c1.8-3.4 4.3-5 7-5s5.2 1.6 7 5c-1.8 3.4-4.3 5-7 5S3.8 12.4 2 9Z" stroke="currentColor" strokeWidth="1.3" />
              <circle cx="9" cy="9" r="2.1" stroke="currentColor" strokeWidth="1.3" />
            </svg>
          ) : (
            <svg viewBox="0 0 18 18" className="w-[13px] h-[13px]" fill="none">
              <path d="M2 9c1.8-3.4 4.3-5 7-5s5.2 1.6 7 5c-1.8 3.4-4.3 5-7 5S3.8 12.4 2 9ZM3 15L15 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
          )}
        </button>

        <button
          type="button"
          title="Settings"
          onClick={(e) => {
            e.stopPropagation();
            onOpenSettings(study.instanceId);
          }}
          className="w-[19px] h-[18px] rounded-[3px] hover:bg-[#323232] hover:text-white flex items-center justify-center cursor-pointer"
        >
          <svg viewBox="0 0 18 18" className="w-[13px] h-[13px]" fill="none">
            <path d="M5.5 3h7l3.5 6-3.5 6h-7L2 9l3.5-6Z" stroke="currentColor" strokeWidth="1.25" />
            <circle cx="9" cy="9" r="2.1" stroke="currentColor" strokeWidth="1.25" />
          </svg>
        </button>

        <button
          type="button"
          title="Formula & Info"
          onClick={(e) => {
            e.stopPropagation();
            onShowFormula(study);
          }}
          className="w-[19px] h-[18px] rounded-[3px] hover:bg-[#323232] hover:text-white flex items-center justify-center text-[10px] font-mono cursor-pointer"
        >
          {'{}'}
        </button>

        <button
          type="button"
          title="More options"
          onClick={(e) => {
            e.stopPropagation();
            setMoreOpen((o) => !o);
          }}
          className="w-[19px] h-[18px] rounded-[3px] hover:bg-[#323232] hover:text-white flex items-center justify-center cursor-pointer"
        >
          ⋯
        </button>

        <button
          type="button"
          title="Remove"
          onClick={(e) => {
            e.stopPropagation();
            onRemove(study.instanceId);
          }}
          className="w-[19px] h-[18px] rounded-[3px] hover:bg-[#f23645]/25 hover:text-[#f87171] flex items-center justify-center cursor-pointer"
        >
          ✕
        </button>
      </span>

      {moreOpen && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          className="absolute left-0 top-[21px] z-50 w-[166px] rounded-[5px] bg-[#262626] border border-[#383838] shadow-2xl py-[4px] text-[12px] text-[#e0e3eb]"
        >
          <button
            type="button"
            onClick={() => {
              onDuplicate(study);
              setMoreOpen(false);
            }}
            className="w-full px-[10px] py-[5px] text-left hover:bg-[#323232] cursor-pointer"
          >
            Duplicate study
          </button>
          {onMoveOrder && canMoveUp && (
            <button
              type="button"
              onClick={() => {
                onMoveOrder(study.instanceId, -1);
                setMoreOpen(false);
              }}
              className="w-full px-[10px] py-[5px] text-left hover:bg-[#323232] cursor-pointer"
            >
              Move pane up
            </button>
          )}
          {onMoveOrder && canMoveDown && (
            <button
              type="button"
              onClick={() => {
                onMoveOrder(study.instanceId, 1);
                setMoreOpen(false);
              }}
              className="w-full px-[10px] py-[5px] text-left hover:bg-[#323232] cursor-pointer"
            >
              Move pane down
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onOpenSettings(study.instanceId);
              setMoreOpen(false);
            }}
            className="w-full px-[10px] py-[5px] text-left hover:bg-[#323232] cursor-pointer"
          >
            Settings…
          </button>
        </div>
      )}
    </div>
  );
};

/* ==========================================================================
   Study Settings Modal (Inputs | Style Tabs)
   ========================================================================== */

const STUDY_COLORS = [
  '#2962ff',
  '#38bdf8',
  '#089981',
  '#10b981',
  '#facc15',
  '#f59e0b',
  '#ff6d00',
  '#f23645',
  '#ec4899',
  '#a855f7',
  '#cbd5e1',
  '#ffffff',
];

export const TvStudySettingsModal: React.FC<{
  study: ActiveStudyInstance;
  onUpdate: (updated: ActiveStudyInstance) => void;
  onClose: () => void;
}> = ({ study, onUpdate, onClose }) => {
  const spec = BUILTIN_STUDIES_MAP[study.studyId];
  const [tab, setTab] = useState<'inputs' | 'style'>('inputs');
  const [draftInputs, setDraftInputs] = useState(() => ({ ...study.inputs }));
  const [draftStyles, setDraftStyles] = useState(() => ({ ...study.styles }));

  useEffect(() => {
    setDraftInputs({ ...study.inputs });
    setDraftStyles({ ...study.styles });
  }, [study]);

  if (!spec) return null;

  const applyLive = (
    nextInputs: Record<string, number | string | boolean>,
    nextStyles: Record<string, ActiveStudyPlotStyle>
  ) => {
    onUpdate({
      ...study,
      inputs: nextInputs,
      styles: nextStyles,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${spec.name} settings`}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={onClose}
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[390px] rounded-[6px] bg-[#262626] border border-[#383838] shadow-2xl overflow-hidden text-[#e0e3eb]"
      >
        <div className="h-[46px] px-[18px] flex items-center justify-between border-b border-[#363636]">
          <span className="text-[15.5px] font-semibold text-white">{spec.name}</span>
          <button
            type="button"
            onClick={onClose}
            className="text-[#9ca3af] hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="h-[38px] px-[18px] border-b border-[#363636] flex items-center gap-[18px] text-[13.5px]">
          {(
            [
              ['inputs', 'Inputs'],
              ['style', 'Style'],
            ] as const
          ).map(([tid, lbl]) => (
            <button
              key={tid}
              type="button"
              onClick={() => setTab(tid)}
              className={`relative h-full flex items-center cursor-pointer ${
                tab === tid ? 'text-[#2962ff] font-medium' : 'text-[#b2b5be] hover:text-white'
              }`}
            >
              <span>{lbl}</span>
              {tab === tid && (
                <span className="absolute left-0 right-0 bottom-0 h-[2.5px] rounded-t bg-[#2962ff]" />
              )}
            </button>
          ))}
        </div>

        <div className="p-[18px] space-y-[14px] max-h-[320px] overflow-y-auto xm-scroll-container text-[13px]">
          {tab === 'inputs' &&
            spec.inputs.map((inp) => (
              <div key={inp.key} className="flex items-center justify-between gap-[10px]">
                <span className="text-[#cbd5e1]">{inp.label}</span>
                {inp.type === 'number' && (
                  <input
                    type="number"
                    min={inp.min}
                    max={inp.max}
                    step={inp.step ?? 1}
                    value={Number(draftInputs[inp.key] ?? inp.defaultValue)}
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      if (!Number.isFinite(raw)) return;
                      const clamped = Math.max(
                        inp.min ?? 0.001,
                        Math.min(inp.max ?? 5000, raw)
                      );
                      const next = { ...draftInputs, [inp.key]: clamped };
                      setDraftInputs(next);
                      applyLive(next, draftStyles);
                    }}
                    className="w-[116px] h-[32px] rounded-[5px] bg-[#1a1a1a] border border-[#424242] focus:border-[#2962ff] px-[10px] text-white tabular-nums outline-none"
                  />
                )}
                {inp.type === 'source' && (
                  <select
                    value={String(draftInputs[inp.key] ?? 'close')}
                    onChange={(e) => {
                      const next = { ...draftInputs, [inp.key]: e.target.value };
                      setDraftInputs(next);
                      applyLive(next, draftStyles);
                    }}
                    className="w-[132px] h-[32px] rounded-[5px] bg-[#1a1a1a] border border-[#424242] px-[8px] text-white outline-none"
                  >
                    <option value="close">Close</option>
                    <option value="open">Open</option>
                    <option value="high">High</option>
                    <option value="low">Low</option>
                    <option value="hl2">(H + L)/2</option>
                    <option value="hlc3">(H + L + C)/3</option>
                    <option value="ohlc4">(O + H + L + C)/4</option>
                  </select>
                )}
                {inp.type === 'boolean' && (
                  <input
                    type="checkbox"
                    checked={Boolean(draftInputs[inp.key])}
                    onChange={(e) => {
                      const next = { ...draftInputs, [inp.key]: e.target.checked };
                      setDraftInputs(next);
                      applyLive(next, draftStyles);
                    }}
                    className="w-[16px] h-[16px] accent-[#2962ff] cursor-pointer"
                  />
                )}
              </div>
            ))}

          {tab === 'style' &&
            spec.plots.map((pl) => {
              const cur = draftStyles[pl.key] ?? {
                color: pl.defaultColor,
                lineWidth: pl.defaultWidth ?? 2,
                dash: pl.defaultDash ?? 'solid',
                visible: true,
              };
              return (
                <div key={pl.key} className="space-y-[7px] pb-[10px] border-b border-white/[0.06] last:border-b-0">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-white">{pl.label}</span>
                    <div className="flex items-center gap-[5px]">
                      {([1, 2, 3, 4] as const).map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => {
                            const next = {
                              ...draftStyles,
                              [pl.key]: { ...cur, lineWidth: w },
                            };
                            setDraftStyles(next);
                            applyLive(draftInputs, next);
                          }}
                          className={`px-[7px] h-[24px] rounded-[4px] text-[11.5px] cursor-pointer ${
                            cur.lineWidth === w
                              ? 'bg-[#2962ff] text-white'
                              : 'bg-[#1a1a1a] text-[#b2b5be]'
                          }`}
                        >
                          {w}px
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-[5px] flex-wrap">
                    {STUDY_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          const next = {
                            ...draftStyles,
                            [pl.key]: { ...cur, color: c },
                          };
                          setDraftStyles(next);
                          applyLive(draftInputs, next);
                        }}
                        className={`w-[20px] h-[20px] rounded-[4px] cursor-pointer ${
                          cur.color.toLowerCase() === c.toLowerCase()
                            ? 'ring-2 ring-white scale-105'
                            : 'border border-white/15'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                    <input
                      type="color"
                      value={cur.color}
                      onChange={(e) => {
                        const next = {
                          ...draftStyles,
                          [pl.key]: { ...cur, color: e.target.value },
                        };
                        setDraftStyles(next);
                        applyLive(draftInputs, next);
                      }}
                      className="w-[22px] h-[20px] bg-transparent cursor-pointer"
                    />
                  </div>
                </div>
              );
            })}
        </div>

        <div className="px-[18px] py-[12px] border-t border-[#363636] flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              const reset = createStudyInstance(study.studyId);
              setDraftInputs(reset.inputs);
              setDraftStyles(reset.styles);
              applyLive(reset.inputs, reset.styles);
            }}
            className="text-[12px] text-[#94a3b8] hover:text-white cursor-pointer"
          >
            Defaults
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-[32px] px-[18px] rounded-[5px] bg-[#2962ff] hover:bg-[#1e53e5] text-white font-medium text-[13px] cursor-pointer"
          >
            Ok
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   TradingView Categorized Indicators, Metrics & Strategies Modal
   ========================================================================== */

export const TvIndicatorsLibraryModal: React.FC<{
  activeStudies: ActiveStudyInstance[];
  favoriteStudies: BuiltInStudyId[];
  onToggleFavorite: (id: BuiltInStudyId) => void;
  onAddStudy: (id: BuiltInStudyId, presetInputs?: Record<string, number | string | boolean>, color?: string) => void;
  onRemoveStudyInstance: (instanceId: string) => void;
  onClose: () => void;
}> = ({
  activeStudies,
  favoriteStudies,
  onToggleFavorite,
  onAddStudy,
  onRemoveStudyInstance,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<'All' | 'Favorites' | 'Active' | StudyCategory>('All');

  const quickPresets: {
    label: string;
    studyId: BuiltInStudyId;
    inputs: Record<string, number>;
    color: string;
  }[] = [
    { label: 'EMA 9 (Scalping)', studyId: 'ema', inputs: { length: 9 }, color: '#38bdf8' },
    { label: 'EMA 20 (Short Trend)', studyId: 'ema', inputs: { length: 20 }, color: '#2962ff' },
    { label: 'EMA 50 (Medium Trend)', studyId: 'ema', inputs: { length: 50 }, color: '#10b981' },
    { label: 'EMA 200 (Institutional)', studyId: 'ema', inputs: { length: 200 }, color: '#f43f5e' },
    { label: 'SMA 200 (Daily Benchmark)', studyId: 'sma', inputs: { length: 200 }, color: '#eab308' },
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BUILTIN_STUDIES.filter((s) => {
      if (cat === 'Favorites' && !favoriteStudies.includes(s.id)) return false;
      if (cat === 'Active' && !activeStudies.some((a) => a.studyId === s.id)) return false;
      if (cat !== 'All' && cat !== 'Favorites' && cat !== 'Active' && s.category !== cat) {
        return false;
      }
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.shortTitle.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [activeStudies, cat, favoriteStudies, query]);

  const categories: ('All' | 'Favorites' | 'Active' | StudyCategory)[] = [
    'All',
    'Favorites',
    'Active',
    'Volume',
    'Oscillators',
    'Trend',
    'Volatility',
    'Momentum',
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Indicators, Metrics & Strategies"
      onMouseDown={(e) => e.stopPropagation()}
      onClick={onClose}
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[620px] rounded-[8px] bg-[#262626] border border-[#383838] shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="h-[48px] px-[18px] flex items-center justify-between border-b border-[#363636]">
          <span className="text-[16px] font-semibold text-white">
            Indicators, Metrics &amp; Strategies
          </span>
          <button
            type="button"
            onClick={onClose}
            className="w-[28px] h-[28px] rounded-[4px] hover:bg-[#323232] text-[#9ca3af] hover:text-white flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="p-[10px] border-b border-[#363636]">
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search indicators (e.g. Volume, RSI, MACD, Bollinger, Ichimoku, SuperTrend)..."
            className="w-full h-[36px] rounded-[6px] bg-[#161a25] border border-white/10 focus:border-[#2962ff] px-[12px] text-[13px] text-white placeholder-[#787b86] outline-none"
          />
        </div>

        <div className="flex h-[360px] min-h-0">
          {/* Left Category Sidebar */}
          <div className="w-[156px] shrink-0 border-r border-[#363636] py-[6px] overflow-y-auto xm-scroll-container">
            {categories.map((c) => {
              const active = cat === c;
              const badge =
                c === 'Active'
                  ? activeStudies.length
                  : c === 'Favorites'
                    ? favoriteStudies.length
                    : null;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCat(c)}
                  className={`w-full h-[34px] px-[14px] flex items-center justify-between text-left text-[13px] cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#2962ff] text-white font-medium'
                      : 'text-[#d1d4dc] hover:bg-[#323232]'
                  }`}
                >
                  <span>{c}</span>
                  {badge !== null && badge > 0 && (
                    <span
                      className={`text-[11px] px-[5px] rounded-full ${
                        active ? 'bg-white/20 text-white' : 'bg-white/10 text-[#94a3b8]'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Study List */}
          <div className="flex-1 overflow-y-auto xm-scroll-container divide-y divide-white/[0.05]">
            {cat === 'Active' && activeStudies.length > 0 && (
              <div className="py-[4px]">
                <div className="px-[14px] py-[4px] text-[10.5px] font-semibold uppercase tracking-wider text-[#8c8c8c]">
                  ACTIVE ON CHART ({activeStudies.length})
                </div>
                {activeStudies.map((a) => (
                  <div
                    key={a.instanceId}
                    className="px-[14px] h-[36px] flex items-center justify-between text-[13px] text-white hover:bg-[#323232]"
                  >
                    <span>{formatStudyTitle(a, true)}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveStudyInstance(a.instanceId)}
                      className="text-[11.5px] text-[#f87171] hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            {cat === 'All' && !query.trim() && (
              <div className="px-[14px] py-[8px] flex items-center gap-[6px] flex-wrap bg-[#1f2430]/50">
                <span className="text-[10.5px] uppercase tracking-wider text-[#8c8c8c] mr-[2px]">
                  Quick:
                </span>
                {quickPresets.map((qp) => (
                  <button
                    key={qp.label}
                    type="button"
                    onClick={() => onAddStudy(qp.studyId, qp.inputs, qp.color)}
                    className="px-[8px] py-[3px] rounded-[4px] bg-[#303646] hover:bg-[#2962ff] text-[11.5px] text-[#e2e8f0] hover:text-white cursor-pointer transition-colors"
                  >
                    + {qp.label.split(' (')[0]}
                  </button>
                ))}
              </div>
            )}

            {filtered.map((s) => {
              const count = activeStudies.filter((a) => a.studyId === s.id).length;
              const starred = favoriteStudies.includes(s.id);
              return (
                <div
                  key={s.id}
                  onClick={() => onAddStudy(s.id)}
                  className="group px-[14px] py-[9px] flex items-center justify-between hover:bg-[#323232] cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-[10px] min-w-0">
                    <button
                      type="button"
                      title={starred ? 'Remove from favorites' : 'Add to favorites'}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(s.id);
                      }}
                      className={`w-[20px] h-[20px] flex items-center justify-center shrink-0 cursor-pointer ${
                        starred
                          ? 'text-[#f59e0b]'
                          : 'text-[#64748b] opacity-40 group-hover:opacity-100 hover:text-white'
                      }`}
                    >
                      ★
                    </button>
                    <div className="min-w-0">
                      <div className="text-[13.5px] text-[#e2e8f0] group-hover:text-white truncate">
                        {s.name}
                      </div>
                      <div className="text-[11px] text-[#8c8c8c] flex items-center gap-[6px]">
                        <span>{s.shortTitle}</span>
                        <span>•</span>
                        <span>{s.pane === 'sub' ? 'Lower Pane Oscillator' : 'Main Chart Overlay'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-[8px] shrink-0">
                    {count > 0 && (
                      <span className="px-[6px] py-[1px] rounded-full bg-[#2962ff]/25 text-[#60a5fa] text-[11px] font-semibold">
                        {count} active
                      </span>
                    )}
                    <span className="text-[12px] text-[#60a5fa] font-medium">+ Add</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
