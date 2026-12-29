import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { BINANCE_SYMBOL_BY_ID, useLiveMarketFeed } from '../context/LiveMarketFeedContext';
import {
  MARKET_INSTRUMENTS,
  findInstrumentBySymbol,
  generateOhlcSeries,
  type MarketInstrument,
  type Timeframe,
} from '../data/marketsData';
import type { ChartOverlayLine } from './TradingViewRealChart';

export type ChartEngineMode = 'xm-custom' | 'tv-live' | 'tv-sdk';

export const CHART_ENGINE_STORAGE_KEY = 'xm_chart_engine_mode_v1';
const CL_SAVED_CHARTS_KEY = 'xm_tv_cl_saved_charts_v1';

/* ==========================================================================
   Map XM Symbols -> Official TradingView Exchange:Ticker for tv.js Live Mode
   ========================================================================== */

const EXPLICIT_TV_SYMBOL_MAP: Record<string, string> = {
  'gold-i': 'OANDA:XAUUSD',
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
  dogeusd: 'BINANCE:DOGEUSDT',
  bchusd: 'BINANCE:BCHUSDT',
  aptusd: 'BINANCE:APTUSDT',
  aaveusd: 'BINANCE:AAVEUSDT',
  arbusd: 'BINANCE:ARBUSDT',
  algousd: 'BINANCE:ALGOUSDT',
  uniusd: 'BINANCE:UNIUSDT',
  dotusd: 'BINANCE:DOTUSDT',
  ldousd: 'BINANCE:LDOUSDT',
  maticusd: 'BINANCE:POLUSDT',
  eurusd: 'FX:EURUSD',
  gbpusd: 'FX:GBPUSD',
  usdjpy: 'FX:USDJPY',
  gbpjpy: 'FX:GBPJPY',
  usdzar: 'OANDA:USDZAR',
  usdmxn: 'OANDA:USDMXN',
  us100cash: 'CAPITALCOM:US100',
  us30cash: 'CAPITALCOM:US30',
  us500cash: 'CAPITALCOM:US500',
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
  hsbc: 'NYSE:HSBC',
  bac: 'NYSE:BAC',
  jpm: 'NYSE:JPM',
  spy: 'AMEX:SPY',
  qqq: 'NASDAQ:QQQ',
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
   Custom XM Datafeed (IDatafeedChartApi) for Self-Hosted Charting Library SDK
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
  minmov: number;
  pricescale: number;
  has_intraday: boolean;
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

const SUPPORTED_RESOLUTIONS = ['1', '5', '15', '60', '240', '1D', '1W'];

function resolutionToXmTimeframe(res: string): Timeframe {
  switch (res) {
    case '1':
      return '1m';
    case '5':
      return '5m';
    case '15':
      return '15m';
    case '60':
      return '1H';
    case '240':
      return '4H';
    case '1W':
    case 'W':
      return '1W';
    case '1D':
    case 'D':
    default:
      return '1D';
  }
}

function resolutionBucketMs(res: string): number {
  switch (res) {
    case '1':
      return 60_000;
    case '5':
      return 300_000;
    case '15':
      return 900_000;
    case '60':
      return 3_600_000;
    case '240':
      return 14_400_000;
    case '1W':
    case 'W':
      return 7 * 86_400_000;
    case '1D':
    case 'D':
    default:
      return 86_400_000;
  }
}

function resolutionToBinanceInterval(res: string): string {
  switch (res) {
    case '1':
      return '1m';
    case '5':
      return '5m';
    case '15':
      return '15m';
    case '60':
      return '1h';
    case '240':
      return '4h';
    case '1W':
    case 'W':
      return '1w';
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
  const tf = resolutionToXmTimeframe(resolution);
  const binanceSym = BINANCE_SYMBOL_BY_ID[inst.id];
  let fallbackBackendBars: TvBar[] | null = null;

  // 1. Try XM MT5 / Yahoo live-candles backend bridge first (so XM MT5 Farm candles win for all symbols)
  try {
    const res = await fetch(
      `/api/live-candles?id=${encodeURIComponent(inst.id)}&interval=${encodeURIComponent(tf)}`,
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
        `https://api.binance.com/api/v3/klines?symbol=${binanceSym}&interval=${bInt}&limit=500`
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
  const series = generateOhlcSeries(inst, tf);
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
   Script Loaders (tv.js Hosted & /charting_library/ Self-Hosted SDK)
   ========================================================================== */

declare global {
  interface Window {
    TradingView?: {
      widget: new (config: Record<string, unknown>) => {
        remove?: () => void;
        onChartReady?: (cb: () => void) => void;
        activeChart?: () => {
          setSymbol?: (sym: string, cb?: () => void) => void;
          createPositionLine?: () => {
            setText: (t: string) => unknown;
            setPrice: (p: number) => unknown;
            setQuantity: (q: string) => unknown;
            setBodyBackgroundColor: (c: string) => unknown;
            setBodyBorderColor: (c: string) => unknown;
            setLineColor: (c: string) => unknown;
            remove: () => void;
          };
          createOrderLine?: () => {
            setText: (t: string) => unknown;
            setPrice: (p: number) => unknown;
            setLineColor: (c: string) => unknown;
            setLineStyle: (s: number) => unknown;
            remove: () => void;
          };
        };
      };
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

const SELF_HOSTED_CANDIDATE_PATHS = [
  '/charting_library/charting_library.standalone.js',
  '/charting_library/charting_library.js',
];

async function probeSelfHostedChartingLibrary(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  for (const candidate of SELF_HOSTED_CANDIDATE_PATHS) {
    try {
      const res = await fetch(candidate, { method: 'HEAD', cache: 'no-store' });
      const contentType = res.headers.get('content-type') ?? '';
      // Guard against Vite SPA fallback returning text/html (index.html) for missing files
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
  positionOverlay?: {
    entryPrice: number;
    label: string;
    isProfit: boolean;
  };
  extraPriceLines?: ChartOverlayLine[];
  onSwitchMode: (mode: ChartEngineMode) => void;
  onToast?: (msg: string) => void;
}

export const TradingViewNativeHost: React.FC<TradingViewNativeHostProps> = ({
  mode,
  instrument,
  positionOverlay,
  extraPriceLines = [],
  onSwitchMode,
  onToast,
}) => {
  const reactUid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const containerId = `xm_tv_container_${reactUid}`;

  const { getInstrument } = useLiveMarketFeed();
  const getInstrumentRef = useRef(getInstrument);
  getInstrumentRef.current = getInstrument;

  const [status, setStatus] = useState<'loading' | 'ready' | 'missing-sdk' | 'error'>('loading');
  const [probeTick, setProbeTick] = useState(0);

  const subsRef = useRef<Map<string, ActiveRealtimeSub>>(new Map());
  const widgetInstanceRef = useRef<InstanceType<
    NonNullable<Window['TradingView']>['widget']
  > | null>(null);
  const drawnLinesRef = useRef<{ remove: () => void }[]>([]);

  const tvLiveSymbol = useMemo(() => mapXmInstrumentToTvSymbol(instrument), [instrument]);

  // Stream live ticks from LiveMarketFeedContext into any active self-hosted Charting Library subscribers
  useEffect(() => {
    if (mode !== 'tv-sdk' || subsRef.current.size === 0) return;
    subsRef.current.forEach((sub) => {
      const liveInst = getInstrument(sub.symbolId);
      if (!liveInst || !(liveInst.bid > 0)) return;
      const bucket = resolutionBucketMs(sub.resolution);
      const nowBucket = Math.floor(Date.now() / bucket) * bucket;
      const price = liveInst.bid;
      if (!sub.lastBar || nowBucket > sub.lastBar.time) {
        const nextBar: TvBar = {
          time: nowBucket,
          open: sub.lastBar ? sub.lastBar.close : price,
          high: price,
          low: price,
          close: price,
        };
        sub.lastBar = nextBar;
        sub.callback(nextBar);
      } else {
        const updated: TvBar = {
          ...sub.lastBar,
          high: Math.max(sub.lastBar.high, price),
          low: Math.min(sub.lastBar.low, price),
          close: price,
        };
        sub.lastBar = updated;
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
            exchanges: [{ value: 'XM', name: 'XM Global', desc: 'XM MT5 Live Feed' }],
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
        _symbolType: string,
        onResult: (items: Record<string, string>[]) => void
      ) => {
        const q = userInput.trim().toLowerCase();
        const matches = MARKET_INSTRUMENTS.filter(
          (m) =>
            !q ||
            m.symbol.toLowerCase().includes(q) ||
            m.name.toLowerCase().includes(q) ||
            m.id.toLowerCase().includes(q)
        )
          .slice(0, 30)
          .map((m) => ({
            symbol: m.symbol,
            full_name: `XM:${m.symbol}`,
            description: m.name,
            exchange: 'XM',
            ticker: m.symbol,
            type: m.category.toLowerCase(),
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
          name: found.symbol,
          ticker: found.symbol,
          description: found.name,
          type: found.category.toLowerCase(),
          session: '24x7',
          timezone: 'Europe/Athens',
          exchange: 'XM',
          minmov: 1,
          pricescale: Math.pow(10, Math.max(0, Math.min(6, found.decimals))),
          has_intraday: true,
          has_weekly_and_monthly: true,
          supported_resolutions: SUPPORTED_RESOLUTIONS,
          volume_precision: 2,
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
          const fromMs = periodParams.from * 1000;
          const toMs = periodParams.to * 1000;
          let filtered = allBars.filter((b) => b.time >= fromMs && b.time <= toMs);
          if (filtered.length === 0 && periodParams.firstDataRequest && allBars.length > 0) {
            filtered = allBars;
          }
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
        subsRef.current.set(subscriberUID, {
          symbolId: inst.id,
          resolution,
          lastBar: null,
          callback: onRealtimeCallback,
        });
      },
      unsubscribeBars: (subscriberUID: string) => {
        subsRef.current.delete(subscriberUID);
      },
    };
  }, []);

  // Mount either Hosted tv.js widget or Self-Hosted Charting Library SDK widget
  useEffect(() => {
    let cancelled = false;
    setStatus('loading');

    const cleanupWidget = () => {
      drawnLinesRef.current.forEach((l) => {
        try {
          l.remove();
        } catch {
          // ignore
        }
      });
      drawnLinesRef.current = [];
      subsRef.current.clear();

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
      if (mode === 'tv-live') {
        const HostedWidget = await ensureHostedTvJsLoaded();
        if (cancelled) return;
        if (!HostedWidget) {
          setStatus('error');
          return;
        }
        cleanupWidget();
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
        return;
      }

      // mode === 'tv-sdk' -> probe /charting_library/charting_library.standalone.js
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
      try {
        const widget = new SdkWidget({
          autosize: true,
          symbol: instrument.symbol,
          interval: '1',
          container: containerId,
          container_id: containerId,
          datafeed: buildXmDatafeed(),
          library_path: '/charting_library/',
          locale: 'en',
          timezone: 'Europe/Athens',
          theme: 'dark',
          toolbar_bg: '#0f172a',
          custom_css_url: '',
          disabled_features: ['use_localstorage_for_settings', 'header_symbol_search'],
          enabled_features: ['study_templates', 'side_toolbar_in_fullscreen_mode'],
          save_load_adapter: createLocalSaveLoadAdapter(),
          overrides: {
            'paneProperties.background': '#0f172a',
            'paneProperties.backgroundType': 'solid',
            'paneProperties.vertGridProperties.color': '#1a2438',
            'paneProperties.horzGridProperties.color': '#1a2438',
            'scalesProperties.textColor': '#94a3b8',
            'scalesProperties.lineColor': '#252e42',
            'mainSeriesProperties.candleStyle.upColor': '#089981',
            'mainSeriesProperties.candleStyle.downColor': '#f23645',
            'mainSeriesProperties.candleStyle.borderUpColor': '#089981',
            'mainSeriesProperties.candleStyle.borderDownColor': '#f23645',
            'mainSeriesProperties.candleStyle.wickUpColor': '#089981',
            'mainSeriesProperties.candleStyle.wickDownColor': '#f23645',
          },
        });
        widgetInstanceRef.current = widget;
        widget.onChartReady?.(() => {
          if (!cancelled) {
            setStatus('ready');
            onToast?.(`TradingView Charting Library SDK connected to XM Live Datafeed`);
          }
        });
        setStatus('ready');
      } catch {
        setStatus('error');
      }
    })();

    return () => {
      cancelled = true;
      cleanupWidget();
    };
  }, [mode, tvLiveSymbol, instrument.symbol, containerId, buildXmDatafeed, probeTick, onToast]);

  // Sync Open Position & Pending/Preview Order lines onto self-hosted Charting Library SDK when ready
  useEffect(() => {
    if (mode !== 'tv-sdk' || status !== 'ready') return;
    const chart = widgetInstanceRef.current?.activeChart?.();
    if (!chart) return;

    drawnLinesRef.current.forEach((l) => {
      try {
        l.remove();
      } catch {
        // ignore
      }
    });
    drawnLinesRef.current = [];

    if (positionOverlay && chart.createPositionLine) {
      try {
        const color = positionOverlay.isProfit ? '#089981' : '#f23645';
        const line = chart.createPositionLine();
        line.setPrice(positionOverlay.entryPrice);
        line.setText(positionOverlay.label);
        line.setBodyBackgroundColor(color);
        line.setBodyBorderColor(color);
        line.setLineColor(color);
        drawnLinesRef.current.push({ remove: () => line.remove() });
      } catch {
        // ignore if unsupported in widget build
      }
    }

    if (chart.createOrderLine) {
      extraPriceLines.forEach((pl) => {
        try {
          const ordLine = chart.createOrderLine!();
          ordLine.setPrice(pl.price);
          ordLine.setText(pl.label);
          ordLine.setLineColor(pl.color);
          ordLine.setLineStyle(pl.style === 'dashed' ? 2 : pl.style === 'dotted' ? 1 : 0);
          drawnLinesRef.current.push({ remove: () => ordLine.remove() });
        } catch {
          // ignore
        }
      });
    }
  }, [mode, status, positionOverlay, extraPriceLines]);

  return (
    <div className="w-full h-full relative bg-[#0f172a] overflow-hidden">
      <div id={containerId} className="w-full h-full" />

      {status === 'loading' && (
        <div className="absolute inset-0 bg-[#0f172a] flex flex-col items-center justify-center gap-[10px] z-10">
          <div className="w-[28px] h-[28px] rounded-full border-2 border-[#253048] border-t-[#2e90fa] animate-spin" />
          <span className="text-[12.5px] font-medium text-[#94a3b8]">
            {mode === 'tv-live'
              ? `Loading TradingView Live (${tvLiveSymbol})…`
              : `Initializing TradingView Charting Library (${instrument.symbol})…`}
          </span>
        </div>
      )}

      {status === 'missing-sdk' && mode === 'tv-sdk' && (
        <div className="absolute inset-0 bg-[#0f172a] flex items-center justify-center p-[24px] z-20">
          <div className="w-full max-w-[490px] rounded-[16px] bg-[#182135] border border-[#253048] p-[24px] shadow-2xl">
            <div className="flex items-center gap-[10px]">
              <span className="px-[8px] py-[3px] rounded-[6px] bg-[#2e90fa]/15 border border-[#2e90fa]/40 text-[#53b1fd] text-[11px] font-bold uppercase tracking-wide">
                Self-Hosted SDK Ready
              </span>
              <span className="text-[12px] text-[#94a3b8]">Custom XM Datafeed Wired</span>
            </div>

            <h3 className="mt-[12px] mb-[6px] text-[16px] font-bold text-white">
              Drop in TradingView&apos;s <code className="text-[#53b1fd]">charting_library</code>{' '}
              bundle
            </h3>
            <p className="m-0 text-[13px] leading-[19px] text-[#94a3b8]">
              The custom XM JS Datafeed (<code className="text-[#cbd5e1]">IDatafeedChartApi</code>),{' '}
              <code className="text-[#cbd5e1]">#0f172a</code> Dark Mode theme overrides, layout
              persistence, and live Position/Order lines are fully wired. Because TradingView&apos;s
              self-hosted SDK is private-licensed, place its files at:
            </p>

            <div className="mt-[12px] rounded-[10px] bg-[#0f172a] border border-[#253048] px-[12px] py-[10px] font-mono text-[12px] text-[#cbd5e1] space-y-[3px]">
              <div>public/charting_library/charting_library.standalone.js</div>
              <div className="text-[#64758b]">public/charting_library/bundles/*</div>
            </div>

            <div className="mt-[18px] flex flex-wrap items-center gap-[8px]">
              <button
                type="button"
                onClick={() => setProbeTick((t) => t + 1)}
                className="h-[38px] px-[14px] rounded-[9px] bg-[#1570ef] hover:bg-[#2e90fa] text-white text-[13px] font-semibold transition-colors cursor-pointer"
              >
                Re-check Bundle
              </button>
              <button
                type="button"
                onClick={() => onSwitchMode('tv-live')}
                className="h-[38px] px-[14px] rounded-[9px] bg-[#253048] hover:bg-[#31405e] text-white text-[13px] font-semibold transition-colors cursor-pointer"
              >
                Use TradingView Live (tv.js)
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
              Unable to load external TradingView script
            </div>
            <p className="mt-[6px] mb-[16px] text-[12.5px] text-[#94a3b8]">
              Check your network connection to <code className="text-[#cbd5e1]">s3.tradingview.com</code>{' '}
              or switch back to the built-in XM Chart engine.
            </p>
            <div className="flex items-center justify-center gap-[8px]">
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
                className="h-[36px] px-[14px] rounded-[8px] bg-[#253048] hover:bg-[#31405e] text-white text-[12.5px] font-semibold cursor-pointer"
              >
                Switch to XM Chart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
