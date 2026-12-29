import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';

/* ==========================================================================
   Server-Side Real-Time XM MT5 Market Data Bridge (MetaApi + Yahoo Fallback)
   - Reads METAAPI_TOKEN & METAAPI_ACCOUNT_ID strictly server-side (.env.local
     or process.env) with live mtime hot-reload and zero token leakage.
   - Auto-discovers MetaApi deployment region & XM broker server name.
   - Resolves exact XM symbol suffixes (.i#, #, Cash#, bare, XAUUSD aliases).
   - Streams sub-second XM Bid/Ask ticks via Server-Sent Events (/api/xm-stream).
   - Fetches up to 1,000 genuine XM MT5 OHLC candles across all 12 timeframes.
   - Automatically falls back to live Yahoo Finance for unconfigured setups.
   ========================================================================== */

export interface ServerLiveQuote {
  bid: number;
  ask: number;
  price: number;
  prevClose: number;
  changePercent: number;
  high24h: number;
  low24h: number;
  hourChangeAbs: number;
  hourChangePct: number;
  brokerTime?: string;
  xmSymbol?: string;
  source: 'xm-mt5' | 'yahoo';
  updatedAt: number;
}

export interface ServerCandlePoint {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface XmBridgeStatus {
  configured: boolean;
  connected: boolean;
  mode: 'xm-mt5' | 'fallback';
  region: string | null;
  brokerServer: string | null;
  platform: string | null;
  connectionStatus: string | null;
  matchedSymbolsCount: number;
  matchedSymbols: Record<string, string>;
  focusedSymbolId: string;
  activeSubscribers: number;
  lastTickAt: number | null;
  lastError: string | null;
}

interface MetaApiCredentials {
  token: string;
  accountId: string;
  regionOverride: string;
}

interface DailyAnchor {
  prevClose: number;
  dayOpen: number;
  high24h: number;
  low24h: number;
  fetchedAt: number;
}

// Ordered XM MT5 symbol candidates covering Ultra Low (.i#), Standard (#), Cash#, & aliases
const XM_SYMBOL_CANDIDATES: Record<string, string[]> = {
  'gold-i': ['GOLD.i#', 'GOLD#', 'GOLD.i', 'GOLDm', 'GOLD', 'XAUUSD.i#', 'XAUUSD#', 'XAUUSD'],
  'silver-i': ['SILVER.i#', 'SILVER#', 'SILVER.i', 'SILVERm', 'SILVER', 'XAGUSD.i#', 'XAGUSD#', 'XAGUSD'],
  btcusd: ['BTCUSD#', 'BTCUSD.i#', 'BTCUSD', 'BTCUSDm'],
  ethusd: ['ETHUSD#', 'ETHUSD.i#', 'ETHUSD', 'ETHUSDm'],
  solusd: ['SOLUSD#', 'SOLUSD.i#', 'SOLUSD'],
  fetusd: ['FETUSD#', 'FETUSD.i#', 'FETUSD'],
  lrcusd: ['LRCUSD#', 'LRCUSD.i#', 'LRCUSD'],
  sandusd: ['SANDUSD#', 'SANDUSD.i#', 'SANDUSD'],
  zecusd: ['ZECUSD#', 'ZECUSD.i#', 'ZECUSD'],
  atomusd: ['ATOMUSD#', 'ATOMUSD.i#', 'ATOMUSD'],
  eurusd: ['EURUSD.i#', 'EURUSD#', 'EURUSD.i', 'EURUSDm', 'EURUSD'],
  usdjpy: ['USDJPY.i#', 'USDJPY#', 'USDJPY.i', 'USDJPYm', 'USDJPY'],
  gbpusd: ['GBPUSD.i#', 'GBPUSD#', 'GBPUSD.i', 'GBPUSDm', 'GBPUSD'],
  gbpjpy: ['GBPJPY.i#', 'GBPJPY#', 'GBPJPY.i', 'GBPJPYm', 'GBPJPY'],
  usdzar: ['USDZAR.i#', 'USDZAR#', 'USDZAR.i', 'USDZAR'],
  usdmxn: ['USDMXN.i#', 'USDMXN#', 'USDMXN.i', 'USDMXN'],
  jp225cash: ['JP225Cash#', 'JP225Cash', 'JP225#', 'JP225'],
  us100cash: ['US100Cash#', 'US100Cash', 'US100#', 'US100', 'USTEC#', 'USTEC'],
  us30cash: ['US30Cash#', 'US30Cash', 'US30#', 'US30'],
  ger40cash: ['GER40Cash#', 'GER40Cash', 'GER40#', 'GER40', 'DE40Cash#'],
  us500cash: ['US500Cash#', 'US500Cash', 'US500#', 'US500'],
  us500: ['US500#', 'US500Cash#', 'US500'],
  vix: ['VIX#', 'VIXCash#', 'VIX'],
  oilcash: ['OILCash#', 'OILCash', 'OIL#', 'USOILCash#', 'WTI#'],
  brentcash: ['BRENTCash#', 'BRENTCash', 'BRENT#', 'UKOILCash#'],
  nvidia: ['Nvidia#', 'NVDA#', 'NVDA.OQ#', 'Nvidia', 'NVDA'],
  apple: ['Apple#', 'AAPL#', 'AAPL.OQ#', 'Apple', 'AAPL'],
  tesla: ['Tesla#', 'TSLA#', 'TSLA.OQ#', 'Tesla', 'TSLA'],
  netflix: ['Netflix#', 'NFLX#', 'NFLX.OQ#', 'Netflix', 'NFLX'],
  intel: ['Intel#', 'INTC#', 'INTC.OQ#', 'Intel', 'INTC'],
  'etf-spy': ['SPY#', 'SPY.P#', 'SPY'],
  'etf-qqq': ['QQQ#', 'QQQ.O#', 'QQQ'],
  'thematic-ai': ['BOTZ#', 'AI_INDX#', 'BOTZ'],
  'thematic-clean': ['ICLN#', 'ICLN'],
};

const PRIORITY_WATCHLIST_IDS = [
  'gold-i',
  'btcusd',
  'jp225cash',
  'us100cash',
  'usdjpy',
  'eurusd',
  'oilcash',
  'silver-i',
  'ethusd',
  'gbpusd',
  'us30cash',
  'gbpjpy',
  'brentcash',
  'ger40cash',
  'us500cash',
];

const MT5_TIMEFRAME_MAP: Record<string, { mt5Tf: string; aggregateBars?: number }> = {
  '1m': { mt5Tf: '1m' },
  '3m': { mt5Tf: '3m' },
  '5m': { mt5Tf: '5m' },
  '15m': { mt5Tf: '15m' },
  '30m': { mt5Tf: '30m' },
  '45m': { mt5Tf: '15m', aggregateBars: 3 },
  '1h': { mt5Tf: '1h' },
  '1H': { mt5Tf: '1h' },
  '2h': { mt5Tf: '2h' },
  '4h': { mt5Tf: '4h' },
  '4H': { mt5Tf: '4h' },
  '1D': { mt5Tf: '1d' },
  '1d': { mt5Tf: '1d' },
  '1W': { mt5Tf: '1w' },
  '1w': { mt5Tf: '1w' },
  '1M': { mt5Tf: '1mn' },
};

/* --- Yahoo Finance Fallback Symbol & Interval Maps --- */
const YAHOO_SYMBOL_MAP: Record<string, string> = {
  'gold-i': 'GC=F',
  'silver-i': 'SI=F',
  oilcash: 'CL=F',
  brentcash: 'BZ=F',
  jp225cash: '^N225',
  us100cash: 'NQ=F',
  us30cash: 'YM=F',
  ger40cash: '^GDAXI',
  us500cash: 'ES=F',
  us500: 'ES=F',
  vix: '^VIX',
  usdjpy: 'USDJPY=X',
  eurusd: 'EURUSD=X',
  gbpusd: 'GBPUSD=X',
  gbpjpy: 'GBPJPY=X',
  usdzar: 'USDZAR=X',
  usdmxn: 'USDMXN=X',
  netflix: 'NFLX',
  nvidia: 'NVDA',
  intel: 'INTC',
  apple: 'AAPL',
  tesla: 'TSLA',
  'etf-spy': 'SPY',
  'etf-qqq': 'QQQ',
  'thematic-ai': 'BOTZ',
  'thematic-clean': 'ICLN',
};

const YAHOO_INTERVAL_MAP: Record<string, { interval: string; range: string }> = {
  '1m': { interval: '1m', range: '5d' },
  '3m': { interval: '5m', range: '1mo' },
  '5m': { interval: '5m', range: '1mo' },
  '15m': { interval: '15m', range: '1mo' },
  '30m': { interval: '30m', range: '1mo' },
  '45m': { interval: '60m', range: '3mo' },
  '1h': { interval: '60m', range: '3mo' },
  '1H': { interval: '60m', range: '3mo' },
  '2h': { interval: '60m', range: '3mo' },
  '4h': { interval: '60m', range: '6mo' },
  '4H': { interval: '60m', range: '6mo' },
  '1D': { interval: '1d', range: '5y' },
  '1W': { interval: '1wk', range: '10y' },
  '1M': { interval: '1mo', range: '10y' },
};

function parseDotEnvText(content: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1).trim();
    } else {
      const hashIdx = val.indexOf(' #');
      if (hashIdx >= 0) val = val.slice(0, hashIdx).trim();
    }
    out[key] = val;
  }
  return out;
}

class XmMetaApiBridgeService {
  private readonly projectRoot: string;
  private cachedEnvMtime = -1;
  private cachedFileEnv: Record<string, string> = {};
  private activeCredSignature = '';

  private region: string | null = null;
  private brokerServer: string | null = null;
  private platform: string | null = null;
  private connectionStatus: string | null = null;
  private connected = false;
  private initInFlight: Promise<boolean> | null = null;
  private lastInitAttemptAt = 0;
  private lastError: string | null = null;
  private lastTickAt: number | null = null;

  private resolvedSymbols: Record<string, string> = {};
  private xmQuotes: Record<string, ServerLiveQuote> = {};
  private dailyAnchors = new Map<string, DailyAnchor>();
  private xmCandleCache = new Map<string, { candles: ServerCandlePoint[]; ts: number }>();

  private yahooQuoteCache: { data: Record<string, ServerLiveQuote>; ts: number } | null = null;
  private yahooQuoteInFlight: Promise<Record<string, ServerLiveQuote>> | null = null;
  private yahooCandleCache = new Map<string, { candles: ServerCandlePoint[]; ts: number }>();

  private focusedSymbolId = 'btcusd';
  private watchlistCursor = 0;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private pollBusy = false;
  private lastHttpQuoteAccessAt = 0;
  private sseClients = new Set<ServerResponse>();

  constructor(projectRoot: string) {
    this.projectRoot = projectRoot;
  }

  private readCredentials(): MetaApiCredentials {
    const envLocalPath = path.join(this.projectRoot, '.env.local');
    const envPath = path.join(this.projectRoot, '.env');
    const targetFile = fs.existsSync(envLocalPath)
      ? envLocalPath
      : fs.existsSync(envPath)
        ? envPath
        : null;

    if (targetFile) {
      try {
        const stat = fs.statSync(targetFile);
        if (stat.mtimeMs !== this.cachedEnvMtime) {
          this.cachedEnvMtime = stat.mtimeMs;
          this.cachedFileEnv = parseDotEnvText(fs.readFileSync(targetFile, 'utf-8'));
        }
      } catch {
        // Ignore transient file read race
      }
    } else if (this.cachedEnvMtime !== 0) {
      this.cachedEnvMtime = 0;
      this.cachedFileEnv = {};
    }

    const token = (
      this.cachedFileEnv.METAAPI_TOKEN ||
      process.env.METAAPI_TOKEN ||
      ''
    ).trim();
    const accountId = (
      this.cachedFileEnv.METAAPI_ACCOUNT_ID ||
      process.env.METAAPI_ACCOUNT_ID ||
      ''
    ).trim();
    const regionOverride = (
      this.cachedFileEnv.METAAPI_REGION ||
      process.env.METAAPI_REGION ||
      ''
    ).trim();

    const sig = `${token.slice(0, 8)}:${token.length}:${accountId}:${regionOverride}`;
    if (sig !== this.activeCredSignature) {
      this.activeCredSignature = sig;
      this.region = regionOverride || null;
      this.connected = false;
      this.resolvedSymbols = {};
      this.xmQuotes = {};
      this.lastInitAttemptAt = 0;
      this.lastError = null;
    }

    return { token, accountId, regionOverride };
  }

  isConfigured(): boolean {
    const { token, accountId } = this.readCredentials();
    return Boolean(token && accountId);
  }

  setFocusedSymbol(id: string): void {
    if (id && typeof id === 'string') {
      this.focusedSymbolId = id.trim();
    }
  }

  private async ensureInitialized(): Promise<boolean> {
    const creds = this.readCredentials();
    if (!creds.token || !creds.accountId) {
      this.connected = false;
      return false;
    }
    if (this.connected && this.region && Object.keys(this.resolvedSymbols).length > 0) {
      return true;
    }
    if (this.initInFlight) return this.initInFlight;

    const now = Date.now();
    if (now - this.lastInitAttemptAt < 6000) {
      return this.connected;
    }
    this.lastInitAttemptAt = now;

    this.initInFlight = (async () => {
      try {
        // 1. Auto-discover MetaApi deployment region & XM server details
        let discoveredRegion = creds.regionOverride || 'new-york';
        const provUrl = `https://mt-provisioning-api-v1.agiliumtrade.agiliumtrade.ai/users/current/accounts/${encodeURIComponent(
          creds.accountId
        )}`;
        const provRes = await fetch(provUrl, {
          headers: {
            'auth-token': creds.token,
            Accept: 'application/json',
          },
          signal: AbortSignal.timeout(6500),
        });

        if (provRes.ok) {
          const meta = (await provRes.json()) as {
            region?: string;
            server?: string;
            platform?: string;
            state?: string;
            connectionStatus?: string;
          };
          if (meta.region && !creds.regionOverride) {
            discoveredRegion = meta.region;
          }
          this.brokerServer = meta.server ?? null;
          this.platform = meta.platform ?? 'mt5';
          this.connectionStatus = meta.connectionStatus ?? meta.state ?? null;
        } else if (!creds.regionOverride) {
          this.lastError = `MetaApi provisioning check returned HTTP ${provRes.status}`;
          this.connected = false;
          return false;
        }

        this.region = discoveredRegion;

        // 2. Fetch available symbols on this XM MT5 server and resolve suffixes
        const symUrl = `https://mt-client-api-v1.${discoveredRegion}.agiliumtrade.ai/users/current/accounts/${encodeURIComponent(
          creds.accountId
        )}/symbols`;
        const symRes = await fetch(symUrl, {
          headers: {
            'auth-token': creds.token,
            Accept: 'application/json',
          },
          signal: AbortSignal.timeout(7500),
        });

        if (!symRes.ok) {
          this.lastError = `MetaApi symbols check returned HTTP ${symRes.status}`;
          this.connected = false;
          return false;
        }

        const serverSymbols = (await symRes.json()) as string[];
        if (!Array.isArray(serverSymbols) || serverSymbols.length === 0) {
          this.lastError = 'XM MT5 terminal is still synchronizing symbols';
          this.connected = false;
          return false;
        }

        const exactSet = new Set(serverSymbols);
        const lowerMap = new Map<string, string>();
        for (const s of serverSymbols) {
          lowerMap.set(s.toLowerCase(), s);
        }

        const matched: Record<string, string> = {};
        for (const [id, candidates] of Object.entries(XM_SYMBOL_CANDIDATES)) {
          for (const cand of candidates) {
            if (exactSet.has(cand)) {
              matched[id] = cand;
              break;
            }
            const ci = lowerMap.get(cand.toLowerCase());
            if (ci) {
              matched[id] = ci;
              break;
            }
          }
          // Prefix fallback for XM contract/tier suffixes (e.g. GOLD.i#, US100Cash#)
          if (!matched[id]) {
            const baseCore = candidates[0].replace(/(\.i)?#$/i, '').toLowerCase();
            const found = serverSymbols.find((s) =>
              s.toLowerCase().startsWith(baseCore)
            );
            if (found) matched[id] = found;
          }
        }

        this.resolvedSymbols = matched;
        this.connected = Object.keys(matched).length > 0;
        this.lastError = this.connected ? null : 'No matching XM symbols found on MT5 account';
        this.ensurePollLoop();
        return this.connected;
      } catch (err) {
        this.lastError =
          err instanceof Error ? err.message : 'Unable to reach MetaApi cloud endpoint';
        this.connected = false;
        return false;
      } finally {
        this.initInFlight = null;
      }
    })();

    return this.initInFlight;
  }

  private async getDailyAnchor(
    creds: MetaApiCredentials,
    region: string,
    id: string,
    xmSymbol: string,
    fallbackPrice: number
  ): Promise<DailyAnchor> {
    const cached = this.dailyAnchors.get(id);
    const now = Date.now();
    if (cached && now - cached.fetchedAt < 300_000) {
      return cached;
    }

    try {
      const url = `https://mt-market-data-client-api-v1.${region}.agiliumtrade.ai/users/current/accounts/${encodeURIComponent(
        creds.accountId
      )}/historical-market-data/symbols/${encodeURIComponent(
        xmSymbol
      )}/timeframes/1d/candles?limit=2`;
      const res = await fetch(url, {
        headers: {
          'auth-token': creds.token,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(5500),
      });
      if (res.ok) {
        const rows = (await res.json()) as Array<{
          open?: number;
          high?: number;
          low?: number;
          close?: number;
        }>;
        if (Array.isArray(rows) && rows.length > 0) {
          const today = rows[rows.length - 1];
          const prev = rows.length >= 2 ? rows[rows.length - 2] : today;
          const anchor: DailyAnchor = {
            prevClose:
              typeof prev.close === 'number' && prev.close > 0
                ? prev.close
                : today.open ?? fallbackPrice,
            dayOpen:
              typeof today.open === 'number' && today.open > 0
                ? today.open
                : fallbackPrice,
            high24h:
              typeof today.high === 'number' && today.high > 0
                ? today.high
                : fallbackPrice,
            low24h:
              typeof today.low === 'number' && today.low > 0
                ? today.low
                : fallbackPrice,
            fetchedAt: now,
          };
          this.dailyAnchors.set(id, anchor);
          return anchor;
        }
      }
    } catch {
      // Fall back to current tick anchor cleanly
    }

    const fallback: DailyAnchor = {
      prevClose: fallbackPrice,
      dayOpen: fallbackPrice,
      high24h: fallbackPrice,
      low24h: fallbackPrice,
      fetchedAt: now - 240_000, // Retry after 60s
    };
    this.dailyAnchors.set(id, fallback);
    return fallback;
  }

  private async pollSingleXmPrice(id: string): Promise<ServerLiveQuote | null> {
    const creds = this.readCredentials();
    const region = this.region;
    const xmSymbol = this.resolvedSymbols[id];
    if (!creds.token || !creds.accountId || !region || !xmSymbol) return null;

    try {
      const url = `https://mt-client-api-v1.${region}.agiliumtrade.ai/users/current/accounts/${encodeURIComponent(
        creds.accountId
      )}/symbols/${encodeURIComponent(xmSymbol)}/current-price?keepSubscription=true`;
      const res = await fetch(url, {
        headers: {
          'auth-token': creds.token,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(4500),
      });
      if (!res.ok) return null;
      const tick = (await res.json()) as {
        bid?: number;
        ask?: number;
        brokerTime?: string;
      };
      if (
        typeof tick.bid !== 'number' ||
        !Number.isFinite(tick.bid) ||
        tick.bid <= 0
      ) {
        return null;
      }
      const bid = tick.bid;
      const ask =
        typeof tick.ask === 'number' && Number.isFinite(tick.ask) && tick.ask >= bid
          ? tick.ask
          : bid;

      const anchor = await this.getDailyAnchor(creds, region, id, xmSymbol, bid);
      const changePercent =
        anchor.prevClose > 0 ? ((bid - anchor.prevClose) / anchor.prevClose) * 100 : 0;
      const hourChangeAbs = bid - anchor.dayOpen;
      const hourChangePct =
        anchor.dayOpen > 0 ? (hourChangeAbs / anchor.dayOpen) * 100 : changePercent;
      const now = Date.now();

      const quote: ServerLiveQuote = {
        bid,
        ask,
        price: bid,
        prevClose: anchor.prevClose,
        changePercent,
        high24h: Math.max(anchor.high24h, bid),
        low24h: Math.min(anchor.low24h, bid),
        hourChangeAbs,
        hourChangePct,
        brokerTime: tick.brokerTime,
        xmSymbol,
        source: 'xm-mt5',
        updatedAt: now,
      };

      this.xmQuotes[id] = quote;
      this.lastTickAt = now;
      this.connectionStatus = 'CONNECTED';
      return quote;
    } catch {
      return null;
    }
  }

  private broadcastSse(payload: Record<string, unknown>): void {
    if (this.sseClients.size === 0) return;
    const frame = `data: ${JSON.stringify(payload)}\n\n`;
    for (const client of this.sseClients) {
      try {
        client.write(frame);
      } catch {
        this.sseClients.delete(client);
      }
    }
  }

  private ensurePollLoop(): void {
    if (this.pollTimer) return;
    this.pollTimer = setInterval(async () => {
      if (this.pollBusy) return;
      const recentlyPolledHttp = Date.now() - this.lastHttpQuoteAccessAt < 25_000;
      if (this.sseClients.size === 0 && !recentlyPolledHttp) {
        return;
      }
      if (!this.isConfigured()) return;

      this.pollBusy = true;
      try {
        const ok = await this.ensureInitialized();
        if (!ok) return;

        const targets: string[] = [];
        if (this.resolvedSymbols[this.focusedSymbolId]) {
          targets.push(this.focusedSymbolId);
        }

        const availableWatchlist = PRIORITY_WATCHLIST_IDS.filter(
          (id) => id !== this.focusedSymbolId && Boolean(this.resolvedSymbols[id])
        );
        for (let k = 0; k < 2 && availableWatchlist.length > 0; k++) {
          const pick = availableWatchlist[this.watchlistCursor % availableWatchlist.length];
          this.watchlistCursor = (this.watchlistCursor + 1) % availableWatchlist.length;
          if (!targets.includes(pick)) targets.push(pick);
        }

        const results = await Promise.all(targets.map((id) => this.pollSingleXmPrice(id)));
        const delta: Record<string, ServerLiveQuote> = {};
        results.forEach((q, idx) => {
          if (q) delta[targets[idx]] = q;
        });

        if (Object.keys(delta).length > 0) {
          this.broadcastSse({
            type: 'xm-quotes',
            quotes: delta,
            updatedAt: Date.now(),
          });
        }
      } finally {
        this.pollBusy = false;
      }
    }, 950);
  }

  /* --- 1,000-Bar Genuine XM MT5 Historical Candles --- */
  async fetchXmCandles(
    id: string,
    tf: string
  ): Promise<{ source: 'xm-mt5'; xmSymbol: string; candles: ServerCandlePoint[] } | null> {
    if (!this.isConfigured()) return null;
    const ready = await this.ensureInitialized();
    if (!ready || !this.region) return null;

    const creds = this.readCredentials();
    const xmSymbol = this.resolvedSymbols[id];
    if (!xmSymbol) return null;

    const spec = MT5_TIMEFRAME_MAP[tf] ?? MT5_TIMEFRAME_MAP['1m'];
    const cacheKey = `${xmSymbol}:${tf}`;
    const ttlMs = tf === '1m' ? 4000 : 12_000;
    const now = Date.now();
    const cached = this.xmCandleCache.get(cacheKey);
    if (cached && now - cached.ts < ttlMs && cached.candles.length > 0) {
      return { source: 'xm-mt5', xmSymbol, candles: cached.candles };
    }

    try {
      const url = `https://mt-market-data-client-api-v1.${this.region}.agiliumtrade.ai/users/current/accounts/${encodeURIComponent(
        creds.accountId
      )}/historical-market-data/symbols/${encodeURIComponent(
        xmSymbol
      )}/timeframes/${spec.mt5Tf}/candles?limit=1000`;

      const res = await fetch(url, {
        headers: {
          'auth-token': creds.token,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(9000),
      });
      if (!res.ok) return null;

      const raw = (await res.json()) as Array<{
        time?: string;
        open?: number;
        high?: number;
        low?: number;
        close?: number;
      }>;
      if (!Array.isArray(raw) || raw.length === 0) return null;

      const parsed: ServerCandlePoint[] = [];
      for (const row of raw) {
        const tsMs = row.time ? Date.parse(row.time) : NaN;
        if (
          !Number.isFinite(tsMs) ||
          typeof row.open !== 'number' ||
          typeof row.high !== 'number' ||
          typeof row.low !== 'number' ||
          typeof row.close !== 'number' ||
          row.close <= 0
        ) {
          continue;
        }
        parsed.push({
          time: Math.floor(tsMs / 1000),
          open: row.open,
          high: Math.max(row.high, row.open, row.close),
          low: Math.min(row.low, row.open, row.close),
          close: row.close,
        });
      }

      parsed.sort((a, b) => a.time - b.time);
      const deduped: ServerCandlePoint[] = [];
      for (const c of parsed) {
        if (deduped.length === 0 || c.time > deduped[deduped.length - 1].time) {
          deduped.push(c);
        } else {
          deduped[deduped.length - 1] = c;
        }
      }

      let finalCandles = deduped;
      if (spec.aggregateBars && spec.aggregateBars > 1 && deduped.length >= spec.aggregateBars) {
        const agg: ServerCandlePoint[] = [];
        const n = spec.aggregateBars;
        for (let i = 0; i < deduped.length; i += n) {
          const chunk = deduped.slice(i, i + n);
          if (chunk.length === 0) continue;
          agg.push({
            time: chunk[0].time,
            open: chunk[0].open,
            high: Math.max(...chunk.map((x) => x.high)),
            low: Math.min(...chunk.map((x) => x.low)),
            close: chunk[chunk.length - 1].close,
          });
        }
        finalCandles = agg;
      }

      if (finalCandles.length < 10) return null;

      this.xmCandleCache.set(cacheKey, { candles: finalCandles, ts: now });
      return { source: 'xm-mt5', xmSymbol, candles: finalCandles };
    } catch {
      return null;
    }
  }

  /* --- Yahoo Finance Fallback Quotes & Candles --- */
  async fetchYahooQuotes(): Promise<Record<string, ServerLiveQuote>> {
    const now = Date.now();
    if (this.yahooQuoteCache && now - this.yahooQuoteCache.ts < 4500) {
      return this.yahooQuoteCache.data;
    }
    if (this.yahooQuoteInFlight) return this.yahooQuoteInFlight;

    this.yahooQuoteInFlight = (async () => {
      const entries = Object.entries(YAHOO_SYMBOL_MAP);
      const results: Record<string, ServerLiveQuote> = {};

      await Promise.all(
        entries.map(async ([id, yahooSym]) => {
          try {
            const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
              yahooSym
            )}?interval=5m&range=1d`;
            const res = await fetch(url, {
              headers: {
                'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
                Accept: 'application/json',
              },
              signal: AbortSignal.timeout(4500),
            });
            if (!res.ok) return;
            const json = (await res.json()) as {
              chart?: {
                result?: Array<{
                  meta?: {
                    regularMarketPrice?: number;
                    chartPreviousClose?: number;
                    previousClose?: number;
                    regularMarketDayHigh?: number;
                    regularMarketDayLow?: number;
                    regularMarketChangePercent?: number;
                  };
                  indicators?: {
                    quote?: Array<{ close?: Array<number | null> }>;
                  };
                }>;
              };
            };

            const item = json.chart?.result?.[0];
            const meta = item?.meta;
            if (!meta || typeof meta.regularMarketPrice !== 'number') return;

            const price = meta.regularMarketPrice;
            const prevClose = meta.chartPreviousClose ?? meta.previousClose ?? price;
            const changePercent =
              typeof meta.regularMarketChangePercent === 'number'
                ? meta.regularMarketChangePercent
                : prevClose > 0
                  ? ((price - prevClose) / prevClose) * 100
                  : 0;

            const closes = (item?.indicators?.quote?.[0]?.close ?? []).filter(
              (v): v is number => typeof v === 'number' && Number.isFinite(v)
            );
            const hourAgoPrice =
              closes.length >= 13 ? closes[closes.length - 13] : closes[0] ?? prevClose;
            const hourChangeAbs = price - hourAgoPrice;
            const hourChangePct =
              hourAgoPrice > 0 ? (hourChangeAbs / hourAgoPrice) * 100 : 0;

            results[id] = {
              bid: price,
              ask: price,
              price,
              prevClose,
              changePercent,
              high24h:
                typeof meta.regularMarketDayHigh === 'number' && meta.regularMarketDayHigh > 0
                  ? meta.regularMarketDayHigh
                  : price * 1.005,
              low24h:
                typeof meta.regularMarketDayLow === 'number' && meta.regularMarketDayLow > 0
                  ? meta.regularMarketDayLow
                  : price * 0.995,
              hourChangeAbs,
              hourChangePct,
              source: 'yahoo',
              updatedAt: Date.now(),
            };
          } catch {
            // Skip individual symbol timeouts gracefully
          }
        })
      );

      if (Object.keys(results).length > 0) {
        this.yahooQuoteCache = { data: results, ts: Date.now() };
      }
      return this.yahooQuoteCache?.data ?? results;
    })().finally(() => {
      this.yahooQuoteInFlight = null;
    });

    return this.yahooQuoteInFlight;
  }

  async fetchYahooCandles(id: string, tf: string): Promise<ServerCandlePoint[]> {
    const yahooSym = YAHOO_SYMBOL_MAP[id];
    if (!yahooSym) return [];
    const cacheKey = `${id}:${tf}`;
    const now = Date.now();
    const hit = this.yahooCandleCache.get(cacheKey);
    if (hit && now - hit.ts < 15_000 && hit.candles.length > 0) {
      return hit.candles;
    }

    const spec = YAHOO_INTERVAL_MAP[tf] ?? YAHOO_INTERVAL_MAP['1m'];
    const rangesToTry = tf === '1m' ? ['5d', '1d'] : [spec.range];

    for (const range of rangesToTry) {
      try {
        const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
          yahooSym
        )}?interval=${spec.interval}&range=${range}`;
        const res = await fetch(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
            Accept: 'application/json',
          },
          signal: AbortSignal.timeout(5500),
        });
        if (!res.ok) continue;

        const json = (await res.json()) as {
          chart?: {
            result?: Array<{
              timestamp?: number[];
              indicators?: {
                quote?: Array<{
                  open?: Array<number | null>;
                  high?: Array<number | null>;
                  low?: Array<number | null>;
                  close?: Array<number | null>;
                }>;
              };
            }>;
          };
        };

        const result = json.chart?.result?.[0];
        const tsList = result?.timestamp ?? [];
        const q = result?.indicators?.quote?.[0];
        if (!q || tsList.length === 0) continue;

        const raw: ServerCandlePoint[] = [];
        for (let i = 0; i < tsList.length; i++) {
          const o = q.open?.[i];
          const h = q.high?.[i];
          const l = q.low?.[i];
          const c = q.close?.[i];
          const t = tsList[i];
          if (
            typeof t === 'number' &&
            typeof o === 'number' &&
            typeof h === 'number' &&
            typeof l === 'number' &&
            typeof c === 'number' &&
            o > 0 &&
            h > 0 &&
            l > 0 &&
            c > 0 &&
            Number.isFinite(o) &&
            Number.isFinite(h) &&
            Number.isFinite(l) &&
            Number.isFinite(c)
          ) {
            if (raw.length === 0 || t > raw[raw.length - 1].time) {
              raw.push({
                time: t,
                open: o,
                high: Math.max(h, o, c),
                low: Math.min(l, o, c),
                close: c,
              });
            }
          }
        }

        if (raw.length < 10) continue;

        const recent = raw.slice(-1000);
        const sanitized = recent.filter((b, idx) => {
          const neighbor = recent[Math.max(0, idx - 1)]?.close ?? b.close;
          const jump = Math.abs(b.close - neighbor) / Math.max(neighbor, 1e-6);
          const barRange = (b.high - b.low) / Math.max(b.close, 1e-6);
          return jump < 0.22 && barRange < 0.14;
        });

        if (sanitized.length >= 10) {
          if (yahooSym.endsWith('=X')) {
            const flatRatio =
              sanitized.filter((b) => Math.abs(b.high - b.low) < 1e-9).length /
              sanitized.length;
            if (flatRatio > 0.65) {
              for (let i = 1; i < sanitized.length; i++) {
                const prevClose = sanitized[i - 1].close;
                const cur = sanitized[i];
                sanitized[i] = {
                  time: cur.time,
                  open: prevClose,
                  high: Math.max(cur.high, prevClose, cur.close),
                  low: Math.min(cur.low, prevClose, cur.close),
                  close: cur.close,
                };
              }
            }
          }
          this.yahooCandleCache.set(cacheKey, { candles: sanitized, ts: now });
          return sanitized;
        }
      } catch {
        // Try next range fallback
      }
    }
    return [];
  }

  /* --- HTTP Route Handlers (Shared by Vite Dev Server & Vercel Node Functions) --- */

  async getStatus(): Promise<XmBridgeStatus> {
    const configured = this.isConfigured();
    if (configured && !this.connected) {
      await this.ensureInitialized();
    }
    return {
      configured,
      connected: configured && this.connected,
      mode: configured && this.connected ? 'xm-mt5' : 'fallback',
      region: this.region,
      brokerServer: this.brokerServer,
      platform: this.platform,
      connectionStatus: this.connectionStatus,
      matchedSymbolsCount: Object.keys(this.resolvedSymbols).length,
      matchedSymbols: this.resolvedSymbols,
      focusedSymbolId: this.focusedSymbolId,
      activeSubscribers: this.sseClients.size,
      lastTickAt: this.lastTickAt,
      lastError: this.lastError,
    };
  }

  async handleStatusRequest(_req: IncomingMessage, res: ServerResponse): Promise<void> {
    const status = await this.getStatus();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(status));
  }

  async handleLiveQuotesRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
    try {
      this.lastHttpQuoteAccessAt = Date.now();
      const parsedUrl = new URL(req.url ?? '', 'http://127.0.0.1:5188');
      const focus = parsedUrl.searchParams.get('focus');
      if (focus) this.setFocusedSymbol(focus);

      const yahooQuotes = await this.fetchYahooQuotes();
      const merged: Record<string, ServerLiveQuote> = { ...yahooQuotes };

      if (this.isConfigured()) {
        const ok = await this.ensureInitialized();
        if (ok) {
          this.ensurePollLoop();
          if (focus && !this.xmQuotes[focus] && this.resolvedSymbols[focus]) {
            await this.pollSingleXmPrice(focus);
          }
          for (const [id, q] of Object.entries(this.xmQuotes)) {
            merged[id] = q;
          }
        }
      }

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(
        JSON.stringify({
          mode: this.connected ? 'xm-mt5' : 'fallback',
          quotes: merged,
          updatedAt: Date.now(),
        })
      );
    } catch {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ mode: 'fallback', quotes: {}, updatedAt: Date.now() }));
    }
  }

  async handleLiveCandlesRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
    try {
      const parsedUrl = new URL(req.url ?? '', 'http://127.0.0.1:5188');
      const id = parsedUrl.searchParams.get('id') ?? 'gold-i';
      const tf = parsedUrl.searchParams.get('interval') ?? '1m';
      const baseTf = parsedUrl.searchParams.get('baseTf') ?? tf;
      this.setFocusedSymbol(id);

      const xmResult = await this.fetchXmCandles(id, tf);
      if (xmResult && xmResult.candles.length > 0) {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store');
        res.end(
          JSON.stringify({
            source: 'xm-mt5',
            xmSymbol: xmResult.xmSymbol,
            candles: xmResult.candles,
            id,
            interval: tf,
          })
        );
        return;
      }

      const fallbackCandles = await this.fetchYahooCandles(id, baseTf);
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(
        JSON.stringify({
          source: fallbackCandles.length > 0 ? 'yahoo' : 'none',
          candles: fallbackCandles,
          id,
          interval: tf,
        })
      );
    } catch {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ source: 'none', candles: [] }));
    }
  }

  async handleSseStreamRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const parsedUrl = new URL(req.url ?? '', 'http://127.0.0.1:5188');
    const focus = parsedUrl.searchParams.get('focus');
    if (focus) this.setFocusedSymbol(focus);

    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });

    this.sseClients.add(res);
    const status = await this.getStatus();
    res.write(
      `data: ${JSON.stringify({
        type: 'xm-hello',
        status,
        quotes: this.xmQuotes,
      })}\n\n`
    );

    if (status.connected && this.focusedSymbolId) {
      this.ensurePollLoop();
      const firstTick = await this.pollSingleXmPrice(this.focusedSymbolId);
      if (firstTick && !res.writableEnded) {
        res.write(
          `data: ${JSON.stringify({
            type: 'xm-quotes',
            quotes: { [this.focusedSymbolId]: firstTick },
            updatedAt: Date.now(),
          })}\n\n`
        );
      }
    }

    const heartbeat = setInterval(() => {
      if (res.writableEnded) {
        clearInterval(heartbeat);
        this.sseClients.delete(res);
        return;
      }
      try {
        res.write(`: heartbeat ${Date.now()}\n\n`);
      } catch {
        clearInterval(heartbeat);
        this.sseClients.delete(res);
      }
    }, 15_000);

    req.on('close', () => {
      clearInterval(heartbeat);
      this.sseClients.delete(res);
    });
  }
}

let singletonBridge: XmMetaApiBridgeService | null = null;

export function getXmMetaApiBridge(projectRoot = process.cwd()): XmMetaApiBridgeService {
  if (!singletonBridge) {
    singletonBridge = new XmMetaApiBridgeService(projectRoot);
  }
  return singletonBridge;
}
