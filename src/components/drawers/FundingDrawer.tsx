import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAppState } from '../../context/AppStateContext';
import { useLiveMarketFeed } from '../../context/LiveMarketFeedContext';
import { TxnPaymentLinkPage } from './TxnPaymentLinkPage';

/* ==========================================================================
   Exact Payment Method & Cryptocurrency Definitions (from live my.xm.com)
   ========================================================================== */

type DepositMethodKind = 'crypto' | 'usdt' | 'binance-pay' | 'upi' | 'bank-inr' | 'volet' | 'ewallet' | 'wire';

interface DepositMethodDef {
  id: string;
  label: string;
  kind: DepositMethodKind;
  currency: 'USD' | 'INR';
  minAmount: number;
  maxAmount: number;
  txnLimitUsd: number;
  monthlyLimitUsd: number;
  hasLimitsModal?: boolean;
  hasPreNotice?: boolean;
  providerName: string;
  cdnIconUrl?: string;
  logo: React.ReactNode;
}

interface CryptoOptionDef {
  id: string;
  name: string;
  ticker: string;
  networks: { id: string; label: string; prefix: string; tagRequired?: boolean }[];
  fallbackUsdPrice: number;
  feedSymbolId?: string;
  icon: React.ReactNode;
}

// Measured live my.xm.com UPI / INR reference rate (10,000 INR -> 103.04 USD; 100 USD -> 9,705 INR)
const INR_PER_USD = 97.05;
const XM_PAYMENT_ICON_VER = '2fe2187e066a9d90a19ffb681ac36d1aaa4bf004';

const INDIAN_BANKS = [
  'HDFC Bank',
  'ICICI Bank',
  'Kotak Bank',
  'State Bank of India',
  'Axis Bank',
  'Yes Bank',
  'IndusInd Bank',
  'Punjab National Bank',
  'Bank of Baroda',
  'IDFC FIRST Bank',
];

const CryptoOfficialBadgeFallback: React.FC = () => (
  <svg viewBox="0 0 68 47" className="w-full h-full block" fill="none">
    <rect
      x="0.75"
      y="0.75"
      width="66.5"
      height="45.5"
      rx="9.25"
      fill="#ffffff"
      stroke="#cbd5e1"
      strokeWidth="1.5"
    />
    <circle cx="34" cy="23.5" r="14.5" fill="#000000" />
    <path
      d="M38.8 19.6C37.9 17.8 36.1 16.7 34 16.7C30.6 16.7 28 19.6 28 23.5C28 27.4 30.6 30.3 34 30.3C36.1 30.3 37.9 29.2 38.8 27.4"
      stroke="#ffffff"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <path
      d="M32.4 13.8V16.9M35.6 13.8V16.9M32.4 30.1V33.2M35.6 30.1V33.2"
      stroke="#ffffff"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
  </svg>
);

const CryptoOptionCdnBadge: React.FC<{
  cdnUrl: string;
  fallback: React.ReactNode;
}> = ({ cdnUrl, fallback }) => {
  const [failed, setFailed] = useState(false);
  return (
    <span className="w-[20px] h-[20px] inline-flex items-center justify-center shrink-0">
      {!failed ? (
        <img
          src={cdnUrl}
          alt=""
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-contain block pointer-events-none select-none"
        />
      ) : (
        fallback
      )}
    </span>
  );
};

const CRYPTO_OPTIONS: CryptoOptionDef[] = [
  {
    id: 'bnb',
    name: 'Binance Token',
    ticker: 'BNB',
    fallbackUsdPrice: 625,
    networks: [{ id: 'BEP20', label: 'BNB Smart Chain (BEP20)', prefix: '0x71B4...BNB9' }],
    icon: (
      <CryptoOptionCdnBadge
        cdnUrl={`https://cloud.xm-cdn.com/funding/payment-icons/pwa-binance-token.svg?v=${XM_PAYMENT_ICON_VER}`}
        fallback={
          <span className="w-[20px] h-[14px] rounded-[3px] bg-white flex items-center justify-center">
            <span className="w-[9px] h-[9px] rounded-full bg-[#F3BA2F]" />
          </span>
        }
      />
    ),
  },
  {
    id: 'btc',
    name: 'Bitcoin',
    ticker: 'BTC',
    fallbackUsdPrice: 60800,
    feedSymbolId: 'btcusd',
    networks: [{ id: 'BTC', label: 'Bitcoin Mainnet (BTC)', prefix: 'bc1qxm8...btc4' }],
    icon: (
      <CryptoOptionCdnBadge
        cdnUrl={`https://cloud.xm-cdn.com/funding/payment-icons/pwa-cryptocurrencies.svg?v=${XM_PAYMENT_ICON_VER}`}
        fallback={
          <span className="w-[20px] h-[14px] rounded-[3px] bg-white flex items-center justify-center text-[8px] font-bold text-[#F7931A]">
            ₿
          </span>
        }
      />
    ),
  },
  {
    id: 'eth',
    name: 'Ethereum',
    ticker: 'ETH',
    fallbackUsdPrice: 2150,
    feedSymbolId: 'ethusd',
    networks: [{ id: 'ERC20', label: 'Ethereum (ERC20)', prefix: '0x94E2...ETH8' }],
    icon: (
      <CryptoOptionCdnBadge
        cdnUrl={`https://cloud.xm-cdn.com/funding/payment-icons/pwa-etherium.svg?v=${XM_PAYMENT_ICON_VER}`}
        fallback={
          <span className="w-[20px] h-[14px] rounded-[3px] bg-white flex items-center justify-center text-[8px] font-bold text-[#475569]">
            ◆
          </span>
        }
      />
    ),
  },
  {
    id: 'usdt',
    name: 'USDT',
    ticker: 'USDT',
    fallbackUsdPrice: 1,
    networks: [
      { id: 'TRC20', label: 'Tron (TRC20)', prefix: 'TXm92K...TRC2' },
      { id: 'ERC20', label: 'Ethereum (ERC20)', prefix: '0x82A1...ERC2' },
      { id: 'BEP20', label: 'BNB Smart Chain (BEP20)', prefix: '0x82A1...BEP2' },
    ],
    icon: (
      <CryptoOptionCdnBadge
        cdnUrl={`https://cloud.xm-cdn.com/funding/payment-icons/pwa-usdt.svg?v=${XM_PAYMENT_ICON_VER}`}
        fallback={
          <span className="w-[20px] h-[14px] rounded-[3px] bg-white flex items-center justify-center text-[8px] font-bold text-[#26A17B]">
            ₮
          </span>
        }
      />
    ),
  },
  {
    id: 'usdc',
    name: 'USDC',
    ticker: 'USDC',
    fallbackUsdPrice: 1,
    networks: [
      { id: 'ERC20', label: 'Ethereum (ERC20)', prefix: '0x54C9...USDC' },
      { id: 'SOL', label: 'Solana (SPL)', prefix: '7xKm...SOL9' },
    ],
    icon: (
      <CryptoOptionCdnBadge
        cdnUrl={`https://cloud.xm-cdn.com/funding/payment-icons/pwa-usdc.svg?v=${XM_PAYMENT_ICON_VER}`}
        fallback={
          <span className="w-[20px] h-[14px] rounded-[3px] bg-white flex items-center justify-center text-[8px] font-bold text-[#2775CA]">
            $
          </span>
        }
      />
    ),
  },
  {
    id: 'xrp',
    name: 'XRP',
    ticker: 'XRP',
    fallbackUsdPrice: 2.2,
    networks: [
      { id: 'XRP', label: 'XRP Ledger (Tag Required)', prefix: 'rXmDemo...XRP7', tagRequired: true },
    ],
    icon: (
      <CryptoOptionCdnBadge
        cdnUrl={`https://cloud.xm-cdn.com/funding/payment-icons/pwa-xrp.svg?v=${XM_PAYMENT_ICON_VER}`}
        fallback={
          <span className="w-[20px] h-[14px] rounded-[3px] bg-white flex items-center justify-center text-[8px] font-bold text-[#0f172a]">
            ✕
          </span>
        }
      />
    ),
  },
  {
    id: 'other',
    name: 'Other',
    ticker: 'CRYPTO',
    fallbackUsdPrice: 1,
    networks: [
      { id: 'LTC', label: 'Litecoin (LTC)', prefix: 'ltc1qxm...LTC3' },
      { id: 'TRX', label: 'Tron (TRX)', prefix: 'TXmAlt...TRX5' },
    ],
    icon: (
      <CryptoOptionCdnBadge
        cdnUrl={`https://cloud.xm-cdn.com/funding/payment-icons/pwa-cryptocurrencies-other.svg?v=${XM_PAYMENT_ICON_VER}`}
        fallback={
          <span className="w-[20px] h-[14px] block">
            <CryptoOfficialBadgeFallback />
          </span>
        }
      />
    ),
  },
];

const UpiOfficialBadgeFallback: React.FC = () => (
  <svg viewBox="0 0 68 47" className="w-full h-full block" fill="none">
    <rect x="0.75" y="0.75" width="66.5" height="45.5" rx="9.25" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
    <g transform="translate(8, 12)">
      <path
        d="M5.2 2.5L2.4 13.8C2.05 15.2 2.8 16.2 4.35 16.2H13.4C14.95 16.2 16.05 15.2 16.4 13.8L19.2 2.5H16.2L13.65 12.8C13.5 13.35 13.05 13.7 12.45 13.7H6.2C5.6 13.7 5.3 13.35 5.45 12.8L8.0 2.5H5.2Z"
        fill="#575c66"
      />
      <path
        d="M20.8 2.5L17.4 16.2H20.35L21.65 11.0H29.3C31.05 11.0 32.3 10.0 32.75 8.2L33.55 5.0C34.0 3.3 33.1 2.5 31.35 2.5H20.8ZM23.15 4.9H29.85C30.45 4.9 30.7 5.2 30.55 5.8L30.05 7.7C29.9 8.3 29.45 8.6 28.85 8.6H22.25L23.15 4.9Z"
        fill="#575c66"
      />
      <path d="M35.8 2.5L32.4 16.2H35.4L38.8 2.5H35.8Z" fill="#575c66" />
      <polygon points="44.2,2.2 49.4,9.35 41.3,16.5" fill="#15803d" />
      <polygon points="41.2,2.2 46.4,9.35 38.3,16.5" fill="#f97316" />
    </g>
    <text
      x="34"
      y="35.5"
      textAnchor="middle"
      fill="#475569"
      fontSize="3.7"
      fontWeight="700"
      fontStyle="italic"
      letterSpacing="0.18"
      fontFamily="Poppins, sans-serif"
    >
      UNIFIED PAYMENTS INTERFACE
    </text>
  </svg>
);

const PaymentProductLogo: React.FC<{
  method: DepositMethodDef;
  size?: 'tile' | 'compact';
}> = ({ method, size = 'tile' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const boxCls =
    size === 'compact'
      ? 'w-[32px] h-[22px] inline-flex items-center justify-center shrink-0'
      : 'w-[68px] h-[47px] inline-flex items-center justify-center shrink-0';

  if (method.cdnIconUrl && !imgFailed) {
    return (
      <span className={boxCls}>
        <img
          src={method.cdnIconUrl}
          alt=""
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain block pointer-events-none select-none"
        />
      </span>
    );
  }

  return (
    <span className={boxCls}>
      <span className={size === 'compact' ? 'w-full h-full flex items-center justify-center scale-[0.48]' : 'w-full h-full flex items-center justify-center'}>
        {method.logo}
      </span>
    </span>
  );
};

const DEPOSIT_METHODS: DepositMethodDef[] = [
  {
    id: 'crypto',
    label: 'Cryptocurrencies',
    kind: 'crypto',
    currency: 'USD',
    minAmount: 50,
    maxAmount: 10000,
    txnLimitUsd: 15000,
    monthlyLimitUsd: 10000,
    hasLimitsModal: true,
    providerName: 'XM Crypto Gateway',
    cdnIconUrl: `https://cloud.xm-cdn.com/funding/payment-icons/pwa-cryptocurrencies-other.svg?v=${XM_PAYMENT_ICON_VER}`,
    logo: <CryptoOfficialBadgeFallback />,
  },
  {
    id: 'binance-pay',
    label: 'Binance Pay',
    kind: 'binance-pay',
    currency: 'USD',
    minAmount: 50,
    maxAmount: 10000,
    txnLimitUsd: 15000,
    monthlyLimitUsd: 10000,
    hasLimitsModal: true,
    providerName: 'Binance Pay',
    cdnIconUrl: `https://cloud.xm-cdn.com/funding/payment-icons/pwa-binancepay.svg?v=${XM_PAYMENT_ICON_VER}`,
    logo: (
      <div className="w-[68px] h-[47px] rounded-[9px] bg-white flex items-center justify-center gap-[4px] shadow-sm px-[4px]">
        <svg viewBox="0 0 20 20" className="w-[14px] h-[14px] shrink-0" fill="none">
          <path
            d="M10 3L13 6L11.7 7.3L10 5.6L8.3 7.3L7 6L10 3ZM5.3 7.7L6.6 9L5.3 10.3L4 9L5.3 7.7ZM10 12.4L11.7 10.7L13 12L10 15L7 12L8.3 10.7L10 12.4ZM14.7 7.7L16 9L14.7 10.3L13.4 9L14.7 7.7ZM10 7.6L11.4 9L10 10.4L8.6 9L10 7.6Z"
            fill="#F3BA2F"
          />
        </svg>
        <span className="text-[8px] font-extrabold text-[#111827] tracking-tight">BINANCE PAY</span>
      </div>
    ),
  },
  {
    id: 'usdt',
    label: 'USDT',
    kind: 'usdt',
    currency: 'USD',
    minAmount: 50,
    maxAmount: 10000,
    txnLimitUsd: 15000,
    monthlyLimitUsd: 10000,
    hasLimitsModal: true,
    providerName: 'Tether (USDT) Gateway',
    cdnIconUrl: `https://cloud.xm-cdn.com/funding/payment-icons/pwa-usdt.svg?v=${XM_PAYMENT_ICON_VER}`,
    logo: (
      <div className="w-[68px] h-[47px] rounded-[9px] bg-white flex items-center justify-center shadow-sm">
        <span className="w-[26px] h-[26px] rounded-full bg-[#26A17B] text-white text-[15px] font-bold flex items-center justify-center">
          ₮
        </span>
      </div>
    ),
  },
  {
    id: 'upi',
    label: 'UPI',
    kind: 'upi',
    currency: 'INR',
    minAmount: 8000,
    maxAmount: 100000,
    txnLimitUsd: 1030,
    monthlyLimitUsd: 10000,
    hasPreNotice: true,
    providerName: 'UPI Instant Payment Gateway',
    cdnIconUrl: `https://cloud.xm-cdn.com/funding/payment-icons/pwa-upi.svg?v=${XM_PAYMENT_ICON_VER}`,
    logo: <UpiOfficialBadgeFallback />,
  },
  {
    id: 'upi-alt',
    label: 'UPI',
    kind: 'upi',
    currency: 'INR',
    minAmount: 8000,
    maxAmount: 100000,
    txnLimitUsd: 1030,
    monthlyLimitUsd: 10000,
    hasPreNotice: true,
    providerName: 'UPI Express Payment Gateway',
    cdnIconUrl: `https://cloud.xm-cdn.com/funding/payment-icons/pwa-upi.svg?v=${XM_PAYMENT_ICON_VER}`,
    logo: <UpiOfficialBadgeFallback />,
  },
  {
    id: 'local-bank',
    label: 'Local Bank Transfer',
    kind: 'bank-inr',
    currency: 'INR',
    minAmount: 8000,
    maxAmount: 200000,
    txnLimitUsd: 2060,
    monthlyLimitUsd: 10000,
    providerName: 'Local Bank Transfer (IMPS/NEFT)',
    cdnIconUrl: `https://cloud.xm-cdn.com/funding/payment-icons/pwa-local-bank-transfer-in.svg?v=${XM_PAYMENT_ICON_VER}`,
    logo: (
      <div className="w-[68px] h-[47px] rounded-[9px] bg-white flex items-center justify-center shadow-sm text-[#0f172a]">
        <span className="text-[11px] font-black italic text-[#1e293b]">IMPS▸</span>
      </div>
    ),
  },
  {
    id: 'online-bank',
    label: 'Online Bank Transfer',
    kind: 'bank-inr',
    currency: 'INR',
    minAmount: 8000,
    maxAmount: 200000,
    txnLimitUsd: 2060,
    monthlyLimitUsd: 10000,
    providerName: 'NetBanking Payment Gateway',
    cdnIconUrl: `https://cloud.xm-cdn.com/funding/payment-icons/pwa-online-bank-transfer.svg?v=${XM_PAYMENT_ICON_VER}`,
    logo: (
      <div className="w-[68px] h-[47px] rounded-full bg-white flex items-center justify-center shadow-sm text-[#0f172a]">
        <svg viewBox="0 0 24 24" className="w-[22px] h-[22px]" fill="none">
          <path d="M4 9.5L12 5L20 9.5H4Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
          <path d="M7 12V17M12 12V17M17 12V17M4 19H20" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      </div>
    ),
  },
  {
    id: 'volet',
    label: 'Volet.com',
    kind: 'volet',
    currency: 'USD',
    minAmount: 30,
    maxAmount: 10000,
    txnLimitUsd: 10000,
    monthlyLimitUsd: 10000,
    providerName: 'Volet.com Checkout',
    cdnIconUrl: `https://cloud.xm-cdn.com/funding/payment-icons/pwa-volet.svg?v=${XM_PAYMENT_ICON_VER}`,
    logo: (
      <div className="w-[68px] h-[47px] rounded-[9px] bg-white flex items-center justify-center shadow-sm">
        <span className="text-[14px] font-black text-[#0f172a] tracking-tight">
          volet<span className="text-[#17b26a]">.</span>
        </span>
      </div>
    ),
  },
];

/* Deterministic Preview QR Code SVG (safe demo invoice visual) */
const DemoQrSvg: React.FC<{ seed: string }> = ({ seed }) => {
  const cells = useMemo(() => {
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const grid: boolean[][] = Array.from({ length: 21 }, () => Array(21).fill(false));
    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[r0 + r][c0 + c] = border || inner;
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, 14);
    drawFinder(14, 0);

    for (let r = 0; r < 21; r++) {
      for (let c = 0; c < 21; c++) {
        const inFinder =
          (r < 8 && c < 8) || (r < 8 && c > 12) || (r > 12 && c < 8);
        if (inFinder) continue;
        hash = Math.imul(hash ^ (r * 31 + c * 17), 16777619);
        grid[r][c] = ((hash >>> 0) % 100) < 48;
      }
    }
    return grid;
  }, [seed]);

  return (
    <svg viewBox="0 0 21 21" className="w-[132px] h-[132px] bg-white p-[9px] rounded-[12px] block">
      {cells.map((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#0f172a" /> : null
        )
      )}
    </svg>
  );
};

const GreenCheckCheckbox: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  children: React.ReactNode;
}> = ({ checked, onChange, children }) => (
  <label className="flex items-start gap-[10px] text-[13.5px] leading-[20px] text-[#94a3b8] cursor-pointer select-none">
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`mt-[2px] w-[16px] h-[16px] rounded-[4px] flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
        checked
          ? 'bg-[#22c55e] border border-[#22c55e] text-white'
          : 'bg-transparent border border-[#475569] hover:border-[#94a3b8]'
      }`}
    >
      {checked && (
        <svg viewBox="0 0 14 14" className="w-[11px] h-[11px]" fill="none">
          <path
            d="M2.8 7.3L5.6 10.1L11.2 4.2"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
    <span onClick={() => onChange(!checked)}>{children}</span>
  </label>
);

const FloatingCurrencyInput: React.FC<{
  label: string;
  value: string;
  onChange: (cleanVal: string) => void;
  onBlur?: () => void;
  hasError?: boolean;
}> = ({ label, value, onChange, onBlur, hasError = false }) => {
  const [focused, setFocused] = useState(false);
  const floated = focused || value.trim().length > 0;

  return (
    <label
      className={`relative w-full h-[48px] rounded-[10px] border bg-[#0f172a] px-[14px] flex flex-col justify-center transition-colors cursor-text ${
        hasError
          ? 'border-[#ef4444]'
          : focused
            ? 'border-[#3b82f6] ring-1 ring-[#3b82f6]/35'
            : 'border-[#334155] hover:border-[#475569]'
      }`}
    >
      <span
        className={`pointer-events-none transition-all duration-150 ${
          floated
            ? 'text-[11px] leading-[14px] text-[#94a3b8] -mt-[1px]'
            : 'text-[14px] leading-[20px] text-[#94a3b8]'
        }`}
      >
        {label}
      </span>
      <input
        type="text"
        inputMode="decimal"
        dir="ltr"
        value={value}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          onBlur?.();
        }}
        onChange={(e) => {
          const clean = e.target.value.replace(/[^0-9.]/g, '');
          onChange(clean);
        }}
        className={`w-full bg-transparent border-0 outline-none text-[15px] leading-[20px] font-medium text-white tabular-nums ${
          floated ? 'mt-[1px] opacity-100 h-[20px]' : 'opacity-0 h-0'
        }`}
      />
    </label>
  );
};

type DrawerView =
  | 'hub'
  | 'methods'
  | 'form'
  | 'withdraw'
  | 'withdraw-form'
  | 'transfer'
  | 'history'
  | 'local-depositor'
  | 'select-account';
type InfoModalKind = null | 'limits' | 'important';
type GatewayStage = null | 'redirecting' | 'checkout' | 'confirmed';
type HistoryCategoryPill =
  | 'Deposits'
  | 'Deposit Attempts'
  | 'Withdrawals'
  | 'Pending Withdrawals'
  | 'Other';
type HistoryTimeRange = 'Today' | '1m' | '3m' | '6m' | '1y' | 'Custom';

/* Verbatim 24x24 SVGs extracted directly from live my.xm.com Funding Right Drawer */
const FundingClose24Svg: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block shrink-0" fill="none">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M5.29289 5.29289C5.68342 4.90237 6.31658 4.90237 6.70711 5.29289L12 10.5858L17.2929 5.29289C17.6834 4.90237 18.3166 4.90237 18.7071 5.29289C19.0976 5.68342 19.0976 6.31658 18.7071 6.70711L13.4142 12L18.7071 17.2929C19.0976 17.6834 19.0976 18.3166 18.7071 18.7071C18.3166 19.0976 17.6834 19.0976 17.2929 18.7071L12 13.4142L6.70711 18.7071C6.31658 19.0976 5.68342 19.0976 5.29289 18.7071C4.90237 18.3166 4.90237 17.6834 5.29289 17.2929L10.5858 12L5.29289 6.70711C4.90237 6.31658 4.90237 5.68342 5.29289 5.29289Z"
      fill="currentColor"
    />
  </svg>
);

const FundingDeposit24Svg: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block shrink-0" fill="none">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M11.2929 4.29289C11.6834 3.90237 12.3166 3.90237 12.7071 4.29289L19.7071 11.2929C20.0976 11.6834 20.0976 12.3166 19.7071 12.7071C19.3166 13.0976 18.6834 13.0976 18.2929 12.7071L13 7.41421V19C13 19.5523 12.5523 20 12 20C11.4477 20 11 19.5523 11 19V7.41421L5.70711 12.7071C5.31658 13.0976 4.68342 13.0976 4.29289 12.7071C3.90237 12.3166 3.90237 11.6834 4.29289 11.2929L11.2929 4.29289Z"
      fill="currentColor"
    />
  </svg>
);

const FundingWithdraw24Svg: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block shrink-0" fill="none">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12 4C12.5523 4 13 4.44772 13 5V16.5858L18.2929 11.2929C18.6834 10.9024 19.3166 10.9024 19.7071 11.2929C20.0976 11.6834 20.0976 12.3166 19.7071 12.7071L12.7071 19.7071C12.3166 20.0976 11.6834 20.0976 11.2929 19.7071L4.29289 12.7071C3.90237 12.3166 3.90237 11.6834 4.29289 11.2929C4.68342 10.9024 5.31658 10.9024 5.70711 11.2929L11 16.5858V5C11 4.44772 11.4477 4 12 4Z"
      fill="currentColor"
    />
  </svg>
);

const FundingTransfer24Svg: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block shrink-0" fill="none">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M15.2929 2.29289C15.6834 1.90237 16.3166 1.90237 16.7071 2.29289L20.7071 6.29289C21.0976 6.68342 21.0976 7.31658 20.7071 7.70711L16.7071 11.7071C16.3166 12.0976 15.6834 12.0976 15.2929 11.7071C14.9024 11.3166 14.9024 10.6834 15.2929 10.2929L17.5858 8H4C3.44772 8 3 7.55228 3 7C3 6.44772 3.44772 6 4 6H17.5858L15.2929 3.70711C14.9024 3.31658 14.9024 2.68342 15.2929 2.29289ZM8.70711 12.2929C9.09763 12.6834 9.09763 13.3166 8.70711 13.7071L6.41421 16H20C20.5523 16 21 16.4477 21 17C21 17.5523 20.5523 18 20 18H6.41421L8.70711 20.2929C9.09763 20.6834 9.09763 21.3166 8.70711 21.7071C8.31658 22.0976 7.68342 22.0976 7.29289 21.7071L3.29289 17.7071C2.90237 17.3166 2.90237 16.6834 3.29289 16.2929L7.29289 12.2929C7.68342 11.9024 8.31658 11.9024 8.70711 12.2929Z"
      fill="currentColor"
    />
  </svg>
);

const FundingHistory24Svg: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block shrink-0" fill="none">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12 3C7.02944 3 3 7.02944 3 12C3 16.9706 7.02944 21 12 21C16.9706 21 21 16.9706 21 12C21 7.02944 16.9706 3 12 3ZM1 12C1 5.92487 5.92487 1 12 1C18.0751 1 23 5.92487 23 12C23 18.0751 18.0751 23 12 23C5.92487 23 1 18.0751 1 12ZM12 5C12.5523 5 13 5.44772 13 6V11.382L16.4472 13.1056C16.9412 13.3526 17.1414 13.9532 16.8944 14.4472C16.6474 14.9412 16.0468 15.1414 15.5528 14.8944L11.5528 12.8944C11.214 12.725 11 12.3788 11 12V6C11 5.44772 11.4477 5 12 5Z"
      fill="currentColor"
    />
  </svg>
);

const FundingLocalDepositor24Svg: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block shrink-0" fill="none">
    <circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.8" />
    <path
      d="M4.2 9.5C6.4 9.5 7.6 10.6 8.3 12.1C8.9 13.4 8.4 15.1 7.2 16.4M14.6 4.2C14.1 6.1 15.1 7.5 16.8 8.2C18.1 8.7 19.3 8.6 20.5 8.1M13.5 14.2C14.8 13.7 16.6 14.4 17.3 15.8C17.8 16.8 17.6 18.2 16.8 19.5"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
    />
    <circle cx="9.5" cy="8.5" r="1.6" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

const DisabledCardCircleBadge: React.FC = () => (
  <span className="w-[44px] h-[44px] rounded-full bg-white flex items-center justify-center shrink-0 shadow-sm text-[#0f172a]">
    <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] block" fill="none">
      <rect
        x="3"
        y="5.5"
        width="18"
        height="13"
        rx="2.4"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path d="M3.5 9.8H20.5" stroke="currentColor" strokeWidth="1.9" />
      <path d="M6.8 14.5H10.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  </span>
);

const MethodTileLockIcon: React.FC = () => (
  <span className="absolute top-[12px] right-[12px] text-[#64758b]">
    <svg viewBox="0 0 24 24" className="w-[16px] h-[16px] block" fill="none">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M6 8C6 4.68629 8.68629 2 12 2C15.3137 2 18 4.68629 18 8V10.1503C18.2826 10.2123 18.5539 10.3024 18.816 10.436C19.5686 10.8195 20.1805 11.4314 20.564 12.184C20.8113 12.6694 20.9099 13.1861 20.9558 13.7482C21 14.2894 21 14.9537 21 15.7587V16.2413C21 17.0463 21 17.7106 20.9558 18.2518C20.9099 18.8139 20.8113 19.3306 20.564 19.816C20.1805 20.5686 19.5686 21.1805 18.816 21.564C18.3306 21.8113 17.8139 21.9099 17.2518 21.9558C16.7106 22 16.0463 22 15.2413 22H8.75868C7.95372 22 7.28936 22 6.74817 21.9558C6.18608 21.9099 5.66937 21.8113 5.18404 21.564C4.43139 21.1805 3.81947 20.5686 3.43597 19.816C3.18868 19.3306 3.09012 18.8139 3.04419 18.2518C2.99998 17.7106 2.99999 17.0463 3 16.2413V15.7587C2.99999 14.9537 2.99998 14.2894 3.04419 13.7482C3.09012 13.1861 3.18868 12.6694 3.43597 12.184C3.81947 11.4314 4.43139 10.8195 5.18404 10.436C5.44614 10.3024 5.71739 10.2123 6 10.1503V8ZM8 10.0016C8.23771 9.99999 8.4904 10 8.7587 10H15.2413C15.5096 10 15.7623 9.99999 16 10.0016V8C16 5.79086 14.2091 4 12 4C9.79086 4 8 5.79086 8 8V10.0016ZM6.91104 12.0376C6.47262 12.0734 6.24842 12.1383 6.09202 12.218C5.7157 12.4097 5.40973 12.7157 5.21799 13.092C5.1383 13.2484 5.07337 13.4726 5.03755 13.911C5.00078 14.3611 5 14.9434 5 15.8V16.2C5 17.0566 5.00078 17.6389 5.03755 18.089C5.07337 18.5274 5.1383 18.7516 5.21799 18.908C5.40973 19.2843 5.7157 19.5903 6.09202 19.782C6.24842 19.8617 6.47262 19.9266 6.91104 19.9624C7.36113 19.9992 7.94342 20 8.8 20H15.2C16.0566 20 16.6389 19.9992 17.089 19.9624C17.5274 19.9266 17.7516 19.8617 17.908 19.782C18.2843 19.5903 18.5903 19.2843 18.782 18.908C18.8617 18.7516 18.9266 18.5274 18.9624 18.089C18.9992 17.6389 19 17.0566 19 16.2V15.8C19 14.9434 18.9992 14.3611 18.9624 13.911C18.9266 13.4726 18.8617 13.2484 18.782 13.092C18.5903 12.7157 18.2843 12.4097 17.908 12.218C17.7516 12.1383 17.5274 12.0734 17.089 12.0376C16.6389 12.0008 16.0566 12 15.2 12H8.8C7.94342 12 7.36113 12.0008 6.91104 12.0376Z"
        fill="currentColor"
      />
    </svg>
  </span>
);

const FundingChevronRight24Svg: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block shrink-0" fill="none">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M8.29289 5.29289C8.68342 4.90237 9.31658 4.90237 9.70711 5.29289L15.7071 11.2929C16.0976 11.6834 16.0976 12.3166 15.7071 12.7071L9.70711 18.7071C9.31658 19.0976 8.68342 19.0976 8.29289 18.7071C7.90237 18.3166 7.90237 17.6834 8.29289 17.2929L13.5858 12L8.29289 6.70711C7.90237 6.31658 7.90237 5.68342 8.29289 5.29289Z"
      fill="currentColor"
    />
  </svg>
);

const WITHDRAW_METHODS = [
  { id: 'usdt-trc20', label: 'USDT (TRC20 / ERC20)', destPlaceholder: 'USDT Wallet Address (TRC20 or ERC20)' },
  { id: 'btc', label: 'Bitcoin (BTC)', destPlaceholder: 'Bitcoin Mainnet Wallet Address' },
  { id: 'online-bank', label: 'Online Bank Transfer', destPlaceholder: 'Beneficiary Bank Account / IBAN' },
  { id: 'upi', label: 'UPI', destPlaceholder: 'Verified UPI ID (e.g. name@okhdfcbank)' },
] as const;

export const FundingDrawer: React.FC = () => {
  const {
    setRightDrawer,
    fundingInitialView,
    navigate,
    selectedAccount,
    accounts,
    setSelectedAccountId,
    transactions,
    addTransaction,
    transferBetweenAccounts,
    getWithdrawableAmount,
    openSupport,
    showToast,
  } = useAppState();
  const { getInstrument } = useLiveMarketFeed();

  const [view, setView] = useState<DrawerView>(fundingInitialView);
  const [accountSelectReturnView, setAccountSelectReturnView] = useState<DrawerView>('methods');
  const [selectedMethod, setSelectedMethod] = useState<DepositMethodDef>(DEPOSIT_METHODS[0]);
  const [isScrolled, setIsScrolled] = useState(false);

  // Withdraw sub-view & notice modal state
  const [withdrawNoticeOpen, setWithdrawNoticeOpen] = useState<boolean>(
    fundingInitialView === 'withdraw'
  );
  const [withdrawMethodId, setWithdrawMethodId] = useState<string>('online-bank');
  const [withdrawDest, setWithdrawDest] = useState<string>('');
  const [withdrawAmount, setWithdrawAmount] = useState<string>('');
  const [withdrawAck, setWithdrawAck] = useState<boolean>(false);

  // Internal Transfer sub-view, notice modal & zero-balance modal state
  const [transferNoticeOpen, setTransferNoticeOpen] = useState<boolean>(
    fundingInitialView === 'transfer'
  );
  const [zeroBalanceErrorOpen, setZeroBalanceErrorOpen] = useState<boolean>(false);
  const [transferToId, setTransferToId] = useState<string>('');
  const [transferAmount, setTransferAmount] = useState<string>('');

  // Local Depositor sub-view state
  const [localDepositorSubscribed, setLocalDepositorSubscribed] = useState<boolean>(false);

  // Transactions History sub-view state (exact live my.xm.com pills, range tabs, date chip & search)
  const [historyCategory, setHistoryCategory] = useState<HistoryCategoryPill>('Deposits');
  const [historyRange, setHistoryRange] = useState<HistoryTimeRange>('Today');
  const [historySearch, setHistorySearch] = useState<string>('');

  useEffect(() => {
    setView(fundingInitialView);
    setIsScrolled(false);
    setWithdrawNoticeOpen(fundingInitialView === 'withdraw');
    setTransferNoticeOpen(fundingInitialView === 'transfer');
  }, [fundingInitialView]);

  // Cryptocurrency searchable combobox state
  const [selectedCrypto, setSelectedCrypto] = useState<CryptoOptionDef | null>(null);
  const [cryptoOpen, setCryptoOpen] = useState(false);
  const [cryptoQuery, setCryptoQuery] = useState('');

  // Bank searchable combobox state (Online Bank Transfer / Local Bank Transfer)
  const [selectedBank, setSelectedBank] = useState<string>('');
  const [bankOpen, setBankOpen] = useState(false);
  const [bankQuery, setBankQuery] = useState('');

  // Volet / E-wallet / UPI extra field
  const [walletIdInput, setWalletIdInput] = useState('');

  // Amount, 2-way USD reference & live validation state
  const [amountInput, setAmountInput] = useState('');
  const [usdRefInput, setUsdRefInput] = useState('');
  const [amountTouched, setAmountTouched] = useState(false);
  const [ack1, setAck1] = useState(false);
  const [ack2, setAck2] = useState(false);

  // UPI Pre-Deposit Notice ("funding_guard") modal, Crypto pre-submit confirmation modal, txn.io full-page checkout & local preview UTR input
  const [upiPreNoticeOpen, setUpiPreNoticeOpen] = useState(false);
  const [cryptoConfirmOpen, setCryptoConfirmOpen] = useState(false);
  const [txnPageOpen, setTxnPageOpen] = useState(false);
  const [utrInput, setUtrInput] = useState('');

  // Center info modals ("How limits are defined" & "Important Info")
  const [infoModal, setInfoModal] = useState<InfoModalKind>(null);

  // Gateway redirect & checkout state
  const [gatewayStage, setGatewayStage] = useState<GatewayStage>(null);
  const [selectedNetworkIdx, setSelectedNetworkIdx] = useState(0);
  const [invoiceId, setInvoiceId] = useState('XM-DEP-928410');
  const [countdownSec, setCountdownSec] = useState(900);

  const cryptoBoxRef = useRef<HTMLDivElement | null>(null);
  const bankBoxRef = useRef<HTMLDivElement | null>(null);

  const realAccounts = useMemo(
    () => accounts.filter((a) => a.accountType === 'Real'),
    [accounts]
  );
  const depositAccount =
    selectedAccount.accountType === 'Real'
      ? selectedAccount
      : realAccounts[0] ?? selectedAccount;

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (cryptoBoxRef.current && !cryptoBoxRef.current.contains(target)) {
        setCryptoOpen(false);
      }
      if (bankBoxRef.current && !bankBoxRef.current.contains(target)) {
        setBankOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (txnPageOpen) {
          return;
        }
        if (cryptoConfirmOpen) {
          setCryptoConfirmOpen(false);
        } else if (upiPreNoticeOpen) {
          setUpiPreNoticeOpen(false);
          setView('methods');
        } else if (withdrawNoticeOpen) {
          setWithdrawNoticeOpen(false);
          setView('hub');
        } else if (transferNoticeOpen) {
          setTransferNoticeOpen(false);
          setView('hub');
        } else if (zeroBalanceErrorOpen) {
          setZeroBalanceErrorOpen(false);
        } else if (infoModal) setInfoModal(null);
        else if (gatewayStage) setGatewayStage(null);
        else if (cryptoOpen) setCryptoOpen(false);
        else if (bankOpen) setBankOpen(false);
        else setRightDrawer(null);
      }
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [
    txnPageOpen,
    cryptoConfirmOpen,
    upiPreNoticeOpen,
    withdrawNoticeOpen,
    transferNoticeOpen,
    zeroBalanceErrorOpen,
    infoModal,
    gatewayStage,
    cryptoOpen,
    bankOpen,
    setRightDrawer,
  ]);

  // Live 15:00 invoice countdown while in gateway checkout
  useEffect(() => {
    if (gatewayStage !== 'checkout') return;
    const t = window.setInterval(() => {
      setCountdownSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [gatewayStage]);

  const filteredCryptos = useMemo(() => {
    const q = cryptoQuery.trim().toLowerCase();
    if (!q) return CRYPTO_OPTIONS;
    return CRYPTO_OPTIONS.filter(
      (c) => c.name.toLowerCase().includes(q) || c.ticker.toLowerCase().includes(q)
    );
  }, [cryptoQuery]);

  const filteredBanks = useMemo(() => {
    const q = bankQuery.trim().toLowerCase();
    if (!q) return INDIAN_BANKS;
    return INDIAN_BANKS.filter((b) => b.toLowerCase().includes(q));
  }, [bankQuery]);

  const numericAmount = parseFloat(amountInput);
  const hasValidNumber = amountInput.trim().length > 0 && Number.isFinite(numericAmount);
  const amountErrorNode = useMemo<React.ReactNode>(() => {
    if (!amountTouched) return null;
    if (amountInput.trim().length === 0 || !Number.isFinite(numericAmount)) {
      return (
        <>
          The <strong className="font-semibold">Deposit Amount</strong> field is required
        </>
      );
    }
    if (numericAmount < selectedMethod.minAmount) {
      return (
        <>
          The minimum deposit amount is{' '}
          <strong className="font-semibold">
            {selectedMethod.minAmount} {selectedMethod.currency}
          </strong>
        </>
      );
    }
    if (numericAmount > selectedMethod.maxAmount) {
      return (
        <>
          Please note that the maximum deposit amount{' '}
          <span className="underline">per transaction</span> is{' '}
          <strong className="font-semibold">
            {selectedMethod.maxAmount} {selectedMethod.currency}
          </strong>
          .
        </>
      );
    }
    return null;
  }, [amountTouched, amountInput, numericAmount, selectedMethod]);

  const usdEquivalent = useMemo(() => {
    if (!hasValidNumber || numericAmount <= 0) return 0;
    return selectedMethod.currency === 'INR'
      ? Number((numericAmount / INR_PER_USD).toFixed(2))
      : Number(numericAmount.toFixed(2));
  }, [hasValidNumber, numericAmount, selectedMethod.currency]);

  const activeCryptoForGateway = useMemo(() => {
    if (selectedMethod.kind === 'usdt') {
      return CRYPTO_OPTIONS.find((c) => c.id === 'usdt') ?? CRYPTO_OPTIONS[3];
    }
    if (selectedMethod.kind === 'binance-pay') {
      return CRYPTO_OPTIONS.find((c) => c.id === 'usdt') ?? CRYPTO_OPTIONS[3];
    }
    return selectedCrypto ?? CRYPTO_OPTIONS[3];
  }, [selectedMethod.kind, selectedCrypto]);

  const liveCryptoUnitPrice = useMemo(() => {
    if (activeCryptoForGateway.feedSymbolId === 'btcusd') {
      const live = getInstrument('BTCUSD#');
      return live?.bid > 0 ? live.bid : activeCryptoForGateway.fallbackUsdPrice;
    }
    if (activeCryptoForGateway.feedSymbolId === 'ethusd') {
      const live = getInstrument('ETHUSD#');
      return live?.bid > 0 ? live.bid : activeCryptoForGateway.fallbackUsdPrice;
    }
    return activeCryptoForGateway.fallbackUsdPrice;
  }, [activeCryptoForGateway, getInstrument]);

  const convertedCryptoAmount = useMemo(() => {
    if (usdEquivalent <= 0 || liveCryptoUnitPrice <= 0) return '0.00';
    const qty = usdEquivalent / liveCryptoUnitPrice;
    if (liveCryptoUnitPrice <= 1.05) return qty.toFixed(2);
    if (liveCryptoUnitPrice < 50) return qty.toFixed(4);
    return qty.toFixed(6);
  }, [usdEquivalent, liveCryptoUnitPrice]);

  const canSubmit = useMemo(() => {
    if (!hasValidNumber) return false;
    if (numericAmount < selectedMethod.minAmount || numericAmount > selectedMethod.maxAmount) {
      return false;
    }
    if (selectedMethod.kind === 'crypto') {
      return Boolean(selectedCrypto) && ack1 && ack2;
    }
    if (selectedMethod.kind === 'usdt' || selectedMethod.kind === 'binance-pay') {
      return ack1 && ack2;
    }
    if (selectedMethod.kind === 'bank-inr') {
      return selectedBank.length > 0 && ack1;
    }
    if (selectedMethod.kind === 'upi') {
      return ack1;
    }
    if (selectedMethod.kind === 'volet' || selectedMethod.kind === 'ewallet') {
      return walletIdInput.trim().length > 0;
    }
    return ack1;
  }, [
    hasValidNumber,
    numericAmount,
    selectedMethod,
    selectedCrypto,
    selectedBank,
    walletIdInput,
    ack1,
    ack2,
  ]);

  const openMethodForm = (method: DepositMethodDef) => {
    setSelectedMethod(method);
    setSelectedCrypto(method.kind === 'usdt' ? CRYPTO_OPTIONS[3] : null);
    setCryptoOpen(false);
    setCryptoQuery('');
    setSelectedBank('');
    setBankOpen(false);
    setBankQuery('');
    setWalletIdInput('');
    setAmountInput('');
    setUsdRefInput('');
    setAmountTouched(false);
    setAck1(false);
    setAck2(false);
    setUtrInput('');
    setSelectedNetworkIdx(0);
    setCryptoConfirmOpen(false);
    setTxnPageOpen(false);
    setUpiPreNoticeOpen(Boolean(method.hasPreNotice));
    setView('form');
  };

  const handlePrimaryAmountChange = (clean: string) => {
    setAmountInput(clean);
    if (selectedMethod.currency === 'INR') {
      if (!clean.trim()) {
        setUsdRefInput('');
      } else {
        const parsed = parseFloat(clean);
        if (Number.isFinite(parsed)) {
          setUsdRefInput((parsed / INR_PER_USD).toFixed(2));
        }
      }
    }
  };

  const handleUsdRefChange = (clean: string) => {
    setUsdRefInput(clean);
    if (!clean.trim()) {
      setAmountInput('');
      return;
    }
    const parsedUsd = parseFloat(clean);
    if (Number.isFinite(parsedUsd)) {
      const computedInr = Number((parsedUsd * INR_PER_USD).toFixed(2));
      setAmountInput(String(computedInr));
    }
  };

  const handleAmountBlur = () => {
    setAmountTouched(true);
    if (selectedMethod.currency === 'USD' && amountInput.trim().length > 0) {
      const parsed = parseFloat(amountInput);
      if (Number.isFinite(parsed)) {
        setAmountInput(parsed.toFixed(2));
      }
    }
  };

  const launchGatewayRedirect = () => {
    const newInv = `XM-${Math.floor(100000 + Math.random() * 900000)}`;
    setInvoiceId(newInv);
    setCountdownSec(900);
    setSelectedNetworkIdx(0);
    setGatewayStage('redirecting');

    window.setTimeout(() => {
      setGatewayStage((curr) => (curr === 'redirecting' ? 'checkout' : curr));
    }, 1250);
  };

  const handleStartGatewayRedirect = (e: React.FormEvent) => {
    e.preventDefault();
    setAmountTouched(true);
    if (!canSubmit) return;

    // Show live XM Cryptocurrency pre-redirect confirmation popup first (e.g. Cryptocurrencies -> USDT)
    if (selectedMethod.kind === 'crypto' || selectedMethod.kind === 'usdt') {
      if (amountInput.trim().length > 0 && Number.isFinite(numericAmount)) {
        setAmountInput(numericAmount.toFixed(2));
      }
      setCryptoConfirmOpen(true);
      return;
    }

    launchGatewayRedirect();
  };

  const handleCompleteSimulatedPayment = () => {
    setGatewayStage('confirmed');
    const finalUsd = Math.max(1, usdEquivalent);
    const methodLabel =
      selectedMethod.kind === 'crypto' && selectedCrypto
        ? `${selectedMethod.label} (${selectedCrypto.name})`
        : selectedMethod.kind === 'bank-inr' && selectedBank
          ? `${selectedMethod.label} (${selectedBank})`
          : selectedMethod.label;

    addTransaction({
      type: 'Deposit',
      method: methodLabel,
      amount: `+$${finalUsd.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      status: 'Completed',
      accountId: depositAccount.id,
    });
    setSelectedAccountId(depositAccount.id);

    window.setTimeout(() => {
      setGatewayStage(null);
      setRightDrawer(null);
      showToast(
        `Deposit of $${finalUsd.toLocaleString('en-US', {
          minimumFractionDigits: 2,
        })} via ${methodLabel} credited to #${depositAccount.id}`
      );
    }, 1100);
  };

  const formattedCountdown = `${String(Math.floor(countdownSec / 60)).padStart(2, '0')}:${String(
    countdownSec % 60
  ).padStart(2, '0')}`;

  const activeNetwork =
    activeCryptoForGateway.networks[selectedNetworkIdx] ?? activeCryptoForGateway.networks[0];

  const isCryptoGateway =
    selectedMethod.kind === 'crypto' ||
    selectedMethod.kind === 'usdt' ||
    selectedMethod.kind === 'binance-pay';

  const depositBalanceUsd = useMemo(() => {
    const num = parseFloat(depositAccount.balance.replace(/[^0-9.-]/g, ''));
    return Number.isFinite(num) && num > 0 ? num : 0;
  }, [depositAccount.balance]);

  const withdrawableUsd = useMemo(
    () => getWithdrawableAmount(depositAccount.id),
    [getWithdrawableAmount, depositAccount.id, depositAccount.balance, depositAccount.freeMargin]
  );

  const otherRealAccounts = useMemo(
    () => realAccounts.filter((a) => a.id !== depositAccount.id),
    [realAccounts, depositAccount.id]
  );

  const effectiveTransferToAcc = useMemo(
    () => otherRealAccounts.find((a) => a.id === transferToId) ?? otherRealAccounts[0] ?? null,
    [otherRealAccounts, transferToId]
  );

  const historyDateChipLabel = useMemo(() => {
    const now = new Date();
    const fmt = (d: Date) => {
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const yyyy = d.getFullYear();
      return `${dd}/${mm}/${yyyy}`;
    };
    if (historyRange === 'Today') {
      return fmt(now);
    }
    const start = new Date(now);
    if (historyRange === '1m' || historyRange === 'Custom') start.setMonth(start.getMonth() - 1);
    else if (historyRange === '3m') start.setMonth(start.getMonth() - 3);
    else if (historyRange === '6m') start.setMonth(start.getMonth() - 6);
    else if (historyRange === '1y') start.setFullYear(start.getFullYear() - 1);
    return `${fmt(start)} - ${fmt(now)}`;
  }, [historyRange]);

  const accountTransactions = useMemo(() => {
    const now = new Date();
    const todayPrefix = `${String(now.getDate()).padStart(2, '0')}/${String(
      now.getMonth() + 1
    ).padStart(2, '0')}/${String(now.getFullYear()).slice(-2)}`;
    const q = historySearch.trim().toLowerCase();

    return transactions.filter((tx) => {
      const cleanTxAcc = tx.accountId.replace(/^#/, '');
      const matchesAccount =
        cleanTxAcc === depositAccount.id || tx.method.includes(`#${depositAccount.id}`);
      if (!matchesAccount) return false;

      if (historyCategory === 'Deposits') {
        if (!(tx.type === 'Deposit' && tx.status === 'Completed')) return false;
      } else if (historyCategory === 'Deposit Attempts') {
        if (!(tx.type === 'Deposit' && tx.status !== 'Completed')) return false;
      } else if (historyCategory === 'Withdrawals') {
        if (!(tx.type === 'Withdrawal' && tx.status === 'Completed')) return false;
      } else if (historyCategory === 'Pending Withdrawals') {
        if (!(tx.type === 'Withdrawal' && tx.status === 'Pending')) return false;
      } else if (historyCategory === 'Other') {
        if (tx.type !== 'Transfer') return false;
      }

      if (historyRange === 'Today' && !tx.date.startsWith(todayPrefix)) {
        return false;
      }

      if (q) {
        const hay = `${tx.id} ${tx.type} ${tx.method} ${tx.amount} ${tx.date} ${tx.status}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [transactions, depositAccount.id, historyCategory, historyRange, historySearch]);

  const openAccountPicker = (returnTo: DrawerView) => {
    setAccountSelectReturnView(returnTo);
    setView('select-account');
  };

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(withdrawAmount);
    if (!Number.isFinite(amt) || amt < 5 || amt > withdrawableUsd + 0.005) return;
    if (!withdrawDest.trim() || !withdrawAck) return;
    const methodObj =
      WITHDRAW_METHODS.find((m) => m.id === withdrawMethodId) ?? WITHDRAW_METHODS[2];
    addTransaction({
      type: 'Withdrawal',
      method: methodObj.label,
      amount: `-$${amt.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      status: 'Completed',
      accountId: depositAccount.id,
    });
    setWithdrawAmount('');
    setWithdrawDest('');
    setWithdrawAck(false);
    setHistoryCategory('Withdrawals');
    setHistoryRange('Today');
    setView('history');
    showToast(
      `Withdrawal of $${amt.toLocaleString('en-US', {
        minimumFractionDigits: 2,
      })} via ${methodObj.label} processed from #${depositAccount.id}`
    );
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveTransferToAcc) return;
    const amt = parseFloat(transferAmount);
    if (!Number.isFinite(amt) || amt <= 0 || amt > withdrawableUsd + 0.005) return;
    const ok = transferBetweenAccounts(depositAccount.id, effectiveTransferToAcc.id, amt);
    if (ok) {
      setTransferAmount('');
      setHistoryCategory('Other');
      setHistoryRange('Today');
      setView('history');
      showToast(
        `Transferred $${amt.toLocaleString('en-US', {
          minimumFractionDigits: 2,
        })} from #${depositAccount.id} to #${effectiveTransferToAcc.id}`
      );
    }
  };

  const scrolledHeaderTitle =
    view === 'hub'
      ? 'Funding'
      : view === 'methods'
        ? 'Deposit Methods'
        : view === 'select-account'
          ? 'Select Account'
          : view === 'withdraw'
            ? 'Withdrawal Methods'
            : view === 'withdraw-form'
              ? 'Withdraw'
              : view === 'transfer'
                ? 'Internal Transfer'
                : view === 'history'
                  ? 'Transactions History'
                  : view === 'local-depositor'
                    ? 'Local Depositor'
                    : 'Deposit';

  return (
    <>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Funding"
        onClick={(e) => e.stopPropagation()}
        className="fixed top-0 right-0 bottom-0 w-full max-w-[375px] h-full bg-[#0f172a] border-l border-[#253048] flex flex-col z-[80] shadow-2xl"
      >
        {/* Top 58px Sticky Toolbar (NO left back button on root Funding hub, matching live my.xm.com) */}
        <div className="h-[58px] pl-[27px] pr-[24px] py-[13px] flex items-center justify-between shrink-0 bg-[#0f172a]">
          {view === 'hub' ? (
            <span className="w-[24px] h-[24px] shrink-0" />
          ) : (
            <button
              type="button"
              aria-label="Back"
              onClick={() => {
                if (view === 'form') {
                  setUpiPreNoticeOpen(false);
                  setView('methods');
                } else if (view === 'withdraw-form') {
                  setView('withdraw');
                } else if (view === 'select-account') {
                  setView(accountSelectReturnView);
                } else {
                  setWithdrawNoticeOpen(false);
                  setTransferNoticeOpen(false);
                  setView('hub');
                }
              }}
              className="w-[24px] h-[24px] rounded-[6px] text-white hover:text-[#cbd5e1] flex items-center justify-center transition-colors cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block" fill="none">
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M12.7071 4.29289C13.0976 4.68342 13.0976 5.31658 12.7071 5.70711L7.41421 11H19C19.5523 11 20 11.4477 20 12C20 12.5523 19.5523 13 19 13H7.41421L12.7071 18.2929C13.0976 18.6834 13.0976 19.3166 12.7071 19.7071C12.3166 20.0976 11.6834 20.0976 11.2929 19.7071L4.29289 12.7071C3.90237 12.3166 3.90237 11.6834 4.29289 11.2929L11.2929 4.29289C11.6834 3.90237 12.3166 3.90237 12.7071 4.29289Z"
                  fill="currentColor"
                />
              </svg>
            </button>
          )}

          {isScrolled ? (
            <span className="text-[18px] leading-[24px] font-bold text-white">
              {scrolledHeaderTitle}
            </span>
          ) : (
            <span />
          )}

          <button
            type="button"
            aria-label="Close Funding drawer"
            onClick={() => setRightDrawer(null)}
            className="w-[24px] h-[24px] rounded-[6px] text-[#cbd5e1] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <FundingClose24Svg />
          </button>
        </div>

        {/* Scrollable Content (375 - 1 border - 46 padding = 328px exact inner card column) */}
        <div
          onScroll={(e) => setIsScrolled(e.currentTarget.scrollTop > 28)}
          className="flex-1 min-h-0 overflow-y-auto xm-scroll-container px-[23px] pt-0 pb-[28px]"
        >
          {/* ==============================================================
              VIEW 0: ROOT FUNDING HUB (Exact 1:1 match to live my.xm.com Wallet Drawer)
             ============================================================== */}
          {view === 'hub' && (
            <div className="flex flex-col">
              <h2 className="text-[20px] leading-[28px] font-bold text-white m-0 mb-[16px]">
                Funding
              </h2>

              {/* 328x88 Active Account Card (#182135, rounded-12px, px-16 py-10, right down-chevron) */}
              <button
                type="button"
                onClick={() => openAccountPicker('hub')}
                className="w-full min-h-[88px] rounded-[12px] bg-[#182135] hover:bg-[#1e2940] px-[16px] py-[10px] flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-[8px]">
                    <span className="text-[14px] leading-[20px] font-medium text-white">
                      {depositAccount.fullLabel}
                    </span>
                    <span
                      className={`h-[16px] px-[6px] py-[2px] rounded-[4px] text-[11px] leading-[14px] font-semibold inline-flex items-center ${
                        depositAccount.accountType === 'Demo'
                          ? 'bg-[#523718] text-[#fdb022]'
                          : 'bg-[#065f46] text-[#6ce9a6]'
                      }`}
                    >
                      {depositAccount.accountType}
                    </span>
                  </div>
                  <div className="text-[18px] leading-[28px] font-semibold text-white tabular-nums mt-[1px]">
                    {depositAccount.balance.replace('$', '')} {depositAccount.currency}
                  </div>
                  <div className="text-[14px] leading-[20px] font-semibold text-[#64758b] tabular-nums">
                    #{depositAccount.id}
                  </div>
                </div>
                <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] text-white shrink-0" fill="none">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M5.29289 8.29289C5.68342 7.90237 6.31658 7.90237 6.70711 8.29289L12 13.5858L17.2929 8.29289C17.6834 7.90237 18.3166 7.90237 18.7071 8.29289C19.0976 8.68342 19.0976 9.31658 18.7071 9.70711L12.7071 15.7071C12.3166 16.0976 11.6834 16.0976 11.2929 15.7071L5.29289 9.70711C4.90237 9.31658 4.90237 8.68342 5.29289 8.29289Z"
                    fill="currentColor"
                  />
                </svg>
              </button>

              {/* Funding Options Section Heading */}
              <h3 className="text-[16px] leading-[24px] font-semibold text-white m-0 mt-[24px] mb-[16px]">
                Funding Options
              </h3>

              {/* 328x288 .funding-menu Container (5 x 56px rows + 4px top/bottom padding) */}
              <div className="w-full rounded-[12px] bg-[#182135] py-[4px] overflow-hidden">
                {(
                  [
                    {
                      id: 'deposit',
                      label: 'Deposit',
                      icon: <FundingDeposit24Svg />,
                      onClick: () => setView('methods'),
                    },
                    {
                      id: 'withdraw',
                      label: 'Withdraw',
                      icon: <FundingWithdraw24Svg />,
                      onClick: () => {
                        setWithdrawNoticeOpen(true);
                        setView('withdraw');
                      },
                    },
                    {
                      id: 'transfer',
                      label: 'Internal Transfer',
                      icon: <FundingTransfer24Svg />,
                      onClick: () => {
                        setTransferNoticeOpen(true);
                        setView('transfer');
                      },
                    },
                    {
                      id: 'history',
                      label: 'Transactions History',
                      icon: <FundingHistory24Svg />,
                      onClick: () => setView('history'),
                    },
                    {
                      id: 'local-depositor',
                      label: 'Subscribe to a Local Depositor',
                      icon: <FundingLocalDepositor24Svg />,
                      onClick: () => setView('local-depositor'),
                    },
                  ] as const
                ).map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onClick}
                    className="group w-full min-h-[56px] pl-[20px] flex items-center text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
                  >
                    <span className="w-[24px] h-[24px] mr-[12px] text-white shrink-0 flex items-center justify-center">
                      {item.icon}
                    </span>
                    <span
                      className={`flex-1 min-h-[56px] pr-[18px] flex items-center justify-between gap-[8px] ${
                        idx < 4 ? 'border-b border-[#253048]' : ''
                      }`}
                    >
                      <span className="text-[14px] leading-[20px] font-medium text-white">
                        {item.label}
                      </span>
                      <span className="w-[24px] h-[24px] text-[#cbd5e1] group-hover:text-white shrink-0 flex items-center justify-center transition-colors">
                        <FundingChevronRight24Svg />
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ==============================================================
              VIEW 1: SELECT ACCOUNT (matches live my.xm.com blue-bordered active card)
             ============================================================== */}
          {view === 'select-account' && (
            <div className="flex flex-col gap-[16px]">
              <h2 className="text-[20px] font-bold text-white leading-[28px] m-0">
                Select Account
              </h2>

              <div className="flex flex-col gap-[12px]">
                {realAccounts.map((acc) => {
                  const active = acc.id === depositAccount.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        setSelectedAccountId(acc.id);
                        setView(accountSelectReturnView);
                      }}
                      className={`w-full rounded-[12px] p-[16px] text-left flex items-start justify-between transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#182135] border-[1.5px] border-[#3d7eff]'
                          : 'bg-[#182135] hover:bg-[#1e2940] border border-transparent'
                      }`}
                    >
                      <div>
                        <div className="text-[14px] font-semibold text-white">{acc.fullLabel}</div>
                        <div className="text-[15px] font-bold text-white tabular-nums mt-[4px]">
                          {acc.balance.replace('$', '')} {acc.currency}
                        </div>
                        <div className="text-[12px] text-[#8e9bb0] mt-[3px] tabular-nums">
                          #{acc.id}
                        </div>
                      </div>

                      <div className="flex items-center gap-[6px] shrink-0">
                        <span className="px-[7px] py-[2px] rounded-[5px] bg-[#123828] text-[#47cd89] text-[11px] font-semibold">
                          Real
                        </span>
                        {acc.roleBadge && (
                          <span className="px-[7px] py-[2px] rounded-[5px] bg-[#542228] text-[#f97066] text-[11px] font-semibold">
                            {acc.roleBadge}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==============================================================
              VIEW 2: DEPOSIT METHODS (Exact live my.xm.com 2-col 160x167 grid & official CDN logos)
             ============================================================== */}
          {view === 'methods' && (
            <div className="flex flex-col">
              <h2 className="text-[20px] leading-[28px] font-bold text-white m-0 mb-[16px]">
                Deposit Methods
              </h2>

              {/* 328x88 Account Switcher Card */}
              <button
                type="button"
                onClick={() => openAccountPicker('methods')}
                className="w-full min-h-[88px] rounded-[12px] bg-[#182135] hover:bg-[#1e2940] px-[16px] py-[10px] flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-[8px]">
                    <span className="text-[14px] leading-[20px] font-medium text-white">
                      {depositAccount.fullLabel}
                    </span>
                    <span className="h-[16px] px-[6px] py-[2px] rounded-[4px] bg-[#065f46] text-[#6ce9a6] text-[11px] leading-[14px] font-semibold inline-flex items-center">
                      {depositAccount.accountType}
                    </span>
                  </div>
                  <div className="text-[18px] leading-[28px] font-semibold text-white tabular-nums mt-[1px]">
                    {depositAccount.balance.replace('$', '')} {depositAccount.currency}
                  </div>
                  <div className="text-[14px] leading-[20px] font-semibold text-[#64758b] tabular-nums">
                    #{depositAccount.id}
                  </div>
                </div>
                <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] text-white shrink-0" fill="none">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M5.29289 8.29289C5.68342 7.90237 6.31658 7.90237 6.70711 8.29289L12 13.5858L17.2929 8.29289C17.6834 7.90237 18.3166 7.90237 18.7071 8.29289C19.0976 8.68342 19.0976 9.31658 18.7071 9.70711L12.7071 15.7071C12.3166 16.0976 11.6834 16.0976 11.2929 15.7071L5.29289 9.70711C4.90237 9.31658 4.90237 8.68342 5.29289 8.29289Z"
                    fill="currentColor"
                  />
                </svg>
              </button>

              {/* Verbatim 1px horizontal divider below Account Switcher */}
              <div className="h-[1px] my-[16px] bg-[#253048]" />

              {/* Section 1: AVAILABLE METHODS */}
              <div>
                <div className="text-[12px] leading-[16px] font-medium uppercase text-[#94a3b8] mb-[12px]">
                  AVAILABLE METHODS
                </div>
                <div className="grid grid-cols-2 gap-[8px]">
                  {DEPOSIT_METHODS.map((method) => (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => openMethodForm(method)}
                      className="w-full h-[167px] rounded-[10px] bg-[#94a3b8]/[0.12] hover:bg-[#94a3b8]/[0.18] active:outline active:outline-1 active:outline-[#475569] px-[16px] py-[10px] flex flex-col items-center justify-center gap-[12px] text-center text-[14px] leading-[20px] font-normal text-white transition-colors cursor-pointer"
                    >
                      <PaymentProductLogo method={method} size="tile" />
                      <span>{method.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Section 2: DISABLED METHODS -> Under maintenance (Exact Credit/Debit Cards tile) */}
              <div className="mt-[20px] pt-[16px] border-t border-[#253048]">
                <div className="text-[12px] leading-[16px] font-medium uppercase text-[#94a3b8]">
                  DISABLED METHODS
                </div>
                <div className="text-[12px] leading-[16px] text-[#94a3b8] mt-[8px] mb-[12px]">
                  Under maintenance
                </div>
                <div className="grid grid-cols-2 gap-[8px]">
                  <button
                    type="button"
                    disabled
                    className="relative w-full h-[167px] rounded-[10px] bg-[#94a3b8]/[0.12] px-[16px] py-[10px] flex flex-col items-center justify-center gap-[12px] text-center text-[14px] leading-[20px] font-normal text-[#64758b] cursor-not-allowed select-none"
                  >
                    <MethodTileLockIcon />
                    <DisabledCardCircleBadge />
                    <span className="max-w-[100px]">Credit/Debit Cards</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==============================================================
              VIEW 3: DEPOSIT FORM (Exact Live XM fields + UPI Pre-Notice Skeleton + 2-Way INR/USD)
             ============================================================== */}
          {view === 'form' && (
            <form onSubmit={handleStartGatewayRedirect} className="flex flex-col">
              <h2 className="text-[20px] leading-[28px] font-bold text-white m-0 mb-[16px]">
                Deposit
              </h2>

              {/* 328x88 Account Switcher Card */}
              <button
                type="button"
                onClick={() => openAccountPicker('form')}
                className="w-full min-h-[88px] rounded-[12px] bg-[#182135] hover:bg-[#1e2940] px-[16px] py-[10px] flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-[8px]">
                    <span className="text-[14px] leading-[20px] font-medium text-white">
                      {depositAccount.fullLabel}
                    </span>
                    <span className="h-[16px] px-[6px] py-[2px] rounded-[4px] bg-[#065f46] text-[#6ce9a6] text-[11px] leading-[14px] font-semibold inline-flex items-center">
                      {depositAccount.accountType}
                    </span>
                  </div>
                  <div className="text-[18px] leading-[28px] font-semibold text-white tabular-nums mt-[1px]">
                    {depositAccount.balance.replace('$', '')} {depositAccount.currency}
                  </div>
                  <div className="text-[14px] leading-[20px] font-semibold text-[#64758b] tabular-nums">
                    #{depositAccount.id}
                  </div>
                </div>
                <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] text-white shrink-0" fill="none">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M5.29289 8.29289C5.68342 7.90237 6.31658 7.90237 6.70711 8.29289L12 13.5858L17.2929 8.29289C17.6834 7.90237 18.3166 7.90237 18.7071 8.29289C19.0976 8.68342 19.0976 9.31658 18.7071 9.70711L12.7071 15.7071C12.3166 16.0976 11.6834 16.0976 11.2929 15.7071L5.29289 9.70711C4.90237 9.31658 4.90237 8.68342 5.29289 8.29289Z"
                    fill="currentColor"
                  />
                </svg>
              </button>

              {/* Verbatim 1px horizontal divider below Account Switcher */}
              <div className="h-[1px] my-[16px] bg-[#253048]" />

              {/* Skeletonized Drawer State while UPI Pre-Deposit Notice ("funding_guard") is open */}
              {upiPreNoticeOpen ? (
                <div aria-hidden="true" className="flex flex-col gap-[12px]">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <div
                      key={idx}
                      className="w-full h-[48px] rounded-[10px] bg-[#182135] animate-pulse"
                    />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col gap-[10px]">
                  {/* Selected Payment Method Row (328x48 fun-payment-product-back-button) */}
                  <button
                    type="button"
                    onClick={() => setView('methods')}
                    className="w-full h-[48px] rounded-[10px] border border-[#334155] hover:border-[#475569] bg-transparent pl-[16px] pr-[8px] flex items-center justify-between gap-[12px] text-left cursor-pointer transition-colors"
                  >
                    <PaymentProductLogo method={selectedMethod} size="compact" />
                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                      <span className="text-[12px] leading-[16px] font-normal text-[#94a3b8] -mb-[2px]">
                        Payment Method
                      </span>
                      <span className="text-[15px] leading-[20px] font-medium text-white truncate">
                        {selectedMethod.label}
                      </span>
                    </div>
                    <span className="w-[24px] h-[24px] text-white shrink-0 flex items-center justify-center">
                      <FundingChevronRight24Svg />
                    </span>
                  </button>

                  {/* CRYPTOCURRENCIES: Exact Searchable 7-Option Combobox (328x48 + 328x320 overlay with 48px search box) */}
                  {selectedMethod.kind === 'crypto' && (
                    <div className="relative" ref={cryptoBoxRef}>
                      <button
                        type="button"
                        role="combobox"
                        aria-expanded={cryptoOpen}
                        data-testid="deposit-form_bitcoinWallet"
                        aria-label="Select Cryptocurrency Wallet"
                        onClick={() => setCryptoOpen((o) => !o)}
                        className={`w-full h-[48px] rounded-[10px] border bg-[#0f172a] px-[16px] flex items-center justify-between gap-[10px] text-left transition-colors cursor-pointer ${
                          cryptoOpen
                            ? 'border-[#3b82f6] ring-2 ring-[#3b82f6]/35'
                            : 'border-[#334155] hover:border-[#475569]'
                        }`}
                      >
                        {selectedCrypto ? (
                          <div className="flex items-center gap-[12px] min-w-0">
                            {selectedCrypto.icon}
                            <div className="min-w-0 flex flex-col justify-center">
                              <span className="text-[12px] leading-[18px] text-[#94a3b8] -mb-[2px]">
                                Cryptocurrency
                              </span>
                              <span className="text-[15px] leading-[20px] font-medium text-white truncate">
                                {selectedCrypto.name}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-[14px] leading-[20px] text-[#94a3b8]">
                            Select Cryptocurrency Wallet
                          </span>
                        )}
                        <svg
                          viewBox="0 0 24 24"
                          className={`w-[20px] h-[20px] text-white shrink-0 transition-transform ${
                            cryptoOpen ? 'rotate-180' : ''
                          }`}
                          fill="none"
                        >
                          <path
                            fillRule="evenodd"
                            clipRule="evenodd"
                            d="M5.29289 8.29289C5.68342 7.90237 6.31658 7.90237 6.70711 8.29289L12 13.5858L17.2929 8.29289C17.6834 7.90237 18.3166 7.90237 18.7071 8.29289C19.0976 8.68342 19.0976 9.31658 18.7071 9.70711L12.7071 15.7071C12.3166 16.0976 11.6834 16.0976 11.2929 15.7071L5.29289 9.70711C4.90237 9.31658 4.90237 8.68342 5.29289 8.29289Z"
                            fill="currentColor"
                          />
                        </svg>
                      </button>

                      {cryptoOpen && (
                        <div
                          role="listbox"
                          aria-label="Cryptocurrency options"
                          className="absolute left-0 right-0 top-[50px] max-h-[320px] rounded-[12px] bg-[#1e2738]/95 backdrop-blur-lg border border-[#334155] shadow-2xl flex flex-col overflow-hidden z-40"
                        >
                          {/* Full-width 48px Search Bar with Verbatim 16x16 Search SVG */}
                          <div className="h-[48px] rounded-[10px] bg-[#0f172a] border border-[#334155] focus-within:border-[#3b82f6] focus-within:ring-2 focus-within:ring-[#3b82f6]/35 px-[14px] flex items-center gap-[10px] shrink-0">
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 16 16"
                              fill="none"
                              className="w-[16px] h-[16px] shrink-0 block"
                            >
                              <path
                                fillRule="evenodd"
                                clipRule="evenodd"
                                d="M7.66671 2.66668C4.90528 2.66668 2.66671 4.90525 2.66671 7.66668C2.66671 10.4281 4.90528 12.6667 7.66671 12.6667C9.00877 12.6667 10.2273 12.1379 11.1255 11.2774C11.1462 11.2486 11.1695 11.2211 11.1954 11.1953C11.2212 11.1694 11.2487 11.1461 11.2775 11.1254C12.138 10.2273 12.6667 9.00871 12.6667 7.66668C12.6667 4.90525 10.4281 2.66668 7.66671 2.66668ZM12.5917 11.6489C13.4725 10.561 14 9.17543 14 7.66668C14 4.16887 11.1645 1.33334 7.66671 1.33334C4.1689 1.33334 1.33337 4.16887 1.33337 7.66668C1.33337 11.1645 4.1689 14 7.66671 14C9.17549 14 10.561 13.4724 11.6489 12.5917L13.5286 14.4714C13.789 14.7318 14.2111 14.7318 14.4714 14.4714C14.7318 14.2111 14.7318 13.789 14.4715 13.5286L12.5917 11.6489Z"
                                fill="#64758B"
                              />
                            </svg>
                            <input
                              type="text"
                              autoFocus
                              value={cryptoQuery}
                              onChange={(e) => setCryptoQuery(e.target.value)}
                              placeholder="Search"
                              className="w-full bg-transparent border-0 outline-none text-[14px] text-white placeholder-[#64758b]"
                            />
                          </div>

                          <div className="flex-1 overflow-y-auto xm-scroll-container">
                            {filteredCryptos.length === 0 ? (
                              <div className="py-[18px] text-center text-[13px] text-[#94a3b8]">
                                No cryptocurrencies found
                              </div>
                            ) : (
                              filteredCryptos.map((coin, idx) => {
                                const active = selectedCrypto?.id === coin.id;
                                return (
                                  <button
                                    key={coin.id}
                                    type="button"
                                    role="option"
                                    aria-selected={active}
                                    onClick={() => {
                                      setSelectedCrypto(coin);
                                      setCryptoOpen(false);
                                      setCryptoQuery('');
                                    }}
                                    className={`w-full h-[50px] px-[16px] flex items-center gap-[12px] text-left transition-colors cursor-pointer ${
                                      idx < filteredCryptos.length - 1
                                        ? 'border-b border-[#2b364d]'
                                        : ''
                                    } ${
                                      active
                                        ? 'bg-white/[0.09] text-white font-medium'
                                        : 'text-white font-medium hover:bg-white/[0.06]'
                                    }`}
                                  >
                                    {coin.icon}
                                    <span className="text-[14px] leading-[20px] truncate">
                                      {coin.name}
                                    </span>
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ONLINE / LOCAL BANK TRANSFER: Exact Searchable Select Bank Combobox */}
                  {selectedMethod.kind === 'bank-inr' && (
                    <div className="relative" ref={bankBoxRef}>
                      <button
                        type="button"
                        role="combobox"
                        aria-expanded={bankOpen}
                        aria-label="Select Bank"
                        onClick={() => setBankOpen((o) => !o)}
                        className={`w-full h-[48px] rounded-[10px] border bg-[#0f172a] px-[14px] flex items-center justify-between gap-[10px] text-left transition-colors cursor-pointer ${
                          bankOpen
                            ? 'border-[#3b82f6] ring-1 ring-[#3b82f6]/35'
                            : 'border-[#334155] hover:border-[#475569]'
                        }`}
                      >
                        {selectedBank ? (
                          <div className="min-w-0 leading-tight">
                            <div className="text-[11px] text-[#94a3b8]">Bank Name</div>
                            <div className="text-[14px] font-medium text-white truncate">
                              {selectedBank}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[14px] text-[#94a3b8]">Select Bank</span>
                        )}
                        <svg
                          viewBox="0 0 16 16"
                          className={`w-[16px] h-[16px] text-[#cbd5e1] shrink-0 transition-transform ${
                            bankOpen ? 'rotate-180' : ''
                          }`}
                          fill="none"
                        >
                          <path
                            d="M4.2 6.2L8 10L11.8 6.2"
                            stroke="currentColor"
                            strokeWidth="1.75"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>

                      {bankOpen && (
                        <div
                          role="listbox"
                          className="absolute left-0 right-0 top-[52px] rounded-[12px] bg-[#1a2234] border border-[#3b82f6]/60 shadow-2xl overflow-hidden z-40"
                        >
                          <div className="p-[10px] border-b border-white/[0.08]">
                            <div className="h-[36px] rounded-[8px] bg-[#0f172a] border border-[#334155] focus-within:border-[#3b82f6] px-[10px] flex items-center gap-[8px]">
                              <svg viewBox="0 0 18 18" className="w-[15px] h-[15px] text-[#8e9bb0] shrink-0" fill="none">
                                <circle cx="8" cy="8" r="5.2" stroke="currentColor" strokeWidth="1.6" />
                                <path d="M12 12L15.2 15.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                              </svg>
                              <input
                                type="text"
                                autoFocus
                                value={bankQuery}
                                onChange={(e) => setBankQuery(e.target.value)}
                                placeholder="Search"
                                className="w-full bg-transparent border-0 outline-none text-[13px] text-white placeholder-[#64758b]"
                              />
                            </div>
                          </div>
                          <div className="max-h-[240px] overflow-y-auto xm-scroll-container divide-y divide-white/[0.06]">
                            {filteredBanks.map((bank) => (
                              <button
                                key={bank}
                                type="button"
                                role="option"
                                aria-selected={selectedBank === bank}
                                onClick={() => {
                                  setSelectedBank(bank);
                                  setBankOpen(false);
                                  setBankQuery('');
                                }}
                                className={`w-full h-[46px] px-[14px] text-left text-[13.5px] flex items-center justify-between cursor-pointer transition-colors ${
                                  selectedBank === bank
                                    ? 'bg-[#25324f] text-white font-semibold'
                                    : 'text-[#e2e8f0] hover:bg-white/[0.05]'
                                }`}
                              >
                                <span>{bank}</span>
                                {selectedBank === bank && <span className="text-[#22c55e]">✓</span>}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* VOLET / E-WALLET: Wallet ID / Account Email Input */}
                  {(selectedMethod.kind === 'volet' || selectedMethod.kind === 'ewallet') && (
                    <div className="h-[48px] rounded-[10px] border border-[#334155] focus-within:border-[#3b82f6] bg-[#0f172a] px-[14px] flex flex-col justify-center transition-colors">
                      {walletIdInput && (
                        <div className="text-[11px] text-[#94a3b8] leading-[14px]">
                          {selectedMethod.kind === 'volet'
                            ? 'Wallet ID'
                            : `${selectedMethod.label} Email`}
                        </div>
                      )}
                      <input
                        type="text"
                        value={walletIdInput}
                        onChange={(e) => setWalletIdInput(e.target.value)}
                        placeholder={
                          selectedMethod.kind === 'volet'
                            ? 'Wallet ID'
                            : `${selectedMethod.label} Account Email`
                        }
                        className="w-full bg-transparent border-0 outline-none text-[14px] text-white placeholder-[#94a3b8]"
                      />
                    </div>
                  )}

                  {/* PRIMARY DEPOSIT AMOUNT INPUT (48px Floating Label + Verbatim Red Validation) */}
                  <div>
                    <FloatingCurrencyInput
                      label={`Deposit Amount (${selectedMethod.currency})`}
                      value={amountInput}
                      onChange={handlePrimaryAmountChange}
                      onBlur={handleAmountBlur}
                      hasError={Boolean(amountErrorNode)}
                    />

                    {amountErrorNode && (
                      <div className="mt-[6px] text-[12px] leading-[16px] font-medium text-[#ef4444]">
                        {amountErrorNode}
                      </div>
                    )}

                    <div className="mt-[6px] text-right text-[12px] leading-[16px] font-medium text-[#22c55e]">
                      No fee
                    </div>

                    {/* TWO-WAY EDITABLE USD REFERENCE CONVERSION FIELD (1 USD = 97.05 INR) */}
                    {selectedMethod.currency === 'INR' && (
                      <div className="mt-[6px]">
                        <FloatingCurrencyInput
                          label="Deposit Amount (USD)"
                          value={usdRefInput}
                          onChange={handleUsdRefChange}
                        />
                        <div className="mt-[6px] text-[12px] leading-[16px] font-medium text-[#3b82f6]">
                          The figure above should only be regarded as reference.
                        </div>
                      </div>
                    )}

                    {/* Non-Interactive Outlined Min / Max Limit Badges (30px height, matches live XM badge-style) */}
                    <div className="mt-[12px] flex items-center gap-[8px] flex-wrap">
                      <span className="h-[30px] px-[12px] rounded-full border border-[#334155] bg-transparent text-[13px] leading-[18px] font-medium text-white inline-flex items-center tabular-nums">
                        Min {selectedMethod.minAmount} {selectedMethod.currency}
                      </span>
                      <span className="h-[30px] px-[12px] rounded-full border border-[#334155] bg-transparent text-[13px] leading-[18px] font-medium text-white inline-flex items-center tabular-nums">
                        Max {selectedMethod.maxAmount} {selectedMethod.currency}
                      </span>
                    </div>

                    {/* Info Links opening Exact Live XM Center Modals */}
                    <div className="mt-[14px] space-y-[8px] text-[12px] text-[#3b82f6] font-medium">
                      {selectedMethod.hasLimitsModal && (
                        <button
                          type="button"
                          onClick={() => setInfoModal('limits')}
                          className="inline-flex items-center gap-[5px] hover:underline cursor-pointer"
                        >
                          <span>How limits are defined</span>
                          <span className="w-[14px] h-[14px] rounded-full border border-[#3b82f6]/80 inline-flex items-center justify-center text-[9.5px] leading-none">
                            i
                          </span>
                        </button>
                      )}
                      <div>
                        <button
                          type="button"
                          onClick={() => setInfoModal('important')}
                          className="inline-flex items-center gap-[5px] hover:underline cursor-pointer"
                        >
                          <span>Important Info</span>
                          <span className="w-[14px] h-[14px] rounded-full border border-[#3b82f6]/80 inline-flex items-center justify-center text-[9.5px] leading-none">
                            i
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* COMPLIANCE CHECKBOXES (Verbatim from live my.xm.com per payment type) */}
                  {isCryptoGateway && (
                    <div className="mt-[10px] flex flex-col gap-[14px]">
                      <GreenCheckCheckbox checked={ack1} onChange={setAck1}>
                        XM only accepts and processes cryptocurrency deposits/withdrawals based on
                        the instructions received by you. The total deposit amount made via
                        cryptocurrencies needs to be withdrawn/refunded via the same method as per
                        the company&rsquo;s withdrawal procedure.
                      </GreenCheckCheckbox>

                      <GreenCheckCheckbox checked={ack2} onChange={setAck2}>
                        Your trading account credentials should be kept strictly confidential. You
                        acknowledge and agree that any instruction or communication transmitted via
                        our online trading facility or through your trading account is made on your
                        own risk and you hereby expressly authorize us to rely and act upon any
                        instruction we believe, in good faith, to have been duly given or authorized
                        by you.
                      </GreenCheckCheckbox>
                    </div>
                  )}

                  {(selectedMethod.kind === 'bank-inr' ||
                    selectedMethod.kind === 'upi' ||
                    selectedMethod.kind === 'wire') && (
                    <div className="mt-[10px]">
                      <GreenCheckCheckbox checked={ack1} onChange={setAck1}>
                        I declare that the deposit to be made in my XM trading account will be
                        funded{' '}
                        <strong className="font-semibold text-[#cbd5e1]">
                          from a bank account registered on my name, as depicted on my passport/ID
                          card, which duly matches the name used to register my XM trading
                          account(s)
                        </strong>
                        . I understand that XM does not accept deposits from bank accounts not
                        registered/belonging to me.
                      </GreenCheckCheckbox>
                    </div>
                  )}

                  {/* Primary Deposit CTA (Exact 328x48, 16px semibold, #1570ef active / #1a2234 disabled + iOS spinner while confirmation popup is open) */}
                  <button
                    type="submit"
                    disabled={!canSubmit || cryptoConfirmOpen}
                    className={`mt-[14px] w-full h-[48px] rounded-[10px] text-[16px] font-semibold inline-flex items-center justify-center transition-colors ${
                      canSubmit && !cryptoConfirmOpen
                        ? 'bg-[#1570ef] hover:bg-[#1d7dfa] text-white cursor-pointer'
                        : 'bg-[#1a2234] border border-[#253048] text-[#64758b] cursor-not-allowed'
                    }`}
                  >
                    {cryptoConfirmOpen ? (
                      <svg
                        viewBox="0 0 24 24"
                        className="w-[20px] h-[20px] text-[#64758b] animate-spin"
                        fill="none"
                      >
                        <path
                          d="M12 3V6M12 18V21M3 12H6M18 12H21M5.64 5.64L7.76 7.76M16.24 16.24L18.36 18.36M18.36 5.64L16.24 7.76M7.76 16.24L5.64 18.36"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      </svg>
                    ) : (
                      'Deposit'
                    )}
                  </button>
                </div>
              )}
            </form>
          )}

          {/* ==============================================================
              VIEW 4: WITHDRAWAL METHODS & WITHDRAW FORM (Exact 1:1 live my.xm.com parity)
             ============================================================== */}
          {view === 'withdraw' && (
            <div className="flex flex-col">
              <h2 className="text-[20px] leading-[28px] font-bold text-white m-0 mb-[16px]">
                Withdrawal Methods
              </h2>

              {/* 328x88 Account Switcher Card */}
              <button
                type="button"
                onClick={() => openAccountPicker('withdraw')}
                className="w-full min-h-[88px] rounded-[12px] bg-[#182135] hover:bg-[#1e2940] px-[16px] py-[10px] flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-[8px]">
                    <span className="text-[14px] leading-[20px] font-medium text-white">
                      {depositAccount.fullLabel}
                    </span>
                    <span className="h-[16px] px-[6px] py-[2px] rounded-[4px] bg-[#065f46] text-[#6ce9a6] text-[11px] leading-[14px] font-semibold inline-flex items-center">
                      {depositAccount.accountType}
                    </span>
                  </div>
                  <div className="text-[18px] leading-[28px] font-semibold text-white tabular-nums mt-[1px]">
                    {depositAccount.balance.replace('$', '')} {depositAccount.currency}
                  </div>
                  <div className="text-[14px] leading-[20px] font-semibold text-[#64758b] tabular-nums">
                    #{depositAccount.id}
                  </div>
                </div>
                <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] text-white shrink-0" fill="none">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M5.29289 8.29289C5.68342 7.90237 6.31658 7.90237 6.70711 8.29289L12 13.5858L17.2929 8.29289C17.6834 7.90237 18.3166 7.90237 18.7071 8.29289C19.0976 8.68342 19.0976 9.31658 18.7071 9.70711L12.7071 15.7071C12.3166 16.0976 11.6834 16.0976 11.2929 15.7071L5.29289 9.70711C4.90237 9.31658 4.90237 8.68342 5.29289 8.29289Z"
                    fill="currentColor"
                  />
                </svg>
              </button>

              <div className="h-[1px] my-[16px] bg-[#253048]" />

              {withdrawNoticeOpen ? (
                <div aria-hidden="true" className="flex flex-col">
                  <div className="w-[116px] h-[18px] rounded-[6px] bg-[#1e293b] mb-[12px] animate-pulse" />
                  <div className="grid grid-cols-2 gap-[8px]">
                    {[0, 1, 2, 3, 4, 5].map((idx) => (
                      <div
                        key={idx}
                        className="w-full h-[167px] rounded-[10px] bg-gradient-to-r from-[#182135] via-[#243049] to-[#182135] animate-pulse"
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {/* AVAILABLE METHODS */}
                  <div>
                    <div className="text-[12px] leading-[16px] font-medium uppercase text-[#94a3b8] mb-[12px]">
                      AVAILABLE METHODS
                    </div>
                    <div className="grid grid-cols-2 gap-[8px]">
                      <button
                        type="button"
                        onClick={() => {
                          if (withdrawableUsd <= 0) {
                            setView('hub');
                            setZeroBalanceErrorOpen(true);
                          } else {
                            setWithdrawMethodId('online-bank');
                            setView('withdraw-form');
                          }
                        }}
                        className="w-full h-[167px] rounded-[10px] bg-[#94a3b8]/[0.12] hover:bg-[#94a3b8]/[0.18] px-[16px] py-[10px] flex flex-col items-center justify-center gap-[12px] text-center text-[14px] leading-[20px] font-normal text-white transition-colors cursor-pointer"
                      >
                        <PaymentProductLogo
                          method={DEPOSIT_METHODS.find((m) => m.id === 'online-bank') ?? DEPOSIT_METHODS[6]}
                          size="tile"
                        />
                        <span>Online Bank Transfer</span>
                      </button>
                    </div>
                  </div>

                  {/* DISABLED METHODS */}
                  <div className="mt-[20px] pt-[16px] border-t border-[#253048]">
                    <div className="text-[12px] leading-[16px] font-medium uppercase text-[#94a3b8]">
                      DISABLED METHODS
                    </div>
                    <div className="text-[12px] leading-[16px] text-[#94a3b8] mt-[8px] mb-[12px]">
                      A deposit is required before you can use this method to withdraw your funds.
                    </div>
                    <div className="grid grid-cols-2 gap-[8px]">
                      {[
                        {
                          id: 'binance-pay',
                          label: 'Binance Pay',
                          logo: (
                            <PaymentProductLogo
                              method={DEPOSIT_METHODS.find((m) => m.id === 'binance-pay') ?? DEPOSIT_METHODS[1]}
                              size="tile"
                            />
                          ),
                        },
                        {
                          id: 'crypto',
                          label: 'Cryptocurrency',
                          logo: (
                            <PaymentProductLogo
                              method={DEPOSIT_METHODS.find((m) => m.id === 'crypto') ?? DEPOSIT_METHODS[0]}
                              size="tile"
                            />
                          ),
                        },
                        {
                          id: 'usdt',
                          label: 'USDT',
                          logo: (
                            <PaymentProductLogo
                              method={DEPOSIT_METHODS.find((m) => m.id === 'usdt') ?? DEPOSIT_METHODS[2]}
                              size="tile"
                            />
                          ),
                        },
                        {
                          id: 'volet',
                          label: 'Volet.com',
                          logo: (
                            <PaymentProductLogo
                              method={DEPOSIT_METHODS.find((m) => m.id === 'volet') ?? DEPOSIT_METHODS[7]}
                              size="tile"
                            />
                          ),
                        },
                        {
                          id: 'cards',
                          label: 'Credit/Debit Cards',
                          logo: <DisabledCardCircleBadge />,
                        },
                      ].map((disabledTile) => (
                        <button
                          key={disabledTile.id}
                          type="button"
                          disabled
                          className="relative w-full h-[167px] rounded-[10px] bg-[#94a3b8]/[0.12] px-[16px] py-[10px] flex flex-col items-center justify-center gap-[12px] text-center text-[14px] leading-[20px] font-normal text-[#64758b] cursor-not-allowed select-none"
                        >
                          <MethodTileLockIcon />
                          {disabledTile.logo}
                          <span className="max-w-[112px]">{disabledTile.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {view === 'withdraw-form' && (
            <div className="flex flex-col gap-[16px]">
              <h2 className="text-[20px] leading-[28px] font-bold text-white m-0">
                Withdraw
              </h2>

              {/* Active Account Card */}
              <button
                type="button"
                onClick={() => openAccountPicker('withdraw-form')}
                className="w-full min-h-[88px] rounded-[12px] bg-[#182135] hover:bg-[#1e2940] px-[16px] py-[10px] flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-[8px]">
                    <span className="text-[14px] leading-[20px] font-medium text-white">
                      {depositAccount.fullLabel}
                    </span>
                    <span className="h-[16px] px-[6px] py-[2px] rounded-[4px] bg-[#065f46] text-[#6ce9a6] text-[11px] leading-[14px] font-semibold inline-flex items-center">
                      {depositAccount.accountType}
                    </span>
                  </div>
                  <div className="text-[18px] leading-[28px] font-semibold text-white tabular-nums mt-[1px]">
                    {depositAccount.balance.replace('$', '')} {depositAccount.currency}
                  </div>
                  <div className="text-[14px] leading-[20px] font-semibold text-[#64758b] tabular-nums">
                    #{depositAccount.id}
                  </div>
                </div>
                <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] text-white shrink-0" fill="none">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M5.29289 8.29289C5.68342 7.90237 6.31658 7.90237 6.70711 8.29289L12 13.5858L17.2929 8.29289C17.6834 7.90237 18.3166 7.90237 18.7071 8.29289C19.0976 8.68342 19.0976 9.31658 18.7071 9.70711L12.7071 15.7071C12.3166 16.0976 11.6834 16.0976 11.2929 15.7071L5.29289 9.70711C4.90237 9.31658 4.90237 8.68342 5.29289 8.29289Z"
                    fill="currentColor"
                  />
                </svg>
              </button>

              <form onSubmit={handleWithdrawSubmit} className="flex flex-col gap-[14px]">
                <button
                  type="button"
                  onClick={() => setView('withdraw')}
                  className="w-full h-[48px] rounded-[10px] border border-[#334155] hover:border-[#475569] bg-transparent pl-[16px] pr-[8px] flex items-center justify-between gap-[12px] text-left cursor-pointer transition-colors"
                >
                  <PaymentProductLogo
                    method={DEPOSIT_METHODS.find((m) => m.id === 'online-bank') ?? DEPOSIT_METHODS[6]}
                    size="compact"
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <span className="text-[12px] leading-[16px] font-normal text-[#94a3b8] -mb-[2px]">
                      Withdrawal Method
                    </span>
                    <span className="text-[15px] leading-[20px] font-medium text-white truncate">
                      {(WITHDRAW_METHODS.find((m) => m.id === withdrawMethodId) ?? WITHDRAW_METHODS[2]).label}
                    </span>
                  </div>
                  <span className="w-[24px] h-[24px] text-white shrink-0 flex items-center justify-center">
                    <FundingChevronRight24Svg />
                  </span>
                </button>

                <div className="h-[50px] rounded-[10px] border border-[#334155] focus-within:border-[#3b82f6] bg-[#0f172a] px-[14px] flex flex-col justify-center">
                  <input
                    type="text"
                    value={withdrawDest}
                    onChange={(e) => setWithdrawDest(e.target.value)}
                    placeholder={
                      (WITHDRAW_METHODS.find((m) => m.id === withdrawMethodId) ?? WITHDRAW_METHODS[2])
                        .destPlaceholder
                    }
                    className="w-full bg-transparent border-0 outline-none text-[13.5px] text-white placeholder-[#94a3b8]"
                  />
                </div>

                <div>
                  <div className="h-[50px] rounded-[10px] border border-[#334155] focus-within:border-[#3b82f6] bg-[#0f172a] px-[14px] flex items-center justify-between gap-[8px]">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={withdrawAmount}
                      onChange={(e) =>
                        setWithdrawAmount(e.target.value.replace(/[^0-9.]/g, ''))
                      }
                      placeholder={`Withdrawal Amount (${depositAccount.currency})`}
                      className="w-full bg-transparent border-0 outline-none text-[14px] text-white placeholder-[#94a3b8] tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => setWithdrawAmount(withdrawableUsd.toFixed(2))}
                      className="px-[10px] py-[4px] rounded-[6px] bg-[#253048] hover:bg-[#324160] text-[11.5px] font-semibold text-white cursor-pointer shrink-0"
                    >
                      Max
                    </button>
                  </div>
                  <div className="mt-[6px] flex items-center justify-between text-[11.5px] text-[#94a3b8]">
                    <span>Min 5.00 USD · Max {withdrawableUsd.toFixed(2)} USD</span>
                    <span className="text-[#22c55e] font-medium">No fee</span>
                  </div>
                  {depositBalanceUsd - withdrawableUsd > 0.01 && (
                    <div className="mt-[4px] text-[11px] text-[#f59e0b]">
                      Locked in open Margin: {depositAccount.margin} (Free Margin:{' '}
                      {depositAccount.freeMargin})
                    </div>
                  )}
                </div>

                <GreenCheckCheckbox checked={withdrawAck} onChange={setWithdrawAck}>
                  I confirm that the withdrawal destination belongs to me and follows XM&rsquo;s
                  return-to-source withdrawal priority policy.
                </GreenCheckCheckbox>

                <button
                  type="submit"
                  disabled={
                    !withdrawDest.trim() ||
                    !withdrawAck ||
                    !(
                      parseFloat(withdrawAmount) >= 5 &&
                      parseFloat(withdrawAmount) <= withdrawableUsd + 0.005
                    )
                  }
                  className={`mt-[4px] w-full h-[48px] rounded-[10px] text-[15px] font-semibold transition-colors ${
                    withdrawDest.trim() &&
                    withdrawAck &&
                    parseFloat(withdrawAmount) >= 5 &&
                    parseFloat(withdrawAmount) <= withdrawableUsd + 0.005
                      ? 'bg-[#1570ef] hover:bg-[#1d7dfa] text-white cursor-pointer'
                      : 'bg-[#1a2234] border border-[#253048] text-[#64758b] cursor-not-allowed'
                  }`}
                >
                  Withdraw
                </button>
              </form>
            </div>
          )}

          {/* ==============================================================
              VIEW 5: INTERNAL TRANSFER (Exact live XM Notice Skeleton + Zero-Balance Trigger)
             ============================================================== */}
          {view === 'transfer' && (
            <div className="flex flex-col">
              <h2 className="text-[20px] leading-[28px] font-bold text-white m-0 mb-[16px]">
                Internal Transfer
              </h2>

              <button
                type="button"
                onClick={() => openAccountPicker('transfer')}
                className="w-full min-h-[88px] rounded-[12px] bg-[#182135] hover:bg-[#1e2940] px-[16px] py-[10px] flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-[8px]">
                    <span className="text-[14px] leading-[20px] font-medium text-white">
                      {depositAccount.fullLabel}
                    </span>
                    <span className="h-[16px] px-[6px] py-[2px] rounded-[4px] bg-[#065f46] text-[#6ce9a6] text-[11px] leading-[14px] font-semibold inline-flex items-center">
                      {depositAccount.accountType}
                    </span>
                  </div>
                  <div className="text-[18px] leading-[28px] font-semibold text-white tabular-nums mt-[1px]">
                    {depositAccount.balance.replace('$', '')} {depositAccount.currency}
                  </div>
                  <div className="text-[14px] leading-[20px] font-semibold text-[#64758b] tabular-nums">
                    #{depositAccount.id}
                  </div>
                </div>
                <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] text-white shrink-0" fill="none">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M5.29289 8.29289C5.68342 7.90237 6.31658 7.90237 6.70711 8.29289L12 13.5858L17.2929 8.29289C17.6834 7.90237 18.3166 7.90237 18.7071 8.29289C19.0976 8.68342 19.0976 9.31658 18.7071 9.70711L12.7071 15.7071C12.3166 16.0976 11.6834 16.0976 11.2929 15.7071L5.29289 9.70711C4.90237 9.31658 4.90237 8.68342 5.29289 8.29289Z"
                    fill="currentColor"
                  />
                </svg>
              </button>

              <div className="h-[1px] my-[16px] bg-[#253048]" />

              {transferNoticeOpen ? (
                <div aria-hidden="true" className="flex flex-col gap-[12px]">
                  {[0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      className="w-full h-[48px] rounded-[10px] bg-gradient-to-r from-[#182135] via-[#243049] to-[#182135] animate-pulse"
                    />
                  ))}
                </div>
              ) : otherRealAccounts.length === 0 ? (
                <div className="rounded-[12px] bg-[#182135] p-[20px] flex flex-col items-center text-center gap-[12px]">
                  <div className="w-[44px] h-[44px] rounded-full bg-[#253048] text-[#94a3b8] flex items-center justify-center">
                    <FundingTransfer24Svg />
                  </div>
                  <div className="text-[15px] font-semibold text-white leading-[22px]">
                    Additional Real account required
                  </div>
                  <p className="m-0 text-[13px] leading-[19px] text-[#94a3b8]">
                    Internal transfers move funds instantly between your Real XM trading accounts
                    with 0% fee. Open an additional Real account to transfer funds.
                  </p>
                  <button
                    type="button"
                    onClick={() => setRightDrawer('create-account')}
                    className="mt-[4px] w-full h-[46px] rounded-[10px] bg-[#0b7eff] hover:bg-[#1d88ff] text-white text-[14px] font-semibold transition-colors cursor-pointer"
                  >
                    Open Additional Account
                  </button>
                </div>
              ) : (
                <form onSubmit={handleTransferSubmit} className="flex flex-col gap-[14px]">
                  {effectiveTransferToAcc && (
                    <div className="flex justify-center -my-[4px]">
                      <button
                        type="button"
                        aria-label="Swap From and To accounts"
                        onClick={() => {
                          const prevFrom = depositAccount.id;
                          setSelectedAccountId(effectiveTransferToAcc.id);
                          setTransferToId(prevFrom);
                        }}
                        className="w-[36px] h-[36px] rounded-full bg-[#182135] hover:bg-[#253048] border border-[#253048] text-white flex items-center justify-center transition-colors cursor-pointer"
                      >
                        ⇅
                      </button>
                    </div>
                  )}

                  <div>
                    <div className="text-[12px] font-medium text-[#94a3b8] mb-[6px]">To Account</div>
                    <div className="flex flex-col gap-[8px]">
                      {otherRealAccounts.map((acc) => {
                        const active = effectiveTransferToAcc?.id === acc.id;
                        return (
                          <button
                            key={acc.id}
                            type="button"
                            onClick={() => setTransferToId(acc.id)}
                            className={`w-full rounded-[12px] p-[14px] text-left flex items-center justify-between transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#182135] border-[1.5px] border-[#3d7eff]'
                                : 'bg-[#182135] border border-transparent hover:bg-[#1e2940]'
                            }`}
                          >
                            <div>
                              <div className="text-[13.5px] font-medium text-white">
                                {acc.fullLabel}
                              </div>
                              <div className="text-[15px] font-semibold text-white tabular-nums mt-[2px]">
                                {acc.balance.replace('$', '')} {acc.currency}
                              </div>
                              <div className="text-[12.5px] text-[#64758b] tabular-nums">
                                #{acc.id}
                              </div>
                            </div>
                            <span className="h-[16px] px-[6px] py-[2px] rounded-[4px] bg-[#065f46] text-[#6ce9a6] text-[11px] leading-[14px] font-semibold inline-flex items-center">
                              Real
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="h-[50px] rounded-[10px] border border-[#334155] focus-within:border-[#3b82f6] bg-[#0f172a] px-[14px] flex items-center justify-between gap-[8px]">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={transferAmount}
                        onChange={(e) =>
                          setTransferAmount(e.target.value.replace(/[^0-9.]/g, ''))
                        }
                        placeholder="Transfer Amount (USD)"
                        className="w-full bg-transparent border-0 outline-none text-[14px] text-white placeholder-[#94a3b8] tabular-nums"
                      />
                      <button
                        type="button"
                        disabled={withdrawableUsd <= 0}
                        onClick={() => setTransferAmount(withdrawableUsd.toFixed(2))}
                        className="px-[10px] py-[4px] rounded-[6px] bg-[#253048] hover:bg-[#324160] disabled:opacity-40 text-[11.5px] font-semibold text-white cursor-pointer shrink-0"
                      >
                        Max
                      </button>
                    </div>
                    <div className="mt-[6px] flex items-center justify-between text-[11.5px] text-[#94a3b8]">
                      <span>Available: {withdrawableUsd.toFixed(2)} USD</span>
                      <span className="text-[#22c55e] font-medium">Instant · 0% Fee</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={
                      !effectiveTransferToAcc ||
                      !(
                        parseFloat(transferAmount) > 0 &&
                        parseFloat(transferAmount) <= withdrawableUsd + 0.005
                      )
                    }
                    className={`mt-[4px] w-full h-[48px] rounded-[10px] text-[15px] font-semibold transition-colors ${
                      effectiveTransferToAcc &&
                      parseFloat(transferAmount) > 0 &&
                      parseFloat(transferAmount) <= withdrawableUsd + 0.005
                        ? 'bg-[#0b7eff] hover:bg-[#1d88ff] text-white cursor-pointer'
                        : 'bg-[#1a2234] border border-[#253048] text-[#64758b] cursor-not-allowed'
                    }`}
                  >
                    Submit Transfer
                  </button>
                </form>
              )}
            </div>
          )}

          {/* ==============================================================
              VIEW 6: TRANSACTIONS HISTORY (Exact 1:1 live my.xm.com parity — step_58_shot_1.png)
             ============================================================== */}
          {view === 'history' && (
            <div className="flex flex-col">
              <h2 className="text-[20px] leading-[28px] font-bold text-white m-0 mb-[16px]">
                Transactions History
              </h2>

              {/* 328x88 Account Switcher Card */}
              <button
                type="button"
                onClick={() => openAccountPicker('history')}
                className="w-full min-h-[88px] rounded-[12px] bg-[#182135] hover:bg-[#1e2940] px-[16px] py-[10px] flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-[8px]">
                    <span className="text-[14px] leading-[20px] font-medium text-white">
                      {depositAccount.fullLabel}
                    </span>
                    <span className="h-[16px] px-[6px] py-[2px] rounded-[4px] bg-[#065f46] text-[#6ce9a6] text-[11px] leading-[14px] font-semibold inline-flex items-center">
                      {depositAccount.accountType}
                    </span>
                  </div>
                  <div className="text-[18px] leading-[28px] font-semibold text-white tabular-nums mt-[1px]">
                    {depositAccount.balance.replace('$', '')} {depositAccount.currency}
                  </div>
                  <div className="text-[14px] leading-[20px] font-semibold text-[#64758b] tabular-nums">
                    #{depositAccount.id}
                  </div>
                </div>
                <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] text-white shrink-0" fill="none">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M5.29289 8.29289C5.68342 7.90237 6.31658 7.90237 6.70711 8.29289L12 13.5858L17.2929 8.29289C17.6834 7.90237 18.3166 7.90237 18.7071 8.29289C19.0976 8.68342 19.0976 9.31658 18.7071 9.70711L12.7071 15.7071C12.3166 16.0976 11.6834 16.0976 11.2929 15.7071L5.29289 9.70711C4.90237 9.31658 4.90237 8.68342 5.29289 8.29289Z"
                    fill="currentColor"
                  />
                </svg>
              </button>

              {/* 5 Category Filter Pills */}
              <div className="mt-[20px] flex items-center gap-[8px] overflow-x-auto no-scrollbar">
                {(
                  [
                    'Deposits',
                    'Deposit Attempts',
                    'Withdrawals',
                    'Pending Withdrawals',
                    'Other',
                  ] as const
                ).map((pill) => {
                  const active = historyCategory === pill;
                  return (
                    <button
                      key={pill}
                      type="button"
                      onClick={() => setHistoryCategory(pill)}
                      className={`h-[32px] px-[14px] rounded-full text-[12.5px] whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-[#0f172a] font-semibold'
                          : 'bg-[#1e293b] text-[#94a3b8] hover:text-white font-medium'
                      }`}
                    >
                      {pill}
                    </button>
                  );
                })}
              </div>

              {/* Time Range Tabs (Today | 1m | 3m | 6m | 1y ... Custom v) */}
              <div className="mt-[18px] flex items-center justify-between">
                <div className="flex items-center gap-[18px]">
                  {(['Today', '1m', '3m', '6m', '1y'] as const).map((rng) => {
                    const active = historyRange === rng;
                    return (
                      <button
                        key={rng}
                        type="button"
                        onClick={() => setHistoryRange(rng)}
                        className={`pb-[6px] text-[13.5px] border-b-2 transition-colors cursor-pointer ${
                          active
                            ? 'text-white font-semibold border-[#0b7eff]'
                            : 'text-[#94a3b8] hover:text-white font-normal border-transparent'
                        }`}
                      >
                        {rng}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setHistoryRange('Custom')}
                  className={`pb-[6px] inline-flex items-center gap-[4px] text-[13.5px] border-b-2 transition-colors cursor-pointer ${
                    historyRange === 'Custom'
                      ? 'text-white font-semibold border-[#0b7eff]'
                      : 'text-[#94a3b8] hover:text-white font-normal border-transparent'
                  }`}
                >
                  <span>Custom</span>
                  <svg viewBox="0 0 16 16" className="w-[14px] h-[14px]" fill="none">
                    <path
                      d="M4.2 6.2L8 10L11.8 6.2"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>

              {/* Active Date Chip */}
              <div className="mt-[14px]">
                <span className="inline-flex items-center h-[24px] px-[10px] rounded-full bg-[#1e293b] text-[11.5px] font-medium text-white tabular-nums">
                  {historyDateChipLabel}
                </span>
              </div>

              {/* Search Input */}
              <div className="mt-[14px] h-[40px] w-full rounded-[8px] bg-[#182135] border border-transparent focus-within:border-[#3b82f6] px-[12px] flex items-center gap-[8px] transition-colors">
                <svg viewBox="0 0 16 16" className="w-[15px] h-[15px] text-[#64758b] shrink-0" fill="none">
                  <circle cx="7.4" cy="7.4" r="5" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M11.2 11.2L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search"
                  className="w-full bg-transparent border-0 outline-none text-[14px] text-white placeholder-[#64758b]"
                />
              </div>

              {/* Results or Concentric 3-Ring Radar Empty State */}
              {accountTransactions.length === 0 ? (
                <div className="mt-[38px] flex flex-col items-center text-center">
                  <svg viewBox="0 0 136 136" className="w-[136px] h-[136px] block" fill="none">
                    <circle cx="68" cy="68" r="61" stroke="#182135" strokeWidth="1.5" />
                    <circle cx="68" cy="68" r="41" stroke="#475569" strokeWidth="2.2" />
                    <circle cx="68" cy="68" r="27" stroke="#334155" strokeWidth="1.5" />
                    <circle cx="68" cy="68" r="14" stroke="#182135" strokeWidth="1.2" />
                  </svg>
                  <p className="mt-[22px] mb-0 max-w-[250px] text-[13.5px] leading-[20px] text-[#94a3b8]">
                    We could not find any transactions for the selected date
                  </p>
                </div>
              ) : (
                <div className="mt-[18px] flex flex-col gap-[10px]">
                  {accountTransactions.map((tx) => {
                    const isIncomingTransfer =
                      tx.type === 'Transfer' && tx.method.includes(`→ #${depositAccount.id}`);
                    const isOutgoingTransfer =
                      tx.type === 'Transfer' && !isIncomingTransfer;
                    const isPositive = tx.type === 'Deposit' || isIncomingTransfer;
                    const isNegative = tx.type === 'Withdrawal' || isOutgoingTransfer;
                    const cleanAmount = tx.amount.replace(/^[+-]/, '');
                    const displayAmount =
                      tx.type === 'Transfer'
                        ? `${isIncomingTransfer ? '+' : '-'}${cleanAmount}`
                        : tx.amount;
                    return (
                      <div
                        key={tx.id}
                        className="rounded-[12px] bg-[#182135] px-[16px] py-[14px] flex items-center justify-between gap-[12px]"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-[8px]">
                            <span className="text-[13.5px] font-semibold text-white">
                              {tx.type}
                            </span>
                            <span className="px-[6px] py-[1px] rounded-[4px] bg-[#065f46] text-[#6ce9a6] text-[10.5px] font-semibold">
                              {tx.status}
                            </span>
                          </div>
                          <div className="text-[12px] text-[#cbd5e1] truncate mt-[2px]">
                            {tx.method}
                          </div>
                          <div className="text-[11.5px] text-[#64758b] tabular-nums mt-[2px]">
                            #{depositAccount.id} · {tx.date}
                          </div>
                        </div>
                        <div
                          className={`text-[14px] font-semibold tabular-nums shrink-0 ${
                            isPositive
                              ? 'text-[#47cd89]'
                              : isNegative
                                ? 'text-[#f97066]'
                                : 'text-white'
                          }`}
                        >
                          {displayAmount}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ==============================================================
              VIEW 7: SUBSCRIBE TO A LOCAL DEPOSITOR
             ============================================================== */}
          {view === 'local-depositor' && (
            <div className="flex flex-col gap-[16px]">
              <h2 className="text-[20px] leading-[28px] font-bold text-white m-0">
                Subscribe to a Local Depositor
              </h2>

              <button
                type="button"
                onClick={() => openAccountPicker('local-depositor')}
                className="w-full min-h-[88px] rounded-[12px] bg-[#182135] hover:bg-[#1e2940] px-[16px] py-[10px] flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-[8px]">
                    <span className="text-[14px] leading-[20px] font-medium text-white">
                      {depositAccount.fullLabel}
                    </span>
                    <span className="h-[16px] px-[6px] py-[2px] rounded-[4px] bg-[#065f46] text-[#6ce9a6] text-[11px] leading-[14px] font-semibold inline-flex items-center">
                      {depositAccount.accountType}
                    </span>
                  </div>
                  <div className="text-[18px] leading-[28px] font-semibold text-white tabular-nums mt-[1px]">
                    {depositAccount.balance.replace('$', '')} {depositAccount.currency}
                  </div>
                  <div className="text-[14px] leading-[20px] font-semibold text-[#64758b] tabular-nums">
                    #{depositAccount.id}
                  </div>
                </div>
                <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] text-white shrink-0" fill="none">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M5.29289 8.29289C5.68342 7.90237 6.31658 7.90237 6.70711 8.29289L12 13.5858L17.2929 8.29289C17.6834 7.90237 18.3166 7.90237 18.7071 8.29289C19.0976 8.68342 19.0976 9.31658 18.7071 9.70711L12.7071 15.7071C12.3166 16.0976 11.6834 16.0976 11.2929 15.7071L5.29289 9.70711C4.90237 9.31658 4.90237 8.68342 5.29289 8.29289Z"
                    fill="currentColor"
                  />
                </svg>
              </button>

              <div className="rounded-[12px] bg-[#182135] p-[18px] flex flex-col gap-[12px]">
                <div className="text-[14px] leading-[20px] font-semibold text-white">
                  Local Depositor Authorization
                </div>
                <p className="m-0 text-[13px] leading-[19px] text-[#94a3b8]">
                  Subscribe your Real account #{depositAccount.id} to receive instant local currency
                  funding through verified XM Local Depositors in your region.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const next = !localDepositorSubscribed;
                    setLocalDepositorSubscribed(next);
                    showToast(
                      next
                        ? `Subscribed #${depositAccount.id} to XM Local Depositor transfers`
                        : `Unsubscribed #${depositAccount.id} from Local Depositor transfers`
                    );
                  }}
                  className={`mt-[4px] w-full h-[46px] rounded-[10px] text-[14px] font-semibold transition-colors cursor-pointer ${
                    localDepositorSubscribed
                      ? 'bg-[#253048] hover:bg-[#324160] text-white'
                      : 'bg-[#0b7eff] hover:bg-[#1d88ff] text-white'
                  }`}
                >
                  {localDepositorSubscribed ? 'Unsubscribe' : 'Subscribe'}
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* ====================================================================
          WITHDRAWAL PRE-NOTICE MODAL (Exact 616px live XM modal — step_46_shot_1.png)
         ==================================================================== */}
      {withdrawNoticeOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Please note the following before withdrawing"
          onClick={() => {
            setWithdrawNoticeOpen(false);
            setView('hub');
          }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#070b14]/65 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[616px] rounded-[16px] bg-[#1e2738] border border-white/[0.06] p-[28px] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-[16px]">
              <h3 className="m-0 text-[18px] leading-[26px] font-bold text-white">
                Please note the following:
              </h3>
              <button
                type="button"
                aria-label="Close withdrawal notice"
                onClick={() => {
                  setWithdrawNoticeOpen(false);
                  setView('hub');
                }}
                className="w-[24px] h-[24px] rounded-[6px] text-white hover:text-[#cbd5e1] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] block" fill="none">
                  <path
                    d="M18 6L6 18M6 6L18 18"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>

            <ul className="mt-[16px] mb-0 pl-[18px] list-disc space-y-[10px] text-[13.5px] leading-[20px] text-[#94a3b8]">
              <li>
                We strongly suggest that you submit withdrawal requests after closing your
                positions.
              </li>
              <li>
                Please note that XM does accept withdrawal requests for trading accounts with open
                positions; however, to ensure the safety of our clients&rsquo; trades the following
                restrictions apply:
                <div className="mt-[2px]">
                  a) Requests which would cause the margin level to drop below 150% will not be
                  accepted from Monday 01:00 to Friday 23:50 GMT+2 (DST applies).
                </div>
                <div>
                  b) Requests which could cause the margin level to drop below 400% will not be
                  accepted during weekends, from Friday 23:50 to Monday 01:00 GMT+2 (DST applies).
                </div>
              </li>
              <li>
                Please note that any withdrawal of funds from your trading account will result in
                the proportional removal of your trading bonus.
              </li>
              <li>
                You can find additional information regarding withdrawals{' '}
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawNoticeOpen(false);
                    setRightDrawer(null);
                    openSupport();
                  }}
                  className="text-[#3b82f6] underline hover:text-[#60a5fa] cursor-pointer bg-transparent border-0 p-0 inline"
                >
                  here
                </button>
                .
              </li>
            </ul>

            <button
              type="button"
              onClick={() => setWithdrawNoticeOpen(false)}
              className="mt-[28px] w-full h-[52px] rounded-[10px] bg-[#3b7bf6] hover:bg-[#2f6fed] text-white text-[15px] font-semibold transition-colors cursor-pointer"
            >
              Acknowledge
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          INTERNAL TRANSFER PRE-NOTICE MODAL (Exact 616px live XM modal — step_54_shot_1.png)
         ==================================================================== */}
      {transferNoticeOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Please note the following before internal transfer"
          onClick={() => {
            setTransferNoticeOpen(false);
            setView('hub');
          }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#070b14]/65 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[616px] rounded-[16px] bg-[#1e2738] border border-white/[0.06] p-[28px] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-[16px]">
              <h3 className="m-0 text-[18px] leading-[26px] font-bold text-white">
                Please note the following:
              </h3>
              <button
                type="button"
                aria-label="Close internal transfer notice"
                onClick={() => {
                  setTransferNoticeOpen(false);
                  setView('hub');
                }}
                className="w-[24px] h-[24px] rounded-[6px] text-white hover:text-[#cbd5e1] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] block" fill="none">
                  <path
                    d="M18 6L6 18M6 6L18 18"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>

            <ul className="mt-[16px] mb-0 pl-[18px] list-disc space-y-[10px] text-[13.5px] leading-[20px] text-[#94a3b8]">
              <li>
                We strongly suggest that before you submit an internal transfer you close any open
                positions on the source account.
              </li>
              <li>
                In cases of transfers between accounts with different base currencies, the specified
                amount will be automatically converted according to current ECB ratios and an
                additional fee of 0.3% will be applied.
              </li>
              <li>
                Please note that any fund transfers from your current trading account to your XM
                Zero and XM Ultra Low accounts, or to any NBC (no-bonus) trading accounts, will
                result in the proportional removal of your trading bonus.
              </li>
            </ul>

            <button
              type="button"
              onClick={() => {
                setTransferNoticeOpen(false);
                if (withdrawableUsd <= 0) {
                  setView('hub');
                  setZeroBalanceErrorOpen(true);
                }
              }}
              className="mt-[28px] w-full h-[52px] rounded-[10px] bg-[#0b7eff] hover:bg-[#1d88ff] text-white text-[15px] font-semibold transition-colors cursor-pointer"
            >
              Acknowledge
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          ZERO-BALANCE FAILURE MODAL (Exact 560px live XM modal — step_56_shot_1.png)
         ==================================================================== */}
      {zeroBalanceErrorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Account balance of zero or less"
          onClick={() => setZeroBalanceErrorOpen(false)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#070b14]/65 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[560px] rounded-[16px] bg-[#1e2738] border border-white/[0.06] p-[24px] shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div className="w-[44px] h-[44px] rounded-[10px] border border-[#334155] bg-[#1e2738] flex items-center justify-center text-[#ef4444]">
                <svg viewBox="0 0 20 20" className="w-[16px] h-[16px] block" fill="none">
                  <path
                    d="M14.5 5.5L5.5 14.5M5.5 5.5L14.5 14.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <button
                type="button"
                aria-label="Close error modal"
                onClick={() => setZeroBalanceErrorOpen(false)}
                className="w-[24px] h-[24px] rounded-[6px] text-white hover:text-[#cbd5e1] flex items-center justify-center cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] block" fill="none">
                  <path
                    d="M18 6L6 18M6 6L18 18"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>

            <p className="mt-[18px] mb-0 text-[16px] leading-[24px] font-semibold text-white">
              Your request has failed because your account has a balance of zero or less.
            </p>

            <button
              type="button"
              onClick={() => {
                setZeroBalanceErrorOpen(false);
                setView('methods');
              }}
              className="mt-[28px] w-full h-[52px] rounded-[10px] bg-[#0b7eff] hover:bg-[#1d88ff] text-white text-[15px] font-semibold transition-colors cursor-pointer"
            >
              Deposit
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          UPI PRE-DEPOSIT NOTICE MODAL ("funding_guard" — Exact 664x356 live XM modal)
         ==================================================================== */}
      {upiPreNoticeOpen && (
        <div
          role="dialog"
          aria-modal="true"
          data-analytics-name="funding_guard"
          aria-label="Before you proceed with a deposit via UPI"
          onClick={() => {
            setUpiPreNoticeOpen(false);
            setView('methods');
          }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[664px] rounded-[20px] bg-[#1e2738] border border-white/[0.06] p-[24px] shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div className="w-[40px] h-[40px] rounded-[10px] border border-[#334155] bg-[#1e2738] flex items-center justify-center text-[#cbd5e1]">
                <svg viewBox="0 0 21 20" className="w-[21px] h-[20px] block" fill="none">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M10.5 2.49998C6.35784 2.49998 2.99998 5.85784 2.99998 9.99998C2.99998 14.1421 6.35784 17.5 10.5 17.5C14.6421 17.5 18 14.1421 18 9.99998C18 5.85784 14.6421 2.49998 10.5 2.49998ZM1.33331 9.99998C1.33331 4.93737 5.43737 0.833313 10.5 0.833313C15.5626 0.833313 19.6666 4.93737 19.6666 9.99998C19.6666 15.0626 15.5626 19.1666 10.5 19.1666C5.43737 19.1666 1.33331 15.0626 1.33331 9.99998ZM10.5 5.83331C10.9602 5.83331 11.3333 6.20641 11.3333 6.66665V9.99998C11.3333 10.4602 10.9602 10.8333 10.5 10.8333C10.0397 10.8333 9.66665 10.4602 9.66665 9.99998V6.66665C9.66665 6.20641 10.0397 5.83331 10.5 5.83331ZM9.66665 13.3333C9.66665 12.8731 10.0397 12.5 10.5 12.5H10.5083C10.9685 12.5 11.3416 12.8731 11.3416 13.3333C11.3416 13.7935 10.9685 14.1666 10.5083 14.1666H10.5C10.0397 14.1666 9.66665 13.7935 9.66665 13.3333Z"
                    fill="currentColor"
                  />
                </svg>
              </div>
              <button
                type="button"
                aria-label="Close UPI pre-deposit notice"
                onClick={() => {
                  setUpiPreNoticeOpen(false);
                  setView('methods');
                }}
                className="w-[28px] h-[28px] rounded-[6px] text-white hover:text-[#cbd5e1] flex items-center justify-center cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block" fill="none">
                  <path
                    d="M18 6L6 18M6 6L18 18"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>

            <p className="mt-[18px] mb-0 text-[16px] leading-[24px] font-semibold text-white">
              Before you proceed with a deposit via UPI, please note the following:
            </p>

            <ul className="mt-[12px] mb-0 pl-[20px] space-y-[10px] text-[14px] leading-[20px] text-[#94a3b8] list-disc">
              <li>
                UPI deposits may take up to{' '}
                <strong className="font-semibold text-[#53b1fd]">20 minutes</strong> to be credited
                after payment. If your deposit takes longer, please contact{' '}
                <button
                  type="button"
                  onClick={() => {
                    setUpiPreNoticeOpen(false);
                    setRightDrawer(null);
                    openSupport();
                  }}
                  className="font-semibold text-[#53b1fd] hover:underline cursor-pointer bg-transparent border-0 p-0 inline"
                >
                  Live Chat
                </button>
                .
              </li>
              <li>
                <strong className="font-semibold text-[#f97066]">ATTENTION:</strong> Follow the
                instructions on the payment page carefully and make sure the{' '}
                <strong className="font-semibold text-[#e2e8f0]">
                  UTR/UPI ID is submitted immediately after payment.
                </strong>{' '}
                If this step is missed, the funds will not be credited.
              </li>
            </ul>

            <button
              type="button"
              onClick={() => setUpiPreNoticeOpen(false)}
              className="mt-[28px] w-full h-[56px] rounded-[10px] bg-[#0b77f5] hover:bg-[#1d84ff] text-white text-[16px] font-semibold transition-colors cursor-pointer"
            >
              Accept and Continue
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          CENTER MODAL 1: "How limits are defined" (Exact 520x388 live XM modal)
         ==================================================================== */}
      {infoModal === 'limits' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="How limits are defined"
          onClick={() => setInfoModal(null)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[520px] rounded-[20px] bg-[#1e2738] border border-white/[0.06] p-[24px] shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div className="w-[40px] h-[40px] rounded-[10px] border border-[#334155] bg-[#1e2738] flex items-center justify-center text-[#cbd5e1]">
                <svg viewBox="0 0 20 20" className="w-[20px] h-[20px] block" fill="none">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M10 2.503a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15Zm-9.167 7.5a9.167 9.167 0 1 1 18.334 0 9.167 9.167 0 0 1-18.334 0Zm8.334-3.334c0-.46.373-.833.833-.833h.008a.833.833 0 0 1 0 1.667H10a.833.833 0 0 1-.833-.834ZM10 9.17c.46 0 .834.373.834.834v3.333a.833.833 0 1 1-1.667 0v-3.333c0-.46.373-.834.833-.834Z"
                    fill="currentColor"
                  />
                </svg>
              </div>
              <button
                type="button"
                aria-label="Close limits modal"
                onClick={() => setInfoModal(null)}
                className="w-[28px] h-[28px] rounded-[6px] text-white hover:text-[#cbd5e1] flex items-center justify-center cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block" fill="none">
                  <path
                    d="M18 6L6 18M6 6L18 18"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>

            <h3 className="mt-[18px] mb-0 text-[18px] font-bold text-white leading-[26px]">
              How limits are defined
            </h3>

            <div className="mt-[12px] space-y-[12px] text-[14px] leading-[20px] text-[#94a3b8]">
              <p className="m-0">
                Your maximum amount for this deposit method is determined by two limits: a
                transaction limit and a remaining total limit. The lower of the two will apply to
                your deposit.
              </p>

              <div className="space-y-[2px] tabular-nums">
                <p className="m-0">
                  Remaining deposit limit: {selectedMethod.monthlyLimitUsd} USD
                </p>
                <p className="m-0">
                  Transaction deposit limit: {selectedMethod.txnLimitUsd} USD
                </p>
                <p className="m-0">
                  Monthly deposit limit: {selectedMethod.monthlyLimitUsd} USD
                </p>
              </div>

              <p className="m-0">
                Your maximum deposit limits are determined by your XM Traders Club status. Higher
                statuses unlock higher limits.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setInfoModal(null);
                setRightDrawer(null);
                navigate('traders-club');
              }}
              className="mt-[24px] w-full h-[56px] rounded-[10px] bg-[#2f6fed] hover:bg-[#3b7bf6] text-white text-[16px] font-semibold transition-colors cursor-pointer"
            >
              View my status
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          CENTER MODAL 2: "Important Info" -> "Please note the following:" (Exact 520px live XM modal)
         ==================================================================== */}
      {infoModal === 'important' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Important Info"
          onClick={() => setInfoModal(null)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[520px] rounded-[20px] bg-[#1e2738] border border-white/[0.06] p-[24px] shadow-2xl max-h-[85vh] overflow-y-auto xm-scroll-container"
          >
            <div className="flex items-start justify-between">
              <div className="w-[40px] h-[40px] rounded-[10px] border border-[#334155] bg-[#1e2738] flex items-center justify-center text-[#cbd5e1]">
                <svg viewBox="0 0 20 20" className="w-[20px] h-[20px] block" fill="none">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M10 2.503a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15Zm-9.167 7.5a9.167 9.167 0 1 1 18.334 0 9.167 9.167 0 0 1-18.334 0Zm8.334-3.334c0-.46.373-.833.833-.833h.008a.833.833 0 0 1 0 1.667H10a.833.833 0 0 1-.833-.834ZM10 9.17c.46 0 .834.373.834.834v3.333a.833.833 0 1 1-1.667 0v-3.333c0-.46.373-.834.833-.834Z"
                    fill="currentColor"
                  />
                </svg>
              </div>
              <button
                type="button"
                aria-label="Close Important Info modal"
                onClick={() => setInfoModal(null)}
                className="w-[28px] h-[28px] rounded-[6px] text-white hover:text-[#cbd5e1] flex items-center justify-center cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block" fill="none">
                  <path
                    d="M18 6L6 18M6 6L18 18"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>

            <h3 className="mt-[18px] mb-0 text-[18px] font-bold text-white leading-[26px]">
              Please note the following:
            </h3>

            {isCryptoGateway ? (
              <ul className="mt-[14px] mb-0 pl-[20px] space-y-[10px] text-[14px] leading-[20px] text-[#94a3b8] list-disc">
                <li>
                  Please make sure that all payments are made from an account registered in the same
                  name as your XM account.
                </li>
                <li>
                  XM will credit your account within 60 minutes and notify you via email so that you
                  can start trading immediately.
                </li>
                <li>
                  As each cryptocurrency address can only be used once, please make sure to create a
                  new invoice for each cryptocurrency deposit.
                </li>
                <li>
                  By submitting a deposit request, you consent to your data being shared with third
                  parties, including payment service providers, banks, card schemes, regulators, law
                  enforcement, government agencies, credit reference bureaus and other parties we
                  deem necessary to process your payment and/or verify your identity.
                </li>
                <li>
                  Deposits via cryptocurrency are subject to additional due diligence from the
                  Company&apos;s payment service providers. Such checks may result in delays in
                  crediting your deposit and are beyond the Company&apos;s control.
                </li>
              </ul>
            ) : (
              <ul className="mt-[14px] mb-0 pl-[20px] space-y-[10px] text-[14px] leading-[20px] text-[#94a3b8] list-disc">
                <li>
                  Please make sure that all payments are made from an account registered in the same
                  name as your XM account.
                </li>
                <li>
                  XM will credit your account once funds are received and notify you via email so
                  that you can start trading immediately.
                </li>
                <li>
                  By submitting a deposit request, you consent to your data being shared with third
                  parties, including payment service providers, banks, card schemes, regulators, law
                  enforcement, government agencies, credit reference bureaus and other parties we
                  deem necessary to process your payment and/or verify your identity.
                </li>
              </ul>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          CRYPTOCURRENCY PRE-SUBMIT CONFIRMATION POPUP (Exact 560x549 live XM modal)
         ==================================================================== */}
      {cryptoConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Deposit ${usdEquivalent.toFixed(2)} USD into your account ${depositAccount.id}?`}
          onClick={() => setCryptoConfirmOpen(false)}
          className="fixed inset-0 z-[92] flex items-center justify-center bg-[#090e1a]/65 p-[20px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[560px] rounded-[20px] bg-[#182135] border border-white/[0.06] p-[24px] shadow-2xl"
          >
            {/* Top Row: 44x44 2px-bordered circle-i icon + desktop-only 24x24 X close button */}
            <div className="flex items-start justify-between pb-[8px]">
              <div className="w-[44px] h-[44px] p-[10px] rounded-[12px] border-2 border-white/[0.08] inline-flex items-center justify-center text-white shrink-0">
                <svg viewBox="0 0 20 20" className="w-[20px] h-[20px] block" fill="none">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M10 2.503a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15Zm-9.167 7.5a9.167 9.167 0 1 1 18.334 0 9.167 9.167 0 0 1-18.334 0Zm8.334-3.334c0-.46.373-.833.833-.833h.008a.833.833 0 0 1 0 1.667H10a.833.833 0 0 1-.833-.834ZM10 9.17c.46 0 .834.373.834.834v3.333a.833.833 0 1 1-1.667 0v-3.333c0-.46.373-.834.833-.834Z"
                    fill="currentColor"
                  />
                </svg>
              </div>

              <button
                type="button"
                aria-label="Close deposit confirmation"
                onClick={() => setCryptoConfirmOpen(false)}
                className="hidden desktop:flex -mr-[4px] w-[24px] h-[24px] rounded-[6px] text-white hover:text-[#cbd5e1] items-center justify-center transition-colors cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block" fill="none">
                  <path
                    d="M18 6L6 18M6 6L18 18"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>

            {/* Requirements Subtitle (512x48 on desktop: 16px/24px semibold white) */}
            <p className="mt-[8px] mb-[8px] text-[16px] leading-[24px] font-semibold text-white">
              Please make sure that the requirements below are fulfilled so that your deposit is
              successfully processed:
            </p>

            {/* 3 Bullets (22px left inset, 14px/20px #94a3b8, 4px inter-item gap, block red Caution) */}
            <ul className="m-0 pl-[22px] list-disc space-y-[4px] text-[14px] leading-[20px] font-normal text-[#94a3b8]">
              <li>
                Before executing any cryptocurrency transaction, please ensure that the funds you
                are about to send are under the same blockchain as the recipient&rsquo;s address.{' '}
                <strong className="block font-semibold text-[#f03e3e]">
                  Caution: Sending funds from a BEP-20 or HRC-20 address to an ERC-20 address will
                  result in your funds being lost!
                </strong>
              </li>
              <li>
                If the wallet you are using charges a fee, it will affect the amount that reaches
                the blockchain. So, make sure you adjust the amount accordingly to avoid an
                underpayment.
              </li>
              <li>
                If a refund is issued due to an underpayment, overpayment, or expired invoice, the
                refund fee will not be covered by XM.
              </li>
            </ul>

            {/* 1px Horizontal Divider (xm-dynamic-formly-horizontal-line) */}
            <div className="my-[16px] h-[1px] w-full bg-white/[0.08]" />

            {/* Confirmation Question (20px/32px semibold white, no # before account ID) */}
            <p className="m-0 text-[20px] leading-[32px] font-semibold text-white tabular-nums">
              Deposit {usdEquivalent.toFixed(2)} USD into your account {depositAccount.id}?
            </p>

            {/* Responsive 2-Button Action Row (48px top margin; desktop: Cancel left / Confirm right 250x56 each; mobile: Confirm top / Cancel bottom) */}
            <div className="mt-[48px] flex flex-col desktop:flex-row-reverse gap-[16px] desktop:gap-[12px]">
              <button
                type="button"
                data-code="submit"
                onClick={() => {
                  setCryptoConfirmOpen(false);
                  setTxnPageOpen(true);
                }}
                className="flex-1 min-h-[56px] h-[56px] px-[18px] rounded-[12px] bg-[#2f6fed] hover:bg-[#1d5fe0] border border-[#2f6fed] hover:border-[#1d5fe0] text-white text-[16px] leading-[24px] font-semibold shadow-xs transition-colors cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                data-code="cancel"
                onClick={() => setCryptoConfirmOpen(false)}
                className="flex-1 min-h-[56px] h-[56px] px-[18px] rounded-[12px] bg-transparent hover:bg-[#94a3b8]/[0.12] border border-[#475569] hover:border-transparent text-white text-[16px] leading-[24px] font-semibold shadow-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          PAYMENT GATEWAY REDIRECT & INTERACTIVE CHECKOUT FLOW
         ==================================================================== */}
      {gatewayStage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Payment Gateway Checkout"
          className="fixed inset-0 z-[95] flex items-center justify-center bg-[#090e1a]/90 backdrop-blur-sm p-4"
        >
          {/* PHASE 1: REDIRECTING INTERSTITIAL */}
          {gatewayStage === 'redirecting' && (
            <div className="w-full max-w-[420px] rounded-[20px] bg-[#161e31] border border-white/[0.1] p-[28px] text-center shadow-2xl">
              <div className="flex items-center justify-center gap-[16px] mb-[20px]">
                <div className="h-[42px] px-[12px] rounded-[10px] bg-[#101729] border border-white/10 flex items-center justify-center font-black text-white text-[16px] tracking-tight">
                  <span className="text-[#ef4444] mr-[1px]">X</span>M
                </div>
                <div className="flex items-center gap-[5px]">
                  <span className="w-[6px] h-[6px] rounded-full bg-[#3d7eff] animate-bounce" />
                  <span className="w-[6px] h-[6px] rounded-full bg-[#3d7eff] animate-bounce [animation-delay:120ms]" />
                  <span className="w-[6px] h-[6px] rounded-full bg-[#3d7eff] animate-bounce [animation-delay:240ms]" />
                </div>
                <PaymentProductLogo method={selectedMethod} size="tile" />
              </div>

              <h3 className="text-[17px] font-bold text-white m-0">
                Redirecting to {selectedMethod.providerName}...
              </h3>
              <p className="mt-[8px] text-[13px] text-[#8e9bb0] m-0">
                Creating invoice <strong className="text-white">{invoiceId}</strong> for{' '}
                <strong className="text-white">
                  {selectedMethod.currency === 'INR'
                    ? `₹${numericAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} (~$${usdEquivalent.toFixed(2)})`
                    : `$${usdEquivalent.toFixed(2)} USD`}
                </strong>{' '}
                on account #{depositAccount.id}.
              </p>

              <div className="mt-[20px] h-[4px] w-full rounded-full bg-[#24304a] overflow-hidden">
                <div className="h-full w-2/3 rounded-full bg-[#3d7eff] animate-pulse" />
              </div>
            </div>
          )}

          {/* PHASE 2: INTERACTIVE GATEWAY CHECKOUT / CRYPTO INVOICE */}
          {gatewayStage === 'checkout' && (
            <div className="w-full max-w-[460px] rounded-[20px] bg-[#161e31] border border-white/[0.1] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
              {/* Simulated Provider Browser URL Header */}
              <div className="px-[18px] py-[11px] bg-[#0f1626] border-b border-white/[0.08] flex items-center justify-between gap-[10px] shrink-0">
                <div className="flex items-center gap-[8px] min-w-0">
                  <svg viewBox="0 0 16 16" className="w-[14px] h-[14px] text-[#17b26a] shrink-0" fill="none">
                    <rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M5.5 7V5C5.5 3.6 6.6 2.5 8 2.5C9.4 2.5 10.5 3.6 10.5 5V7" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                  <span className="text-[12px] font-medium text-[#cbd5e1] truncate">
                    checkout.xm-gateway.preview/{invoiceId.toLowerCase()}
                  </span>
                </div>
                <span className="px-[8px] py-[2px] rounded-full bg-[#3d7eff]/15 border border-[#3d7eff]/40 text-[#60a5fa] text-[10px] font-semibold uppercase tracking-wide shrink-0">
                  Preview Gateway
                </span>
              </div>

              <div className="flex-1 overflow-y-auto xm-scroll-container p-[18px] pb-[20px] space-y-[14px]">
                {/* Order Header & Countdown */}
                <div className="flex items-center justify-between gap-[12px]">
                  <div className="flex items-center gap-[10px]">
                    {isCryptoGateway ? (
                      activeCryptoForGateway.icon
                    ) : (
                      <PaymentProductLogo method={selectedMethod} size="compact" />
                    )}
                    <div>
                      <div className="text-[15px] font-bold text-white leading-[20px]">
                        {isCryptoGateway
                          ? `${activeCryptoForGateway.name} Deposit Invoice`
                          : selectedMethod.providerName}
                      </div>
                      <div className="text-[11.5px] text-[#8e9bb0] tabular-nums">
                        {invoiceId} · Account #{depositAccount.id}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-[10.5px] text-[#8e9bb0]">Expires in</div>
                    <div className="text-[14px] font-bold text-[#fdb022] tabular-nums">
                      {formattedCountdown}
                    </div>
                  </div>
                </div>

                {/* Amount Summary Box */}
                <div className="rounded-[14px] bg-[#101729] border border-white/[0.08] p-[14px] flex items-center justify-between">
                  <div>
                    <div className="text-[11px] text-[#8e9bb0]">Amount to Pay</div>
                    <div className="text-[20px] font-bold text-white tabular-nums mt-[2px]">
                      {isCryptoGateway
                        ? `${convertedCryptoAmount} ${activeCryptoForGateway.ticker}`
                        : selectedMethod.currency === 'INR'
                          ? `₹${numericAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                          : `$${usdEquivalent.toFixed(2)} USD`}
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-[11px] text-[#8e9bb0]">Account Credit</div>
                    <div className="text-[14px] font-semibold text-[#47cd89] mt-[2px]">
                      +${usdEquivalent.toFixed(2)} USD
                    </div>
                    <div className="text-[10.5px] text-[#64758b]">0% XM Fee</div>
                  </div>
                </div>

                {/* CRYPTO INVOICE VIEW */}
                {isCryptoGateway ? (
                  <>
                    {/* Network Selector (e.g. TRC20 / ERC20 / BEP20 for USDT) */}
                    <div>
                      <div className="text-[11.5px] font-medium text-[#94a3b8] mb-[6px]">
                        Network
                      </div>
                      <div className="flex items-center gap-[6px] flex-wrap">
                        {activeCryptoForGateway.networks.map((net, idx) => (
                          <button
                            key={net.id}
                            type="button"
                            onClick={() => setSelectedNetworkIdx(idx)}
                            className={`h-[30px] px-[12px] rounded-full text-[11.5px] font-semibold transition-colors cursor-pointer ${
                              selectedNetworkIdx === idx
                                ? 'bg-[#3d7eff] text-white'
                                : 'bg-[#202a40] text-[#cbd5e1] hover:bg-[#2a3752]'
                            }`}
                          >
                            {net.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* QR + Simulated Preview Wallet Address */}
                    <div className="rounded-[14px] bg-[#101729] border border-white/[0.08] p-[16px] flex flex-col items-center text-center gap-[12px]">
                      <DemoQrSvg seed={`${invoiceId}-${activeCryptoForGateway.id}-${activeNetwork.id}`} />

                      <div className="w-full">
                        <div className="text-[11px] text-[#8e9bb0] mb-[4px]">
                          One-Time Deposit Address ({activeNetwork.id} · Demo Preview Only)
                        </div>
                        <div className="rounded-[8px] bg-[#1a2234] border border-white/[0.08] px-[10px] py-[8px] flex items-center justify-between gap-[8px]">
                          <code className="text-[11.5px] text-[#e2e8f0] truncate">
                            {`${activeNetwork.prefix}${invoiceId.replace(/[^A-Z0-9]/g, '')}DEMO`}
                          </code>
                          <button
                            type="button"
                            onClick={() => {
                              const addr = `${activeNetwork.prefix}${invoiceId.replace(/[^A-Z0-9]/g, '')}DEMO`;
                              navigator.clipboard?.writeText(addr).catch(() => {});
                              showToast('Copied preview invoice address');
                            }}
                            className="px-[8px] py-[3px] rounded-[6px] bg-[#2a3650] hover:bg-[#364666] text-white text-[11px] font-semibold cursor-pointer shrink-0"
                          >
                            Copy
                          </button>
                        </div>

                        {activeNetwork.tagRequired && (
                          <div className="mt-[8px] rounded-[8px] bg-[#1a2234] border border-white/[0.08] px-[10px] py-[6px] flex items-center justify-between text-[11.5px]">
                            <span className="text-[#8e9bb0]">Destination Tag:</span>
                            <span className="font-mono font-semibold text-white">92800828</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-[6px] text-[11.5px] text-[#fdb022]">
                        <span className="w-[7px] h-[7px] rounded-full bg-[#fdb022] animate-pulse" />
                        <span>Awaiting blockchain confirmation (simulated preview)</span>
                      </div>
                    </div>
                  </>
                ) : selectedMethod.kind === 'upi' ? (
                  <div className="rounded-[14px] bg-[#101729] border border-white/[0.08] p-[16px] flex flex-col items-center text-center gap-[12px]">
                    <DemoQrSvg seed={`UPI-${invoiceId}`} />
                    <div className="text-[12.5px] text-[#cbd5e1]">
                      Scan with GPay, PhonePe, Paytm or BHIM UPI
                    </div>
                    <div className="w-full rounded-[8px] bg-[#1a2234] px-[12px] py-[8px] flex items-center justify-between text-[12px]">
                      <span className="text-[#8e9bb0]">Merchant VPA</span>
                      <span className="font-mono font-semibold text-white">xm.preview@upi</span>
                    </div>
                    <div className="w-full text-left">
                      <div className="text-[11.5px] font-semibold text-[#f97066] mb-[6px]">
                        REQUIRED: Submit 12-Digit UTR / UPI Reference ID
                      </div>
                      <input
                        type="text"
                        value={utrInput}
                        onChange={(e) => setUtrInput(e.target.value.replace(/[^0-9A-Za-z@._-]/g, ''))}
                        placeholder="Enter 12-digit UTR or UPI Ref No. (e.g. 436291847512)"
                        className="w-full h-[42px] rounded-[8px] bg-[#161e31] border border-[#334155] focus:border-[#3b82f6] px-[12px] text-[13px] text-white placeholder-[#64758b] outline-none tabular-nums"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="rounded-[14px] bg-[#101729] border border-white/[0.08] p-[16px] space-y-[10px] text-[12.5px]">
                    <div className="flex items-center justify-between">
                      <span className="text-[#8e9bb0]">Provider</span>
                      <span className="font-semibold text-white">
                        {selectedBank || selectedMethod.providerName}
                      </span>
                    </div>
                    {walletIdInput && (
                      <div className="flex items-center justify-between">
                        <span className="text-[#8e9bb0]">Account / Wallet</span>
                        <span className="font-semibold text-white">{walletIdInput}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-[#8e9bb0]">Destination Account</span>
                      <span className="font-semibold text-white">
                        {depositAccount.fullLabel} #{depositAccount.id}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#8e9bb0]">Settlement</span>
                      <span className="font-semibold text-[#47cd89]">Instant · 0% Fee</span>
                    </div>
                  </div>
                )}

                {/* Gateway Action Buttons */}
                <div className="flex flex-col gap-[8px] pt-[2px]">
                  <button
                    type="button"
                    disabled={selectedMethod.kind === 'upi' && utrInput.trim().length < 6}
                    onClick={handleCompleteSimulatedPayment}
                    className={`w-full h-[46px] rounded-[10px] text-[14px] font-semibold transition-colors ${
                      selectedMethod.kind === 'upi' && utrInput.trim().length < 6
                        ? 'bg-[#1f293d] border border-white/[0.08] text-[#64758b] cursor-not-allowed'
                        : 'bg-[#17b26a] hover:bg-[#149a5b] text-white cursor-pointer'
                    }`}
                  >
                    {selectedMethod.kind === 'upi'
                      ? 'Submit UTR & Complete Payment'
                      : 'Complete Payment'}
                  </button>

                  <div className="grid grid-cols-2 gap-[8px]">
                    <button
                      type="button"
                      onClick={() => setGatewayStage(null)}
                      className="h-[40px] rounded-[10px] border border-white/[0.15] hover:bg-white/[0.06] text-white text-[12.5px] font-semibold transition-colors cursor-pointer"
                    >
                      Cancel &amp; Return
                    </button>
                    <a
                      href="https://my.xm.com/member"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-[40px] rounded-[10px] bg-[#202a40] hover:bg-[#2a3754] text-[#60a5fa] text-[12.5px] font-semibold flex items-center justify-center gap-[5px] transition-colors no-underline"
                    >
                      <span>Live XM Portal</span>
                      <span>↗</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PHASE 3: PAYMENT CONFIRMED CALLBACK */}
          {gatewayStage === 'confirmed' && (
            <div className="w-full max-w-[380px] rounded-[20px] bg-[#161e31] border border-white/[0.1] p-[28px] text-center shadow-2xl">
              <div className="w-[54px] h-[54px] mx-auto rounded-full bg-[#17b26a]/20 border border-[#17b26a] text-[#47cd89] flex items-center justify-center mb-[16px]">
                <svg viewBox="0 0 24 24" className="w-[28px] h-[28px]" fill="none">
                  <path
                    d="M5 12.5L9.5 17L19 7.5"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <h3 className="text-[18px] font-bold text-white m-0">Deposit Confirmed</h3>
              <p className="mt-[8px] text-[13px] text-[#94a3b8] m-0">
                <strong className="text-[#47cd89]">+${usdEquivalent.toFixed(2)} USD</strong> has
                been credited to #{depositAccount.id}. Returning to XM...
              </p>
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          HOSTED TXN.IO PAYMENT LINK PAGE (app.txn.io/payment-links/...)
         ==================================================================== */}
      {txnPageOpen && (
        <TxnPaymentLinkPage
          initialCoinId={
            selectedMethod.kind === 'usdt' ? 'usdt' : selectedCrypto?.id ?? 'usdt'
          }
          usdAmount={usdEquivalent > 0 ? usdEquivalent : 100}
          liveUnitUsdPrice={liveCryptoUnitPrice}
          accountId={depositAccount.id}
          onCancelReturn={() => setTxnPageOpen(false)}
          onCompletePayment={({ coinTicker, networkLabel }) => {
            const finalUsd = Math.max(1, usdEquivalent);
            const methodLabel = `${selectedMethod.label} (${coinTicker} · ${networkLabel})`;
            addTransaction({
              type: 'Deposit',
              method: methodLabel,
              amount: `+$${finalUsd.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}`,
              status: 'Completed',
              accountId: depositAccount.id,
            });
            setSelectedAccountId(depositAccount.id);
            setTxnPageOpen(false);
            setRightDrawer(null);
            showToast(
              `Deposit of $${finalUsd.toLocaleString('en-US', {
                minimumFractionDigits: 2,
              })} via ${coinTicker} (${networkLabel}) credited to #${depositAccount.id}`
            );
          }}
        />
      )}
    </>
  );
};
