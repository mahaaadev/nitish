import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ACCOUNTS,
  DEFAULT_DEMO_ACCOUNT_ID,
  PORTFOLIO_POSITIONS,
  type PortfolioPosition,
  type TradingAccount,
} from '../data/dashboardData';
import {
  INITIAL_COPIED_STRATEGIES,
  INITIAL_JOINED_COMPETITIONS,
  type CopiedStrategy,
  type JoinedCompetition,
} from '../data/socialCompData';
import { applyAccountSpread, useLiveMarketFeed } from './LiveMarketFeedContext';
import {
  computeAccountSnapshot,
  computePositionPnlUsd,
  computeRequiredMarginUsd,
  formatSignedUsdCurrency,
  formatUsdCurrency,
  getEffectiveContractSize,
  getQuoteToUsdRate,
  parseMoneyValue,
  resolvePositionUnits,
  splitEquityParts,
  type ComputedAccountSnapshot,
} from '../utils/accountMath';
import {
  VALID_PAGE_IDS,
  type AppNotification,
  type ClosedPosition,
  type CreateAccountInput,
  type LeftDrawerId,
  type PageId,
  type PendingOrderItem,
  type PriceAlertItem,
  type RightDrawerId,
  type TradeOrderInput,
  type TransactionItem,
} from '../types/navigation';

const INITIAL_CLOSED_POSITIONS: ClosedPosition[] = [
  {
    id: 'closed-1',
    accountId: '346700538',
    symbol: 'GOLD.i#',
    iconKey: 'gold',
    direction: 'buy',
    quantity: '1 Troy Ounce(s)',
    openPrice: '3,618.40',
    closePrice: '3,624.10',
    pnl: '+$5.70',
    pnlPositive: true,
    closedAt: '16/12/26 18:14',
  },
  {
    id: 'closed-2',
    accountId: '346700538',
    symbol: 'EURUSD#',
    iconKey: 'eurusd',
    direction: 'sell',
    quantity: '0.10 Lots',
    openPrice: '1.0715',
    closePrice: '1.0669',
    pnl: '+$46.00',
    pnlPositive: true,
    closedAt: '15/12/26 16:42',
  },
];

const INITIAL_TRANSACTIONS: TransactionItem[] = [
  {
    id: 'tx-1004',
    type: 'Deposit',
    method: 'Cryptocurrencies',
    amount: '+$100.00',
    status: 'Completed',
    date: '16/12/26 14:20',
    accountId: '92800828',
  },
  {
    id: 'tx-1003',
    type: 'Deposit',
    method: 'Visa / Mastercard',
    amount: '+$1,000.00',
    status: 'Completed',
    date: '14/12/26 09:15',
    accountId: '89147415',
  },
];

// Clean initial favorites (neutral '+' icons on load matching live XM video)
const INITIAL_FAVORITES: string[] = [];

// Initial pinned inbox notification matching live my.xm.com/member ("Pinned: Offers & Announcements / Welcome to your inbox!" — read by default so Bell shows no red dot on clean boot)
const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-pinned-welcome',
    category: 'Promotions',
    title: 'Welcome to your inbox!',
    body: 'Stay updated with important account notifications, trading updates, and exclusive offers.',
    time: 'Pinned',
    read: true,
    pinned: true,
  },
];

function parsePageFromHash(): PageId {
  if (typeof window === 'undefined') return 'home';
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0].trim();
  if ((VALID_PAGE_IDS as readonly string[]).includes(raw)) {
    return raw as PageId;
  }
  if (raw === 'trade') return 'markets';
  if (raw === 'trades' || raw.startsWith('trades/')) return 'portfolio';
  if (raw === 'copy-trading' || raw.startsWith('copy-trading/')) return 'copy-trading';
  if (raw === 'competitions' || raw.startsWith('competitions/')) return 'competitions';
  return 'home';
}

function formatNowTimestamp(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yy = String(now.getFullYear()).slice(-2);
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yy} ${hh}:${min}`;
}

function formatPriceNumber(price: number): string {
  if (!Number.isFinite(price)) return '0.00';
  if (price >= 1000) {
    return price.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  if (price >= 10) {
    return price.toFixed(2);
  }
  return price.toFixed(4);
}

function parseCurrency(val: string): number {
  return parseMoneyValue(val);
}

function formatCurrency(val: number): string {
  return formatUsdCurrency(val);
}

const WORKSPACE_STORAGE_KEY = 'xm_workspace_state_v2';
const WORKSPACE_STATE_ENDPOINT = '/api/workspace-state';

interface PersistedWorkspaceComparable {
  selectedSymbol: string;
  selectedAccountId: string;
  masked: boolean;
  hasSeenMarketsTour: boolean;
  accountCounter: number;
  accounts: TradingAccount[];
  allPositions: PortfolioPosition[];
  allPendingOrders: PendingOrderItem[];
  closedPositions: ClosedPosition[];
  priceAlerts: PriceAlertItem[];
  favorites: string[];
  transactions: TransactionItem[];
  notifications: AppNotification[];
  copiedStrategies: CopiedStrategy[];
  joinedCompetitions: JoinedCompetition[];
  remindedCompetitionIds: string[];
  entryPrices: Record<string, number>;
  positionScales: Record<string, number>;
  positionMargins: Record<string, number>;
}

interface PersistedWorkspaceState extends PersistedWorkspaceComparable {
  version: number;
  updatedAt: number;
}

function normalizeNumberMap(val: unknown): Record<string, number> {
  if (!val || typeof val !== 'object') return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    if (typeof v === 'number' && Number.isFinite(v)) {
      out[k] = v;
    }
  }
  return out;
}

function readLocalSnapshot(): Partial<PersistedWorkspaceState> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedWorkspaceState>;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function normalizeSnapshot(
  raw?: Partial<PersistedWorkspaceState> | null
): PersistedWorkspaceComparable {
  const accounts =
    Array.isArray(raw?.accounts) && raw.accounts.length > 0 ? raw.accounts : ACCOUNTS;
  const defaultDemoAccount =
    accounts.find((a) => a.id === DEFAULT_DEMO_ACCOUNT_ID) ??
    accounts.find(
      (a) => a.accountType === 'Demo' && /ultra\s*low/i.test(a.platform)
    ) ??
    accounts.find((a) => a.accountType === 'Demo') ??
    accounts[0];

  const allPositions = Array.isArray(raw?.allPositions) ? raw.allPositions : PORTFOLIO_POSITIONS;
  const allPendingOrders = Array.isArray(raw?.allPendingOrders) ? raw.allPendingOrders : [];

  let candidateAccId =
    typeof raw?.selectedAccountId === 'string' && raw.selectedAccountId
      ? raw.selectedAccountId
      : defaultDemoAccount.id;

  // Migrate legacy v2 untouched Standard Demo ('346700538') default selection to Ultra Low Standard Demo ('346737925')
  if (
    (typeof raw?.version !== 'number' || raw.version < 3) &&
    candidateAccId === '346700538' &&
    accounts.some((a) => a.id === DEFAULT_DEMO_ACCOUNT_ID) &&
    !allPositions.some((p) => p.accountId === '346700538') &&
    !allPendingOrders.some((o) => o.accountId === '346700538')
  ) {
    const stdDemo = accounts.find((a) => a.id === '346700538');
    if (!stdDemo || stdDemo.balance === '$10,000.00') {
      candidateAccId = DEFAULT_DEMO_ACCOUNT_ID;
    }
  }

  const selectedAccountId = accounts.some((a) => a.id === candidateAccId)
    ? candidateAccId
    : defaultDemoAccount.id;

  const rawNotifications = Array.isArray(raw?.notifications)
    ? raw.notifications
    : INITIAL_NOTIFICATIONS;
  const notifications = rawNotifications.map((n) =>
    n.id === 'notif-pinned-welcome' && !n.read ? { ...n, read: true } : n
  );

  return {
    selectedSymbol:
      typeof raw?.selectedSymbol === 'string' && raw.selectedSymbol.trim()
        ? raw.selectedSymbol
        : 'GOLD.i#',
    selectedAccountId,
    masked: typeof raw?.masked === 'boolean' ? raw.masked : false,
    hasSeenMarketsTour:
      typeof raw?.hasSeenMarketsTour === 'boolean' ? raw.hasSeenMarketsTour : false,
    accountCounter:
      typeof raw?.accountCounter === 'number' && Number.isFinite(raw.accountCounter)
        ? raw.accountCounter
        : 1,
    accounts,
    allPositions,
    allPendingOrders,
    closedPositions: Array.isArray(raw?.closedPositions)
      ? raw.closedPositions
      : INITIAL_CLOSED_POSITIONS,
    priceAlerts: Array.isArray(raw?.priceAlerts) ? raw.priceAlerts : [],
    favorites: Array.isArray(raw?.favorites) ? raw.favorites : INITIAL_FAVORITES,
    transactions: Array.isArray(raw?.transactions) ? raw.transactions : INITIAL_TRANSACTIONS,
    notifications,
    copiedStrategies: Array.isArray(raw?.copiedStrategies)
      ? raw.copiedStrategies
      : INITIAL_COPIED_STRATEGIES,
    joinedCompetitions: Array.isArray(raw?.joinedCompetitions)
      ? raw.joinedCompetitions
      : INITIAL_JOINED_COMPETITIONS,
    remindedCompetitionIds: Array.isArray(raw?.remindedCompetitionIds)
      ? raw.remindedCompetitionIds
      : [],
    entryPrices: normalizeNumberMap(raw?.entryPrices),
    positionScales: normalizeNumberMap(raw?.positionScales),
    positionMargins: normalizeNumberMap(raw?.positionMargins),
  };
}

export type FundingInitialView =
  | 'hub'
  | 'methods'
  | 'withdraw'
  | 'transfer'
  | 'history';

export interface AppStateContextValue {
  activePage: PageId;
  navigate: (page: PageId, opts?: { symbol?: string }) => void;

  leftDrawer: LeftDrawerId;
  setLeftDrawer: (d: LeftDrawerId) => void;
  toggleLeftDrawer: (d: 'more' | 'news') => void;

  rightDrawer: RightDrawerId;
  setRightDrawer: (d: RightDrawerId) => void;
  toggleRightDrawer: (d: 'notifications' | 'profile' | 'funding' | 'create-account') => void;
  fundingInitialView: FundingInitialView;
  openFundingDrawer: (initialView?: FundingInitialView) => void;

  selectedSymbol: string;
  setSelectedSymbol: (symbol: string) => void;

  accounts: TradingAccount[];
  selectedAccount: TradingAccount;
  setSelectedAccountId: (id: string) => void;
  isSwitchingAccount: boolean;
  updateDemoBalance: (newBal: number) => void;
  updateAccountLeverage: (accountId: string, newLeverage: string) => void;
  addAccountCredit: (accountId: string, creditDeltaUsd: number, reason?: string) => void;
  getWithdrawableAmount: (accountId?: string) => number;
  realTradingVolumeUsd: number;
  createRealAccount: () => void;
  createTradingAccount: (input: CreateAccountInput) => TradingAccount;

  masked: boolean;
  toggleMasked: () => void;

  positions: PortfolioPosition[];
  pendingOrders: PendingOrderItem[];
  closedPositions: ClosedPosition[];
  priceAlerts: PriceAlertItem[];
  placeTrade: (order: TradeOrderInput) => void;
  placePendingOrder: (order: Omit<PendingOrderItem, 'id' | 'accountId' | 'createdAt'>) => void;
  updatePendingOrder: (
    id: string,
    patch: {
      triggerPrice?: string;
      orderType?: PendingOrderItem['orderType'];
      tpPrice?: number | null;
      slPrice?: number | null;
    }
  ) => void;
  cancelPendingOrder: (id: string) => void;
  closePosition: (id: string) => void;
  reversePosition: (id: string) => void;
  updatePositionTpSl: (id: string, tpSl: string) => void;
  setPositionTpSlPrices: (
    id: string,
    patch: { tpPrice?: number | null; slPrice?: number | null }
  ) => void;
  addPriceAlert: (alert: Omit<PriceAlertItem, 'id' | 'createdAt'>) => void;
  updatePriceAlert: (id: string, targetPrice: string) => void;
  removePriceAlert: (id: string) => void;
  getPositionEntryPrice: (positionId: string) => number | undefined;

  favorites: string[];
  toggleFavorite: (symbol: string) => void;

  transactions: TransactionItem[];
  addTransaction: (tx: Omit<TransactionItem, 'id' | 'date'>) => void;
  transferBetweenAccounts: (
    fromAccountId: string,
    toAccountId: string,
    amountUsd: number
  ) => boolean;

  notifications: AppNotification[];
  markAllRead: () => void;
  markRead: (id: string) => void;
  unreadCount: number;

  copiedStrategies: CopiedStrategy[];
  setCopiedStrategies: React.Dispatch<React.SetStateAction<CopiedStrategy[]>>;
  joinedCompetitions: JoinedCompetition[];
  setJoinedCompetitions: React.Dispatch<React.SetStateAction<JoinedCompetition[]>>;
  remindedCompetitionIds: string[];
  setRemindedCompetitionIds: React.Dispatch<React.SetStateAction<string[]>>;

  hasSeenMarketsTour: boolean;
  dismissMarketsTour: () => void;

  openSupport: () => void;
  showToast: (message: string) => void;
  toastMessage: string | null;
  dismissToast: () => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

interface AppStateProviderProps {
  children: React.ReactNode;
  onOpenSupport?: () => void;
}

export const AppStateProvider: React.FC<AppStateProviderProps> = ({
  children,
  onOpenSupport,
}) => {
  const { getInstrument, lastUpdatedAt } = useLiveMarketFeed();
  const [initialRawSnap] = useState<Partial<PersistedWorkspaceState> | null>(() =>
    readLocalSnapshot()
  );
  const [initialNorm] = useState<PersistedWorkspaceComparable>(() =>
    normalizeSnapshot(initialRawSnap)
  );

  const [activePage, setActivePage] = useState<PageId>(() => parsePageFromHash());
  const [leftDrawer, setLeftDrawerRaw] = useState<LeftDrawerId>(null);
  const [rightDrawer, setRightDrawerRaw] = useState<RightDrawerId>(null);
  const [fundingInitialView, setFundingInitialView] = useState<FundingInitialView>('hub');
  const [selectedSymbol, setSelectedSymbol] = useState<string>(initialNorm.selectedSymbol);
  const [accounts, setAccounts] = useState<TradingAccount[]>(initialNorm.accounts);
  const [selectedAccountId, setSelectedAccountIdRaw] = useState<string>(
    initialNorm.selectedAccountId
  );
  const [isSwitchingAccount, setIsSwitchingAccount] = useState<boolean>(false);
  const [masked, setMasked] = useState<boolean>(initialNorm.masked);

  const [allPositions, setAllPositions] = useState<PortfolioPosition[]>(
    initialNorm.allPositions
  );
  const [allPendingOrders, setAllPendingOrders] = useState<PendingOrderItem[]>(
    initialNorm.allPendingOrders
  );
  const [closedPositions, setClosedPositions] = useState<ClosedPosition[]>(
    initialNorm.closedPositions
  );
  const [priceAlerts, setPriceAlerts] = useState<PriceAlertItem[]>(initialNorm.priceAlerts);
  const [favorites, setFavorites] = useState<string[]>(initialNorm.favorites);
  const [transactions, setTransactions] = useState<TransactionItem[]>(
    initialNorm.transactions
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(
    initialNorm.notifications
  );
  const [copiedStrategies, setCopiedStrategies] = useState<CopiedStrategy[]>(
    initialNorm.copiedStrategies
  );
  const [joinedCompetitions, setJoinedCompetitions] = useState<JoinedCompetition[]>(
    initialNorm.joinedCompetitions
  );
  const [remindedCompetitionIds, setRemindedCompetitionIds] = useState<string[]>(
    initialNorm.remindedCompetitionIds
  );
  const [hasSeenMarketsTour, setHasSeenMarketsTour] = useState<boolean>(
    initialNorm.hasSeenMarketsTour
  );

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const switchTimerRef = useRef<number | null>(null);
  const entryPricesRef = useRef<Record<string, number>>({ ...initialNorm.entryPrices });
  const positionScalesRef = useRef<Record<string, number>>({ ...initialNorm.positionScales });
  const positionMarginsRef = useRef<Record<string, number>>({
    ...initialNorm.positionMargins,
  });
  const positionsRef = useRef<PortfolioPosition[]>(allPositions);
  const accountCounterRef = useRef<number>(initialNorm.accountCounter);

  const lastSavedComparableRef = useRef<string>(JSON.stringify(initialNorm));
  const latestComparableRef = useRef<PersistedWorkspaceComparable>(initialNorm);
  const localUpdatedAtRef = useRef<number>(
    typeof initialRawSnap?.updatedAt === 'number' ? initialRawSnap.updatedAt : 0
  );
  const isHydratedRef = useRef<boolean>(false);
  const mutatedBeforeHydrateRef = useRef<boolean>(false);

  const writeSnapshotEverywhere = useCallback(
    (payload: PersistedWorkspaceComparable, ts?: number, pushToFile = true) => {
      const updatedAt = typeof ts === 'number' && ts > 0 ? ts : Date.now();
      localUpdatedAtRef.current = updatedAt;
      const fullState: PersistedWorkspaceState = {
        version: 3,
        updatedAt,
        ...payload,
      };
      const serialized = JSON.stringify(fullState);
      try {
        window.localStorage.setItem(WORKSPACE_STORAGE_KEY, serialized);
      } catch {
        // ignore storage quota errors
      }
      if (pushToFile) {
        fetch(WORKSPACE_STATE_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: serialized,
          keepalive: true,
        }).catch(() => {
          // graceful fallback on static hosts without Vite middleware
        });
      }
    },
    []
  );

  // Hydrate from disk JSON (/data/workspace-state.json via /api/workspace-state) on boot
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(WORKSPACE_STATE_ENDPOINT, { cache: 'no-store' });
        if (!res.ok) {
          isHydratedRef.current = true;
          return;
        }
        const json = (await res.json()) as {
          exists?: boolean;
          state?: Partial<PersistedWorkspaceState> | null;
          effectiveUpdatedAt?: number;
        };
        if (cancelled || mutatedBeforeHydrateRef.current) {
          isHydratedRef.current = true;
          return;
        }

        if (json.exists && json.state) {
          const fileNorm = normalizeSnapshot(json.state);
          const fileComparable = JSON.stringify(fileNorm);
          const fileTs =
            typeof json.effectiveUpdatedAt === 'number'
              ? json.effectiveUpdatedAt
              : typeof json.state.updatedAt === 'number'
                ? json.state.updatedAt
                : 0;

          if (!initialRawSnap || fileTs >= localUpdatedAtRef.current) {
            lastSavedComparableRef.current = fileComparable;
            latestComparableRef.current = fileNorm;
            writeSnapshotEverywhere(fileNorm, fileTs || Date.now(), false);

            if (fileComparable !== JSON.stringify(initialNorm)) {
              entryPricesRef.current = { ...fileNorm.entryPrices };
              positionScalesRef.current = { ...fileNorm.positionScales };
              positionMarginsRef.current = { ...fileNorm.positionMargins };
              accountCounterRef.current = fileNorm.accountCounter;

              setSelectedSymbol(fileNorm.selectedSymbol);
              setAccounts(fileNorm.accounts);
              setSelectedAccountIdRaw(fileNorm.selectedAccountId);
              setMasked(fileNorm.masked);
              setHasSeenMarketsTour(fileNorm.hasSeenMarketsTour);
              setAllPositions(fileNorm.allPositions);
              setAllPendingOrders(fileNorm.allPendingOrders);
              setClosedPositions(fileNorm.closedPositions);
              setPriceAlerts(fileNorm.priceAlerts);
              setFavorites(fileNorm.favorites);
              setTransactions(fileNorm.transactions);
              setNotifications(fileNorm.notifications);
              setCopiedStrategies(fileNorm.copiedStrategies);
              setJoinedCompetitions(fileNorm.joinedCompetitions);
              setRemindedCompetitionIds(fileNorm.remindedCompetitionIds);
            }
            isHydratedRef.current = true;
            return;
          }

          // Local snapshot is newer than disk JSON -> sync disk JSON forward
          isHydratedRef.current = true;
          writeSnapshotEverywhere(
            latestComparableRef.current,
            localUpdatedAtRef.current || Date.now(),
            true
          );
          return;
        }

        // Disk JSON file didn't exist yet -> create it from current state
        isHydratedRef.current = true;
        writeSnapshotEverywhere(latestComparableRef.current, Date.now(), true);
      } catch {
        isHydratedRef.current = true;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [initialNorm, initialRawSnap, writeSnapshotEverywhere]);

  // Persist every workspace state change to localStorage + data/workspace-state.json
  useEffect(() => {
    const currentPayload: PersistedWorkspaceComparable = {
      selectedSymbol,
      selectedAccountId,
      masked,
      hasSeenMarketsTour,
      accountCounter: accountCounterRef.current,
      accounts,
      allPositions,
      allPendingOrders,
      closedPositions,
      priceAlerts,
      favorites,
      transactions,
      notifications,
      copiedStrategies,
      joinedCompetitions,
      remindedCompetitionIds,
      entryPrices: { ...entryPricesRef.current },
      positionScales: { ...positionScalesRef.current },
      positionMargins: { ...positionMarginsRef.current },
    };
    latestComparableRef.current = currentPayload;

    const currentComparable = JSON.stringify(currentPayload);
    if (currentComparable === lastSavedComparableRef.current) {
      return;
    }

    if (!isHydratedRef.current) {
      mutatedBeforeHydrateRef.current = true;
    }
    lastSavedComparableRef.current = currentComparable;
    writeSnapshotEverywhere(currentPayload, Date.now(), true);
  }, [
    selectedSymbol,
    selectedAccountId,
    masked,
    hasSeenMarketsTour,
    accounts,
    allPositions,
    allPendingOrders,
    closedPositions,
    priceAlerts,
    favorites,
    transactions,
    notifications,
    copiedStrategies,
    joinedCompetitions,
    remindedCompetitionIds,
    writeSnapshotEverywhere,
  ]);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToastMessage(null);
  }, []);

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMessage(message);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3600);
  }, []);

  const prevLivePositionsRef = useRef<PortfolioPosition[]>([]);

  // Compute live mark-to-market PnL for every open position on each market tick
  // while preserving referential equality when formatted PnL & fields are unchanged
  const liveAllPositions = useMemo<PortfolioPosition[]>(() => {
    const prevList = prevLivePositionsRef.current;
    let anyChanged = prevList.length !== allPositions.length;

    const nextList = allPositions.map((p, idx) => {
      const ownerAcc = accounts.find((a) => a.id === p.accountId) ?? accounts[0];
      const inst = applyAccountSpread(getInstrument(p.symbol), ownerAcc);
      const entry = p.entryPrice ?? entryPricesRef.current[p.id];
      if (!inst || !entry) {
        if (prevList[idx] !== p) anyChanged = true;
        return p;
      }

      const exitPrice = p.direction === 'buy' ? inst.bid : inst.ask;
      const units = resolvePositionUnits(
        p.quantityFull,
        inst,
        ownerAcc,
        p.units ?? positionScalesRef.current[p.id]
      );
      positionScalesRef.current[p.id] = units;
      entryPricesRef.current[p.id] = entry;

      const pnlVal = computePositionPnlUsd({
        entryPrice: entry,
        exitPrice,
        direction: p.direction,
        units,
        symbol: p.symbol,
        lookupInstrument: getInstrument,
      });
      const nextPnl = formatSignedUsdCurrency(pnlVal);
      const nextPos = pnlVal >= 0;

      const prevItem = prevList[idx];
      if (
        prevItem &&
        prevItem.id === p.id &&
        prevItem.accountId === p.accountId &&
        prevItem.symbol === p.symbol &&
        prevItem.direction === p.direction &&
        prevItem.quantityShort === p.quantityShort &&
        prevItem.quantityFull === p.quantityFull &&
        prevItem.entryPrice === entry &&
        prevItem.units === units &&
        prevItem.pnl === nextPnl &&
        prevItem.pnlPositive === nextPos &&
        prevItem.tpSl === p.tpSl &&
        prevItem.tpPrice === p.tpPrice &&
        prevItem.slPrice === p.slPrice
      ) {
        return prevItem;
      }

      anyChanged = true;
      return {
        ...p,
        entryPrice: entry,
        units,
        pnl: nextPnl,
        pnlPositive: nextPos,
      };
    });

    if (!anyChanged) return prevList;
    prevLivePositionsRef.current = nextList;
    return nextList;
  }, [allPositions, accounts, getInstrument]);

  positionsRef.current = liveAllPositions;

  const accountSnapshots = useMemo<ComputedAccountSnapshot[]>(() => {
    return accounts.map((acc) => {
      const accPositions = liveAllPositions.filter(
        (p) => !p.accountId || p.accountId === acc.id
      );
      return computeAccountSnapshot({
        account: acc,
        positions: accPositions,
        lookupInstrument: (sym) => applyAccountSpread(getInstrument(sym), acc),
        entryPrices: entryPricesRef.current,
        positionScales: positionScalesRef.current,
      });
    });
  }, [accounts, liveAllPositions, getInstrument]);

  const accountSnapshotsRef = useRef<ComputedAccountSnapshot[]>(accountSnapshots);
  accountSnapshotsRef.current = accountSnapshots;

  const prevLiveAccountsRef = useRef<TradingAccount[]>([]);

  const liveAccounts = useMemo<TradingAccount[]>(() => {
    const prevList = prevLiveAccountsRef.current;
    let anyChanged = prevList.length !== accountSnapshots.length;

    const nextList = accountSnapshots.map((snap, idx) => {
      const {
        balanceNum: _b,
        creditNum: _c,
        openPnlNum: _o,
        equityNum: _e,
        marginNum: _m,
        freeMarginNum: _fm,
        marginLevelNum: _ml,
        withdrawableNum: _w,
        ...cleanAcc
      } = snap;

      const prevAcc = prevList[idx];
      if (
        prevAcc &&
        prevAcc.id === cleanAcc.id &&
        prevAcc.shortLabel === cleanAcc.shortLabel &&
        prevAcc.fullLabel === cleanAcc.fullLabel &&
        prevAcc.accountType === cleanAcc.accountType &&
        prevAcc.platform === cleanAcc.platform &&
        prevAcc.equityInt === cleanAcc.equityInt &&
        prevAcc.equityDec === cleanAcc.equityDec &&
        prevAcc.pnlDisplay === cleanAcc.pnlDisplay &&
        prevAcc.pnlState === cleanAcc.pnlState &&
        prevAcc.pnlPositive === cleanAcc.pnlPositive &&
        prevAcc.unrealizedPnl === cleanAcc.unrealizedPnl &&
        prevAcc.balance === cleanAcc.balance &&
        prevAcc.margin === cleanAcc.margin &&
        prevAcc.freeMargin === cleanAcc.freeMargin &&
        prevAcc.marginLevel === cleanAcc.marginLevel &&
        prevAcc.credit === cleanAcc.credit &&
        prevAcc.leverage === cleanAcc.leverage &&
        prevAcc.roleBadge === cleanAcc.roleBadge
      ) {
        return prevAcc;
      }

      anyChanged = true;
      return cleanAcc;
    });

    if (!anyChanged) return prevList;
    prevLiveAccountsRef.current = nextList;
    return nextList;
  }, [accountSnapshots]);

  // Sync persisted base accounts' derived display fields whenever open positions count or leverage/balance/credit changes
  useEffect(() => {
    setAccounts((prev) => {
      let changed = false;
      const next = prev.map((acc) => {
        const snap = accountSnapshotsRef.current.find((s) => s.id === acc.id);
        if (!snap) return acc;
        if (
          acc.equityInt !== snap.equityInt ||
          acc.equityDec !== snap.equityDec ||
          acc.pnlDisplay !== snap.pnlDisplay ||
          acc.pnlState !== snap.pnlState ||
          acc.pnlPositive !== snap.pnlPositive ||
          acc.unrealizedPnl !== snap.unrealizedPnl ||
          acc.margin !== snap.margin ||
          acc.freeMargin !== snap.freeMargin ||
          acc.marginLevel !== snap.marginLevel ||
          acc.balance !== snap.balance ||
          acc.credit !== snap.credit
        ) {
          changed = true;
          const {
            balanceNum: _b,
            creditNum: _c,
            openPnlNum: _o,
            equityNum: _e,
            marginNum: _m,
            freeMarginNum: _fm,
            marginLevelNum: _ml,
            withdrawableNum: _w,
            ...cleanSnap
          } = snap;
          return cleanSnap;
        }
        return acc;
      });
      return changed ? next : prev;
    });
  }, [allPositions.length]);

  const selectedAccount = useMemo(
    () => liveAccounts.find((a) => a.id === selectedAccountId) ?? liveAccounts[0],
    [liveAccounts, selectedAccountId]
  );

  const positions = useMemo(
    () => liveAllPositions.filter((p) => !p.accountId || p.accountId === selectedAccount.id),
    [liveAllPositions, selectedAccount.id]
  );

  const pendingOrders = useMemo(
    () => allPendingOrders.filter((o) => o.accountId === selectedAccount.id),
    [allPendingOrders, selectedAccount.id]
  );

  const accountClosedPositions = useMemo(
    () => closedPositions.filter((c) => !c.accountId || c.accountId === selectedAccount.id),
    [closedPositions, selectedAccount.id]
  );

  const accountPriceAlerts = useMemo(
    () => priceAlerts.filter((a) => !a.accountId || a.accountId === selectedAccount.id),
    [priceAlerts, selectedAccount.id]
  );

  const realTradingVolumeUsd = useMemo(() => {
    const realIds = new Set(accounts.filter((a) => a.accountType === 'Real').map((a) => a.id));
    let vol = 0;
    for (const c of closedPositions) {
      if (!c.accountId || !realIds.has(c.accountId)) continue;
      const inst = getInstrument(c.symbol);
      const units = resolvePositionUnits(c.quantity, inst);
      const openP = parseMoneyValue(c.openPrice) || inst.bid;
      vol += units * openP * getQuoteToUsdRate(c.symbol, openP, getInstrument);
    }
    for (const p of liveAllPositions) {
      if (!p.accountId || !realIds.has(p.accountId)) continue;
      const inst = getInstrument(p.symbol);
      const units = resolvePositionUnits(p.quantityFull, inst, undefined, p.units);
      const openP = p.entryPrice ?? inst.bid;
      vol += units * openP * getQuoteToUsdRate(p.symbol, openP, getInstrument);
    }
    return Math.round(vol);
  }, [accounts, closedPositions, liveAllPositions, getInstrument]);

  const getWithdrawableAmount = useCallback(
    (accountId?: string): number => {
      const targetId = (accountId ?? selectedAccount.id).replace(/^#/, '');
      const snap = accountSnapshotsRef.current.find((a) => a.id === targetId);
      if (snap) return snap.withdrawableNum;
      const fallbackAcc = accounts.find((a) => a.id === targetId);
      if (!fallbackAcc) return 0;
      const bal = Math.max(0, parseMoneyValue(fallbackAcc.balance));
      const fm = parseMoneyValue(fallbackAcc.freeMargin);
      return Math.max(0, Number(Math.min(bal, fm).toFixed(2)));
    },
    [accounts, selectedAccount.id]
  );

  const setSelectedAccountId = useCallback((id: string) => {
    setSelectedAccountIdRaw(id);
    setIsSwitchingAccount(true);
    if (switchTimerRef.current) window.clearTimeout(switchTimerRef.current);
    switchTimerRef.current = window.setTimeout(() => {
      setIsSwitchingAccount(false);
    }, 340);
  }, []);

  // Sync URL hash -> state on browser back/forward
  useEffect(() => {
    const onHashChange = () => {
      setActivePage(parsePageFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (switchTimerRef.current !== null) window.clearTimeout(switchTimerRef.current);
    };
  }, []);

  const setLeftDrawer = useCallback((d: LeftDrawerId) => {
    setLeftDrawerRaw(d);
    if (d !== null) setRightDrawerRaw(null);
  }, []);

  const toggleLeftDrawer = useCallback((d: 'more' | 'news') => {
    setLeftDrawerRaw((prev) => {
      const next = prev === d ? null : d;
      if (next !== null) setRightDrawerRaw(null);
      return next;
    });
  }, []);

  const setRightDrawer = useCallback((d: RightDrawerId) => {
    if (d === 'funding') {
      setFundingInitialView('hub');
    }
    setRightDrawerRaw(d);
    if (d !== null) setLeftDrawerRaw(null);
  }, []);

  const toggleRightDrawer = useCallback(
    (d: 'notifications' | 'profile' | 'funding' | 'create-account') => {
      if (d === 'funding') {
        setFundingInitialView('hub');
      }
      setRightDrawerRaw((prev) => {
        const next = prev === d ? null : d;
        if (next !== null) setLeftDrawerRaw(null);
        return next;
      });
    },
    []
  );

  const openFundingDrawer = useCallback((initialView: FundingInitialView = 'hub') => {
    setFundingInitialView(initialView);
    setLeftDrawerRaw(null);
    setRightDrawerRaw('funding');
  }, []);

  const navigate = useCallback((page: PageId, opts?: { symbol?: string }) => {
    if (opts?.symbol) {
      setSelectedSymbol(opts.symbol);
    }
    setActivePage(page);
    setLeftDrawerRaw(null);
    setRightDrawerRaw(null);
    const targetHash =
      page === 'portfolio'
        ? '#/trades/positions'
        : page === 'copy-trading'
          ? '#/copy-trading/strategies?tab=featured'
          : page === 'competitions'
            ? '#/competitions/list/in-progress?status=inProgress&orderBy=startsAt%7Casc'
            : `#/${page}`;
    if (typeof window !== 'undefined' && window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    if (typeof document !== 'undefined') {
      const scroller = document.querySelector('.xm-scroll-container');
      if (scroller) scroller.scrollTop = 0;
    }
  }, []);

  const pushNotification = useCallback(
    (notif: Omit<AppNotification, 'id' | 'time' | 'read'>) => {
      const nextNotif: AppNotification = {
        ...notif,
        id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        time: formatNowTimestamp(),
        read: false,
      };
      setNotifications((prev) => {
        const pinned = prev.filter((n) => n.pinned);
        const rest = prev.filter((n) => !n.pinned);
        return [...pinned, nextNotif, ...rest.slice(0, 39)];
      });
    },
    []
  );

  const updateDemoBalance = useCallback(
    (newBal: number) => {
      const safeBal = Math.max(0, Number(newBal.toFixed(2)));
      setAccounts((prev) =>
        prev.map((a) => {
          if (a.id !== selectedAccount.id) return a;
          const snap = accountSnapshotsRef.current.find((s) => s.id === a.id);
          const openPnl = snap?.openPnlNum ?? 0;
          const marginNum = snap?.marginNum ?? 0;
          const credit = parseCurrency(a.credit);
          const eq = Math.max(0, safeBal + credit + openPnl);
          const { equityInt, equityDec } = splitEquityParts(eq);
          return {
            ...a,
            equityInt,
            equityDec,
            balance: formatCurrency(safeBal),
            freeMargin: formatCurrency(eq - marginNum),
            marginLevel:
              marginNum > 0
                ? `${((eq / marginNum) * 100).toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}%`
                : '-',
          };
        })
      );
      showToast(`Demo balance updated to ${formatCurrency(safeBal)} on #${selectedAccount.id}`);
    },
    [selectedAccount.id, showToast]
  );

  const updateAccountLeverage = useCallback(
    (accountId: string, newLeverage: string) => {
      const cleanId = accountId.replace(/^#/, '');
      setAccounts((prev) =>
        prev.map((acc) => {
          if (acc.id !== cleanId) return acc;
          const updatedBase = { ...acc, leverage: newLeverage };
          const accPositions = positionsRef.current.filter(
            (p) => !p.accountId || p.accountId === cleanId
          );
          const snap = computeAccountSnapshot({
            account: updatedBase,
            positions: accPositions,
            lookupInstrument: (sym) => applyAccountSpread(getInstrument(sym), updatedBase),
            entryPrices: entryPricesRef.current,
            positionScales: positionScalesRef.current,
          });
          const {
            balanceNum: _b,
            creditNum: _c,
            openPnlNum: _o,
            equityNum: _e,
            marginNum: _m,
            freeMarginNum: _fm,
            marginLevelNum: _ml,
            withdrawableNum: _w,
            ...cleanSnap
          } = snap;
          return cleanSnap;
        })
      );
      pushNotification({
        category: 'Account',
        title: `Leverage changed to ${newLeverage}`,
        body: `Account #${cleanId} leverage has been updated to ${newLeverage}. Margin requirements updated automatically.`,
      });
      showToast(`Leverage updated to ${newLeverage} on #${cleanId}`);
    },
    [getInstrument, pushNotification, showToast]
  );

  const addAccountCredit = useCallback(
    (accountId: string, creditDeltaUsd: number, reason = 'Trading Credit Bonus') => {
      const cleanId = accountId.replace(/^#/, '');
      if (!Number.isFinite(creditDeltaUsd) || creditDeltaUsd === 0) return;
      setAccounts((prev) =>
        prev.map((acc) => {
          if (acc.id !== cleanId) return acc;
          const nextCredit = Math.max(0, Number((parseCurrency(acc.credit) + creditDeltaUsd).toFixed(2)));
          const snap = accountSnapshotsRef.current.find((s) => s.id === cleanId);
          const bal = parseCurrency(acc.balance);
          const openPnl = snap?.openPnlNum ?? 0;
          const marginNum = snap?.marginNum ?? 0;
          const eq = Math.max(0, bal + nextCredit + openPnl);
          const { equityInt, equityDec } = splitEquityParts(eq);
          return {
            ...acc,
            credit: formatCurrency(nextCredit),
            equityInt,
            equityDec,
            freeMargin: formatCurrency(eq - marginNum),
            marginLevel:
              marginNum > 0
                ? `${((eq / marginNum) * 100).toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}%`
                : '-',
          };
        })
      );
      pushNotification({
        category: 'Account',
        title: `${reason} ${creditDeltaUsd > 0 ? 'Credited' : 'Adjusted'}`,
        body: `${formatSignedUsdCurrency(creditDeltaUsd)} credit applied to account #${cleanId}.`,
      });
    },
    [pushNotification]
  );

  const createTradingAccount = useCallback(
    (input: CreateAccountInput): TradingAccount => {
      const seq = accountCounterRef.current++;
      const newId = String((input.accountType === 'Demo' ? 346737925 : 92800828) + seq);
      const startBal = input.accountType === 'Demo' ? Math.max(100, input.investmentAmount) : 0;
      const [intPart, decPart] = startBal.toFixed(2).split('.');
      const displayName = input.accountName.trim() || input.tier;
      const shortLabel =
        displayName.length > 11 ? `${displayName.slice(0, 10)}...` : displayName;

      const newAccount: TradingAccount = {
        id: newId,
        shortLabel,
        fullLabel: displayName,
        accountType: input.accountType,
        platform: `${input.platform} ${input.tier}`,
        accountSubtitle: `${input.tier}, ${input.platform}`,
        currency: input.currency,
        equityInt: `$${Number(intPart).toLocaleString('en-US')}`,
        equityDec: `.${decPart}`,
        pnlDisplay: '$0.00',
        pnlState: 'zero',
        pnlPositive: true,
        unrealizedPnl: '$0.00',
        balance: formatCurrency(startBal),
        margin: '$0.00',
        freeMargin: formatCurrency(startBal),
        marginLevel: '-',
        credit: '$0.00',
        leverage: input.leverage,
      };

      setAccounts((prev) => [newAccount, ...prev]);
      setSelectedAccountId(newId);
      showToast(`You have successfully switched to your #${newId} - ${displayName} account`);
      return newAccount;
    },
    [setSelectedAccountId, showToast]
  );

  const createRealAccount = useCallback(() => {
    createTradingAccount({
      accountType: 'Real',
      platform: 'MT5',
      tier: 'Ultra Low Standard',
      leverage: '1000:1',
      currency: 'USD',
      investmentAmount: 0,
      accountName: 'Ultra Low Standard',
    });
  }, [createTradingAccount]);

  const toggleMasked = useCallback(() => {
    setMasked((m) => !m);
  }, []);

  const placeTrade = useCallback(
    (order: TradeOrderInput) => {
      const id = `pos-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const isCrypto = /^(BTC|ETH|SOL|FET|LRC|SAND|ZEC|ATOM)/i.test(order.symbol);
      const unit = order.unitLabel ?? (isCrypto ? 'Token(s)' : 'Lots');
      const isLots = /lot/i.test(unit);
      const qtyLabel = isLots ? order.lots.toFixed(2) : String(order.lots);
      const quantityFull = `${qtyLabel} ${unit}`;
      const quantityShort =
        quantityFull.length > 10 ? `${quantityFull.slice(0, 8)}...` : quantityFull;

      const tpVal = order.tp?.trim() ?? '';
      const slVal = order.sl?.trim() ?? '';
      let tpSl = '';
      if (tpVal && slVal) tpSl = `${tpVal} / ${slVal}`;
      else if (tpVal) tpSl = `TP ${tpVal}`;
      else if (slVal) tpSl = `SL ${slVal}`;

      const inst = applyAccountSpread(getInstrument(order.symbol), selectedAccount);
      const cSize = getEffectiveContractSize(inst, selectedAccount);
      const units =
        typeof order.units === 'number' && order.units > 0
          ? order.units
          : isLots
            ? order.lots * cSize
            : order.lots;

      positionScalesRef.current[id] = units;
      entryPricesRef.current[id] = order.entryPrice;
      positionMarginsRef.current[id] = computeRequiredMarginUsd({
        units,
        price: order.entryPrice,
        symbol: order.symbol,
        account: selectedAccount,
        instrument: inst,
        lookupInstrument: getInstrument,
      });

      const exitPrice = order.direction === 'buy' ? inst.bid : inst.ask;
      const initialPnlNum = computePositionPnlUsd({
        entryPrice: order.entryPrice,
        exitPrice,
        direction: order.direction,
        units,
        symbol: order.symbol,
        lookupInstrument: getInstrument,
      });

      const parsedTp =
        typeof order.tpPrice === 'number' && Number.isFinite(order.tpPrice) && order.tpPrice > 0
          ? order.tpPrice
          : tpVal
            ? Number(tpVal.replace(/,/g, '')) || undefined
            : undefined;
      const parsedSl =
        typeof order.slPrice === 'number' && Number.isFinite(order.slPrice) && order.slPrice > 0
          ? order.slPrice
          : slVal
            ? Number(slVal.replace(/,/g, '')) || undefined
            : undefined;

      const nextPos: PortfolioPosition = {
        id,
        accountId: selectedAccount.id,
        symbol: order.symbol,
        iconKey: order.iconKey,
        quantityShort,
        quantityFull,
        direction: order.direction,
        pnl: formatSignedUsdCurrency(initialPnlNum),
        pnlPositive: initialPnlNum >= 0,
        tpSl,
        entryPrice: order.entryPrice,
        units,
        tpPrice: parsedTp,
        slPrice: parsedSl,
      };

      setAllPositions((prev) => [nextPos, ...prev]);
    },
    [selectedAccount, getInstrument]
  );

  const placePendingOrder = useCallback(
    (order: Omit<PendingOrderItem, 'id' | 'accountId' | 'createdAt'>) => {
      const next: PendingOrderItem = {
        ...order,
        id: `pend-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        accountId: selectedAccount.id,
        createdAt: formatNowTimestamp(),
      };
      setAllPendingOrders((prev) => [next, ...prev]);
    },
    [selectedAccount.id]
  );

  const cancelPendingOrder = useCallback((id: string) => {
    setAllPendingOrders((prev) => prev.filter((o) => o.id !== id));
  }, []);

  const closePositionInternal = useCallback(
    (
      id: string,
      opts?: {
        reason?: 'manual' | 'tp' | 'sl' | 'stop-out';
        closePriceOverride?: number;
      }
    ) => {
      const target = positionsRef.current.find((p) => p.id === id);
      if (!target) return;

      positionsRef.current = positionsRef.current.filter((p) => p.id !== id);
      const targetAccountId = target.accountId || selectedAccount.id;
      const ownerAcc = accounts.find((a) => a.id === targetAccountId) ?? selectedAccount;
      const inst = applyAccountSpread(getInstrument(target.symbol), ownerAcc);

      const openNum = target.entryPrice ?? entryPricesRef.current[id] ?? inst.bid;
      const closeNum =
        typeof opts?.closePriceOverride === 'number' && opts.closePriceOverride > 0
          ? opts.closePriceOverride
          : target.direction === 'buy'
            ? inst.bid
            : inst.ask;

      const units = resolvePositionUnits(
        target.quantityFull,
        inst,
        ownerAcc,
        target.units ?? positionScalesRef.current[id]
      );

      const realizedPnl = computePositionPnlUsd({
        entryPrice: openNum,
        exitPrice: closeNum,
        direction: target.direction,
        units,
        symbol: target.symbol,
        lookupInstrument: getInstrument,
      });

      delete entryPricesRef.current[id];
      delete positionScalesRef.current[id];
      delete positionMarginsRef.current[id];

      const realizedStr = formatSignedUsdCurrency(realizedPnl);

      const closedEntry: ClosedPosition = {
        id: `closed-${target.id}-${Date.now()}`,
        accountId: targetAccountId,
        symbol: target.symbol,
        iconKey: target.iconKey,
        direction: target.direction,
        quantity: target.quantityFull,
        openPrice: formatPriceNumber(openNum),
        closePrice: formatPriceNumber(closeNum),
        pnl: realizedStr,
        pnlPositive: realizedPnl >= 0,
        closedAt: formatNowTimestamp(),
      };

      const remainingForAccount = positionsRef.current.filter(
        (p) => !p.accountId || p.accountId === targetAccountId
      );

      setAccounts((prev) =>
        prev.map((acc) => {
          if (acc.id !== targetAccountId) return acc;
          const prevBal = parseCurrency(acc.balance);
          const prevCredit = parseCurrency(acc.credit);
          const rawNextBal = Number((prevBal + realizedPnl).toFixed(2));
          // XM Negative Balance Protection: Balance floors at $0.00; any excess loss reduces Credit down to $0.00
          const nextBal = Math.max(0, rawNextBal);
          const nextCredit =
            rawNextBal < 0
              ? Math.max(0, Number((prevCredit + rawNextBal).toFixed(2)))
              : prevCredit;

          const updatedBase: TradingAccount = {
            ...acc,
            balance: formatCurrency(nextBal),
            credit: formatCurrency(nextCredit),
          };
          const snap = computeAccountSnapshot({
            account: updatedBase,
            positions: remainingForAccount,
            lookupInstrument: (sym) => applyAccountSpread(getInstrument(sym), updatedBase),
            entryPrices: entryPricesRef.current,
            positionScales: positionScalesRef.current,
          });
          const {
            balanceNum: _b,
            creditNum: _c,
            openPnlNum: _o,
            equityNum: _e,
            marginNum: _m,
            freeMarginNum: _fm,
            marginLevelNum: _ml,
            withdrawableNum: _w,
            ...cleanSnap
          } = snap;
          return cleanSnap;
        })
      );

      setAllPositions((prev) => prev.filter((p) => p.id !== id));
      setClosedPositions((cPrev) => [closedEntry, ...cPrev]);

      if (opts?.reason && opts.reason !== 'manual') {
        const reasonLabel =
          opts.reason === 'tp'
            ? 'Take Profit hit'
            : opts.reason === 'sl'
              ? 'Stop Loss hit'
              : 'Margin Stop-Out (<20%)';
        const msg = `${reasonLabel}: Closed ${target.symbol} (${target.quantityFull}) @ ${formatPriceNumber(
          closeNum
        )} · Realized ${realizedStr}`;
        pushNotification({
          category: 'Trading',
          title: reasonLabel,
          body: msg,
        });
        showToast(msg);
      }
    },
    [accounts, getInstrument, pushNotification, selectedAccount, showToast]
  );

  const closePosition = useCallback(
    (id: string) => {
      closePositionInternal(id, { reason: 'manual' });
    },
    [closePositionInternal]
  );

  // Live MT5 Execution Watcher: TP/SL triggers, Pending Order fills, Price Alerts, and 20% Margin Stop-Out
  useEffect(() => {
    if (!lastUpdatedAt) return;

    // 1. Check Open Positions for TP / SL hits
    for (const pos of [...positionsRef.current]) {
      const ownerAcc = accounts.find((a) => a.id === pos.accountId) ?? accounts[0];
      const inst = applyAccountSpread(getInstrument(pos.symbol), ownerAcc);
      const exitPrice = pos.direction === 'buy' ? inst.bid : inst.ask;

      let tp = pos.tpPrice;
      let sl = pos.slPrice;
      if (!tp && !sl && pos.tpSl) {
        if (pos.tpSl.includes('/')) {
          const [a, b] = pos.tpSl.split('/').map((s) => Number(s.replace(/[^0-9.]/g, '')));
          if (a > 0) tp = a;
          if (b > 0) sl = b;
        } else if (/^TP\s+/i.test(pos.tpSl)) {
          const v = Number(pos.tpSl.replace(/[^0-9.]/g, ''));
          if (v > 0) tp = v;
        } else if (/^SL\s+/i.test(pos.tpSl)) {
          const v = Number(pos.tpSl.replace(/[^0-9.]/g, ''));
          if (v > 0) sl = v;
        }
      }

      if (tp && tp > 0) {
        const tpHit = pos.direction === 'buy' ? exitPrice >= tp : exitPrice <= tp;
        if (tpHit) {
          closePositionInternal(pos.id, { reason: 'tp', closePriceOverride: tp });
          continue;
        }
      }
      if (sl && sl > 0) {
        const slHit = pos.direction === 'buy' ? exitPrice <= sl : exitPrice >= sl;
        if (slHit) {
          closePositionInternal(pos.id, { reason: 'sl', closePriceOverride: sl });
          continue;
        }
      }
    }

    // 2. Check 20% Margin Level Stop-Out per account
    for (const snap of accountSnapshotsRef.current) {
      if (snap.marginNum > 0 && snap.marginLevelNum !== null && snap.marginLevelNum <= 20) {
        const accPositions = positionsRef.current.filter(
          (p) => !p.accountId || p.accountId === snap.id
        );
        if (accPositions.length > 0) {
          const worst = [...accPositions].sort(
            (a, b) => parseCurrency(a.pnl) - parseCurrency(b.pnl)
          )[0];
          if (worst) {
            closePositionInternal(worst.id, { reason: 'stop-out' });
          }
        }
      }
    }

    // 3. Check Pending Orders for Trigger Fill
    if (allPendingOrders.length > 0) {
      const triggeredIds: string[] = [];
      const newFilledPositions: PortfolioPosition[] = [];

      for (const ord of allPendingOrders) {
        const trig = Number(ord.triggerPrice.replace(/,/g, ''));
        if (!(trig > 0)) continue;
        const ownerAcc = accounts.find((a) => a.id === ord.accountId) ?? accounts[0];
        const inst = applyAccountSpread(getInstrument(ord.symbol), ownerAcc);
        const checkPrice = ord.direction === 'buy' ? inst.ask : inst.bid;

        let shouldFill = false;
        if (ord.orderType === 'Buy Limit') shouldFill = checkPrice <= trig;
        else if (ord.orderType === 'Buy Stop') shouldFill = checkPrice >= trig;
        else if (ord.orderType === 'Sell Limit') shouldFill = checkPrice >= trig;
        else if (ord.orderType === 'Sell Stop') shouldFill = checkPrice <= trig;
        else {
          shouldFill = Math.abs(checkPrice - trig) / trig <= 0.0003;
        }

        if (!shouldFill) continue;
        triggeredIds.push(ord.id);

        const units = resolvePositionUnits(ord.quantityFull, inst, ownerAcc, ord.units);
        const reqMargin = computeRequiredMarginUsd({
          units,
          price: checkPrice,
          symbol: ord.symbol,
          account: ownerAcc,
          instrument: inst,
          lookupInstrument: getInstrument,
        });
        const snap = accountSnapshotsRef.current.find((s) => s.id === ownerAcc.id);
        const availFreeMargin = snap ? snap.freeMarginNum : parseCurrency(ownerAcc.freeMargin);

        if (availFreeMargin < reqMargin) {
          const rejectMsg = `Cancelled ${ord.orderType ?? 'Pending Order'} on ${ord.symbol}: insufficient free margin`;
          pushNotification({
            category: 'Trading',
            title: 'Pending Order Cancelled',
            body: rejectMsg,
          });
          showToast(rejectMsg);
          continue;
        }

        const posId = `pos-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const exitPrice = ord.direction === 'buy' ? inst.bid : inst.ask;
        const initPnl = computePositionPnlUsd({
          entryPrice: checkPrice,
          exitPrice,
          direction: ord.direction,
          units,
          symbol: ord.symbol,
          lookupInstrument: getInstrument,
        });

        positionScalesRef.current[posId] = units;
        entryPricesRef.current[posId] = checkPrice;
        positionMarginsRef.current[posId] = reqMargin;

        let tpSl = '';
        if (ord.tpPrice && ord.slPrice) {
          tpSl = `${formatPriceNumber(ord.tpPrice)} / ${formatPriceNumber(ord.slPrice)}`;
        } else if (ord.tpPrice) {
          tpSl = `TP ${formatPriceNumber(ord.tpPrice)}`;
        } else if (ord.slPrice) {
          tpSl = `SL ${formatPriceNumber(ord.slPrice)}`;
        }

        newFilledPositions.push({
          id: posId,
          accountId: ownerAcc.id,
          symbol: ord.symbol,
          iconKey: ord.iconKey,
          quantityShort:
            ord.quantityFull.length > 10
              ? `${ord.quantityFull.slice(0, 8)}...`
              : ord.quantityFull,
          quantityFull: ord.quantityFull,
          direction: ord.direction,
          pnl: formatSignedUsdCurrency(initPnl),
          pnlPositive: initPnl >= 0,
          tpSl,
          entryPrice: checkPrice,
          units,
          tpPrice: ord.tpPrice,
          slPrice: ord.slPrice,
        });

        const fillMsg = `Filled ${ord.orderType ?? 'Pending Order'}: ${ord.quantityFull} ${ord.symbol} @ ${formatPriceNumber(
          checkPrice
        )}`;
        pushNotification({
          category: 'Trading',
          title: 'Pending Order Executed',
          body: fillMsg,
        });
        showToast(fillMsg);
      }

      if (triggeredIds.length > 0) {
        setAllPendingOrders((prev) => prev.filter((o) => !triggeredIds.includes(o.id)));
      }
      if (newFilledPositions.length > 0) {
        setAllPositions((prev) => [...newFilledPositions, ...prev]);
      }
    }

    // 4. Check Price Alerts
    if (priceAlerts.length > 0) {
      const firedIds: string[] = [];
      for (const al of priceAlerts) {
        const target = Number(al.targetPrice.replace(/,/g, ''));
        if (!(target > 0)) continue;
        const inst = getInstrument(al.symbol);
        const cur = al.side === 'buy' ? inst.ask : inst.bid;
        const crossed = al.side === 'buy' ? cur >= target : cur <= target;
        if (crossed && Math.abs(cur - target) / target < 0.02) {
          firedIds.push(al.id);
          const alertMsg = `Price Alert: ${al.symbol} ${al.side.toUpperCase()} reached ${al.targetPrice}`;
          pushNotification({
            category: 'Trading',
            title: 'Price Alert Triggered',
            body: alertMsg,
          });
          showToast(alertMsg);
        }
      }
      if (firedIds.length > 0) {
        setPriceAlerts((prev) => prev.filter((a) => !firedIds.includes(a.id)));
      }
    }
  }, [
    accounts,
    allPendingOrders,
    closePositionInternal,
    getInstrument,
    lastUpdatedAt,
    priceAlerts,
    pushNotification,
    showToast,
  ]);

  const updatePositionTpSl = useCallback((id: string, tpSl: string) => {
    const trimmed = tpSl.trim();
    let tpPrice: number | undefined;
    let slPrice: number | undefined;
    if (trimmed.includes('/')) {
      const [a, b] = trimmed.split('/').map((s) => Number(s.replace(/[^0-9.]/g, '')));
      if (a > 0) tpPrice = a;
      if (b > 0) slPrice = b;
    } else if (/^TP/i.test(trimmed)) {
      const v = Number(trimmed.replace(/[^0-9.]/g, ''));
      if (v > 0) tpPrice = v;
    } else if (/^SL/i.test(trimmed)) {
      const v = Number(trimmed.replace(/[^0-9.]/g, ''));
      if (v > 0) slPrice = v;
    }
    setAllPositions((prev) =>
      prev.map((p) => (p.id === id ? { ...p, tpSl: trimmed, tpPrice, slPrice } : p))
    );
  }, []);

  const setPositionTpSlPrices = useCallback(
    (id: string, patch: { tpPrice?: number | null; slPrice?: number | null }) => {
      setAllPositions((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p;
          const nextTp =
            patch.tpPrice === null
              ? undefined
              : typeof patch.tpPrice === 'number' && patch.tpPrice > 0
                ? patch.tpPrice
                : p.tpPrice;
          const nextSl =
            patch.slPrice === null
              ? undefined
              : typeof patch.slPrice === 'number' && patch.slPrice > 0
                ? patch.slPrice
                : p.slPrice;
          let tpSl = '';
          if (nextTp && nextSl) {
            tpSl = `${formatPriceNumber(nextTp)} / ${formatPriceNumber(nextSl)}`;
          } else if (nextTp) {
            tpSl = `TP ${formatPriceNumber(nextTp)}`;
          } else if (nextSl) {
            tpSl = `SL ${formatPriceNumber(nextSl)}`;
          }
          return { ...p, tpPrice: nextTp, slPrice: nextSl, tpSl };
        })
      );
    },
    []
  );

  const reversePosition = useCallback(
    (id: string) => {
      const target = positionsRef.current.find((p) => p.id === id);
      if (!target) return;
      const ownerAcc = accounts.find((a) => a.id === target.accountId) ?? selectedAccount;
      const inst = applyAccountSpread(getInstrument(target.symbol), ownerAcc);
      const nextDir: 'buy' | 'sell' = target.direction === 'buy' ? 'sell' : 'buy';
      const nextEntry = nextDir === 'buy' ? inst.ask : inst.bid;
      const units = resolvePositionUnits(
        target.quantityFull,
        inst,
        ownerAcc,
        target.units ?? positionScalesRef.current[id]
      );

      // Close existing position first so its margin is freed and realized P/L settles
      closePositionInternal(id, { reason: 'manual' });

      const reqMargin = computeRequiredMarginUsd({
        units,
        price: nextEntry,
        symbol: target.symbol,
        account: ownerAcc,
        instrument: inst,
        lookupInstrument: getInstrument,
      });
      const snap = accountSnapshotsRef.current.find((s) => s.id === ownerAcc.id);
      const estFreeMargin =
        (snap ? snap.freeMarginNum : parseCurrency(ownerAcc.freeMargin)) + reqMargin;
      if (estFreeMargin < reqMargin) {
        showToast("Closed position, but insufficient free margin to open reversed position.");
        return;
      }

      const parts = target.quantityFull.trim().split(/\s+/);
      const qtyNum = Number(parts[0]) || units;
      const unitLbl = parts.slice(1).join(' ') || 'Lots';
      placeTrade({
        symbol: target.symbol,
        iconKey: target.iconKey,
        direction: nextDir,
        lots: qtyNum,
        units,
        entryPrice: nextEntry,
        unitLabel: unitLbl,
      });
      showToast(
        `Reversed to ${nextDir.toUpperCase()} ${target.quantityFull} ${target.symbol} @ ${formatPriceNumber(
          nextEntry
        )}`
      );
    },
    [accounts, closePositionInternal, getInstrument, placeTrade, selectedAccount, showToast]
  );

  const updatePendingOrder = useCallback(
    (
      id: string,
      patch: {
        triggerPrice?: string;
        orderType?: PendingOrderItem['orderType'];
        tpPrice?: number | null;
        slPrice?: number | null;
      }
    ) => {
      setAllPendingOrders((prev) =>
        prev.map((ord) => {
          if (ord.id !== id) return ord;
          return {
            ...ord,
            triggerPrice: patch.triggerPrice ?? ord.triggerPrice,
            orderType: patch.orderType ?? ord.orderType,
            tpPrice:
              patch.tpPrice === null
                ? undefined
                : typeof patch.tpPrice === 'number'
                  ? patch.tpPrice
                  : ord.tpPrice,
            slPrice:
              patch.slPrice === null
                ? undefined
                : typeof patch.slPrice === 'number'
                  ? patch.slPrice
                  : ord.slPrice,
          };
        })
      );
    },
    []
  );

  const updatePriceAlert = useCallback((id: string, targetPrice: string) => {
    setPriceAlerts((prev) =>
      prev.map((al) => (al.id === id ? { ...al, targetPrice } : al))
    );
  }, []);

  const addPriceAlert = useCallback(
    (alert: Omit<PriceAlertItem, 'id' | 'createdAt'>) => {
      const next: PriceAlertItem = {
        ...alert,
        accountId: alert.accountId ?? selectedAccount.id,
        id: `alert-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        createdAt: formatNowTimestamp(),
      };
      setPriceAlerts((prev) => [next, ...prev]);
    },
    [selectedAccount.id]
  );

  const removePriceAlert = useCallback((id: string) => {
    setPriceAlerts((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const getPositionEntryPrice = useCallback((positionId: string) => {
    const pos = positionsRef.current.find((p) => p.id === positionId);
    return pos?.entryPrice ?? entryPricesRef.current[positionId];
  }, []);

  const toggleFavorite = useCallback((symbol: string) => {
    setFavorites((prev) =>
      prev.includes(symbol) ? prev.filter((s) => s !== symbol) : [...prev, symbol]
    );
  }, []);

  const addTransaction = useCallback(
    (tx: Omit<TransactionItem, 'id' | 'date'>) => {
      const cleanAccId = tx.accountId.replace(/^#/, '');
      const amountNum = Math.abs(parseCurrency(tx.amount));

      if (tx.type === 'Withdrawal' && tx.status === 'Completed' && amountNum > 0) {
        const snap = accountSnapshotsRef.current.find((s) => s.id === cleanAccId);
        if (snap && amountNum > snap.withdrawableNum + 0.01) {
          showToast(
            `Insufficient withdrawable Free Margin (${formatCurrency(
              snap.withdrawableNum
            )} available on #${cleanAccId})`
          );
          return;
        }
      }

      const newTx: TransactionItem = {
        ...tx,
        accountId: cleanAccId,
        id: `tx-${Date.now().toString().slice(-6)}`,
        date: formatNowTimestamp(),
      };
      setTransactions((prev) => [newTx, ...prev]);

      if (
        amountNum > 0 &&
        tx.status === 'Completed' &&
        (tx.type === 'Deposit' || tx.type === 'Withdrawal')
      ) {
        const delta = tx.type === 'Deposit' ? amountNum : -amountNum;
        setAccounts((prev) =>
          prev.map((a) => {
            if (a.id !== cleanAccId) return a;
            const snap = accountSnapshotsRef.current.find((s) => s.id === cleanAccId);
            const nextBal = Math.max(0, Number((parseCurrency(a.balance) + delta).toFixed(2)));
            const credit = parseCurrency(a.credit);
            const openPnl = snap?.openPnlNum ?? 0;
            const marginNum = snap?.marginNum ?? 0;
            const eq = Math.max(0, Number((nextBal + credit + openPnl).toFixed(2)));
            const { equityInt, equityDec } = splitEquityParts(eq);
            return {
              ...a,
              equityInt,
              equityDec,
              balance: formatCurrency(nextBal),
              freeMargin: formatCurrency(eq - marginNum),
              marginLevel:
                marginNum > 0
                  ? `${((eq / marginNum) * 100).toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}%`
                  : '-',
            };
          })
        );

        pushNotification({
          category: 'Account',
          title: tx.type === 'Deposit' ? 'Deposit Credited' : 'Withdrawal Processed',
          body: `${tx.amount} via ${tx.method} on account #${cleanAccId}.`,
        });
      }
    },
    [pushNotification, showToast]
  );

  const transferBetweenAccounts = useCallback(
    (fromAccountId: string, toAccountId: string, amountUsd: number): boolean => {
      const fromId = fromAccountId.replace(/^#/, '');
      const toId = toAccountId.replace(/^#/, '');
      if (!fromId || !toId || fromId === toId || !Number.isFinite(amountUsd) || amountUsd <= 0) {
        return false;
      }
      const sourceAcc = accounts.find((a) => a.id === fromId);
      const targetAcc = accounts.find((a) => a.id === toId);
      if (!sourceAcc || !targetAcc) return false;

      const sourceWithdrawable = getWithdrawableAmount(fromId);
      if (amountUsd > sourceWithdrawable + 0.005) {
        showToast(
          `Insufficient transferable Free Margin (${formatCurrency(
            sourceWithdrawable
          )} available on #${fromId})`
        );
        return false;
      }

      setAccounts((prev) =>
        prev.map((a) => {
          if (a.id !== fromId && a.id !== toId) return a;
          const delta = a.id === fromId ? -amountUsd : amountUsd;
          const snap = accountSnapshotsRef.current.find((s) => s.id === a.id);
          const nextBal = Math.max(0, Number((parseCurrency(a.balance) + delta).toFixed(2)));
          const credit = parseCurrency(a.credit);
          const openPnl = snap?.openPnlNum ?? 0;
          const marginNum = snap?.marginNum ?? 0;
          const eq = Math.max(0, Number((nextBal + credit + openPnl).toFixed(2)));
          const { equityInt, equityDec } = splitEquityParts(eq);
          return {
            ...a,
            equityInt,
            equityDec,
            balance: formatCurrency(nextBal),
            freeMargin: formatCurrency(eq - marginNum),
            marginLevel:
              marginNum > 0
                ? `${((eq / marginNum) * 100).toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}%`
                : '-',
          };
        })
      );

      const formattedAmt = amountUsd.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      const transferTx: TransactionItem = {
        id: `tx-${Date.now().toString().slice(-6)}`,
        type: 'Transfer',
        method: `Internal Transfer (#${fromId} → #${toId})`,
        amount: `$${formattedAmt}`,
        status: 'Completed',
        date: formatNowTimestamp(),
        accountId: fromId,
      };
      setTransactions((prev) => [transferTx, ...prev]);

      pushNotification({
        category: 'Account',
        title: 'Internal Transfer Completed',
        body: `Transferred $${formattedAmt} from #${fromId} to #${toId}.`,
      });
      return true;
    },
    [accounts, getWithdrawableAmount, pushNotification, showToast]
  );

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => (n.read ? n : { ...n, read: true })));
  }, []);

  const markRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const dismissMarketsTour = useCallback(() => {
    setHasSeenMarketsTour(true);
  }, []);

  const openSupport = useCallback(() => {
    if (onOpenSupport) {
      onOpenSupport();
    } else {
      showToast('XM LiveChat Support is available 24/7.');
    }
  }, [onOpenSupport, showToast]);

  const value = useMemo<AppStateContextValue>(
    () => ({
      activePage,
      navigate,
      leftDrawer,
      setLeftDrawer,
      toggleLeftDrawer,
      rightDrawer,
      setRightDrawer,
      toggleRightDrawer,
      fundingInitialView,
      openFundingDrawer,
      selectedSymbol,
      setSelectedSymbol,
      accounts: liveAccounts,
      selectedAccount,
      setSelectedAccountId,
      isSwitchingAccount,
      updateDemoBalance,
      updateAccountLeverage,
      addAccountCredit,
      getWithdrawableAmount,
      realTradingVolumeUsd,
      createRealAccount,
      createTradingAccount,
      masked,
      toggleMasked,
      positions,
      pendingOrders,
      closedPositions: accountClosedPositions,
      priceAlerts: accountPriceAlerts,
      placeTrade,
      placePendingOrder,
      updatePendingOrder,
      cancelPendingOrder,
      closePosition,
      reversePosition,
      updatePositionTpSl,
      setPositionTpSlPrices,
      addPriceAlert,
      updatePriceAlert,
      removePriceAlert,
      getPositionEntryPrice,
      favorites,
      toggleFavorite,
      transactions,
      addTransaction,
      transferBetweenAccounts,
      notifications,
      markAllRead,
      markRead,
      unreadCount,
      copiedStrategies,
      setCopiedStrategies,
      joinedCompetitions,
      setJoinedCompetitions,
      remindedCompetitionIds,
      setRemindedCompetitionIds,
      hasSeenMarketsTour,
      dismissMarketsTour,
      openSupport,
      showToast,
      toastMessage,
      dismissToast,
    }),
    [
      activePage,
      navigate,
      leftDrawer,
      setLeftDrawer,
      toggleLeftDrawer,
      rightDrawer,
      setRightDrawer,
      toggleRightDrawer,
      fundingInitialView,
      openFundingDrawer,
      selectedSymbol,
      liveAccounts,
      selectedAccount,
      setSelectedAccountId,
      isSwitchingAccount,
      updateDemoBalance,
      updateAccountLeverage,
      addAccountCredit,
      getWithdrawableAmount,
      realTradingVolumeUsd,
      createRealAccount,
      createTradingAccount,
      masked,
      toggleMasked,
      positions,
      pendingOrders,
      accountClosedPositions,
      accountPriceAlerts,
      placeTrade,
      placePendingOrder,
      updatePendingOrder,
      cancelPendingOrder,
      closePosition,
      reversePosition,
      updatePositionTpSl,
      setPositionTpSlPrices,
      addPriceAlert,
      updatePriceAlert,
      removePriceAlert,
      getPositionEntryPrice,
      favorites,
      toggleFavorite,
      transactions,
      addTransaction,
      transferBetweenAccounts,
      notifications,
      markAllRead,
      markRead,
      unreadCount,
      copiedStrategies,
      setCopiedStrategies,
      joinedCompetitions,
      setJoinedCompetitions,
      remindedCompetitionIds,
      setRemindedCompetitionIds,
      hasSeenMarketsTour,
      dismissMarketsTour,
      openSupport,
      showToast,
      toastMessage,
      dismissToast,
    ]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
};

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used within an AppStateProvider');
  }
  return ctx;
}
