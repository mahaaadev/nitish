import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { BINANCE_SYMBOL_BY_ID, useLiveMarketFeed } from '../context/LiveMarketFeedContext';
import type { PortfolioPosition } from '../data/dashboardData';
import type { PendingOrderItem, PriceAlertItem } from '../types/navigation';
import {
  MARKET_INSTRUMENTS,
  findInstrumentBySymbol,
  formatPrice,
  generateOhlcSeries,
  type MarketInstrument,
  type Timeframe,
} from '../data/marketsData';
import { computePositionPnlUsd, parseMoneyValue, resolvePositionUnits } from '../utils/accountMath';
import type { ChartOverlayLine } from './TradingViewRealChart';

export type ChartEngineMode = 'tv-sdk' | 'tv-live' | 'xm-custom';

export const CHART_ENGINE_STORAGE_KEY = 'xm_chart_engine_mode_v2';
const CL_SAVED_CHARTS_KEY = 'xm_tv_cl_saved_charts_v1';

/* ==========================================================================
   Exact XM Dark Theme (#0f172a) CSS Custom Properties for Charting Library v27
   ========================================================================== */

const XM_TV_CSS_VARS: Record<string, string> = {
  '--tv-color-pane-background': '#0f172a',
  '--tv-color-platform-background': '#283750',
  '--tv-color-toolbar-divider-background': '#434958',
  '--tv-color-toolbar-button-text': '#d1d4dc',
  '--tv-color-toolbar-button-text-hover': '#ffffff',
  '--tv-color-toolbar-button-background-hover': '#1c273d',
  '--tv-color-toolbar-button-background-expanded': '#1c273d',
  '--tv-color-toolbar-button-background-clicked': '#253350',
  '--tv-color-toolbar-button-text-clicked': '#ffffff',
  '--tv-color-toolbar-button-text-active': '#2962ff',
  '--tv-color-toolbar-button-text-active-hover': '#5384ff',
  '--tv-color-toolbar-toggle-button-background-active': '#2962ff',
  '--tv-color-toolbar-toggle-button-background-active-hover': '#1e53e5',
  '--tv-color-toolbar-save-layout-loader': '#2962ff',
  '--tv-color-item-active-text': '#2962ff',
  '--tv-color-popup-background': '#182135',
  '--tv-color-popup-element-text': '#e2e8f0',
  '--tv-color-popup-element-text-hover': '#ffffff',
  '--tv-color-popup-element-background-hover': '#232f48',
  '--tv-color-popup-element-background-active': '#2962ff',
  '--tv-color-popup-element-text-active': '#ffffff',
  '--tv-color-popup-element-divider-background': '#253048',
  '--tv-color-popup-element-secondary-text': '#94a3b8',
  '--tv-color-popup-element-hint-text': '#64758b',
  '--tv-color-popup-element-toolbox-text': '#94a3b8',
  '--tv-color-popup-element-toolbox-text-hover': '#ffffff',
  '--tv-color-popup-element-toolbox-background-hover': '#2a3754',
  '--tv-color-popup-element-toolbox-text-active-hover': '#ffffff',
  '--tv-color-popup-element-toolbox-background-active-hover': '#1e53e5',
};

/* ==========================================================================
   Map XM Symbols -> Official TradingView Exchange:Ticker for tv.js Live Mode
   ========================================================================== */

const EXPLICIT_TV_SYMBOL_MAP: Record<string, string> = {
  'gold-i': 'OANDA:XAUUSD',
  'gold24-7': 'OANDA:XAUUSD',
  'gold24-7-i': 'OANDA:XAUUSD',
  'silver-i': 'OANDA:XAGUSD',
  xaueur: 'OANDA:XAUEUR',
  xaujpy: 'OANDA:XAUJPY',
  xptusd: 'OANDA:XPTUSD',
  xpdusd: 'OANDA:XPDUSD',
  btcusd: 'BINANCE:BTCUSDT',
  ethusd: 'BINANCE:ETHUSDT',
  solusd: 'BINANCE:SOLUSDT',
  fetusd: 'BINANCE:FETUSDT',
  lrcusd: 'BINANCE:LRCUSDT',
  sandusd: 'BINANCE:SANDUSDT',
  zecusd: 'BINANCE:ZECUSDT',
  atomusd: 'BINANCE:ATOMUSDT',
  eurusd: 'FX:EURUSD',
  gbpusd: 'FX:GBPUSD',
  usdjpy: 'FX:USDJPY',
  gbpjpy: 'FX:GBPJPY',
  audcad: 'FX:AUDCAD',
  audusd: 'FX:AUDUSD',
  eurjpy: 'FX:EURJPY',
  usdcad: 'FX:USDCAD',
  usdchf: 'FX:USDCHF',
  usdzar: 'OANDA:USDZAR',
  usdmxn: 'OANDA:USDMXN',
  us100cash: 'CAPITALCOM:US100',
  us30cash: 'CAPITALCOM:US30',
  us500cash: 'CAPITALCOM:US500',
  us500: 'CAPITALCOM:US500',
  jp225cash: 'TVC:NI225',
  ger40cash: 'XETR:DAX',
  oilcash: 'TVC:USOIL',
  brentcash: 'TVC:UKOIL',
  ngascash: 'TVC:NG1!',
  vix: 'TVC:VIX',
  nvidia: 'NASDAQ:NVDA',
  tesla: 'NASDAQ:TSLA',
  apple: 'NASDAQ:AAPL',
  netflix: 'NASDAQ:NFLX',
  intel: 'NASDAQ:INTC',
  microsoft: 'NASDAQ:MSFT',
  amazon: 'NASDAQ:AMZN',
  google: 'NASDAQ:GOOGL',
  facebook: 'NASDAQ:META',
  micron: 'NASDAQ:MU',
  'etf-spy': 'AMEX:SPY',
  'etf-qqq': 'NASDAQ:QQQ',
};

export function mapXmInstrumentToTvSymbol(instrument: MarketInstrument): string {
  const byId = EXPLICIT_TV_SYMBOL_MAP[instrument.id.toLowerCase()];
  if (byId) return byId;

  const clean = instrument.symbol
    .trim()
    .replace(/\.i#$/i, '')
    .replace(/Cash#$/i, '')
    .replace(/#$/i, '')
    .toUpperCase();

  if (instrument.category === 'Forex' && /^[A-Z]{6}$/.test(clean)) {
    return `FX:${clean}`;
  }
  if (instrument.category === 'Crypto') {
    if (clean.endsWith('USD')) {
      return `BINANCE:${clean}T`;
    }
    return `COINBASE:${clean}`;
  }
  if (instrument.category === 'Stocks') {
    return `NASDAQ:${clean}`;
  }
  if (clean.startsWith('XAU') || clean.startsWith('XAG')) {
    return `OANDA:${clean}`;
  }
  return clean;
}

/* ==========================================================================
   Custom XM Datafeed (IDatafeedChartApi) for Self-Hosted Charting Library v27
   ========================================================================== */

interface TvBar {
  time: number; // Unix ms
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

interface TvSymbolInfo {
  name: string;
  ticker: string;
  description: string;
  type: string;
  session: string;
  timezone: string;
  exchange: string;
  listed_exchange: string;
  format: 'price';
  minmov: number;
  pricescale: number;
  has_intraday: boolean;
  intraday_multipliers: string[];
  has_weekly_and_monthly: boolean;
  supported_resolutions: string[];
  volume_precision: number;
  data_status: 'streaming';
}

interface TvPeriodParams {
  from: number; // Unix sec
  to: number; // Unix sec
  countBack?: number;
  firstDataRequest?: boolean;
}

interface ActiveRealtimeSub {
  symbolId: string;
  resolution: string;
  lastBar: TvBar | null;
  callback: (bar: TvBar) => void;
}

const SUPPORTED_RESOLUTIONS = [
  '1',
  '2',
  '3',
  '5',
  '10',
  '15',
  '30',
  '45',
  '60',
  '120',
  '180',
  '240',
  '1D',
  '1W',
  '1M',
];

function resolutionToBackendInterval(res: string): { interval: string; fallbackTf: Timeframe } {
  switch (res) {
    case '1':
      return { interval: '1m', fallbackTf: '1m' };
    case '2':
      return { interval: '2m', fallbackTf: '1m' };
    case '3':
      return { interval: '3m', fallbackTf: '5m' };
    case '5':
      return { interval: '5m', fallbackTf: '5m' };
    case '10':
      return { interval: '10m', fallbackTf: '15m' };
    case '15':
      return { interval: '15m', fallbackTf: '15m' };
    case '30':
      return { interval: '30m', fallbackTf: '15m' };
    case '45':
      return { interval: '45m', fallbackTf: '1H' };
    case '60':
      return { interval: '1h', fallbackTf: '1H' };
    case '120':
      return { interval: '2h', fallbackTf: '1H' };
    case '180':
      return { interval: '3h', fallbackTf: '4H' };
    case '240':
      return { interval: '4h', fallbackTf: '4H' };
    case '1W':
    case 'W':
      return { interval: '1W', fallbackTf: '1W' };
    case '1M':
    case 'M':
      return { interval: '1M', fallbackTf: '1W' };
    case '1D':
    case 'D':
    default:
      return { interval: '1D', fallbackTf: '1D' };
  }
}

function resolutionBucketMs(res: string): number {
  switch (res) {
    case '1':
      return 60_000;
    case '2':
      return 120_000;
    case '3':
      return 180_000;
    case '5':
      return 300_000;
    case '10':
      return 600_000;
    case '15':
      return 900_000;
    case '30':
      return 1_800_000;
    case '45':
      return 2_700_000;
    case '60':
      return 3_600_000;
    case '120':
      return 7_200_000;
    case '180':
      return 10_800_000;
    case '240':
      return 14_400_000;
    case '1W':
    case 'W':
      return 7 * 86_400_000;
    case '1M':
    case 'M':
      return 30 * 86_400_000;
    case '1D':
    case 'D':
    default:
      return 86_400_000;
  }
}

function resolutionToBinanceInterval(res: string): string {
  switch (res) {
    case '1':
    case '2':
      return '1m';
    case '3':
      return '3m';
    case '5':
      return '5m';
    case '10':
    case '15':
      return '15m';
    case '30':
    case '45':
      return '30m';
    case '60':
      return '1h';
    case '120':
      return '2h';
    case '180':
    case '240':
      return '4h';
    case '1W':
    case 'W':
      return '1w';
    case '1M':
    case 'M':
      return '1M';
    case '1D':
    case 'D':
    default:
      return '1d';
  }
}

async function fetchHistoricalBarsForXm(
  inst: MarketInstrument,
  resolution: string
): Promise<TvBar[]> {
  const { interval, fallbackTf } = resolutionToBackendInterval(resolution);
  const binanceSym = BINANCE_SYMBOL_BY_ID[inst.id];
  let fallbackBackendBars: TvBar[] | null = null;

  // 1. Try XM MT5 Farm / Yahoo live-candles backend bridge first (so XM MT5 candles win for all symbols)
  try {
    const res = await fetch(
      `/api/live-candles?id=${encodeURIComponent(inst.id)}&interval=${encodeURIComponent(interval)}`,
      { cache: 'no-store' }
    );
    if (res.ok) {
      const data = (await res.json()) as {
        source?: 'xm-mt5' | 'yahoo' | 'none';
        candles?: {
          time: number;
          open: number;
          high: number;
          low: number;
          close: number;
          volume?: number;
        }[];
      };
      if (Array.isArray(data.candles) && data.candles.length > 0) {
        const mapped = data.candles
          .map((c) => ({
            time: c.time < 1e12 ? c.time * 1000 : c.time,
            open: Number(c.open),
            high: Number(c.high),
            low: Number(c.low),
            close: Number(c.close),
            volume: typeof c.volume === 'number' ? c.volume : undefined,
          }))
          .sort((a, b) => a.time - b.time);
        if (data.source === 'xm-mt5' || !binanceSym) {
          return mapped;
        }
        fallbackBackendBars = mapped;
      }
    }
  } catch {
    // fall through
  }

  // 2. Direct Binance REST klines fallback for crypto symbols when XM MT5 feed isn't configured
  if (binanceSym) {
    try {
      const bInt = resolutionToBinanceInterval(resolution);
      const res = await fetch(
        `https://api.binance.com/api/v3/klines?symbol=${binanceSym}&interval=${bInt}&limit=1000`
      );
      if (res.ok) {
        const rows = (await res.json()) as unknown[][];
        if (Array.isArray(rows) && rows.length > 0) {
          return rows.map((r) => ({
            time: Number(r[0]),
            open: Number(r[1]),
            high: Number(r[2]),
            low: Number(r[3]),
            close: Number(r[4]),
            volume: Number(r[5]) || 0,
          }));
        }
      }
    } catch {
      // fall through
    }
  }

  if (fallbackBackendBars) return fallbackBackendBars;

  // 3. Deterministic local OHLC series anchored to current XM bid
  const series = generateOhlcSeries(inst, fallbackTf);
  return series
    .map((c) => ({
      time: c.timestampMs,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }))
    .sort((a, b) => a.time - b.time);
}

/* ==========================================================================
   localStorage Save/Load Adapter for Self-Hosted Charting Library Layouts
   ========================================================================== */

function createLocalSaveLoadAdapter() {
  const readAll = (): Record<string, unknown>[] => {
    try {
      const raw = window.localStorage.getItem(CL_SAVED_CHARTS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };
  const writeAll = (list: Record<string, unknown>[]) => {
    try {
      window.localStorage.setItem(CL_SAVED_CHARTS_KEY, JSON.stringify(list));
    } catch {
      // ignore quota
    }
  };

  return {
    getAllCharts: () => Promise.resolve(readAll()),
    removeChart: (id: string | number) => {
      writeAll(readAll().filter((c) => String(c.id) !== String(id)));
      return Promise.resolve();
    },
    saveChart: (chartData: Record<string, unknown>) => {
      const list = readAll();
      const id = chartData.id ? String(chartData.id) : `xm-chart-${Date.now()}`;
      const entry = {
        ...chartData,
        id,
        timestamp: Math.floor(Date.now() / 1000),
      };
      const next = [entry, ...list.filter((c) => String(c.id) !== id)];
      writeAll(next);
      return Promise.resolve(id);
    },
    getChartContent: (id: string | number) => {
      const found = readAll().find((c) => String(c.id) === String(id));
      return Promise.resolve(String(found?.content ?? '{}'));
    },
    getAllStudyTemplates: () => Promise.resolve([]),
    removeStudyTemplate: () => Promise.resolve(),
    saveStudyTemplate: () => Promise.resolve(),
    getStudyTemplateContent: () => Promise.resolve('{}'),
  };
}

/* ==========================================================================
   Script Loaders (tv.js Hosted & /charting_library/ Self-Hosted SDK v27)
   ========================================================================== */

interface TvPositionLineApi {
  setText: (t: string) => TvPositionLineApi;
  setPrice: (p: number) => TvPositionLineApi;
  setQuantity: (q: string) => TvPositionLineApi;
  setDirection?: (dir: 'buy' | 'sell') => TvPositionLineApi;
  setBodyFont?: (font: string) => TvPositionLineApi;
  setQuantityFont?: (font: string) => TvPositionLineApi;
  setQuantityTextColor?: (c: string) => TvPositionLineApi;
  setBodyBackgroundColor: (c: string) => TvPositionLineApi;
  setBodyBorderColor: (c: string) => TvPositionLineApi;
  setBodyTextColor?: (c: string) => TvPositionLineApi;
  setQuantityBackgroundColor?: (c: string) => TvPositionLineApi;
  setQuantityBorderColor?: (c: string) => TvPositionLineApi;
  setCloseButtonBorderColor?: (c: string) => TvPositionLineApi;
  setCloseButtonBackgroundColor?: (c: string) => TvPositionLineApi;
  setCloseButtonIconColor?: (c: string) => TvPositionLineApi;
  setReverseButtonBorderColor?: (c: string) => TvPositionLineApi;
  setReverseButtonBackgroundColor?: (c: string) => TvPositionLineApi;
  setReverseButtonIconColor?: (c: string) => TvPositionLineApi;
  setLineColor: (c: string) => TvPositionLineApi;
  setLineStyle?: (s: number) => TvPositionLineApi;
  setLineWidth?: (w: number) => TvPositionLineApi;
  setLineLength?: (val: number, unit?: 'percentage' | 'pixel') => TvPositionLineApi;
  setExtendLeft?: (extend: boolean) => TvPositionLineApi;
  onClose?: (cb: () => void) => TvPositionLineApi;
  onModify?: (cb: () => void) => TvPositionLineApi;
  onReverse?: (cb: () => void) => TvPositionLineApi;
  _xmOnTp?: () => void;
  _xmOnSl?: () => void;
  remove: () => void;
}

interface TvOrderLineApi {
  getPrice: () => number;
  setText: (t: string) => TvOrderLineApi;
  setPrice: (p: number) => TvOrderLineApi;
  setQuantity?: (q: string) => TvOrderLineApi;
  setQuantityTextColor?: (c: string) => TvOrderLineApi;
  setBodyFont?: (font: string) => TvOrderLineApi;
  setQuantityFont?: (font: string) => TvOrderLineApi;
  setBodyBackgroundColor?: (c: string) => TvOrderLineApi;
  setBodyBorderColor?: (c: string) => TvOrderLineApi;
  setBodyTextColor?: (c: string) => TvOrderLineApi;
  setQuantityBackgroundColor?: (c: string) => TvOrderLineApi;
  setQuantityBorderColor?: (c: string) => TvOrderLineApi;
  setCancelButtonBackgroundColor?: (c: string) => TvOrderLineApi;
  setCancelButtonBorderColor?: (c: string) => TvOrderLineApi;
  setCancelButtonIconColor?: (c: string) => TvOrderLineApi;
  setLineColor: (c: string) => TvOrderLineApi;
  setLineStyle: (s: number) => TvOrderLineApi;
  setLineLength?: (val: number, unit?: 'percentage' | 'pixel') => TvOrderLineApi;
  setExtendLeft?: (extend: boolean) => TvOrderLineApi;
  onMove?: (cb: () => void) => TvOrderLineApi;
  onCancel?: (cb: () => void) => TvOrderLineApi;
  remove: () => void;
}

interface TvActiveChartApi {
  symbol?: () => string;
  resolution?: () => string;
  setSymbol?: (sym: string, cb?: () => void) => void;
  setResolution?: (res: string, cb?: () => void) => void;
  onSymbolChanged?: () => { subscribe: (ctx: null, cb: () => void) => void };
  onIntervalChanged?: () => {
    subscribe: (
      ctx: null,
      cb: (interval: string, timeframeObj?: { timeframe?: unknown }) => void
    ) => void;
  };
  onSeriesTimeframe?: () => {
    subscribe: (
      ctx: null,
      cb: (from: number, to: number, timeframe: unknown) => void
    ) => void;
  };
  createPositionLine?: () => TvPositionLineApi;
  createOrderLine?: () => TvOrderLineApi;
}

interface TvWidgetInstance {
  remove?: () => void;
  onChartReady?: (cb: () => void) => void;
  setCSSCustomProperty?: (name: string, value: string) => void;
  applyOverrides?: (overrides: Record<string, unknown>) => void;
  setTimeFrame?: (tf: {
    val: { type: 'period-back'; value: string };
    res: string;
  }) => void;
  subscribe?: (
    event: string,
    cb: (params: { price?: number; symbol?: string | null }) => void
  ) => void;
  unsubscribe?: (
    event: string,
    cb: (params: { price?: number; symbol?: string | null }) => void
  ) => void;
  activeChart?: () => TvActiveChartApi;
}

declare global {
  interface Window {
    TradingView?: {
      widget: new (config: Record<string, unknown>) => TvWidgetInstance;
    };
  }
}

type TvWidgetConstructor = NonNullable<Window['TradingView']>['widget'];

let tvJsPromise: Promise<TvWidgetConstructor | null> | null = null;
let cachedHostedWidgetCtor: TvWidgetConstructor | null = null;
let cachedSdkWidgetCtor: TvWidgetConstructor | null = null;

function ensureHostedTvJsLoaded(): Promise<TvWidgetConstructor | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (cachedHostedWidgetCtor) return Promise.resolve(cachedHostedWidgetCtor);
  if (tvJsPromise) return tvJsPromise;

  tvJsPromise = new Promise<TvWidgetConstructor | null>((resolve) => {
    const existing = document.getElementById('xm-hosted-tv-js') as HTMLScriptElement | null;
    if (existing) {
      if (cachedHostedWidgetCtor) {
        resolve(cachedHostedWidgetCtor);
        return;
      }
      existing.addEventListener(
        'load',
        () => {
          cachedHostedWidgetCtor = window.TradingView?.widget ?? null;
          resolve(cachedHostedWidgetCtor);
        },
        { once: true }
      );
      existing.addEventListener('error', () => resolve(null), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.id = 'xm-hosted-tv-js';
    script.src = 'https://s3.tradingview.com/tv.js';
    script.async = true;
    script.onload = () => {
      cachedHostedWidgetCtor = window.TradingView?.widget ?? null;
      resolve(cachedHostedWidgetCtor);
    };
    script.onerror = () => {
      tvJsPromise = null;
      resolve(null);
    };
    document.head.appendChild(script);
  });

  return tvJsPromise;
}

const CL_CACHE_BUST = 'v=20261230v5';

export type ChartRangePeriodKey = '1H' | '1D' | '1W' | '1M' | '3M' | '1Y' | 'MAX';

function normalizeTvTimeframeToRangeKey(raw: unknown): ChartRangePeriodKey | null {
  const str =
    typeof raw === 'string'
      ? raw
      : raw && typeof raw === 'object' && 'value' in raw
        ? String((raw as { value?: unknown }).value ?? '')
        : '';
  const u = str.trim().toUpperCase();
  switch (u) {
    case '1H':
    case '1 HOUR':
      return '1H';
    case '1D':
    case '1 DAY':
      return '1D';
    case '1W':
    case '7D':
    case '1 WEEK':
      return '1W';
    case '1M':
    case '1 MONTH':
      return '1M';
    case '3M':
    case '3 MONTHS':
      return '3M';
    case '1Y':
    case '12M':
    case '1 YEAR':
      return '1Y';
    case 'MAX':
    case '50Y':
    case '600M':
    case 'ALL':
    case 'ALL TIME':
      return 'MAX';
    default:
      return null;
  }
}

function purgeStaleTradingViewIntervalStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k || k.startsWith('xm_')) continue;
      if (
        k.startsWith('tradingview.') ||
        k.startsWith('tvlocalstorage.') ||
        k.includes('chartproperties') ||
        k.includes('lastUsedTimeBasedResolution') ||
        k.includes('lastUsedRangeResolution')
      ) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // ignore storage access restrictions
  }
}

const SELF_HOSTED_CANDIDATE_PATHS = [
  `/charting_library/charting_library.standalone.js?${CL_CACHE_BUST}`,
  `/charting_library/charting_library.js?${CL_CACHE_BUST}`,
];

async function probeSelfHostedChartingLibrary(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  for (const candidate of SELF_HOSTED_CANDIDATE_PATHS) {
    try {
      const res = await fetch(candidate, { method: 'HEAD', cache: 'no-store' });
      const contentType = res.headers.get('content-type') ?? '';
      if (res.ok && /javascript|ecmascript/i.test(contentType)) {
        return candidate;
      }
    } catch {
      // ignore
    }
  }
  return null;
}

function loadSelfHostedScript(src: string): Promise<TvWidgetConstructor | null> {
  if (cachedSdkWidgetCtor) return Promise.resolve(cachedSdkWidgetCtor);
  return new Promise((resolve) => {
    const id = 'xm-self-hosted-cl-js';
    const existing = document.getElementById(id) as HTMLScriptElement | null;
    if (existing) {
      existing.remove();
    }
    const script = document.createElement('script');
    script.id = id;
    script.src = src;
    script.async = true;
    script.onload = () => {
      cachedSdkWidgetCtor = window.TradingView?.widget ?? null;
      resolve(cachedSdkWidgetCtor);
    };
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });
}

/* ==========================================================================
   Props & Component: TradingViewNativeHost
   ========================================================================== */

export interface TradingViewNativeHostProps {
  mode: 'tv-live' | 'tv-sdk';
  instrument: MarketInstrument;
  showQuickOverlay?: boolean;
  onQuickOrder?: (side: 'buy' | 'sell') => void;
  onQuickOrderAtPrice?: (price: number) => void;
  onIntervalChange?: (interval: string) => void;
  onRangeChange?: (range: ChartRangePeriodKey | null) => void;
  onOneHourBasePrice?: (symbolId: string, basePrice: number) => void;
  positionOverlay?: {
    entryPrice: number;
    label: string;
    isProfit: boolean;
  };
  extraPriceLines?: ChartOverlayLine[];
  symbolPositions?: PortfolioPosition[];
  symbolPendingOrders?: PendingOrderItem[];
  symbolPriceAlerts?: PriceAlertItem[];
  onSelectInstrument?: (inst: MarketInstrument) => void;
  onSetPositionTpSl?: (
    posId: string,
    patch: { tpPrice?: number | null; slPrice?: number | null }
  ) => void;
  onEditPositionTpSl?: (posId: string) => void;
  onReversePosition?: (posId: string) => void;
  onClosePosition?: (posId: string) => void;
  lineSyncRevision?: number;
  onUpdatePendingOrder?: (
    orderId: string,
    patch: {
      triggerPrice?: string;
      orderType?: 'Buy Limit' | 'Buy Stop' | 'Sell Limit' | 'Sell Stop';
      tpPrice?: number | null;
      slPrice?: number | null;
    }
  ) => void;
  onCancelPendingOrder?: (orderId: string) => void;
  onUpdatePriceAlert?: (alertId: string, targetPrice: string) => void;
  onRemovePriceAlert?: (alertId: string) => void;
  onSwitchMode: (mode: ChartEngineMode) => void;
  onToast?: (msg: string) => void;
}

export const TradingViewNativeHost: React.FC<TradingViewNativeHostProps> = ({
  mode,
  instrument,
  showQuickOverlay = false,
  onQuickOrder,
  onQuickOrderAtPrice,
  onIntervalChange,
  onRangeChange,
  onOneHourBasePrice,
  positionOverlay,
  extraPriceLines = [],
  symbolPositions = [],
  symbolPendingOrders = [],
  symbolPriceAlerts = [],
  onSelectInstrument,
  onSetPositionTpSl,
  onEditPositionTpSl,
  onReversePosition,
  onClosePosition,
  lineSyncRevision = 0,
  onUpdatePendingOrder,
  onCancelPendingOrder,
  onUpdatePriceAlert,
  onRemovePriceAlert,
  onSwitchMode,
  onToast,
}) => {
  const reactUid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const containerId = `xm_tv_container_${reactUid}`;

  const { getInstrument, setFocusedSymbolId } = useLiveMarketFeed();
  const getInstrumentRef = useRef(getInstrument);
  getInstrumentRef.current = getInstrument;
  const onSelectInstrumentRef = useRef(onSelectInstrument);
  onSelectInstrumentRef.current = onSelectInstrument;
  const onQuickOrderAtPriceRef = useRef(onQuickOrderAtPrice);
  onQuickOrderAtPriceRef.current = onQuickOrderAtPrice;
  const onIntervalChangeRef = useRef(onIntervalChange);
  onIntervalChangeRef.current = onIntervalChange;
  const onRangeChangeRef = useRef(onRangeChange);
  onRangeChangeRef.current = onRangeChange;
  const onOneHourBasePriceRef = useRef(onOneHourBasePrice);
  onOneHourBasePriceRef.current = onOneHourBasePrice;
  const onToastRef = useRef(onToast);
  onToastRef.current = onToast;
  const activeInstrumentRef = useRef(instrument);
  activeInstrumentRef.current = instrument;
  const initialSymbolRef = useRef(instrument.symbol);

  const [status, setStatus] = useState<'loading' | 'ready' | 'missing-sdk' | 'error'>('loading');
  const [chartReady, setChartReady] = useState(false);
  const [probeTick, setProbeTick] = useState(0);

  const subsRef = useRef<Map<string, ActiveRealtimeSub>>(new Map());
  const lastHistoryBarRef = useRef<Map<string, TvBar>>(new Map());
  const widgetInstanceRef = useRef<TvWidgetInstance | null>(null);
  const drawnLinesRef = useRef<{ remove: () => void }[]>([]);
  const posLinesMapRef = useRef<
    Map<
      string,
      {
        pLine: TvPositionLineApi;
        tpLine?: TvOrderLineApi;
        slLine?: TvOrderLineApi;
      }
    >
  >(new Map());
  const prevLineSyncRevRef = useRef<number>(lineSyncRevision);
  const prevSymbolForLinesRef = useRef<string>(instrument.symbol);

  const tvLiveSymbol = useMemo(() => mapXmInstrumentToTvSymbol(instrument), [instrument]);

  // Keep backend MT5 Farm focused on the active chart symbol for 130ms priority tick streaming
  useEffect(() => {
    setFocusedSymbolId(instrument.id);
  }, [instrument.id, setFocusedSymbolId]);

  // Stream live XM MT5 ticks into active Charting Library subscribers
  useEffect(() => {
    if (mode !== 'tv-sdk' || subsRef.current.size === 0) return;
    subsRef.current.forEach((sub) => {
      const liveInst = getInstrument(sub.symbolId);
      if (!liveInst || !(liveInst.bid > 0)) return;
      const bucket = resolutionBucketMs(sub.resolution);
      const nowBucket = Math.floor(Date.now() / bucket) * bucket;
      const price = liveInst.bid;
      if (!sub.lastBar) {
        const seeded = lastHistoryBarRef.current.get(`${sub.symbolId}:${sub.resolution}`);
        if (seeded) {
          sub.lastBar = { ...seeded };
        }
      }
      if (!sub.lastBar || nowBucket > sub.lastBar.time) {
        const openPx = sub.lastBar ? sub.lastBar.close : price;
        const nextBar: TvBar = {
          time: nowBucket,
          open: openPx,
          high: Math.max(openPx, price),
          low: Math.min(openPx, price),
          close: price,
        };
        sub.lastBar = nextBar;
        lastHistoryBarRef.current.set(`${sub.symbolId}:${sub.resolution}`, nextBar);
        sub.callback(nextBar);
      } else {
        const updated: TvBar = {
          ...sub.lastBar,
          high: Math.max(sub.lastBar.high, price),
          low: Math.min(sub.lastBar.low, price),
          close: price,
        };
        sub.lastBar = updated;
        lastHistoryBarRef.current.set(`${sub.symbolId}:${sub.resolution}`, updated);
        sub.callback(updated);
      }
    });
  }, [mode, instrument.bid, instrument.ask, getInstrument]);

  const buildXmDatafeed = useCallback(() => {
    return {
      onReady: (cb: (cfg: Record<string, unknown>) => void) => {
        window.setTimeout(() => {
          cb({
            supported_resolutions: SUPPORTED_RESOLUTIONS,
            supports_marks: false,
            supports_timescale_marks: false,
            supports_time: true,
            exchanges: [{ value: 'XM', name: 'XM Global', desc: 'XM MT5 Live Datafeed' }],
            symbols_types: [
              { name: 'All', value: '' },
              { name: 'Forex', value: 'forex' },
              { name: 'Crypto', value: 'crypto' },
              { name: 'Commodities', value: 'commodity' },
              { name: 'Indices', value: 'index' },
              { name: 'Stocks', value: 'stock' },
            ],
          });
        }, 0);
      },
      getServerTime: (cb: (unixSec: number) => void) => {
        cb(Math.floor(Date.now() / 1000));
      },
      searchSymbols: (
        userInput: string,
        _exchange: string,
        symbolType: string,
        onResult: (items: Record<string, string>[]) => void
      ) => {
        const q = userInput.trim().toLowerCase();
        const matches = MARKET_INSTRUMENTS.filter((m) => {
          if (symbolType) {
            const mappedType =
              m.category === 'Commodities'
                ? 'commodity'
                : m.category === 'Indices'
                  ? 'index'
                  : m.category === 'Stocks'
                    ? 'stock'
                    : m.category.toLowerCase();
            if (mappedType !== symbolType.toLowerCase()) return false;
          }
          return (
            !q ||
            m.symbol.toLowerCase().includes(q) ||
            m.name.toLowerCase().includes(q) ||
            m.id.toLowerCase().includes(q)
          );
        })
          .slice(0, 48)
          .map((m) => ({
            symbol: m.symbol,
            full_name: `XM:${m.symbol}`,
            description: m.name,
            exchange: 'XM',
            ticker: m.symbol,
            type:
              m.category === 'Commodities'
                ? 'commodity'
                : m.category === 'Indices'
                  ? 'index'
                  : m.category === 'Stocks'
                    ? 'stock'
                    : m.category.toLowerCase(),
          }));
        onResult(matches);
      },
      resolveSymbol: (
        symbolName: string,
        onResolve: (info: TvSymbolInfo) => void,
        onError: (reason: string) => void
      ) => {
        const cleanName = symbolName.replace(/^XM:/i, '');
        const found =
          getInstrumentRef.current(cleanName) ?? findInstrumentBySymbol(cleanName);
        if (!found) {
          window.setTimeout(() => onError('Symbol not found'), 0);
          return;
        }
        const info: TvSymbolInfo = {
          name: found.chartTitle || found.name,
          ticker: found.symbol,
          description: found.chartTitle || found.name,
          type:
            found.category === 'Commodities'
              ? 'commodity'
              : found.category === 'Indices'
                ? 'index'
                : found.category === 'Stocks'
                  ? 'stock'
                  : found.category.toLowerCase(),
          session: '24x7',
          timezone: 'Europe/Athens',
          exchange: '',
          listed_exchange: '',
          format: 'price',
          minmov: 1,
          pricescale: Math.pow(10, Math.max(0, Math.min(6, found.decimals))),
          has_intraday: true,
          intraday_multipliers: ['1', '2', '3', '5', '10', '15', '30', '60', '120', '180', '240'],
          has_weekly_and_monthly: true,
          supported_resolutions: SUPPORTED_RESOLUTIONS,
          volume_precision: 0,
          data_status: 'streaming',
        };
        window.setTimeout(() => onResolve(info), 0);
      },
      getBars: async (
        symbolInfo: TvSymbolInfo,
        resolution: string,
        periodParams: TvPeriodParams,
        onHistoryCallback: (bars: TvBar[], meta: { noData: boolean }) => void,
        onError: (err: string) => void
      ) => {
        try {
          const inst =
            getInstrumentRef.current(symbolInfo.ticker) ??
            findInstrumentBySymbol(symbolInfo.ticker);
          const allBars = await fetchHistoricalBarsForXm(inst, resolution);
          if (allBars.length > 0) {
            const latest = allBars[allBars.length - 1];
            lastHistoryBarRef.current.set(`${inst.id}:${resolution}`, { ...latest });
            if ((resolution === '1' || resolution === '5') && allBars.length >= 2) {
              const targetTs = latest.time - 3_600_000;
              let refBar = allBars[0];
              for (let i = allBars.length - 1; i >= 0; i--) {
                if (allBars[i].time <= targetTs) {
                  refBar = allBars[i];
                  break;
                }
              }
              if (refBar && Number.isFinite(refBar.open) && refBar.open > 0) {
                onOneHourBasePriceRef.current?.(inst.id, refBar.open);
              }
            }
          }

          const fromMs = periodParams.from * 1000;
          const toMs = periodParams.to * 1000;

          if (periodParams.firstDataRequest) {
            onHistoryCallback(allBars, { noData: allBars.length === 0 });
            return;
          }

          // When scrolling left past our 1,000-bar MT5 window, return noData: true cleanly so CL stops paginating
          if (allBars.length > 0 && toMs <= allBars[0].time) {
            onHistoryCallback([], { noData: true });
            return;
          }

          const filtered = allBars.filter((b) => b.time >= fromMs && b.time < toMs);
          onHistoryCallback(filtered, { noData: filtered.length === 0 });
        } catch (err) {
          onError(err instanceof Error ? err.message : 'Failed to load bars');
        }
      },
      subscribeBars: (
        symbolInfo: TvSymbolInfo,
        resolution: string,
        onRealtimeCallback: (bar: TvBar) => void,
        subscriberUID: string
      ) => {
        const inst =
          getInstrumentRef.current(symbolInfo.ticker) ??
          findInstrumentBySymbol(symbolInfo.ticker);
        const seeded = lastHistoryBarRef.current.get(`${inst.id}:${resolution}`) ?? null;
        subsRef.current.set(subscriberUID, {
          symbolId: inst.id,
          resolution,
          lastBar: seeded ? { ...seeded } : null,
          callback: onRealtimeCallback,
        });
      },
      unsubscribeBars: (subscriberUID: string) => {
        subsRef.current.delete(subscriberUID);
      },
    };
  }, []);

  // Mount Self-Hosted Charting Library v27 ONCE (switching symbols uses activeChart().setSymbol without iframe reload)
  useEffect(() => {
    if (mode !== 'tv-sdk') return;
    let cancelled = false;
    let tzCleanup: (() => void) | null = null;
    setStatus('loading');
    setChartReady(false);

    const cleanupWidget = () => {
      if (tzCleanup) {
        tzCleanup();
        tzCleanup = null;
      }
      posLinesMapRef.current.forEach((entry) => {
        try {
          entry.pLine.remove();
        } catch {}
        try {
          entry.tpLine?.remove();
        } catch {}
        try {
          entry.slLine?.remove();
        } catch {}
      });
      posLinesMapRef.current.clear();
      drawnLinesRef.current.forEach((l) => {
        try {
          l.remove();
        } catch {
          // ignore
        }
      });
      drawnLinesRef.current = [];
      subsRef.current.clear();
      setChartReady(false);

      if (widgetInstanceRef.current?.remove) {
        try {
          widgetInstanceRef.current.remove();
        } catch {
          // ignore
        }
      }
      widgetInstanceRef.current = null;
      const el = document.getElementById(containerId);
      if (el) el.innerHTML = '';
    };

    (async () => {
      const sdkPath = await probeSelfHostedChartingLibrary();
      if (cancelled) return;
      if (!sdkPath) {
        cleanupWidget();
        setStatus('missing-sdk');
        return;
      }

      const SdkWidget = await loadSelfHostedScript(sdkPath);
      if (cancelled) return;
      if (!SdkWidget) {
        setStatus('error');
        return;
      }

      cleanupWidget();
      purgeStaleTradingViewIntervalStorage();
      try {
        const widget = new SdkWidget({
          autosize: true,
          symbol: initialSymbolRef.current,
          interval: '1',
          container: containerId,
          container_id: containerId,
          datafeed: buildXmDatafeed(),
          library_path: '/charting_library/',
          locale: 'en',
          timezone: 'Europe/Athens',
          theme: 'dark',
          toolbar_bg: '#0f172a',
          custom_font_family: "'Poppins', sans-serif",
          custom_css_url: `/charting_library/xm-theme.css?${CL_CACHE_BUST}`,
          loading_screen: {
            backgroundColor: '#0f172a',
            foregroundColor: '#2962ff',
          },
          disabled_features: [
            'use_localstorage_for_settings',
            // XM already provides the symbol header & fullscreen button directly above the chart
            'header_symbol_search',
            'symbol_search_hot_key',
            'header_quick_search',
            'header_fullscreen_button',
            // Hide calendar Go-To-Date icon next to 1H..MAX time frames (matches live my.xm.com)
            'go_to_date',
            // Keep main pane clean on initial open (Volume remains available in fx Indicators)
            'create_volume_indicator_by_default',
            // Keep Left Drawing Rail ending cleanly at the Trash Remove button without bottom clipping
            'show_object_tree',
            'hide_object_tree_and_price_scale_exchange_label',
            'display_market_status',
            // Hide floating [- + < > reset] navigation overlay on chart hover (matches live my.xm.com)
            'control_bar',
          ],
          enabled_features: [
            'study_templates',
            'header_compare',
            'side_toolbar_in_fullscreen_mode',
            'header_in_fullscreen_mode',
            // Native (+) quick-order circle button next to crosshair price badge on right price scale
            'chart_crosshair_menu',
          ],
          time_frames: [
            { text: '1h', resolution: '1', description: '1 Hour', title: '1H' },
            { text: '1d', resolution: '5', description: '1 Day', title: '1D' },
            { text: '1w', resolution: '60', description: '1 Week', title: '1W' },
            { text: '1m', resolution: '1D', description: '1 Month', title: '1M' },
            { text: '3m', resolution: '1D', description: '3 Months', title: '3M' },
            { text: '1y', resolution: '1D', description: '1 Year', title: '1Y' },
            { text: '50y', resolution: '1M', description: 'All', title: 'MAX' },
          ],
          save_load_adapter: createLocalSaveLoadAdapter(),
          custom_formatters: {
            priceFormatterFactory: (symbolInfo: { pricescale?: number } | null) => {
              const scale = symbolInfo?.pricescale ?? 100;
              const decimals = Math.max(0, Math.min(6, Math.round(Math.log10(Math.max(1, scale)))));
              return {
                format: (price: number) => {
                  if (!Number.isFinite(price)) return '';
                  return price.toLocaleString('en-US', {
                    minimumFractionDigits: decimals,
                    maximumFractionDigits: decimals,
                  });
                },
              };
            },
          },
          overrides: {
            'paneProperties.background': '#0f172a',
            'paneProperties.backgroundGradientStartColor': '#0f172a',
            'paneProperties.backgroundGradientEndColor': '#0f172a',
            'paneProperties.backgroundType': 'solid',
            'paneProperties.vertGridProperties.color': '#1c2538',
            'paneProperties.horzGridProperties.color': '#1c2538',
            'paneProperties.crossHairProperties.color': '#9ba0aa',
            'paneProperties.legendProperties.showExchange': false,
            'paneProperties.legendProperties.showStudyArguments': true,
            'scalesProperties.backgroundColor': '#0f172a',
            'scalesProperties.textColor': '#e2e8f0',
            'scalesProperties.lineColor': '#0f172a',
            // White current-market-price axis tag & dotted price line (matches live my.xm.com 3,562.62 pill)
            'mainSeriesProperties.priceLineColor': '#ffffff',
            'mainSeriesProperties.priceLineWidth': 1,
            'mainSeriesProperties.candleStyle.upColor': '#089981',
            'mainSeriesProperties.candleStyle.downColor': '#f23645',
            'mainSeriesProperties.candleStyle.borderUpColor': '#089981',
            'mainSeriesProperties.candleStyle.borderDownColor': '#f23645',
            'mainSeriesProperties.candleStyle.wickUpColor': '#089981',
            'mainSeriesProperties.candleStyle.wickDownColor': '#f23645',
            'mainSeriesProperties.hollowCandleStyle.upColor': '#089981',
            'mainSeriesProperties.hollowCandleStyle.downColor': '#f23645',
            'mainSeriesProperties.hollowCandleStyle.borderUpColor': '#089981',
            'mainSeriesProperties.hollowCandleStyle.borderDownColor': '#f23645',
            'mainSeriesProperties.hollowCandleStyle.wickUpColor': '#089981',
            'mainSeriesProperties.hollowCandleStyle.wickDownColor': '#f23645',
            'mainSeriesProperties.haStyle.upColor': '#089981',
            'mainSeriesProperties.haStyle.downColor': '#f23645',
            'mainSeriesProperties.haStyle.borderUpColor': '#089981',
            'mainSeriesProperties.haStyle.borderDownColor': '#f23645',
            'mainSeriesProperties.haStyle.wickUpColor': '#089981',
            'mainSeriesProperties.haStyle.wickDownColor': '#f23645',
            'mainSeriesProperties.barStyle.upColor': '#089981',
            'mainSeriesProperties.barStyle.downColor': '#f23645',
            'mainSeriesProperties.areaStyle.linecolor': '#2962ff',
            'mainSeriesProperties.lineStyle.color': '#2962ff',
          },
          studies_overrides: {
            'volume.volume.color.0': 'rgba(242, 54, 69, 0.38)',
            'volume.volume.color.1': 'rgba(8, 153, 129, 0.38)',
          },
        });

        widgetInstanceRef.current = widget;
        widget.onChartReady?.(() => {
          if (cancelled) return;
          // Enforce every single XM CSS custom property programmatically as well
          for (const [k, v] of Object.entries(XM_TV_CSS_VARS)) {
            try {
              widget.setCSSCustomProperty?.(k, v);
            } catch {
              // ignore
            }
          }

          // Two-way sync: selecting a symbol inside TradingView's top-left search updates XM Watchlist & Order Ticket
          const chart = widget.activeChart?.();
          chart?.onSymbolChanged?.()?.subscribe(null, () => {
            const rawSym = chart.symbol?.() ?? '';
            const clean = rawSym.replace(/^XM:/i, '');
            const matched =
              getInstrumentRef.current(clean) ?? findInstrumentBySymbol(clean);
            if (matched && onSelectInstrumentRef.current) {
              onSelectInstrumentRef.current(matched);
            }
          });

          // Default boot keeps TradingView's natural ~130-bar (2h) 1m view with unhighlighted 1H button and • 1 Day in Symbol Header
          const curRes = String(chart?.resolution?.() || '1');
          if (curRes !== '1' && chart?.setResolution) {
            chart.setResolution('1');
          }
          onIntervalChangeRef.current?.('1');
          onRangeChangeRef.current?.(null);

          chart?.onIntervalChanged?.()?.subscribe(
            null,
            (nextInterval: string, timeframeObj?: { timeframe?: unknown }) => {
              if (nextInterval) {
                onIntervalChangeRef.current?.(String(nextInterval));
              }
              const mappedRange = normalizeTvTimeframeToRangeKey(timeframeObj?.timeframe);
              onRangeChangeRef.current?.(mappedRange);
            }
          );

          chart?.onSeriesTimeframe?.()?.subscribe(null, (_sym, _res, tf) => {
            const mappedRange = normalizeTvTimeframeToRangeKey(tf);
            if (mappedRange) {
              onRangeChangeRef.current?.(mappedRange);
            }
          });

          // Wire crosshair (+) quick-order circle button on right price scale
          widget.subscribe?.('onPlusClick', (params) => {
            const rawPx = params?.price;
            if (typeof rawPx !== 'number' || !Number.isFinite(rawPx) || rawPx <= 0) return;
            const curInst = activeInstrumentRef.current;
            const rounded = Number(rawPx.toFixed(curInst.decimals));
            if (onQuickOrderAtPriceRef.current) {
              onQuickOrderAtPriceRef.current(rounded);
            } else {
              onToastRef.current?.(
                `Order price selected: ${formatPrice(rounded, curInst.decimals)}`
              );
            }
          });

          // Strip parentheses around UTC+2 in bottom clock ("18:17:17 (UTC+2)" -> "18:17:17 UTC+2") & sync bottom 1H..MAX clicks
          try {
            const hostEl = document.getElementById(containerId);
            const iframeDoc = hostEl?.querySelector('iframe')?.contentDocument;
            if (iframeDoc?.body) {
              const stripTzParens = () => {
                const root =
                  iframeDoc.querySelector('[data-name="time-zone-menu"]') ?? iframeDoc.body;
                if (!root) return;
                const walker = iframeDoc.createTreeWalker(root, 4);
                let node = walker.nextNode();
                while (node) {
                  const val = node.nodeValue ?? '';
                  if (/\(UTC[^)]*\)/.test(val)) {
                    node.nodeValue = val.replace(/\((UTC[^)]*)\)/g, '$1');
                  }
                  node = walker.nextNode();
                }
              };
              stripTzParens();
              const tzObs = new MutationObserver(stripTzParens);
              tzObs.observe(iframeDoc.body, {
                subtree: true,
                childList: true,
                characterData: true,
              });
              const tzTimer = window.setInterval(stripTzParens, 500);

              const onIframeClickCapture = (ev: MouseEvent) => {
                const target = ev.target as Element | null;
                if (!target?.closest) return;
                const rangeBtn = target.closest(
                  '[data-name^="date-range-tab-"], [data-name="date-ranges-tabs"] button'
                );
                if (rangeBtn) {
                  const attrVal = rangeBtn
                    .getAttribute('data-name')
                    ?.replace(/^date-range-tab-/i, '');
                  const mapped =
                    normalizeTvTimeframeToRangeKey(attrVal) ??
                    normalizeTvTimeframeToRangeKey(rangeBtn.textContent ?? '');
                  if (mapped) {
                    onRangeChangeRef.current?.(mapped);
                  }
                  return;
                }
                const topIntervalBtn = target.closest(
                  '#header-toolbar-intervals button, [data-name="menu-inner"] [data-value]'
                );
                if (topIntervalBtn && !target.closest('[data-name="date-ranges-menu"]')) {
                  const dv = topIntervalBtn.getAttribute('data-value');
                  if (dv && SUPPORTED_RESOLUTIONS.includes(dv)) {
                    onRangeChangeRef.current?.(null);
                  }
                }
              };
              iframeDoc.addEventListener('click', onIframeClickCapture, true);

              tzCleanup = () => {
                tzObs.disconnect();
                window.clearInterval(tzTimer);
                iframeDoc.removeEventListener('click', onIframeClickCapture, true);
              };
            }
          } catch {
            // ignore cross-frame edge cases
          }

          setChartReady(true);
          setStatus('ready');
        });
      } catch {
        setStatus('error');
      }
    })();

    return () => {
      cancelled = true;
      cleanupWidget();
    };
  }, [mode, containerId, buildXmDatafeed, probeTick]);

  // Smooth symbol switching on existing Charting Library instance (zero iframe reload)
  useEffect(() => {
    initialSymbolRef.current = instrument.symbol;
    if (mode !== 'tv-sdk' || !chartReady) return;
    const chart = widgetInstanceRef.current?.activeChart?.();
    if (!chart?.setSymbol) return;
    const currentSym = (chart.symbol?.() ?? '').replace(/^XM:/i, '');
    const matchedCurrent =
      (currentSym ? getInstrumentRef.current(currentSym) : undefined) ??
      (currentSym ? findInstrumentBySymbol(currentSym) : undefined);
    if (
      currentSym.toLowerCase() !== instrument.symbol.toLowerCase() &&
      matchedCurrent?.id !== instrument.id
    ) {
      chart.setSymbol(instrument.symbol);
    }
  }, [mode, chartReady, instrument.symbol]);

  // Hosted tv.js fallback mode
  useEffect(() => {
    if (mode !== 'tv-live') return;
    let cancelled = false;
    setStatus('loading');

    const cleanupHosted = () => {
      if (widgetInstanceRef.current?.remove) {
        try {
          widgetInstanceRef.current.remove();
        } catch {
          // ignore
        }
      }
      widgetInstanceRef.current = null;
      const el = document.getElementById(containerId);
      if (el) el.innerHTML = '';
    };

    (async () => {
      const HostedWidget = await ensureHostedTvJsLoaded();
      if (cancelled) return;
      if (!HostedWidget) {
        setStatus('error');
        return;
      }
      cleanupHosted();
      try {
        const widget = new HostedWidget({
          autosize: true,
          symbol: tvLiveSymbol,
          interval: '1',
          timezone: 'Europe/Athens',
          theme: 'dark',
          style: '1',
          locale: 'en',
          backgroundColor: '#0f172a',
          gridColor: 'rgba(26, 36, 56, 0.9)',
          toolbar_bg: '#0f172a',
          enable_publishing: false,
          hide_top_toolbar: false,
          hide_side_toolbar: false,
          hide_legend: false,
          allow_symbol_change: true,
          withdateranges: true,
          save_image: true,
          container_id: containerId,
        });
        widgetInstanceRef.current = widget;
        setStatus('ready');
      } catch {
        setStatus('error');
      }
    })();

    return () => {
      cancelled = true;
      cleanupHosted();
    };
  }, [mode, tvLiveSymbol, containerId, probeTick]);

  // Sync Open Positions (with Close/Reverse + draggable TP/SL), Pending Orders, Price Alerts & Preview Lines onto CL v27
  useEffect(() => {
    if (mode !== 'tv-sdk' || !chartReady) return;
    const chart = widgetInstanceRef.current?.activeChart?.();
    if (!chart) return;

    const forceRecreate =
      prevLineSyncRevRef.current !== lineSyncRevision ||
      prevSymbolForLinesRef.current.toLowerCase() !== instrument.symbol.toLowerCase();
    prevLineSyncRevRef.current = lineSyncRevision;
    prevSymbolForLinesRef.current = instrument.symbol;

    if (forceRecreate) {
      posLinesMapRef.current.forEach((entry) => {
        try {
          entry.pLine.remove();
        } catch {}
        try {
          entry.tpLine?.remove();
        } catch {}
        try {
          entry.slLine?.remove();
        } catch {}
      });
      posLinesMapRef.current.clear();
    }

    drawnLinesRef.current.forEach((l) => {
      try {
        l.remove();
      } catch {
        // ignore
      }
    });
    drawnLinesRef.current = [];

    const TV_PILL_BODY_FONT = "12px 'Poppins', sans-serif";
    const TV_PILL_QTY_FONT = "600 12px 'Poppins', sans-serif";

    const formatAbsUnitsBadge = (rawUnits: number): string => {
      const safe = Number.isFinite(rawUnits) && rawUnits > 0 ? rawUnits : 1;
      if (safe >= 100) return Math.round(safe).toLocaleString('en-US');
      if (Number.isInteger(safe)) return safe.toFixed(1);
      return String(Number(safe.toFixed(4)));
    };

    const resolvePosAbsUnits = (pos: PortfolioPosition): number =>
      resolvePositionUnits(pos.quantityFull, instrument, undefined, pos.units);

    const formatXmPositionUnits = (pos: PortfolioPosition): string => {
      const absStr = formatAbsUnitsBadge(resolvePosAbsUnits(pos));
      // Live my.xm.com shows signed negative quantity on SELL pills ("[ -1,000 | -0.10 USD | × ]")
      return pos.direction === 'sell' ? `-${absStr}` : absStr;
    };

    const formatXmSignedUsdPill = (pnlNum: number): { text: string; color: string } => {
      const absVal = Math.abs(pnlNum);
      if (absVal < 0.005) {
        return { text: '0.00 USD', color: '#94a3b8' };
      }
      const numStr = absVal.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      return pnlNum > 0
        ? { text: `+ ${numStr} USD`, color: '#22ab94' }
        : { text: `- ${numStr} USD`, color: '#f23645' };
    };

    const XM_TRADING_LINE_LENGTH_PCT = 7.5;

    // 1. Live Open Positions matching live my.xm.com 1:1 (step_56_shot_1, step_64_shot_3, step_66_shot_2, step_104_shot_1):
    //    BUY = Royal Blue (#2962ff), SELL = Crimson Red (#f23645) with signed "-1,000", solid 1px full-width line
    //    Update existing PositionLine / TP / SL primitives IN PLACE across live 130ms ticks so hover [ TP | SL ] and drags never flicker!
    const activePosIds = new Set<string>();
    if (symbolPositions.length > 0 && chart.createPositionLine) {
      for (const pos of symbolPositions) {
        const entry = pos.entryPrice;
        if (typeof entry !== 'number' || !Number.isFinite(entry) || entry <= 0) continue;
        activePosIds.add(pos.id);
        try {
          const isBuy = pos.direction === 'buy';
          const sideAccent = isBuy ? '#2962ff' : '#f23645';
          const posUnits = resolvePosAbsUnits(pos);
          const unsignedQtyBadge = formatAbsUnitsBadge(posUnits);
          const signedQtyBadge = formatXmPositionUnits(pos);
          const rawPnlVal = parseMoneyValue(pos.pnl);
          const { text: pnlLabel, color: pnlTextColor } = formatXmSignedUsdPill(rawPnlVal);

          let record = posLinesMapRef.current.get(pos.id);
          if (!record) {
            const created = chart.createPositionLine();
            created.setDirection?.(pos.direction);
            created.setBodyFont?.(TV_PILL_BODY_FONT);
            created.setQuantityFont?.(TV_PILL_QTY_FONT);
            created.setQuantityTextColor?.('#ffffff');
            created
              .setBodyBackgroundColor('#0f172a')
              .setBodyBorderColor(sideAccent)
              .setLineColor(sideAccent);
            created.setLineStyle?.(0);
            created.setLineWidth?.(1);
            created.setLineLength?.(XM_TRADING_LINE_LENGTH_PCT, 'percentage');
            created.setExtendLeft?.(true);
            created.setQuantityBackgroundColor?.(sideAccent);
            created.setQuantityBorderColor?.(sideAccent);
            created.setCloseButtonBackgroundColor?.('#0f172a');
            created.setCloseButtonBorderColor?.(sideAccent);
            created.setCloseButtonIconColor?.(sideAccent);
            record = { pLine: created };
            posLinesMapRef.current.set(pos.id, record);
          }

          const pLine = record.pLine;
          pLine
            .setPrice(entry)
            .setQuantity(signedQtyBadge)
            .setText(pnlLabel);
          pLine.setBodyTextColor?.(pnlTextColor);

          if (onEditPositionTpSl) {
            pLine.onModify?.(() => onEditPositionTpSl(pos.id));
          }
          // Wire [ TP | SL ] hover quick-action buttons on PositionPaneView:
          // Clicking TP or SL spawns an interactive draggable TP/SL order line on the chart (or opens editor if already set)
          pLine._xmOnTp = () => {
            const hasTp = typeof pos.tpPrice === 'number' && pos.tpPrice > 0;
            if (!hasTp && onSetPositionTpSl) {
              const liveInst = getInstrumentRef.current(pos.symbol) ?? instrument;
              const spread = Math.max(
                Math.pow(10, -instrument.decimals),
                Math.abs((liveInst.ask || entry) - (liveInst.bid || entry))
              );
              const offset = Math.max(spread * 12, entry * 0.0025);
              const refPx = isBuy
                ? Math.max(entry, liveInst.ask || entry)
                : Math.min(entry, liveInst.bid || entry);
              const nextTp = Number(
                Math.max(
                  Math.pow(10, -instrument.decimals),
                  isBuy ? refPx + offset : refPx - offset
                ).toFixed(instrument.decimals)
              );
              onSetPositionTpSl(pos.id, { tpPrice: nextTp });
            } else if (onEditPositionTpSl) {
              onEditPositionTpSl(pos.id);
            }
          };
          pLine._xmOnSl = () => {
            const hasSl = typeof pos.slPrice === 'number' && pos.slPrice > 0;
            if (!hasSl && onSetPositionTpSl) {
              const liveInst = getInstrumentRef.current(pos.symbol) ?? instrument;
              const spread = Math.max(
                Math.pow(10, -instrument.decimals),
                Math.abs((liveInst.ask || entry) - (liveInst.bid || entry))
              );
              const offset = Math.max(spread * 12, entry * 0.0025);
              const refPx = isBuy
                ? Math.min(entry, liveInst.bid || entry)
                : Math.max(entry, liveInst.ask || entry);
              const nextSl = Number(
                Math.max(
                  Math.pow(10, -instrument.decimals),
                  isBuy ? refPx - offset : refPx + offset
                ).toFixed(instrument.decimals)
              );
              onSetPositionTpSl(pos.id, { slPrice: nextSl });
            } else if (onEditPositionTpSl) {
              onEditPositionTpSl(pos.id);
            }
          };
          if (onClosePosition) {
            pLine.onClose?.(() => onClosePosition(pos.id));
          }

          // Draggable TP line matching step_64_shot_2 & step_64_shot_3:
          // Outlined green (#22ab94) dark pill "[ 1,000 | + 1.94 USD | × ]", solid 1px line
          if (
            typeof pos.tpPrice === 'number' &&
            pos.tpPrice > 0 &&
            chart.createOrderLine
          ) {
            const tpColor = '#22ab94';
            const estTpPnl = computePositionPnlUsd({
              entryPrice: entry,
              exitPrice: pos.tpPrice,
              direction: pos.direction,
              units: posUnits,
              symbol: pos.symbol,
              lookupInstrument: getInstrumentRef.current,
            });
            const tpPnlFmt = formatXmSignedUsdPill(estTpPnl);
            if (!record.tpLine) {
              const tpLine = chart.createOrderLine();
              tpLine.setBodyFont?.(TV_PILL_BODY_FONT);
              tpLine.setQuantityFont?.(TV_PILL_BODY_FONT);
              tpLine.setLineColor(tpColor).setLineStyle(0);
              tpLine.setLineLength?.(XM_TRADING_LINE_LENGTH_PCT, 'percentage');
              tpLine.setExtendLeft?.(true);
              tpLine.setQuantityTextColor?.(tpColor);
              tpLine.setBodyBackgroundColor?.('#0f172a');
              tpLine.setBodyBorderColor?.(tpColor);
              tpLine.setBodyTextColor?.(tpColor);
              tpLine.setQuantityBackgroundColor?.('#0f172a');
              tpLine.setQuantityBorderColor?.(tpColor);
              tpLine.setCancelButtonBackgroundColor?.('#0f172a');
              tpLine.setCancelButtonBorderColor?.(tpColor);
              tpLine.setCancelButtonIconColor?.(tpColor);
              record.tpLine = tpLine;
            }
            const tpLine = record.tpLine;
            tpLine.setPrice(pos.tpPrice).setText(tpPnlFmt.text);
            tpLine.setQuantity?.(unsignedQtyBadge);
            if (onSetPositionTpSl) {
              tpLine.onMove?.(() => {
                const nextTp = Number(tpLine.getPrice().toFixed(instrument.decimals));
                onSetPositionTpSl(pos.id, { tpPrice: nextTp });
              });
              tpLine.onCancel?.(() => {
                onSetPositionTpSl(pos.id, { tpPrice: null });
              });
            }
          } else if (record.tpLine) {
            try {
              record.tpLine.remove();
            } catch {}
            record.tpLine = undefined;
          }

          // Draggable SL line matching step_64_shot_3 & step_66_shot_2:
          // Outlined amber/orange (#e89b25) dark pill "[ 1,000 | - 0.46 USD | × ]", solid 1px line
          if (
            typeof pos.slPrice === 'number' &&
            pos.slPrice > 0 &&
            chart.createOrderLine
          ) {
            const slColor = '#e89b25';
            const estSlPnl = computePositionPnlUsd({
              entryPrice: entry,
              exitPrice: pos.slPrice,
              direction: pos.direction,
              units: posUnits,
              symbol: pos.symbol,
              lookupInstrument: getInstrumentRef.current,
            });
            const slPnlFmt = formatXmSignedUsdPill(estSlPnl);
            if (!record.slLine) {
              const slLine = chart.createOrderLine();
              slLine.setBodyFont?.(TV_PILL_BODY_FONT);
              slLine.setQuantityFont?.(TV_PILL_BODY_FONT);
              slLine.setLineColor(slColor).setLineStyle(0);
              slLine.setLineLength?.(XM_TRADING_LINE_LENGTH_PCT, 'percentage');
              slLine.setExtendLeft?.(true);
              slLine.setQuantityTextColor?.(slColor);
              slLine.setBodyBackgroundColor?.('#0f172a');
              slLine.setBodyBorderColor?.(slColor);
              slLine.setBodyTextColor?.(slColor);
              slLine.setQuantityBackgroundColor?.('#0f172a');
              slLine.setQuantityBorderColor?.(slColor);
              slLine.setCancelButtonBackgroundColor?.('#0f172a');
              slLine.setCancelButtonBorderColor?.(slColor);
              slLine.setCancelButtonIconColor?.(slColor);
              record.slLine = slLine;
            }
            const slLine = record.slLine;
            slLine.setPrice(pos.slPrice).setText(slPnlFmt.text);
            slLine.setQuantity?.(unsignedQtyBadge);
            if (onSetPositionTpSl) {
              slLine.onMove?.(() => {
                const nextSl = Number(slLine.getPrice().toFixed(instrument.decimals));
                onSetPositionTpSl(pos.id, { slPrice: nextSl });
              });
              slLine.onCancel?.(() => {
                onSetPositionTpSl(pos.id, { slPrice: null });
              });
            }
          } else if (record.slLine) {
            try {
              record.slLine.remove();
            } catch {}
            record.slLine = undefined;
          }
        } catch {
          // ignore if unsupported
        }
      }
    }

    // Remove closed / other-symbol position lines cleanly
    Array.from(posLinesMapRef.current.entries()).forEach(([id, entry]) => {
      if (!activePosIds.has(id)) {
        try {
          entry.pLine.remove();
        } catch {}
        try {
          entry.tpLine?.remove();
        } catch {}
        try {
          entry.slLine?.remove();
        } catch {}
        posLinesMapRef.current.delete(id);
      }
    });

    if (symbolPositions.length === 0 && positionOverlay && chart.createPositionLine) {
      try {
        const color = positionOverlay.isProfit ? '#089981' : '#f23645';
        const line = chart.createPositionLine();
        line
          .setPrice(positionOverlay.entryPrice)
          .setText(positionOverlay.label)
          .setBodyBackgroundColor('#0f172a')
          .setBodyBorderColor(color)
          .setLineColor(color);
        drawnLinesRef.current.push({ remove: () => line.remove() });
      } catch {
        // ignore
      }
    }

    // 2. Draggable Pending Orders matching live step_68_shot_2:
    //    Outlined dark pill "[ 1,000 | LMT | × ]" (or STP), solid 1px line, blue-bordered price-axis badge
    if (chart.createOrderLine && symbolPendingOrders.length > 0) {
      for (const ord of symbolPendingOrders) {
        const px = Number(String(ord.triggerPrice).replace(/,/g, ''));
        if (!Number.isFinite(px) || px <= 0) continue;
        try {
          const isBuyOrd = ord.direction === 'buy';
          const c = isBuyOrd ? '#2962ff' : '#f23645';
          const textTone = isBuyOrd ? '#60a5fa' : '#f87171';
          const ordUnits = resolvePositionUnits(
            ord.quantityFull,
            instrument,
            undefined,
            ord.units
          );
          const absOrdQty = formatAbsUnitsBadge(ordUnits);
          const signedOrdQty = isBuyOrd ? absOrdQty : `-${absOrdQty}`;
          const shortType = /stop/i.test(ord.orderType ?? '') ? 'STP' : 'LMT';

          const oLine = chart.createOrderLine();
          oLine.setBodyFont?.(TV_PILL_BODY_FONT);
          oLine.setQuantityFont?.(TV_PILL_BODY_FONT);
          oLine
            .setPrice(px)
            .setText(shortType)
            .setLineColor(c)
            .setLineStyle(0);
          oLine.setLineLength?.(XM_TRADING_LINE_LENGTH_PCT, 'percentage');
          oLine.setExtendLeft?.(true);
          oLine.setQuantity?.(signedOrdQty);
          oLine.setQuantityTextColor?.(textTone);
          oLine.setBodyBackgroundColor?.('#0f172a');
          oLine.setBodyBorderColor?.(c);
          oLine.setBodyTextColor?.(textTone);
          oLine.setQuantityBackgroundColor?.('#0f172a');
          oLine.setQuantityBorderColor?.(c);
          oLine.setCancelButtonBackgroundColor?.('#0f172a');
          oLine.setCancelButtonBorderColor?.(c);
          oLine.setCancelButtonIconColor?.(textTone);
          if (onUpdatePendingOrder) {
            oLine.onMove?.(() => {
              const nextPx = formatPrice(oLine.getPrice(), instrument.decimals);
              onUpdatePendingOrder(ord.id, { triggerPrice: nextPx });
            });
          }
          if (onCancelPendingOrder) {
            oLine.onCancel?.(() => onCancelPendingOrder(ord.id));
          }
          drawnLinesRef.current.push({ remove: () => oLine.remove() });
        } catch {
          // ignore
        }
      }
    }

    // 3. Draggable Price Alerts
    if (chart.createOrderLine && symbolPriceAlerts.length > 0) {
      for (const al of symbolPriceAlerts) {
        const px = Number(String(al.targetPrice).replace(/,/g, ''));
        if (!Number.isFinite(px) || px <= 0) continue;
        try {
          const aLine = chart.createOrderLine();
          aLine
            .setPrice(px)
            .setText(`Alert · ${formatPrice(px, instrument.decimals)}`)
            .setLineColor('#f59e0b')
            .setLineStyle(1);
          aLine.setQuantity?.('🔔');
          aLine.setBodyBackgroundColor?.('#0f172a');
          aLine.setBodyBorderColor?.('#f59e0b');
          aLine.setBodyTextColor?.('#fbbf24');
          aLine.setQuantityBackgroundColor?.('#f59e0b');
          aLine.setQuantityBorderColor?.('#f59e0b');
          if (onUpdatePriceAlert) {
            aLine.onMove?.(() => {
              const nextPx = formatPrice(aLine.getPrice(), instrument.decimals);
              onUpdatePriceAlert(al.id, nextPx);
            });
          }
          if (onRemovePriceAlert) {
            aLine.onCancel?.(() => onRemovePriceAlert(al.id));
          }
          drawnLinesRef.current.push({ remove: () => aLine.remove() });
        } catch {
          // ignore
        }
      }
    }

    // 4. Ticket Preview Lines (e.g. unsaved Limit Trigger / TP / SL preview while editing order ticket)
    if (chart.createOrderLine && extraPriceLines.length > 0) {
      for (const pl of extraPriceLines) {
        // Avoid duplicating lines already rendered from symbolPositions / symbolPendingOrders
        if (pl.id.startsWith('pos-') || pl.id.startsWith('ord-')) continue;
        try {
          const ordLine = chart.createOrderLine();
          ordLine
            .setPrice(pl.price)
            .setText(pl.label)
            .setLineColor(pl.color)
            .setLineStyle(pl.style === 'dashed' ? 2 : pl.style === 'dotted' ? 1 : 0);
          ordLine.setBodyBackgroundColor?.('#0f172a');
          ordLine.setBodyBorderColor?.(pl.color);
          ordLine.setBodyTextColor?.('#e2e8f0');
          drawnLinesRef.current.push({ remove: () => ordLine.remove() });
        } catch {
          // ignore
        }
      }
    }
  }, [
    mode,
    chartReady,
    instrument,
    lineSyncRevision,
    positionOverlay,
    extraPriceLines,
    symbolPositions,
    symbolPendingOrders,
    symbolPriceAlerts,
    onSetPositionTpSl,
    onEditPositionTpSl,
    onReversePosition,
    onClosePosition,
    onUpdatePendingOrder,
    onCancelPendingOrder,
    onUpdatePriceAlert,
    onRemovePriceAlert,
  ]);

  return (
    <div className="w-full h-full relative bg-[#0f172a] overflow-hidden">
      <div id={containerId} className="w-full h-full" />

      {/* Quick SELL | spread | BUY floating overlay matching live my.xm.com Fullscreen / collapsed ticket mode */}
      {status === 'ready' && showQuickOverlay && onQuickOrder && (
        <div className="pointer-events-auto absolute top-[68px] left-[60px] z-20 flex items-center gap-[8px] select-none">
          <button
            type="button"
            onClick={() => onQuickOrder('sell')}
            className="min-w-[74px] h-[34px] px-[10px] rounded-[5px] bg-[#f23645] hover:bg-[#e12d3c] text-white flex flex-col items-center justify-center transition-colors cursor-pointer shadow-md"
          >
            <span className="text-[12px] font-semibold leading-[14px]">
              {formatPrice(instrument.bid, instrument.decimals)}
            </span>
            <span className="text-[9.5px] font-medium uppercase tracking-[0.03em] text-white/95 leading-[11px]">
              SELL
            </span>
          </button>
          <span className="min-w-[20px] text-center text-[11px] font-medium text-[#cbd5e1]">
            {instrument.category === 'Commodities' &&
            instrument.decimals === 2 &&
            (/\.i#$/i.test(instrument.symbol) ||
              /^(gold|silver|xau|xag|gau|xpt|xpd)/i.test(instrument.id))
              ? Math.max(0, instrument.ask - instrument.bid).toFixed(2)
              : instrument.spreadInt}
          </span>
          <button
            type="button"
            onClick={() => onQuickOrder('buy')}
            className="min-w-[74px] h-[34px] px-[10px] rounded-[5px] bg-[#10b981] hover:bg-[#0ea572] text-white flex flex-col items-center justify-center transition-colors cursor-pointer shadow-md"
          >
            <span className="text-[12px] font-semibold leading-[14px]">
              {formatPrice(instrument.ask, instrument.decimals)}
            </span>
            <span className="text-[9.5px] font-medium uppercase tracking-[0.03em] text-white/95 leading-[11px]">
              BUY
            </span>
          </button>
        </div>
      )}

      {status === 'loading' && (
        <div className="absolute inset-0 bg-[#0f172a] flex flex-col items-center justify-center gap-[10px] z-10">
          <div className="w-[28px] h-[28px] rounded-full border-2 border-[#253048] border-t-[#2962ff] animate-spin" />
          <span className="text-[12.5px] font-medium text-[#94a3b8]">
            {mode === 'tv-live'
              ? `Loading TradingView Live (${tvLiveSymbol})…`
              : `Loading TradingView Charting Library (${instrument.symbol})…`}
          </span>
        </div>
      )}

      {status === 'missing-sdk' && mode === 'tv-sdk' && (
        <div className="absolute inset-0 bg-[#0f172a] flex items-center justify-center p-[24px] z-20">
          <div className="w-full max-w-[490px] rounded-[16px] bg-[#182135] border border-[#253048] p-[24px] shadow-2xl">
            <h3 className="mt-0 mb-[6px] text-[16px] font-bold text-white">
              TradingView <code className="text-[#53b1fd]">charting_library</code> bundle not found
            </h3>
            <p className="m-0 text-[13px] leading-[19px] text-[#94a3b8]">
              Place <code className="text-[#cbd5e1]">public/charting_library/charting_library.standalone.js</code> and{' '}
              <code className="text-[#cbd5e1]">public/charting_library/bundles/*</code> in the project.
            </p>
            <div className="mt-[18px] flex flex-wrap items-center gap-[8px]">
              <button
                type="button"
                onClick={() => setProbeTick((t) => t + 1)}
                className="h-[38px] px-[14px] rounded-[9px] bg-[#1570ef] hover:bg-[#2e90fa] text-white text-[13px] font-semibold transition-colors cursor-pointer"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={() => onSwitchMode('xm-custom')}
                className="h-[38px] px-[14px] rounded-[9px] border border-[#334155] hover:bg-white/[0.05] text-[#cbd5e1] text-[13px] font-semibold transition-colors cursor-pointer"
              >
                XM Custom Chart
              </button>
            </div>
          </div>
        </div>
      )}

      {status === 'error' && (
        <div className="absolute inset-0 bg-[#0f172a] flex items-center justify-center p-[24px] z-20">
          <div className="w-full max-w-[420px] rounded-[16px] bg-[#182135] border border-[#253048] p-[22px] text-center">
            <div className="text-[15px] font-bold text-white">
              Unable to load TradingView Charting Library
            </div>
            <div className="mt-[16px] flex items-center justify-center gap-[8px]">
              <button
                type="button"
                onClick={() => setProbeTick((t) => t + 1)}
                className="h-[36px] px-[14px] rounded-[8px] bg-[#1570ef] hover:bg-[#2e90fa] text-white text-[12.5px] font-semibold cursor-pointer"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={() => onSwitchMode('xm-custom')}
                className="h-[36px] px-[14px] rounded-[8px] border border-[#334155] text-[#cbd5e1] text-[12.5px] font-semibold cursor-pointer"
              >
                Use Built-in XM Chart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
