import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';

/* ==========================================================================
   Server-Side Real-Time XM MT5 Market Data Bridge
   Supports:
   1. Self-Hosted TradeGPT MT5 Farm (MT5_FARM_URL + MT5_FARM_API_KEY, strictly
      read-only market data endpoints — /accounts, /symbols, /tick, /candles).
   2. MetaApi Cloud (METAAPI_TOKEN + METAAPI_ACCOUNT_ID).
   3. Automatic Yahoo Finance fallback only for unconfigured setups or symbols
      absent from the connected XM MT5 broker server.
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
  volume?: number;
}

export interface XmBridgeStatus {
  configured: boolean;
  connected: boolean;
  mode: 'xm-mt5' | 'fallback';
  provider?: 'mt5-farm' | 'metaapi' | null;
  accountId?: string | null;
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

interface BridgeCredentials {
  provider: 'mt5-farm' | 'metaapi' | null;
  farmUrl: string;
  farmApiKey: string;
  farmAccountId: string;
  metaToken: string;
  metaAccountId: string;
  metaRegionOverride: string;
}

interface DailyAnchor {
  prevClose: number;
  dayOpen: number;
  high24h: number;
  low24h: number;
  fetchedAt: number;
}

// Ordered XM MT5 symbol candidates covering all 48 dashboard instruments across Standard & Ultra Low servers
const XM_SYMBOL_CANDIDATES: Record<string, string[]> = {
  'gold-i': ['GOLD.i#', 'GOLD#', 'GOLD.i', 'GOLD', 'GOLDm', 'XAUUSD.i#', 'XAUUSD#', 'XAUUSD'],
  'silver-i': ['SILVER.i#', 'SILVER#', 'SILVER.i', 'SILVER', 'SILVERm', 'XAGUSD.i#', 'XAGUSD#', 'XAGUSD'],
  'gold24-7': ['GOLD24-7.i#', 'GOLD24-7#', 'GOLD24-7.i', 'GOLD24-7'],
  xaueur: ['XAUEUR.i#', 'XAUEUR#', 'XAUEUR.i', 'XAUEUR'],
  ngascash: ['NGASCash#', 'NGASCash', 'NGAS#', 'NGAS'],
  oilcash: ['OILCash#', 'OILCash', 'OIL#', 'USOILCash#', 'WTI#'],
  brentcash: ['BRENTCash#', 'BRENTCash', 'BRENT#', 'UKOILCash#'],
  btcusd: ['BTCUSD#', 'BTCUSD.i#', 'BTCUSD', 'BTCUSDm'],
  ethusd: ['ETHUSD#', 'ETHUSD.i#', 'ETHUSD', 'ETHUSDm'],
  solusd: ['SOLUSD#', 'SOLUSD.i#', 'SOLUSD'],
  fetusd: ['FETUSD#', 'FETUSD.i#', 'FETUSD'],
  lrcusd: ['LRCUSD#', 'LRCUSD.i#', 'LRCUSD'],
  sandusd: ['SANDUSD#', 'SANDUSD.i#', 'SANDUSD'],
  zecusd: ['ZECUSD#', 'ZECUSD.i#', 'ZECUSD'],
  atomusd: ['ATOMUSD#', 'ATOMUSD.i#', 'ATOMUSD'],
  eurusd: ['EURUSD.i#', 'EURUSD#', 'EURUSD.i', 'EURUSD', 'EURUSDm'],
  usdjpy: ['USDJPY.i#', 'USDJPY#', 'USDJPY.i', 'USDJPY', 'USDJPYm'],
  gbpusd: ['GBPUSD.i#', 'GBPUSD#', 'GBPUSD.i', 'GBPUSD', 'GBPUSDm'],
  gbpjpy: ['GBPJPY.i#', 'GBPJPY#', 'GBPJPY.i', 'GBPJPY', 'GBPJPYm'],
  usdzar: ['USDZAR.i#', 'USDZAR#', 'USDZAR.i', 'USDZAR'],
  usdmxn: ['USDMXN.i#', 'USDMXN#', 'USDMXN.i', 'USDMXN'],
  audcad: ['AUDCAD.i#', 'AUDCAD#', 'AUDCAD.i', 'AUDCAD'],
  audusd: ['AUDUSD.i#', 'AUDUSD#', 'AUDUSD.i', 'AUDUSD'],
  eurjpy: ['EURJPY.i#', 'EURJPY#', 'EURJPY.i', 'EURJPY'],
  usdcad: ['USDCAD.i#', 'USDCAD#', 'USDCAD.i', 'USDCAD'],
  usdchf: ['USDCHF.i#', 'USDCHF#', 'USDCHF.i', 'USDCHF'],
  jp225cash: ['JP225Cash#', 'JP225Cash', 'JP225#', 'JP225'],
  us100cash: ['US100Cash#', 'US100Cash', 'US100#', 'US100', 'USTEC#', 'USTEC'],
  us30cash: ['US30Cash#', 'US30Cash', 'US30#', 'US30'],
  ger40cash: ['GER40Cash#', 'GER40Cash', 'GER40#', 'GER40', 'DE40Cash#'],
  us500cash: ['US500Cash#', 'US500Cash', 'US500#', 'US500'],
  us500: ['US500#', 'US500Cash#', 'US500Cash', 'US500'],
  vix: ['VIX#', 'VIXCash#', 'VIXCash', 'VIX', 'VIX-JAN27', 'VIX-FEB27', 'VIX-MAR27'],
  nvidia: ['Nvidia#', 'Nvidia', 'NVDA#', 'NVDA.OQ#', 'NVDA'],
  apple: ['Apple#', 'Apple', 'AAPL#', 'AAPL.OQ#', 'AAPL'],
  tesla: ['Tesla#', 'Tesla', 'TSLA#', 'TSLA.OQ#', 'TSLA'],
  netflix: ['Netflix#', 'Netflix', 'NFLX#', 'NFLX.OQ#', 'NFLX'],
  intel: ['Intel#', 'Intel', 'INTC#', 'INTC.OQ#', 'INTC'],
  spacex: ['SpaceX#', 'SpaceX'],
  micron: ['Micron#', 'Micron', 'MU#', 'MU.OQ#', 'MU'],
  microsoft: ['Microsoft#', 'Microsoft', 'MSFT#', 'MSFT.OQ#', 'MSFT'],
  google: ['Google#', 'Google', 'GOOGL#', 'GOOG#', 'GOOGL'],
  amazon: ['Amazon#', 'Amazon', 'AMZN#', 'AMZN.OQ#', 'AMZN'],
  facebook: ['Facebook#', 'Facebook', 'META#', 'META.OQ#', 'META'],
  'etf-spy': ['SPY#', 'SPY.P#', 'SPY'],
  'etf-qqq': ['QQQ#', 'QQQ.O#', 'QQQ'],
  'thematic-ai': ['BOTZ#', 'AI_INDX#', 'AI-Tech#', 'AI-Tech', 'BOTZ'],
  'thematic-clean': ['ICLN#', 'CleanEnergy#', 'CleanEnergy', 'ICLN'],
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

const MT5_TIMEFRAME_MAP: Record<
  string,
  { metaTf: string; farmTf: string; aggregateBars?: number }
> = {
  '1s': { metaTf: '1m', farmTf: 'M1' },
  '5s': { metaTf: '1m', farmTf: 'M1' },
  '15s': { metaTf: '1m', farmTf: 'M1' },
  '30s': { metaTf: '1m', farmTf: 'M1' },
  '1m': { metaTf: '1m', farmTf: 'M1' },
  '2m': { metaTf: '1m', farmTf: 'M2' },
  '3m': { metaTf: '3m', farmTf: 'M3' },
  '5m': { metaTf: '5m', farmTf: 'M5' },
  '10m': { metaTf: '5m', farmTf: 'M10' },
  '15m': { metaTf: '15m', farmTf: 'M15' },
  '30m': { metaTf: '30m', farmTf: 'M30' },
  '45m': { metaTf: '15m', farmTf: 'M15', aggregateBars: 3 },
  '1h': { metaTf: '1h', farmTf: 'H1' },
  '1H': { metaTf: '1h', farmTf: 'H1' },
  '2h': { metaTf: '2h', farmTf: 'H2' },
  '3h': { metaTf: '1h', farmTf: 'H3' },
  '4h': { metaTf: '4h', farmTf: 'H4' },
  '4H': { metaTf: '4h', farmTf: 'H4' },
  '1D': { metaTf: '1d', farmTf: 'D1' },
  '1d': { metaTf: '1d', farmTf: 'D1' },
  '1W': { metaTf: '1w', farmTf: 'W1' },
  '1w': { metaTf: '1w', farmTf: 'W1' },
  '1M': { metaTf: '1mn', farmTf: 'MN1' },
  '3M': { metaTf: '1mn', farmTf: 'MN1', aggregateBars: 3 },
  '6M': { metaTf: '1mn', farmTf: 'MN1', aggregateBars: 6 },
  '12M': { metaTf: '1mn', farmTf: 'MN1', aggregateBars: 12 },
};

/* --- Yahoo Finance Fallback Symbol & Interval Maps --- */
const YAHOO_SYMBOL_MAP: Record<string, string> = {
  'gold-i': 'GC=F',
  'silver-i': 'SI=F',
  oilcash: 'CL=F',
  brentcash: 'BZ=F',
  ngascash: 'NG=F',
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
  audcad: 'AUDCAD=X',
  audusd: 'AUDUSD=X',
  eurjpy: 'EURJPY=X',
  usdcad: 'USDCAD=X',
  usdchf: 'USDCHF=X',
  netflix: 'NFLX',
  nvidia: 'NVDA',
  intel: 'INTC',
  apple: 'AAPL',
  tesla: 'TSLA',
  micron: 'MU',
  microsoft: 'MSFT',
  google: 'GOOGL',
  amazon: 'AMZN',
  facebook: 'META',
  'etf-spy': 'SPY',
  'etf-qqq': 'QQQ',
  'thematic-ai': 'BOTZ',
  'thematic-clean': 'ICLN',
};

const YAHOO_INTERVAL_MAP: Record<string, { interval: string; range: string }> = {
  '1m': { interval: '1m', range: '5d' },
  '2m': { interval: '2m', range: '5d' },
  '3m': { interval: '5m', range: '1mo' },
  '5m': { interval: '5m', range: '1mo' },
  '10m': { interval: '15m', range: '1mo' },
  '15m': { interval: '15m', range: '1mo' },
  '30m': { interval: '30m', range: '1mo' },
  '45m': { interval: '60m', range: '3mo' },
  '1h': { interval: '60m', range: '3mo' },
  '1H': { interval: '60m', range: '3mo' },
  '2h': { interval: '60m', range: '3mo' },
  '3h': { interval: '60m', range: '6mo' },
  '4h': { interval: '60m', range: '6mo' },
  '4H': { interval: '60m', range: '6mo' },
  '1D': { interval: '1d', range: '5y' },
  '1W': { interval: '1wk', range: '10y' },
  '1M': { interval: '1mo', range: '10y' },
};

function escapeRegex(raw: string): string {
  return raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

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

  private activeAccountId: string | null = null;
  private directSidecarBaseUrl: string | null = null;
  private lastOrchestratorTouchAt = 0;
  private region: string | null = null;
  private brokerServer: string | null = null;
  private platform: string | null = null;
  private connectionStatus: string | null = null;
  private connected = false;
  private initInFlight: Promise<boolean> | null = null;
  private warmupInFlight: Promise<void> | null = null;
  private lastInitAttemptAt = 0;
  private lastError: string | null = null;
  private lastTickAt: number | null = null;
  // XM MT5 broker clock offset relative to UTC (e.g. +7200s in winter UTC+2, +10800s in EEST UTC+3)
  private brokerOffsetSec = 7200;

  private resolvedSymbols: Record<string, string> = {};
  private xmQuotes: Record<string, ServerLiveQuote> = {};
  private dailyAnchors = new Map<string, DailyAnchor>();
  private xmCandleCache = new Map<string, { candles: ServerCandlePoint[]; ts: number }>();

  private yahooQuoteCache: { data: Record<string, ServerLiveQuote>; ts: number } | null = null;
  private yahooQuoteInFlight: Promise<Record<string, ServerLiveQuote>> | null = null;
  private yahooCandleCache = new Map<string, { candles: ServerCandlePoint[]; ts: number }>();

  private focusedSymbolId = 'gold-i';
  private priorityCursor = 0;
  private secondaryCursor = 0;
  private pollCycleCount = 0;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private pollBusy = false;
  private lastHttpQuoteAccessAt = 0;
  private sseClients = new Set<ServerResponse>();

  constructor(projectRoot: string) {
    this.projectRoot = projectRoot;
  }

  private readCredentials(): BridgeCredentials {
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

    const farmUrl = (
      this.cachedFileEnv.MT5_FARM_URL ||
      process.env.MT5_FARM_URL ||
      ''
    )
      .trim()
      .replace(/\/+$/, '');
    const farmApiKey = (
      this.cachedFileEnv.MT5_FARM_API_KEY ||
      process.env.MT5_FARM_API_KEY ||
      ''
    ).trim();
    const farmAccountId = (
      this.cachedFileEnv.MT5_FARM_ACCOUNT_ID ||
      process.env.MT5_FARM_ACCOUNT_ID ||
      ''
    ).trim();

    const metaToken = (
      this.cachedFileEnv.METAAPI_TOKEN ||
      process.env.METAAPI_TOKEN ||
      ''
    ).trim();
    const metaAccountId = (
      this.cachedFileEnv.METAAPI_ACCOUNT_ID ||
      process.env.METAAPI_ACCOUNT_ID ||
      ''
    ).trim();
    const metaRegionOverride = (
      this.cachedFileEnv.METAAPI_REGION ||
      process.env.METAAPI_REGION ||
      ''
    ).trim();

    const provider: 'mt5-farm' | 'metaapi' | null =
      farmUrl && farmApiKey
        ? 'mt5-farm'
        : metaToken && metaAccountId
          ? 'metaapi'
          : null;

    const sig = `${provider}:${farmUrl}:${farmApiKey.slice(0, 6)}:${farmAccountId}:${metaToken.slice(0, 8)}:${metaAccountId}:${metaRegionOverride}`;
    if (sig !== this.activeCredSignature) {
      this.activeCredSignature = sig;
      this.activeAccountId = null;
      this.directSidecarBaseUrl = null;
      this.region = metaRegionOverride || null;
      this.connected = false;
      this.resolvedSymbols = {};
      this.xmQuotes = {};
      this.dailyAnchors.clear();
      this.xmCandleCache.clear();
      this.lastInitAttemptAt = 0;
      this.lastError = null;
    }

    return {
      provider,
      farmUrl,
      farmApiKey,
      farmAccountId,
      metaToken,
      metaAccountId,
      metaRegionOverride,
    };
  }

  isConfigured(): boolean {
    return this.readCredentials().provider !== null;
  }

  setFocusedSymbol(id: string): void {
    if (id && typeof id === 'string') {
      this.focusedSymbolId = id.trim();
    }
  }

  private matchBrokerSymbols(serverSymbols: string[]): Record<string, string> {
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
      // Safe broker suffix / futures contract fallback (never matches unrelated tickers like QQQ->QQQM or GOLD->GoldenOcean)
      if (!matched[id]) {
        const baseCore = candidates[0]
          .replace(/(\.i)?#$/i, '')
          .replace(/cash$/i, '')
          .toLowerCase();
        const safeSuffixRe = new RegExp(
          `^${escapeRegex(baseCore)}(cash)?(\\.i)?(#|m|-[a-z]{3}\\d{2})?$`,
          'i'
        );
        const found = serverSymbols.find((s) => safeSuffixRe.test(s));
        if (found) matched[id] = found;
      }
    }
    return matched;
  }

  private async ensureInitialized(): Promise<boolean> {
    const creds = this.readCredentials();
    if (!creds.provider) {
      this.connected = false;
      return false;
    }
    if (
      this.connected &&
      this.region &&
      this.activeAccountId &&
      Object.keys(this.resolvedSymbols).length > 0
    ) {
      return true;
    }
    if (this.initInFlight) return this.initInFlight;

    const now = Date.now();
    if (now - this.lastInitAttemptAt < 4000) {
      return this.connected;
    }
    this.lastInitAttemptAt = now;

    this.initInFlight = (async () => {
      try {
        if (creds.provider === 'mt5-farm') {
          return await this.initializeMt5Farm(creds);
        }
        return await this.initializeMetaApi(creds);
      } catch (err) {
        this.lastError =
          err instanceof Error ? err.message : 'Unable to reach MT5 market data endpoint';
        this.connected = false;
        return false;
      } finally {
        this.initInFlight = null;
      }
    })();

    return this.initInFlight;
  }

  /* --- Self-Hosted MT5 Connection Farm Initialization (Read-Only) --- */
  private async initializeMt5Farm(creds: BridgeCredentials): Promise<boolean> {
    const headers = {
      'X-API-Key': creds.farmApiKey,
      Accept: 'application/json',
    };

    const accRes = await fetch(`${creds.farmUrl}/accounts`, {
      headers,
      signal: AbortSignal.timeout(5000),
    });
    if (!accRes.ok) {
      this.lastError = `MT5 Farm /accounts returned HTTP ${accRes.status}`;
      this.connected = false;
      return false;
    }

    const accounts = (await accRes.json()) as Array<{
      accountId?: string;
      id?: string;
      ip?: string;
      port?: number;
      server?: string;
      status?: string;
    }>;

    if (!Array.isArray(accounts) || accounts.length === 0) {
      this.lastError = 'No MT5 accounts registered on MT5 Farm';
      this.connected = false;
      return false;
    }

    const chosen =
      (creds.farmAccountId
        ? accounts.find(
            (a) => a.accountId === creds.farmAccountId || a.id === creds.farmAccountId
          )
        : null) ??
      accounts.find(
        (a) => a.status === 'connected' && /xm/i.test(String(a.server ?? ''))
      ) ??
      accounts.find((a) => a.status === 'connected') ??
      accounts[0];

    const accountId = chosen?.accountId || chosen?.id;
    if (!accountId) {
      this.lastError = 'Unable to resolve MT5 Farm account ID';
      this.connected = false;
      return false;
    }

    this.activeAccountId = accountId;
    this.directSidecarBaseUrl = chosen.ip ? `http://${chosen.ip}:8000` : null;
    this.lastOrchestratorTouchAt = Date.now();
    this.region = 'mt5-farm-local';
    this.brokerServer = chosen.server ?? 'XMGlobal-MT5';
    this.platform = 'mt5';
    this.connectionStatus = (chosen.status ?? 'connected').toUpperCase();

    const symUrl = `${creds.farmUrl}/users/current/accounts/${encodeURIComponent(
      accountId
    )}/symbols`;
    const symRes = await fetch(symUrl, {
      headers,
      signal: AbortSignal.timeout(7500),
    });

    if (symRes.status === 202) {
      this.lastError = 'MT5 Farm container is waking from hibernation';
      this.connected = false;
      return false;
    }
    if (!symRes.ok) {
      this.lastError = `MT5 Farm /symbols returned HTTP ${symRes.status}`;
      this.connected = false;
      return false;
    }

    const serverSymbols = (await symRes.json()) as string[];
    if (!Array.isArray(serverSymbols) || serverSymbols.length === 0) {
      this.lastError = 'XM MT5 terminal is synchronizing symbols';
      this.connected = false;
      return false;
    }

    const matched = this.matchBrokerSymbols(serverSymbols);
    this.resolvedSymbols = matched;
    this.connected = Object.keys(matched).length > 0;
    this.lastError = this.connected ? null : 'No matching XM symbols found on MT5 Farm account';

    if (this.connected) {
      this.ensurePollLoop();
      this.triggerInitialWarmup();
    }
    return this.connected;
  }

  /* --- MetaApi Cloud Initialization --- */
  private async initializeMetaApi(creds: BridgeCredentials): Promise<boolean> {
    let discoveredRegion = creds.metaRegionOverride || 'new-york';
    const provUrl = `https://mt-provisioning-api-v1.agiliumtrade.agiliumtrade.ai/users/current/accounts/${encodeURIComponent(
      creds.metaAccountId
    )}`;
    const provRes = await fetch(provUrl, {
      headers: {
        'auth-token': creds.metaToken,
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
      if (meta.region && !creds.metaRegionOverride) {
        discoveredRegion = meta.region;
      }
      this.brokerServer = meta.server ?? null;
      this.platform = meta.platform ?? 'mt5';
      this.connectionStatus = meta.connectionStatus ?? meta.state ?? null;
    } else if (!creds.metaRegionOverride) {
      this.lastError = `MetaApi provisioning check returned HTTP ${provRes.status}`;
      this.connected = false;
      return false;
    }

    this.activeAccountId = creds.metaAccountId;
    this.region = discoveredRegion;

    const symUrl = `https://mt-client-api-v1.${discoveredRegion}.agiliumtrade.ai/users/current/accounts/${encodeURIComponent(
      creds.metaAccountId
    )}/symbols`;
    const symRes = await fetch(symUrl, {
      headers: {
        'auth-token': creds.metaToken,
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

    const matched = this.matchBrokerSymbols(serverSymbols);
    this.resolvedSymbols = matched;
    this.connected = Object.keys(matched).length > 0;
    this.lastError = this.connected ? null : 'No matching XM symbols found on MT5 account';

    if (this.connected) {
      this.ensurePollLoop();
      this.triggerInitialWarmup();
    }
    return this.connected;
  }

  /* --- Gentle Sequential Initial Warmup (2 symbols at a time, zero container strain) --- */
  private triggerInitialWarmup(): void {
    if (this.warmupInFlight) return;
    this.warmupInFlight = (async () => {
      try {
        const idsToWarm = [
          ...PRIORITY_WATCHLIST_IDS.filter((id) => Boolean(this.resolvedSymbols[id])),
          ...Object.keys(this.resolvedSymbols).filter(
            (id) => !PRIORITY_WATCHLIST_IDS.includes(id)
          ),
        ];
        for (let i = 0; i < idsToWarm.length; i += 2) {
          if (!this.connected) break;
          const pair = idsToWarm.slice(i, i + 2);
          const quotes = await Promise.all(pair.map((id) => this.pollSingleXmPrice(id)));
          const delta: Record<string, ServerLiveQuote> = {};
          quotes.forEach((q, idx) => {
            if (q) delta[pair[idx]] = q;
          });
          if (Object.keys(delta).length > 0) {
            this.broadcastSse({
              type: 'xm-quotes',
              quotes: delta,
              updatedAt: Date.now(),
            });
          }
          // Brief pause after the 15 priority instruments so secondary symbols warm gently
          if (i >= PRIORITY_WATCHLIST_IDS.length) {
            await new Promise((r) => setTimeout(r, 80));
          }
        }
      } finally {
        this.warmupInFlight = null;
      }
    })();
  }

  private updateBrokerOffsetFromTick(tickEpochSec: number): void {
    const nowSec = Math.floor(Date.now() / 1000);
    const rawDiff = tickEpochSec - nowSec;
    // Valid MT5 broker timezone offsets fall within [-12h, +14h]; snap to nearest 30-min zone
    if (Number.isFinite(rawDiff) && Math.abs(rawDiff) <= 14 * 3600) {
      const snapped = Math.round(rawDiff / 1800) * 1800;
      if (Math.abs(rawDiff - snapped) < 600) {
        this.brokerOffsetSec = snapped;
      }
    }
  }

  private async getDailyAnchor(
    creds: BridgeCredentials,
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
      let res: Response | null = null;
      if (creds.provider === 'mt5-farm' && this.activeAccountId) {
        const url = `${creds.farmUrl}/users/current/accounts/${encodeURIComponent(
          this.activeAccountId
        )}/symbols/${encodeURIComponent(xmSymbol)}/candles?timeframe=D1&limit=2`;
        res = await fetch(url, {
          headers: {
            'X-API-Key': creds.farmApiKey,
            Accept: 'application/json',
          },
          signal: AbortSignal.timeout(4500),
        });
      } else if (creds.provider === 'metaapi' && this.region && this.activeAccountId) {
        const url = `https://mt-market-data-client-api-v1.${this.region}.agiliumtrade.ai/users/current/accounts/${encodeURIComponent(
          this.activeAccountId
        )}/historical-market-data/symbols/${encodeURIComponent(
          xmSymbol
        )}/timeframes/1d/candles?limit=2`;
        res = await fetch(url, {
          headers: {
            'auth-token': creds.metaToken,
            Accept: 'application/json',
          },
          signal: AbortSignal.timeout(5500),
        });
      }

      if (res && res.status === 200) {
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
    const xmSymbol = this.resolvedSymbols[id];
    if (!creds.provider || !this.activeAccountId || !xmSymbol) return null;

    try {
      let bid = 0;
      let ask = 0;
      let brokerTime: string | undefined;

      if (creds.provider === 'mt5-farm') {
        // Keep orchestrator activity timestamp alive once every 45s while bypassing proxy/Redis cache for sub-20ms ticks
        const nowMs = Date.now();
        if (nowMs - this.lastOrchestratorTouchAt > 45_000) {
          this.lastOrchestratorTouchAt = nowMs;
          void fetch(
            `${creds.farmUrl}/accounts/${encodeURIComponent(this.activeAccountId)}`,
            {
              headers: { 'X-API-Key': creds.farmApiKey, Accept: 'application/json' },
              signal: AbortSignal.timeout(3000),
            }
          ).catch(() => {});
        }

        const baseUrl = this.directSidecarBaseUrl || creds.farmUrl;
        const url = `${baseUrl}/users/current/accounts/${encodeURIComponent(
          this.activeAccountId
        )}/symbols/${encodeURIComponent(xmSymbol)}/tick`;
        let res: Response;
        try {
          res = await fetch(url, {
            headers: {
              'X-API-Key': creds.farmApiKey,
              Accept: 'application/json',
            },
            signal: AbortSignal.timeout(2500),
          });
        } catch {
          // Container IP may have rotated after a restart; fall back to orchestrator and re-discover
          this.directSidecarBaseUrl = null;
          res = await fetch(
            `${creds.farmUrl}/users/current/accounts/${encodeURIComponent(
              this.activeAccountId
            )}/symbols/${encodeURIComponent(xmSymbol)}/tick`,
            {
              headers: { 'X-API-Key': creds.farmApiKey, Accept: 'application/json' },
              signal: AbortSignal.timeout(3500),
            }
          );
        }
        if (res.status !== 200) return null;
        const tick = (await res.json()) as {
          bid?: number;
          ask?: number;
          last?: number;
          time?: number;
        };
        const rawBid =
          typeof tick.bid === 'number' && tick.bid > 0
            ? tick.bid
            : typeof tick.last === 'number' && tick.last > 0
              ? tick.last
              : 0;
        if (!Number.isFinite(rawBid) || rawBid <= 0) return null;
        bid = rawBid;
        ask =
          typeof tick.ask === 'number' && Number.isFinite(tick.ask) && tick.ask >= bid
            ? tick.ask
            : bid;
        if (typeof tick.time === 'number' && tick.time > 1_000_000_000) {
          this.updateBrokerOffsetFromTick(tick.time);
          brokerTime = new Date(tick.time * 1000).toISOString();
        }
      } else {
        if (!this.region) return null;
        const url = `https://mt-client-api-v1.${this.region}.agiliumtrade.ai/users/current/accounts/${encodeURIComponent(
          this.activeAccountId
        )}/symbols/${encodeURIComponent(xmSymbol)}/current-price?keepSubscription=true`;
        const res = await fetch(url, {
          headers: {
            'auth-token': creds.metaToken,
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
        bid = tick.bid;
        ask =
          typeof tick.ask === 'number' && Number.isFinite(tick.ask) && tick.ask >= bid
            ? tick.ask
            : bid;
        brokerTime = tick.brokerTime;
      }

      const anchor = await this.getDailyAnchor(creds, id, xmSymbol, bid);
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
        brokerTime,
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
    const creds = this.readCredentials();
    // Direct sidecar responds in ~15ms -> 130ms cadence (~7.7 Hz) for instant tick reactivity
    const intervalMs = creds.provider === 'mt5-farm' ? 130 : 950;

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

        const priorityPool = PRIORITY_WATCHLIST_IDS.filter(
          (id) => id !== this.focusedSymbolId && Boolean(this.resolvedSymbols[id])
        );
        const secondaryPool = Object.keys(this.resolvedSymbols).filter(
          (id) => id !== this.focusedSymbolId && !PRIORITY_WATCHLIST_IDS.includes(id)
        );

        // Advance 2 priority Popular symbols + 1 secondary symbol per cycle (entire Popular list refreshes in ~0.9s)
        for (let k = 0; k < 2 && priorityPool.length > 0; k++) {
          const pick = priorityPool[this.priorityCursor % priorityPool.length];
          this.priorityCursor = (this.priorityCursor + 1) % priorityPool.length;
          if (!targets.includes(pick)) targets.push(pick);
        }

        this.pollCycleCount++;
        if (this.pollCycleCount % 2 === 0 && secondaryPool.length > 0) {
          const pick = secondaryPool[this.secondaryCursor % secondaryPool.length];
          this.secondaryCursor = (this.secondaryCursor + 1) % secondaryPool.length;
          if (!targets.includes(pick)) targets.push(pick);
        }

        const prevSnapshot: Record<string, { bid: number; ask: number } | undefined> = {};
        for (const id of targets) {
          const cur = this.xmQuotes[id];
          if (cur) prevSnapshot[id] = { bid: cur.bid, ask: cur.ask };
        }

        const results = await Promise.all(targets.map((id) => this.pollSingleXmPrice(id)));
        const delta: Record<string, ServerLiveQuote> = {};
        results.forEach((q, idx) => {
          const id = targets[idx];
          if (!q) return;
          const prev = prevSnapshot[id];
          // Only push SSE frame when bid/ask actually ticked or first quote arrived
          if (
            !prev ||
            Math.abs(prev.bid - q.bid) > 1e-9 ||
            Math.abs(prev.ask - q.ask) > 1e-9
          ) {
            delta[id] = q;
          }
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
    }, intervalMs);
  }

  /* --- 1,000-Bar Genuine XM MT5 Historical Candles --- */
  async fetchXmCandles(
    id: string,
    tf: string
  ): Promise<{ source: 'xm-mt5'; xmSymbol: string; candles: ServerCandlePoint[] } | null> {
    if (!this.isConfigured()) return null;
    const ready = await this.ensureInitialized();
    if (!ready || !this.activeAccountId) return null;

    const creds = this.readCredentials();
    const xmSymbol = this.resolvedSymbols[id];
    if (!xmSymbol) return null;

    const spec = MT5_TIMEFRAME_MAP[tf] ?? MT5_TIMEFRAME_MAP['1m'];
    const cacheKey = `${xmSymbol}:${tf}`;
    const ttlMs =
      tf === '1s' || tf === '5s' || tf === '15s' || tf === '30s' || tf === '1m'
        ? 2500
        : 10_000;
    const now = Date.now();
    const cached = this.xmCandleCache.get(cacheKey);
    if (cached && now - cached.ts < ttlMs && cached.candles.length > 0) {
      return { source: 'xm-mt5', xmSymbol, candles: cached.candles };
    }

    try {
      let res: Response | null = null;
      const isMt5Farm = creds.provider === 'mt5-farm';

      if (isMt5Farm) {
        // Ensure brokerOffsetSec is calibrated against a real tick at least once
        if (this.lastTickAt === null) {
          await this.pollSingleXmPrice(id);
        }
        const url = `${creds.farmUrl}/users/current/accounts/${encodeURIComponent(
          this.activeAccountId
        )}/symbols/${encodeURIComponent(xmSymbol)}/candles?timeframe=${encodeURIComponent(
          spec.farmTf
        )}&limit=1000`;
        res = await fetch(url, {
          headers: {
            'X-API-Key': creds.farmApiKey,
            Accept: 'application/json',
          },
          signal: AbortSignal.timeout(8000),
        });
      } else if (creds.provider === 'metaapi' && this.region) {
        const url = `https://mt-market-data-client-api-v1.${this.region}.agiliumtrade.ai/users/current/accounts/${encodeURIComponent(
          this.activeAccountId
        )}/historical-market-data/symbols/${encodeURIComponent(
          xmSymbol
        )}/timeframes/${spec.metaTf}/candles?limit=1000`;
        res = await fetch(url, {
          headers: {
            'auth-token': creds.metaToken,
            Accept: 'application/json',
          },
          signal: AbortSignal.timeout(9000),
        });
      }

      if (!res || res.status !== 200) return null;

      const raw = (await res.json()) as Array<{
        time?: string | number;
        open?: number;
        high?: number;
        low?: number;
        close?: number;
        volume?: number;
        tickVolume?: number;
      }>;
      if (!Array.isArray(raw) || raw.length === 0) return null;

      // MT5 copy_rates_from_pos timestamps are in broker server time (UTC+2/UTC+3); normalize to true UTC epoch seconds
      const offsetToSubtract = isMt5Farm ? this.brokerOffsetSec : 0;

      const parsed: ServerCandlePoint[] = [];
      for (const row of raw) {
        const rawSec =
          typeof row.time === 'number'
            ? row.time > 1e12
              ? Math.floor(row.time / 1000)
              : Math.floor(row.time)
            : row.time
              ? Math.floor(Date.parse(row.time) / 1000)
              : NaN;
        if (
          !Number.isFinite(rawSec) ||
          typeof row.open !== 'number' ||
          typeof row.high !== 'number' ||
          typeof row.low !== 'number' ||
          typeof row.close !== 'number' ||
          row.close <= 0
        ) {
          continue;
        }
        const vol =
          typeof row.volume === 'number'
            ? row.volume
            : typeof row.tickVolume === 'number'
              ? row.tickVolume
              : undefined;
        parsed.push({
          time: rawSec - offsetToSubtract,
          open: row.open,
          high: Math.max(row.high, row.open, row.close),
          low: Math.min(row.low, row.open, row.close),
          close: row.close,
          ...(typeof vol === 'number' ? { volume: vol } : {}),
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
          const sumVol = chunk.reduce((acc, x) => acc + (x.volume ?? 0), 0);
          agg.push({
            time: chunk[0].time,
            open: chunk[0].open,
            high: Math.max(...chunk.map((x) => x.high)),
            low: Math.min(...chunk.map((x) => x.low)),
            close: chunk[chunk.length - 1].close,
            ...(sumVol > 0 ? { volume: sumVol } : {}),
          });
        }
        finalCandles = agg;
      }

      if (finalCandles.length < 5) return null;

      this.xmCandleCache.set(cacheKey, { candles: finalCandles, ts: now });
      return { source: 'xm-mt5', xmSymbol, candles: finalCandles };
    } catch {
      return null;
    }
  }

  /* --- Yahoo Finance Fallback Quotes & Candles (only used for symbols not on MT5) --- */
  async fetchYahooQuotes(onlyIds?: string[]): Promise<Record<string, ServerLiveQuote>> {
    const now = Date.now();
    const ttlMs = onlyIds ? 25_000 : 4500;
    if (this.yahooQuoteCache && now - this.yahooQuoteCache.ts < ttlMs) {
      return this.yahooQuoteCache.data;
    }
    if (this.yahooQuoteInFlight) return this.yahooQuoteInFlight;

    this.yahooQuoteInFlight = (async () => {
      const allowSet = onlyIds ? new Set(onlyIds) : null;
      const entries = Object.entries(YAHOO_SYMBOL_MAP).filter(
        ([id]) => !allowSet || allowSet.has(id)
      );
      if (entries.length === 0) {
        return this.yahooQuoteCache?.data ?? {};
      }
      const results: Record<string, ServerLiveQuote> = {
        ...(this.yahooQuoteCache?.data ?? {}),
      };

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

      this.yahooQuoteCache = { data: results, ts: Date.now() };
      return results;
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

  /* --- HTTP Route Handlers (Shared by Vite Dev Server, Prod Node Server & Vercel Functions) --- */

  async getStatus(): Promise<XmBridgeStatus> {
    const creds = this.readCredentials();
    const configured = creds.provider !== null;
    if (configured && !this.connected) {
      await this.ensureInitialized();
    }
    return {
      configured,
      connected: configured && this.connected,
      mode: configured && this.connected ? 'xm-mt5' : 'fallback',
      provider: creds.provider,
      accountId: this.activeAccountId,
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

      const merged: Record<string, ServerLiveQuote> = {};

      if (this.isConfigured()) {
        const ok = await this.ensureInitialized();
        if (ok) {
          this.ensurePollLoop();
          if (focus && !this.xmQuotes[focus] && this.resolvedSymbols[focus]) {
            await this.pollSingleXmPrice(focus);
          }
          // Only query Yahoo in background for any symbol NOT available on the XM MT5 server
          const unmatchedYahooIds = Object.keys(YAHOO_SYMBOL_MAP).filter(
            (id) => !this.resolvedSymbols[id]
          );
          if (unmatchedYahooIds.length > 0) {
            if (this.yahooQuoteCache) {
              for (const id of unmatchedYahooIds) {
                if (this.yahooQuoteCache.data[id]) {
                  merged[id] = this.yahooQuoteCache.data[id];
                }
              }
            }
            void this.fetchYahooQuotes(unmatchedYahooIds);
          }
          for (const [id, q] of Object.entries(this.xmQuotes)) {
            merged[id] = q;
          }
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', 'no-store');
          res.end(
            JSON.stringify({
              mode: 'xm-mt5',
              quotes: merged,
              updatedAt: Date.now(),
            })
          );
          return;
        }
      }

      const yahooQuotes = await this.fetchYahooQuotes();
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(
        JSON.stringify({
          mode: 'fallback',
          quotes: yahooQuotes,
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

    req.socket?.setNoDelay(true);
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'Content-Encoding': 'identity',
      'X-Accel-Buffering': 'no',
    });
    res.flushHeaders?.();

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
