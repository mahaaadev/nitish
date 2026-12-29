import type { PortfolioPosition, TradingAccount } from '../data/dashboardData';
import type { MarketInstrument } from '../data/marketsData';

export const XM_LEVERAGE_OPTIONS = [
  '1:1',
  '50:1',
  '100:1',
  '200:1',
  '300:1',
  '400:1',
  '500:1',
  '888:1',
  '1000:1',
] as const;

export function parseMoneyValue(val: string | number | undefined | null): number {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : 0;
  }
  if (typeof val !== 'string' || !val.trim()) return 0;
  const num = Number(val.replace(/[^0-9.-]/g, ''));
  return Number.isFinite(num) ? num : 0;
}

/** Formats USD value cleanly, placing minus sign BEFORE '$' (-$15.20, never $-15.20) and avoiding -$0.00 */
export function formatUsdCurrency(val: number): string {
  const safe = Number.isFinite(val) ? (Math.abs(val) < 0.005 ? 0 : val) : 0;
  const absFormatted = Math.abs(safe).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return safe < 0 ? `-$${absFormatted}` : `$${absFormatted}`;
}

/** Formats signed USD P/L: +$12.50, -$12.50, or $0.00 */
export function formatSignedUsdCurrency(val: number): string {
  const safe = Number.isFinite(val) ? (Math.abs(val) < 0.005 ? 0 : val) : 0;
  const absFormatted = Math.abs(safe).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (safe > 0) return `+$${absFormatted}`;
  if (safe < 0) return `-$${absFormatted}`;
  return '$0.00';
}

export function splitEquityParts(equityNum: number): { equityInt: string; equityDec: string } {
  const safe = Math.max(0, Number.isFinite(equityNum) ? equityNum : 0);
  const [intPart, decPart] = safe.toFixed(2).split('.');
  return {
    equityInt: `$${Number(intPart).toLocaleString('en-US')}`,
    equityDec: `.${decPart}`,
  };
}

export function parseLeverageRatio(leverageStr?: string): number {
  if (!leverageStr) return 1000;
  const match = leverageStr.trim().match(/^(\d+)\s*:\s*1$/);
  if (match) {
    const parsed = Number(match[1]);
    if (Number.isFinite(parsed) && parsed >= 1) return parsed;
  }
  const fallback = Number(leverageStr.replace(/[^0-9.]/g, ''));
  return Number.isFinite(fallback) && fallback >= 1 ? fallback : 1000;
}

export function getEffectiveLeverage(
  account: Pick<TradingAccount, 'leverage' | 'platform'> | undefined,
  instrument: Pick<MarketInstrument, 'leverageNum' | 'category'> | undefined
): number {
  if (account?.platform && /\bShares\b/i.test(account.platform)) {
    return 1;
  }
  const accLev = parseLeverageRatio(account?.leverage);
  const instLev = Math.max(1, instrument?.leverageNum ?? 1000);
  return Math.max(1, Math.min(accLev, instLev));
}

export function getEffectiveContractSize(
  instrument: Pick<MarketInstrument, 'contractSize' | 'category'> | undefined,
  account?: Pick<TradingAccount, 'platform'>
): number {
  const baseSize = Math.max(1, instrument?.contractSize ?? 1);
  if (
    instrument?.category === 'Forex' &&
    account?.platform &&
    /\bMicro\b/i.test(account.platform)
  ) {
    return Math.max(1, Math.round(baseSize / 100)); // Micro lot: 1 Lot = 1,000 units
  }
  return baseSize;
}

/** Normalizes initial Quantity input so Forex (defaultQty=0.01 lots) starts at 1,000 Units (0.01 lot equivalent) */
export function getInitialQuantityForInstrument(
  instrument: Pick<MarketInstrument, 'defaultQty' | 'unitLabel' | 'contractSize' | 'category'>,
  account?: Pick<TradingAccount, 'platform'>
): number {
  const cSize = getEffectiveContractSize(instrument, account);
  if (instrument.unitLabel === 'Units' && instrument.defaultQty > 0 && instrument.defaultQty < 1) {
    return Math.max(1, Math.round(instrument.defaultQty * cSize));
  }
  return instrument.defaultQty;
}

/**
 * Converts 1 unit of an instrument's quote currency into USD so Margin & P/L
 * are accurate across USD-quoted (EURUSD, BTCUSD, GOLD), USD-base (USDJPY, USDZAR, USDMXN),
 * and cross-currency / non-USD index instruments (GBPJPY, JP225Cash, GER40Cash, ETHGBP, ETHEUR).
 */
export function getQuoteToUsdRate(
  symbol: string,
  currentQuotePrice: number,
  lookupInstrument?: (sym: string) => MarketInstrument | undefined
): number {
  const clean = symbol.trim().replace(/\.i#$/i, '').replace(/#$/i, '').toUpperCase();
  const safePrice = currentQuotePrice > 0 ? currentQuotePrice : 1;

  // Direct USD-quoted pairs, metals, crypto, US indices, commodities & US stocks
  if (
    clean.endsWith('USD') ||
    /^(GOLD|SILVER|GOLD24-7|OILCASH|BRENTCASH|NGASCASH|US100CASH|US30CASH|US500CASH|VIX)/.test(
      clean
    )
  ) {
    return 1;
  }

  // USD-base FX pairs (USDJPY, USDZAR, USDMXN, USDCAD, USDCHF, USDCNH, etc.): 1 Quote = (1 / Price) USD
  if (clean.startsWith('USD') && clean.length === 6) {
    return 1 / safePrice;
  }

  // JPY-quoted crosses & Japan 225 Index
  if (clean.endsWith('JPY') || clean.startsWith('JP225')) {
    const usdjpy = lookupInstrument?.('USDJPY#')?.bid ?? 161.88;
    return 1 / (usdjpy > 0 ? usdjpy : 161.88);
  }

  // GBP-quoted crosses & UK instruments
  if (clean.endsWith('GBP') || clean.startsWith('UK100') || clean === 'HSBC') {
    const gbpusd = lookupInstrument?.('GBPUSD#')?.bid ?? 1.27;
    return gbpusd > 0 ? gbpusd : 1.27;
  }

  // EUR-quoted crosses & European indices
  if (
    clean.endsWith('EUR') ||
    clean.startsWith('GER40') ||
    clean.startsWith('EU50') ||
    clean.startsWith('FRA40')
  ) {
    const eurusd = lookupInstrument?.('EURUSD#')?.bid ?? 1.097;
    return eurusd > 0 ? eurusd : 1.097;
  }

  if (clean.endsWith('CNH')) return 1 / 7.25;
  if (clean.endsWith('CHF')) {
    const usdchf = lookupInstrument?.('USDCHF#')?.bid ?? 0.88;
    return 1 / (usdchf > 0 ? usdchf : 0.88);
  }
  if (clean.endsWith('CAD')) {
    const usdcad = lookupInstrument?.('USDCAD#')?.bid ?? 1.39;
    return 1 / (usdcad > 0 ? usdcad : 1.39);
  }
  if (clean.endsWith('AUD')) {
    const audusd = lookupInstrument?.('AUDUSD#')?.bid ?? 0.65;
    return audusd > 0 ? audusd : 0.65;
  }
  if (clean.endsWith('NZD')) {
    const nzdusd = lookupInstrument?.('NZDUSD#')?.bid ?? 0.6;
    return nzdusd > 0 ? nzdusd : 0.6;
  }

  return 1;
}

export function resolvePositionUnits(
  quantityFull: string,
  instrument: Pick<MarketInstrument, 'contractSize' | 'category' | 'defaultQty' | 'unitLabel'>,
  account?: Pick<TradingAccount, 'platform'>,
  explicitUnits?: number
): number {
  if (typeof explicitUnits === 'number' && Number.isFinite(explicitUnits) && explicitUnits > 0) {
    return explicitUnits;
  }
  const match = quantityFull.replace(/,/g, '').match(/([\d.]+)/);
  const qty = match ? parseFloat(match[1]) : getInitialQuantityForInstrument(instrument, account);
  const safeQty = Number.isFinite(qty) && qty > 0 ? qty : 0.01;
  const isLots = /lot/i.test(quantityFull);
  const cSize = getEffectiveContractSize(instrument, account);
  if (isLots) {
    return safeQty * cSize;
  }
  // Legacy safeguard if a Forex 'Units' position was saved as "0.01 Units" meaning 0.01 Lots
  if (instrument.unitLabel === 'Units' && safeQty < 1 && cSize >= 1000) {
    return safeQty * cSize;
  }
  return safeQty;
}

export function computeRequiredMarginUsd(params: {
  units: number;
  price: number;
  symbol: string;
  account?: Pick<TradingAccount, 'leverage' | 'platform'>;
  instrument?: Pick<MarketInstrument, 'leverageNum' | 'category'>;
  lookupInstrument?: (sym: string) => MarketInstrument | undefined;
}): number {
  const { units, price, symbol, account, instrument, lookupInstrument } = params;
  if (!(units > 0) || !(price > 0)) return 0;
  const quoteToUsd = getQuoteToUsdRate(symbol, price, lookupInstrument);
  const notionalUsd = units * price * quoteToUsd;
  const effLeverage = getEffectiveLeverage(account, instrument);
  return Math.max(0.01, Number((notionalUsd / effLeverage).toFixed(2)));
}

function normalizeHedgingSymbolKey(symbol: string): string {
  return symbol.trim().replace(/\.i#$/i, '').replace(/#$/i, '').toUpperCase();
}

function computeNetSymbolMarginFromLegs(params: {
  buyUnits: number;
  buyMargin: number;
  sellUnits: number;
  sellMargin: number;
}): number {
  const { buyUnits, buyMargin, sellUnits, sellMargin } = params;
  if (buyUnits <= 0) return Number(sellMargin.toFixed(2));
  if (sellUnits <= 0) return Number(buyMargin.toFixed(2));
  // Live XM MT5 100% Hedged Margin Discount: equal opposite positions require $0.00 hedged margin
  if (Math.abs(buyUnits - sellUnits) < 1e-9) return 0;
  if (buyUnits > sellUnits) {
    return Number(((buyMargin * (buyUnits - sellUnits)) / buyUnits).toFixed(2));
  }
  return Number(((sellMargin * (sellUnits - buyUnits)) / sellUnits).toFixed(2));
}

/**
 * Computes incremental Required Margin in USD for a candidate market order on live XM MT5,
 * accounting for XM's 100% Hedged Margin Discount (returns negative delta e.g. -$1.07 when
 * hedging an existing opposite position on the same symbol, matching live my.xm.com/markets).
 */
export function computeIncrementalOrderMarginUsd(params: {
  units: number;
  direction: 'buy' | 'sell';
  price: number;
  symbol: string;
  existingSymbolPositions: PortfolioPosition[];
  account?: Pick<TradingAccount, 'leverage' | 'platform'>;
  instrument: Pick<
    MarketInstrument,
    'leverageNum' | 'category' | 'contractSize' | 'defaultQty' | 'unitLabel' | 'bid'
  >;
  lookupInstrument?: (sym: string) => MarketInstrument | undefined;
  getEntryPrice?: (posId: string) => number | undefined;
}): number {
  const {
    units,
    direction,
    price,
    symbol,
    existingSymbolPositions,
    account,
    instrument,
    lookupInstrument,
    getEntryPrice,
  } = params;
  if (!(units > 0) || !(price > 0)) return 0;

  let buyUnits = 0;
  let buyMargin = 0;
  let sellUnits = 0;
  let sellMargin = 0;

  for (const pos of existingSymbolPositions) {
    const pUnits = resolvePositionUnits(pos.quantityFull, instrument, account, pos.units);
    const pEntry = pos.entryPrice ?? getEntryPrice?.(pos.id) ?? instrument.bid;
    const pMargin = computeRequiredMarginUsd({
      units: pUnits,
      price: pEntry,
      symbol: pos.symbol,
      account,
      instrument,
      lookupInstrument,
    });
    if (pos.direction === 'buy') {
      buyUnits += pUnits;
      buyMargin += pMargin;
    } else {
      sellUnits += pUnits;
      sellMargin += pMargin;
    }
  }

  const beforeNet = computeNetSymbolMarginFromLegs({
    buyUnits,
    buyMargin,
    sellUnits,
    sellMargin,
  });

  const orderLegMargin = computeRequiredMarginUsd({
    units,
    price,
    symbol,
    account,
    instrument,
    lookupInstrument,
  });

  const afterNet = computeNetSymbolMarginFromLegs({
    buyUnits: direction === 'buy' ? buyUnits + units : buyUnits,
    buyMargin: direction === 'buy' ? buyMargin + orderLegMargin : buyMargin,
    sellUnits: direction === 'sell' ? sellUnits + units : sellUnits,
    sellMargin: direction === 'sell' ? sellMargin + orderLegMargin : sellMargin,
  });

  return Number((afterNet - beforeNet).toFixed(2));
}

export function computePositionPnlUsd(params: {
  entryPrice: number;
  exitPrice: number;
  direction: 'buy' | 'sell';
  units: number;
  symbol: string;
  lookupInstrument?: (sym: string) => MarketInstrument | undefined;
}): number {
  const { entryPrice, exitPrice, direction, units, symbol, lookupInstrument } = params;
  if (!(units > 0) || !(entryPrice > 0) || !(exitPrice > 0)) return 0;
  const sign = direction === 'buy' ? 1 : -1;
  const quoteToUsd = getQuoteToUsdRate(symbol, exitPrice, lookupInstrument);
  const raw = (exitPrice - entryPrice) * sign * units * quoteToUsd;
  return Math.abs(raw) < 0.005 ? 0 : Number(raw.toFixed(2));
}

export interface ComputedAccountSnapshot extends TradingAccount {
  balanceNum: number;
  creditNum: number;
  openPnlNum: number;
  equityNum: number;
  marginNum: number;
  freeMarginNum: number;
  marginLevelNum: number | null;
  withdrawableNum: number;
}

/**
 * Deterministically derives all 8 MT5 account metrics (Unrealized P/L, Balance, Credit,
 * Equity, Margin, Free Margin, Margin Level, Leverage) + withdrawable funds whether
 * open positions count is 0 or > 0.
 */
export function computeAccountSnapshot(params: {
  account: TradingAccount;
  positions: PortfolioPosition[];
  lookupInstrument: (sym: string) => MarketInstrument;
  entryPrices: Record<string, number>;
  positionScales: Record<string, number>;
}): ComputedAccountSnapshot {
  const { account, positions, lookupInstrument, entryPrices, positionScales } = params;
  const balanceNum = Math.max(0, Number(parseMoneyValue(account.balance).toFixed(2)));
  const creditNum = Math.max(0, Number(parseMoneyValue(account.credit).toFixed(2)));

  let openPnlNum = 0;
  let marginNum = 0;

  const legsBySymbol = new Map<
    string,
    { buyUnits: number; buyMargin: number; sellUnits: number; sellMargin: number }
  >();

  for (const pos of positions) {
    openPnlNum += parseMoneyValue(pos.pnl);
    const inst = lookupInstrument(pos.symbol);
    const entry = pos.entryPrice ?? entryPrices[pos.id] ?? inst.bid;
    const units = resolvePositionUnits(
      pos.quantityFull,
      inst,
      account,
      pos.units ?? positionScales[pos.id]
    );
    const legMargin = computeRequiredMarginUsd({
      units,
      price: entry,
      symbol: pos.symbol,
      account,
      instrument: inst,
      lookupInstrument,
    });
    const symKey = normalizeHedgingSymbolKey(pos.symbol);
    const bucket = legsBySymbol.get(symKey) ?? {
      buyUnits: 0,
      buyMargin: 0,
      sellUnits: 0,
      sellMargin: 0,
    };
    if (pos.direction === 'buy') {
      bucket.buyUnits += units;
      bucket.buyMargin += legMargin;
    } else {
      bucket.sellUnits += units;
      bucket.sellMargin += legMargin;
    }
    legsBySymbol.set(symKey, bucket);
  }

  for (const bucket of legsBySymbol.values()) {
    marginNum += computeNetSymbolMarginFromLegs(bucket);
  }

  openPnlNum = Math.abs(openPnlNum) < 0.005 ? 0 : Number(openPnlNum.toFixed(2));
  marginNum = positions.length === 0 ? 0 : Number(marginNum.toFixed(2));

  const equityNum = Math.max(0, Number((balanceNum + creditNum + openPnlNum).toFixed(2)));
  const freeMarginNum = Number((equityNum - marginNum).toFixed(2));
  const marginLevelNum = marginNum > 0 ? Number(((equityNum / marginNum) * 100).toFixed(2)) : null;

  // Credit & locked Margin are never withdrawable/transferable
  const withdrawableNum = Math.max(0, Number(Math.min(balanceNum, freeMarginNum).toFixed(2)));

  const { equityInt, equityDec } = splitEquityParts(equityNum);
  const hasPositions = positions.length > 0;
  const pnlState: 'positive' | 'negative' | 'zero' =
    !hasPositions || openPnlNum === 0 ? 'zero' : openPnlNum > 0 ? 'positive' : 'negative';
  const signedPnl = hasPositions ? formatSignedUsdCurrency(openPnlNum) : '$0.00';

  return {
    ...account,
    balance: formatUsdCurrency(balanceNum),
    credit: formatUsdCurrency(creditNum),
    equityInt,
    equityDec,
    pnlDisplay: signedPnl,
    pnlState,
    pnlPositive: openPnlNum >= 0,
    unrealizedPnl: signedPnl,
    margin: formatUsdCurrency(marginNum),
    freeMargin: formatUsdCurrency(freeMarginNum),
    marginLevel:
      marginLevelNum !== null
        ? `${marginLevelNum.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}%`
        : '-',
    balanceNum,
    creditNum,
    openPnlNum,
    equityNum,
    marginNum,
    freeMarginNum,
    marginLevelNum,
    withdrawableNum,
  };
}
