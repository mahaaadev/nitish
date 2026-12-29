import React, { useId, useMemo, useState } from 'react';
import type {
  AvatarVariant,
  RiskLevel,
  StrategyManager,
} from '../data/socialCompData';
import { ChevronDown16Icon, XClose24Icon } from './Icons';

/* ==========================================================================
   Shared Formatters & Risk Pill Styles (xm-ion-badge.pill.size-20)
   ========================================================================== */
export const formatDollar = (n: number): string =>
  `$${Math.round(n).toLocaleString('en-US')}`;

export const formatReturnPct = (val: number): string =>
  `${val.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`;

export const getRiskPillClasses = (risk: RiskLevel): string => {
  switch (risk) {
    case 'Low Risk':
      return 'bg-[#053321] text-[#28c77a]';
    case 'Medium Risk':
      return 'bg-[#511b05] text-[#f79009]';
    case 'High Risk':
      return 'bg-[#48181d] text-[#f97066]';
  }
};

/* ==========================================================================
   Verbatim 148x148 Concentric-Rings Empty State SVG (#animated-svg-icon-watchlists-u-no-results-v2)
   ========================================================================== */
export const ConcentricRingsEmptySvg: React.FC<{
  size?: number;
  className?: string;
}> = ({ size = 148, className = 'text-[#475569]' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 150 150"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 block ${className}`}
  >
    <g transform="translate(75,75) scale(0.859375,0.859375)">
      <circle
        r="67.5"
        opacity="0.16"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
    <g transform="translate(75,75) scale(0.625,0.625)">
      <circle
        r="67.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
    <g transform="translate(75,75) scale(0.390625,0.390625)">
      <circle
        r="67.5"
        opacity="0.449"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  </svg>
);

/* ==========================================================================
   Official XM CDN Avatar (48x48 on cards, 83x83 on Strategy Detail) + Vector Mascots
   ========================================================================== */
export const CopyTradingAvatar: React.FC<{
  avatarUrl?: string;
  variant: AvatarVariant;
  alt: string;
  size?: number;
}> = ({ avatarUrl, variant, alt, size = 48 }) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const uid = useId();

  if (avatarUrl && failedUrl !== avatarUrl) {
    return (
      <div
        style={{ width: `${size}px`, height: `${size}px` }}
        className="rounded-full overflow-hidden shrink-0 flex items-center justify-center"
      >
        <img
          src={avatarUrl}
          alt={alt}
          width={size}
          height={size}
          decoding="async"
          onError={() => setFailedUrl(avatarUrl)}
          className="w-full h-full object-contain block"
        />
      </div>
    );
  }

  switch (variant) {
    case 'raccoon':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          className="shrink-0 block"
          aria-hidden="true"
        >
          {/* Full-bleed white & black smiling raccoon matching Live XM @White1688 (no dark circle backdrop) */}
          <path
            d="M8 21L10.5 6.5L21 13.5L24 12.2L27 13.5L37.5 6.5L40 21C44.2 24.4 45.8 29.2 44.2 33.4C42.5 37.8 36 40.5 29.5 41.2L24 42.2L18.5 41.2C12 40.5 5.5 37.8 3.8 33.4C2.2 29.2 3.8 24.4 8 21Z"
            fill="#f8fafc"
            stroke="#0b0f19"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Dark outer/inner ears */}
          <path d="M11.6 10L19 14.5L11.5 18.8Z" fill="#0f172a" />
          <path d="M36.4 10L29 14.5L36.5 18.8Z" fill="#0f172a" />
          {/* Forehead center dark chevron */}
          <path d="M21 13L24 23.5L27 13Z" fill="#0f172a" />
          {/* Bold angular eye masks */}
          <path
            d="M8.5 23.5C10.5 19.8 16.5 19.2 21.2 22.8C22 25.5 20.5 31.2 15.8 32.5C11.2 33.8 6.8 28.5 8.5 23.5Z"
            fill="#0b0f19"
          />
          <path
            d="M39.5 23.5C37.5 19.8 31.5 19.2 26.8 22.8C26 25.5 27.5 31.2 32.2 32.5C36.8 33.8 41.2 28.5 39.5 23.5Z"
            fill="#0b0f19"
          />
          {/* Crisp white eyes & pupils */}
          <ellipse cx="16.2" cy="26.2" rx="3.2" ry="3.4" fill="#ffffff" />
          <circle cx="17" cy="26.2" r="1.5" fill="#0b0f19" />
          <ellipse cx="31.8" cy="26.2" rx="3.2" ry="3.4" fill="#ffffff" />
          <circle cx="31" cy="26.2" r="1.5" fill="#0b0f19" />
          {/* White snout & nose */}
          <ellipse cx="24" cy="34.5" rx="7.2" ry="5.5" fill="#ffffff" />
          <path d="M20.8 32.5C20.8 30.8 27.2 30.8 27.2 32.5C27.2 34.4 25.2 35.8 24 35.8C22.8 35.8 20.8 34.4 20.8 32.5Z" fill="#0b0f19" />
          {/* Smile & cute pink tongue */}
          <path d="M19.5 36.8C21 38.6 22.8 38.6 24 37.2C25.2 38.6 27 38.6 28.5 36.8" fill="none" stroke="#0b0f19" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M21.4 39.2C21.4 44.2 26.6 44.2 26.6 39.2Z" fill="#fb7185" stroke="#0b0f19" strokeWidth="1" />
        </svg>
      );

    case 'chest':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          className="rounded-full shrink-0 block overflow-hidden"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`${uid}-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          <circle cx="24" cy="24" r="24" fill="#1b2234" />
          <rect
            x="9"
            y="21"
            width="30"
            height="17"
            rx="3"
            fill="#b91c1c"
            stroke={`url(#${uid}-gold)`}
            strokeWidth="2.4"
          />
          <path
            d="M9.5 21C10.5 13.5 16 10.5 24 10.5C32 10.5 37.5 13.5 38.5 21Z"
            fill="#dc2626"
            stroke={`url(#${uid}-gold)`}
            strokeWidth="2.2"
          />
          <circle cx="17" cy="20" r="3" fill="#fde047" stroke="#92400e" strokeWidth="0.8" />
          <circle cx="24" cy="19" r="3.3" fill="#facc15" stroke="#92400e" strokeWidth="0.8" />
          <circle cx="31" cy="20" r="3" fill="#fde047" stroke="#92400e" strokeWidth="0.8" />
          <rect x="21" y="24" width="6" height="8" rx="1.2" fill={`url(#${uid}-gold)`} />
          <circle cx="24" cy="28" r="1.2" fill="#450a0a" />
        </svg>
      );

    case 'koidragon':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          className="rounded-full shrink-0 block overflow-hidden"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={`${uid}-koi`} cx="45%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#fb923c" />
              <stop offset="55%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#450a0a" />
            </radialGradient>
          </defs>
          <circle cx="24" cy="24" r="24" fill="#171f32" />
          <circle cx="24" cy="24" r="18.5" fill={`url(#${uid}-koi)`} />
          <path
            d="M16 31C14 23 19 14 29 14C25 18 25 23 31 26C27 32 20 34 16 31Z"
            fill="#fde047"
            opacity="0.92"
          />
          <circle cx="26.5" cy="18.5" r="1.5" fill="#450a0a" />
        </svg>
      );

    case 'phoenix':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          className="rounded-full shrink-0 block overflow-hidden"
          aria-hidden="true"
        >
          <circle cx="24" cy="24" r="24" fill="#161f33" />
          <path
            d="M10 20L18 23L21 13L24 19L27 13L30 23L38 20L33 30H15L10 20Z"
            fill="#f59e0b"
          />
          <path d="M19 30L24 37L29 30Z" fill="#fbbf24" />
        </svg>
      );

    case 'shield':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          className="rounded-full shrink-0 block overflow-hidden"
          aria-hidden="true"
        >
          <circle cx="24" cy="24" r="24" fill="#0d1322" />
          <path
            d="M24 9L36 14V24C36 31.5 30.8 36.8 24 39C17.2 36.8 12 31.5 12 24V14L24 9Z"
            fill="#17233b"
            stroke="#f59e0b"
            strokeWidth="2"
          />
          <path
            d="M19 24.5L22.5 28L29.5 20.5"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'winbot':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          className="rounded-full shrink-0 block overflow-hidden"
          aria-hidden="true"
        >
          <circle cx="24" cy="24" r="24" fill="#0b1120" />
          <circle cx="24" cy="24" r="19" fill="none" stroke="#eab308" strokeWidth="1.6" />
          <path
            d="M14 28L20 21L25 25L34 16"
            fill="none"
            stroke="#47cd89"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="34" cy="16" r="2.5" fill="#47cd89" />
        </svg>
      );

    case 'hcla3':
    default:
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          className="shrink-0 block"
          aria-hidden="true"
        >
          {/* Full-bleed isometric stack of red-orange banknotes with gold currency band (default_avatar_1.png) */}
          <g transform="translate(3, 5)">
            <polygon points="21,34 3,23 21,12 39,23" fill="#7f1d1d" stroke="#0b0f19" strokeWidth="1.2" />
            <polygon points="21,29.5 3,18.5 21,7.5 39,18.5" fill="#dc2626" stroke="#0b0f19" strokeWidth="1.2" />
            <polygon
              points="21,25 3,14 21,3 39,14"
              fill="#f97316"
              stroke="#0b0f19"
              strokeWidth="1.2"
            />
            <polygon points="11,13.5 21,8 31,13.5 21,19" fill="#fed7aa" opacity="0.85" />
            <polygon points="15,17.5 21,21 27,17.5 27,30.5 21,34 15,30.5" fill="#fbbf24" stroke="#78350f" strokeWidth="0.9" />
          </g>
        </svg>
      );
  }
};

/* ==========================================================================
   ApexCharts-Style 66px Smooth Cubic Bezier <svg> Sparkline (Matches step_22.json)
   Positive: stroke="#47cd89", rgba(71,205,137,0.4) -> 0
   Negative: stroke="#d70c3b", rgba(215,12,59,0.4) -> 0
   ========================================================================== */
function buildSmoothApexPaths(
  data: number[],
  width: number,
  height: number,
  topPad = 18,
  bottomPad = 18
): { linePath: string; areaPath: string } {
  const safe = data.length >= 2 ? data : [25, 30];
  const minVal = Math.min(...safe);
  const maxVal = Math.max(...safe);
  const span = Math.max(maxVal - minVal, 0.001);
  const usableH = Math.max(12, height - topPad - bottomPad);

  const pts = safe.map((v, idx) => {
    const x = (idx / (safe.length - 1)) * width;
    const norm = (v - minVal) / span;
    const y = topPad + (1 - norm) * usableH;
    return { x, y };
  });

  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx.toFixed(2)} ${p0.y.toFixed(2)} ${cx.toFixed(2)} ${p1.y.toFixed(2)} ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
  }

  const baselineY = height - 1;
  const area = `${d} L ${width.toFixed(2)} ${baselineY} L 0 ${baselineY} Z`;
  return { linePath: d, areaPath: area };
}

export const ApexSparklineSvg: React.FC<{
  data: number[];
  isPositive: boolean;
  height?: number;
}> = ({ data, isPositive, height = 66 }) => {
  const uid = useId();
  const gradId = `${uid}-apx-spark`;
  const fadeGradId = `${uid}-apx-hfade`;
  const fadeMaskId = `${uid}-apx-mask`;
  const viewW = 231;
  // Exact live XM ApexCharts vertical bounds: y = 21.67..43.33 inside 66px height
  const { linePath, areaPath } = useMemo(
    () => buildSmoothApexPaths(data, viewW, height, 21.5, 21.5),
    [data, height]
  );

  const strokeColor = isPositive ? '#28c77a' : '#d70c3b';
  const stopColorTop = isPositive ? 'rgba(71,205,137,0.4)' : 'rgba(215,12,59,0.4)';
  const stopColorBottom = isPositive ? 'rgba(71,205,137,0)' : 'rgba(215,12,59,0)';

  return (
    <div className="w-full overflow-hidden" style={{ height: `${height}px` }}>
      <svg
        viewBox={`0 0 ${viewW} ${height}`}
        preserveAspectRatio="none"
        className="w-full h-full block"
        aria-hidden="true"
      >
        <defs>
          {/* Exact ApexCharts stop-opacity 0.4 * rgba(...,0.4) = 0.16 subtle velvety fill */}
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stopColorTop} stopOpacity="0.4" />
            <stop offset="100%" stopColor={stopColorBottom} stopOpacity="0" />
          </linearGradient>
          {/* Soft horizontal edge feather so the ambient glow fades smoothly without a vertical cliff */}
          <linearGradient id={fadeGradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="22%" stopColor="#ffffff" stopOpacity="0.85" />
            <stop offset="72%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <mask id={fadeMaskId}>
            <rect x="0" y="0" width={viewW} height={height} fill={`url(#${fadeGradId})`} />
          </mask>
        </defs>
        <path
          d={areaPath}
          fill={`url(#${gradId})`}
          mask={`url(#${fadeMaskId})`}
          stroke="none"
        />
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.2"
          strokeLinecap="butt"
        />
      </svg>
    </div>
  );
};

/* ==========================================================================
   SVG Donut Chart (Used in Strategy Detail -> Trades Won/Lost & Top Winners/Losers)
   ========================================================================== */
const DonutChartSvg: React.FC<{
  size?: number;
  thickness?: number;
  slices: { pct: number; color: string }[];
}> = ({ size = 150, thickness = 22, slices }) => {
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let cumulative = 0;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="block mx-auto">
      <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
        {slices.map((s, idx) => {
          const frac = Math.max(0, Math.min(100, s.pct)) / 100;
          const dash = frac * c;
          const offset = -cumulative * c;
          cumulative += frac;
          return (
            <circle
              key={idx}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={thickness}
              strokeDasharray={`${dash} ${c}`}
              strokeDashoffset={offset}
            />
          );
        })}
      </g>
    </svg>
  );
};

/* ==========================================================================
   Full In-Page Strategy Detail View (#/copy-trading/strategies/<id>)
   1:1 Match to step_83_shot_1, step_87_shot_1, step_92_shot_1, step_92_shot_2, step_92_shot_3
   ========================================================================== */
type DetailAnalyticsTab = 'performance' | 'risk' | 'portfolio';
type DetailPerfRange = '1 Day' | '7 Days' | '30 Days' | '90 Days' | 'All time';
type MonthlyMetricTab = 'returns' | 'investors' | 'invested';

const PERF_RANGES: readonly DetailPerfRange[] = [
  '1 Day',
  '7 Days',
  '30 Days',
  '90 Days',
  'All time',
] as const;

const MONTH_LABELS = ['Jan', '', 'Mar', '', 'May', '', 'Jul', '', 'Sep', '', '', ''] as const;

export const StrategyDetailView: React.FC<{
  strategy: StrategyManager;
  isWatchlisted: boolean;
  onToggleWatchlist: (id: string) => void;
  onBack: () => void;
  onOpenCopyModal: (strategy: StrategyManager) => void;
  onShowToast: (msg: string) => void;
}> = ({
  strategy,
  isWatchlisted,
  onToggleWatchlist,
  onBack,
  onOpenCopyModal,
  onShowToast,
}) => {
  const uid = useId();
  const [analyticsTab, setAnalyticsTab] = useState<DetailAnalyticsTab>('performance');
  const [perfRange, setPerfRange] = useState<DetailPerfRange>('30 Days');
  const [rangeMenuOpen, setRangeMenuOpen] = useState<boolean>(false);
  const [monthlyTab, setMonthlyTab] = useState<MonthlyMetricTab>('returns');
  const [allocationTab, setAllocationTab] = useState<'open' | 'closed'>('open');
  const [positionsTab, setPositionsTab] = useState<'open' | 'closed'>('open');
  const [qrOpen, setQrOpen] = useState<boolean>(false);

  const isPositive = strategy.return1M >= 0;
  const winPct = Math.round((strategy.tradesWon / Math.max(1, strategy.totalTrades)) * 100);
  const lossPct = Math.max(0, 100 - winPct);

  // Build 620x155 area chart path
  const detailChart = useMemo(() => {
    const w = 600;
    const h = 152;
    return buildSmoothApexPaths(strategy.equityCurve, w, h, 24, 12);
  }, [strategy.equityCurve]);

  const monthlySeries = useMemo(() => {
    if (monthlyTab === 'returns') return strategy.monthlyReturns2026;
    if (monthlyTab === 'investors') {
      return strategy.monthlyReturns2026.map((v, i) =>
        v === 0 ? 0 : Math.max(1, Math.round((strategy.investors * (i + 1)) / 12))
      );
    }
    return strategy.monthlyReturns2026.map((v, i) =>
      v === 0 ? 0 : Math.max(50, Math.round((strategy.invested * (i + 1)) / 12))
    );
  }, [monthlyTab, strategy]);

  const maxBarVal = useMemo(() => {
    const m = Math.max(...monthlySeries.map((v) => Math.abs(v)), 10);
    return Math.ceil(m * 1.08);
  }, [monthlySeries]);

  return (
    <div className="w-full flex flex-col">
      {/* Go Back Link */}
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-[8px] text-[14px] leading-[20px] font-semibold text-white hover:text-[#cbd5e1] transition-colors cursor-pointer"
        >
          <svg viewBox="0 0 20 20" className="w-[16px] h-[16px] block" fill="none">
            <path
              d="M15.8333 10H4.16666M4.16666 10L9.16666 15M4.16666 10L9.16666 5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>Go Back</span>
        </button>
      </div>

      {/* Top Profile Hero Card with 83x83 Centered Overlapping Avatar (Matches step_89_shot_1.png) */}
      <div className="mt-[42px] rounded-[16px] bg-[#161e31] border border-[#242f46] pt-[50px] pb-[20px] px-[20px] relative">
        <div className="absolute -top-[41px] left-1/2 -translate-x-1/2">
          <CopyTradingAvatar
            avatarUrl={strategy.avatarUrl}
            variant={strategy.avatarVariant}
            alt={strategy.handle.replace(/^@/, '')}
            size={83}
          />
        </div>

        {/* Centered Name & @handle */}
        <div className="text-center">
          <h2 className="text-[22px] leading-[28px] font-bold text-white m-0">
            {strategy.name}
          </h2>
          <div className="text-[13px] leading-[18px] text-[#94a3b8] mt-[2px]">
            {strategy.handle}
          </div>
        </div>

        {/* Centered Return 1M | Vertical Divider | 40x40 QR | 40x40 Star */}
        <div className="mt-[14px] flex items-center justify-center gap-[10px]">
          <div className="text-left">
            <div className="text-[12px] leading-[16px] text-[#94a3b8]">Return 1M</div>
            <div
              className={`text-[18px] leading-[22px] font-semibold tabular-nums mt-[1px] ${
                isPositive ? 'text-[#28c77a]' : 'text-[#f04438]'
              }`}
            >
              {formatReturnPct(strategy.return1M)}
            </div>
          </div>

          <span className="w-[1px] h-[36px] bg-[#2a3449] mx-[4px] shrink-0" aria-hidden="true" />

          {/* 40x40 QR Share Button */}
          <button
            type="button"
            aria-label="Share strategy QR code"
            title="Share QR code"
            onClick={() => setQrOpen(true)}
            className="w-[40px] h-[40px] rounded-[8px] bg-[#2c364c] hover:bg-[#37435e] text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-[20px] h-[20px]" fill="none">
              <rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.4" stroke="currentColor" strokeWidth="1.9" />
              <rect x="14" y="3.5" width="6.5" height="6.5" rx="1.4" stroke="currentColor" strokeWidth="1.9" />
              <rect x="3.5" y="14" width="6.5" height="6.5" rx="1.4" stroke="currentColor" strokeWidth="1.9" />
              <path
                d="M14 14H16.5V16.5H14V14ZM18 14H20.5V16.5M14 18.5V20.5H16.5M18 18.5H20.5V20.5H18"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          {/* 40x40 Watchlist Star Button */}
          <button
            type="button"
            aria-label={isWatchlisted ? 'Remove from Watchlist' : 'Add to Watchlist'}
            title={isWatchlisted ? 'Remove from Watchlist' : 'Add to Watchlist'}
            onClick={() => {
              onToggleWatchlist(strategy.id);
              onShowToast(
                isWatchlisted
                  ? `Removed ${strategy.name} from Watchlist`
                  : `Added ${strategy.name} to Watchlist`
              );
            }}
            className={`w-[40px] h-[40px] rounded-[8px] bg-[#2c364c] hover:bg-[#37435e] flex items-center justify-center transition-colors cursor-pointer ${
              isWatchlisted ? 'text-[#fdb022]' : 'text-white'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className="w-[20px] h-[20px]"
              fill={isWatchlisted ? 'currentColor' : 'none'}
            >
              <path
                d="M12 2.5L14.95 8.48L21.55 9.44L16.77 14.1L17.9 20.68L12 17.58L6.1 20.68L7.23 14.1L2.45 9.44L9.05 8.48L12 2.5Z"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        {/* Manager Bio, Description, Strategy Type Badge, Important Information, & Full-Width Copy CTA */}
        <div className="mt-[18px] flex flex-col gap-[12px]">
          <div>
            <div className="text-[12px] text-[#94a3b8] leading-[16px]">Manager Bio</div>
            <div className="text-[14px] text-white leading-[20px] mt-[3px]">
              {strategy.managerBio}
            </div>
          </div>

          <div>
            <div className="text-[12px] text-[#94a3b8] leading-[16px]">Description</div>
            <div className="text-[14px] text-white leading-[20px] mt-[3px]">
              {strategy.description}
            </div>
          </div>

          <div>
            <span className="h-[28px] px-[10px] rounded-[8px] border border-[#3a4763] bg-transparent text-white text-[12px] font-medium inline-flex items-center gap-[6px]">
              <svg viewBox="0 0 16 16" className="w-[13px] h-[13px] text-white" fill="currentColor">
                <circle cx="8" cy="5" r="2.7" />
                <path d="M3.2 13.5C3.2 10.9 5.3 9.2 8 9.2C10.7 9.2 12.8 10.9 12.8 13.5H3.2Z" />
              </svg>
              <span>{strategy.strategyType}</span>
            </span>
          </div>

          {/* Important Information Pills */}
          <div className="mt-[2px]">
            <div className="text-[12px] text-[#94a3b8] leading-[16px] mb-[8px]">
              Important Information
            </div>
            <div className="flex flex-wrap items-center gap-[8px]">
              {[
                { k: 'Leverage:', v: String(strategy.leverage) },
                { k: 'Fees:', v: `${strategy.fee}%` },
                { k: 'Investors:', v: strategy.investors.toLocaleString('en-US') },
                { k: 'Min. Investment:', v: formatDollar(strategy.minInvestment) },
                { k: 'Invested:', v: formatDollar(strategy.invested) },
              ].map((pill) => (
                <span
                  key={pill.k}
                  className="h-[28px] px-[12px] rounded-[8px] bg-[#2a3449] text-[12px] leading-[16px] inline-flex items-center gap-[4px]"
                >
                  <span className="text-[#cbd5e1]">{pill.k}</span>
                  <span className="text-white font-semibold tabular-nums">{pill.v}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Full-Width 48px Blue Copy CTA (1028x48 matching step_89_shot_1.png) */}
          <button
            type="button"
            onClick={() => onOpenCopyModal(strategy)}
            className="mt-[6px] w-full h-[48px] rounded-[8px] bg-[#0b7eff] hover:bg-[#2e90fa] text-white text-[14px] font-semibold transition-colors cursor-pointer"
          >
            Copy
          </button>
        </div>
      </div>

      {/* ====================================================================
          Analytics Card: Performance | Risk | Portfolio
          ==================================================================== */}
      <div className="mt-[16px] rounded-[16px] border border-[#222c42] bg-[#131a2c] p-[16px]">
        {/* Sub-tabs */}
        <div className="flex items-center justify-between gap-[12px] flex-wrap mb-[16px]">
          <div className="flex items-center gap-[8px]">
            {(
              [
                { id: 'performance', label: 'Performance' },
                { id: 'risk', label: 'Risk' },
                { id: 'portfolio', label: 'Portfolio' },
              ] as const
            ).map((t) => {
              const active = analyticsTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setAnalyticsTab(t.id)}
                  className={`h-[42px] px-[20px] rounded-full text-[14px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#f8f9fd] text-[#0c111d]'
                      : 'bg-[#20293e] text-[#94a3b8] hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {analyticsTab === 'performance' && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setRangeMenuOpen((o) => !o)}
                className="h-[40px] px-[14px] rounded-[8px] border border-[#2d3850] bg-[#101729] text-white text-[13.5px] font-medium inline-flex items-center gap-[8px] cursor-pointer"
              >
                <span>{perfRange}</span>
                <ChevronDown16Icon
                  className={`w-[16px] h-[16px] text-[#94a3b8] transition-transform ${
                    rangeMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {rangeMenuOpen && (
                <div className="absolute right-0 top-[46px] z-30 w-[160px] rounded-[12px] bg-[#243046] border border-white/[0.08] shadow-2xl py-[4px]">
                  {PERF_RANGES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setPerfRange(r);
                        setRangeMenuOpen(false);
                      }}
                      className="w-full h-[38px] px-[14px] text-left text-[13px] text-white hover:bg-white/[0.06] flex items-center justify-between cursor-pointer"
                    >
                      <span>{r}</span>
                      {perfRange === r && (
                        <span className="text-[#47cd89] font-bold">✓</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* SUB-TAB 1: PERFORMANCE */}
        {analyticsTab === 'performance' && (
          <div className="grid grid-cols-1 min-[1366px]:grid-cols-12 gap-[16px]">
            {/* Equity Area Chart (stacks full-width at 1280x800 matching step_89_shot_2.png; 8-col at >=1366px) */}
            <div className="min-[1366px]:col-span-8 rounded-[14px] bg-[#161e31] border border-[#242f46] p-[18px] flex flex-col justify-between">
              <div>
                <div className="text-[12px] text-[#94a3b8]">{perfRange}</div>
                <div className="text-[20px] font-bold text-white tabular-nums mt-[2px]">
                  {formatReturnPct(
                    perfRange === 'All time'
                      ? strategy.returnAllTime
                      : perfRange === '30 Days'
                        ? (strategy.return30D ?? strategy.return1M)
                        : strategy.return1M
                  )}
                </div>
              </div>

              <div className="mt-[16px] w-full">
                <svg viewBox="0 0 650 185" className="w-full h-[206px] block">
                  <defs>
                    <linearGradient id={`${uid}-detail-area`} x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor={
                          isPositive ? 'rgba(71,205,137,0.55)' : 'rgba(215,12,59,0.5)'
                        }
                      />
                      <stop
                        offset="100%"
                        stopColor={
                          isPositive ? 'rgba(163,230,196,0.18)' : 'rgba(215,12,59,0.06)'
                        }
                      />
                    </linearGradient>
                  </defs>

                  {[
                    { label: '928', y: 18 },
                    { label: '773', y: 41 },
                    { label: '619', y: 64 },
                    { label: '464', y: 87 },
                    { label: '309', y: 110 },
                    { label: '155', y: 133 },
                    { label: '0', y: 155 },
                  ].map((row) => (
                    <g key={row.label}>
                      <text
                        x="30"
                        y={row.y + 3}
                        textAnchor="end"
                        fill="#94a3b8"
                        fontSize="10.5"
                      >
                        {row.label}
                      </text>
                      <line
                        x1="42"
                        y1={row.y}
                        x2="642"
                        y2={row.y}
                        stroke="rgba(148,163,184,0.12)"
                        strokeWidth="1"
                      />
                    </g>
                  ))}

                  <g transform="translate(42, 4)">
                    <path d={detailChart.areaPath} fill={`url(#${uid}-detail-area)`} />
                    <path
                      d={detailChart.linePath}
                      fill="none"
                      stroke={isPositive ? '#47cd89' : '#d70c3b'}
                      strokeWidth="2"
                    />
                  </g>

                  {[
                    { label: '30 Nov', x: 54 },
                    { label: '4 Dec', x: 148 },
                    { label: '8 Dec', x: 242 },
                    { label: '12 Dec', x: 336 },
                    { label: '16 Dec', x: 430 },
                    { label: '20 Dec', x: 524 },
                    { label: '25 Dec', x: 618 },
                  ].map((tick) => (
                    <g key={tick.label}>
                      <line
                        x1={tick.x}
                        y1="155"
                        x2={tick.x}
                        y2="161"
                        stroke="#64758b"
                        strokeWidth="1"
                      />
                      <text
                        x={tick.x}
                        y="175"
                        textAnchor="middle"
                        fill="#94a3b8"
                        fontSize="10.5"
                      >
                        {tick.label}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            </div>

            {/* Total Trades Donut Card (Matches step_89_shot_2.png) */}
            <div className="min-[1366px]:col-span-4 rounded-[14px] bg-[#161e31] border border-[#242f46] p-[22px] flex flex-col items-center justify-center">
              <DonutChartSvg
                size={146}
                thickness={22}
                slices={[
                  { pct: winPct, color: '#35c97a' },
                  { pct: lossPct, color: '#d91b42' },
                ]}
              />
              <div className="mt-[14px] text-[13px] text-[#94a3b8]">Total Trades</div>
              <div className="text-[26px] font-bold text-white tabular-nums leading-[32px] mt-[2px]">
                {strategy.totalTrades}
              </div>

              <div className="mt-[16px] w-full flex flex-col gap-[8px]">
                <div className="rounded-[8px] bg-[#222c42] h-[38px] px-[14px] flex items-center justify-center gap-[10px] text-[12.5px]">
                  <div className="inline-flex items-center gap-[5px] truncate">
                    <span className="text-[#35c97a] font-semibold tabular-nums">
                      {strategy.tradesWon}/{winPct}%
                    </span>
                    <span className="text-[#94a3b8]">Trades Won</span>
                  </div>
                  <span className="w-[1px] h-[16px] bg-white/[0.12] shrink-0" />
                  <div className="inline-flex items-center gap-[5px] truncate">
                    <span className="text-[#35c97a] font-semibold tabular-nums inline-flex items-center gap-[4px]">
                      <span>{strategy.bestTrade.toFixed(2)}</span>
                      <svg viewBox="0 0 14 10" className="w-[13px] h-[9px]" fill="none">
                        <path
                          d="M1 9L5 5L7.8 7.5L13 1.5M13 1.5H9.4M13 1.5V5"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    <span className="text-[#94a3b8]">Best Trade</span>
                  </div>
                </div>

                <div className="rounded-[8px] bg-[#222c42] h-[38px] px-[14px] flex items-center justify-center gap-[10px] text-[12.5px]">
                  <div className="inline-flex items-center gap-[5px] truncate">
                    <span className="text-[#f04438] font-semibold tabular-nums">
                      {strategy.tradesLost}/{lossPct}%
                    </span>
                    <span className="text-[#94a3b8]">Trades Lost</span>
                  </div>
                  <span className="w-[1px] h-[16px] bg-white/[0.12] shrink-0" />
                  <div className="inline-flex items-center gap-[5px] truncate">
                    <span className="text-[#f04438] font-semibold tabular-nums inline-flex items-center gap-[4px]">
                      <span>{strategy.worstTrade.toFixed(2)}</span>
                      <svg viewBox="0 0 14 10" className="w-[13px] h-[9px]" fill="none">
                        <path
                          d="M1 1.5L5 5.5L7.8 3L13 9M13 9H9.4M13 9V5.5"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    <span className="text-[#94a3b8]">Worst Trade</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 2: RISK (Matches step_92_shot_1_strategy_detail_risk_1440x900.png) */}
        {analyticsTab === 'risk' && (
          <div className="grid grid-cols-1 desktop:grid-cols-12 gap-[16px]">
            <div className="desktop:col-span-5 rounded-[14px] bg-[#182032] border border-[#242f46] p-[18px] flex flex-col justify-between gap-[24px]">
              <div className="flex items-center justify-between">
                <span className="text-[14px] font-semibold text-white">Risk Score ⓘ</span>
                <span
                  className={`h-[20px] px-[10px] rounded-full text-[12px] font-medium inline-flex items-center ${getRiskPillClasses(
                    strategy.riskLevel
                  )}`}
                >
                  {strategy.riskLevel}
                </span>
              </div>

              <div className="rounded-[12px] border border-[#263147] p-[14px]">
                <div className="flex items-center justify-between text-[11.5px] text-[#94a3b8]">
                  <span>Low</span>
                  <span>High</span>
                </div>
                <div className="flex items-center justify-between text-[12.5px] font-bold text-white mt-[1px] mb-[10px]">
                  <span>1</span>
                  <span>10</span>
                </div>
                <div className="relative h-[8px] rounded-full bg-gradient-to-r from-[#17b26a] via-[#f59e0b] to-[#f04438]">
                  <span
                    style={{
                      left: `${Math.min(96, Math.max(4, ((strategy.riskScore - 1) / 9) * 100))}%`,
                    }}
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[16px] h-[16px] rounded-full border-[3px] border-white bg-[#182032] shadow"
                  />
                </div>
              </div>
            </div>

            <div className="desktop:col-span-7 rounded-[14px] bg-[#182032] border border-[#242f46] p-[18px]">
              <div className="text-[14px] font-semibold text-white mb-[12px]">
                Strategy Stats
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-[10px]">
                {[
                  { label: 'Max Drawdown', val: `${strategy.drawdown}%`, cls: 'text-white' },
                  { label: 'Max Drawdown Time', val: strategy.maxDrawdownDate, cls: 'text-white' },
                  { label: 'Trade Avg. Duration', val: strategy.avgDuration, cls: 'text-white' },
                  { label: 'Sharpe Ratio', val: strategy.sharpeRatio.toFixed(2), cls: 'text-white' },
                  {
                    label: 'Avg. Profit Per Trade',
                    val: strategy.avgProfitPerTrade,
                    cls: 'text-[#47cd89]',
                  },
                  {
                    label: 'Avg. Loss Per Trade',
                    val: strategy.avgLossPerTrade,
                    cls: 'text-[#f04438]',
                  },
                ].map((st) => (
                  <div
                    key={st.label}
                    className="rounded-[10px] bg-[#20293e] px-[12px] py-[10px]"
                  >
                    <div className="text-[11.5px] text-[#94a3b8]">{st.label}</div>
                    <div className={`text-[15px] font-bold tabular-nums mt-[4px] ${st.cls}`}>
                      {st.val}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 3: PORTFOLIO (Matches step_92_shot_2_strategy_detail_portfolio_tab_1440x900.png) */}
        {analyticsTab === 'portfolio' && (
          <div className="grid grid-cols-1 desktop:grid-cols-3 gap-[16px]">
            <div className="rounded-[14px] bg-[#182032] border border-[#242f46] p-[24px] flex flex-col items-center justify-center text-center min-h-[260px]">
              <ConcentricRingsEmptySvg size={120} />
              <div className="mt-[16px] text-[13px] text-[#94a3b8]">No Open Positions</div>
            </div>

            <div className="rounded-[14px] bg-[#182032] border border-[#242f46] p-[18px] flex flex-col justify-between">
              <div className="py-[8px]">
                <DonutChartSvg
                  size={142}
                  thickness={20}
                  slices={strategy.topWinners.map((w) => ({ pct: w.pct, color: w.color }))}
                />
              </div>
              <div>
                <div className="text-[13.5px] font-semibold text-white mb-[8px]">
                  Top Winners
                </div>
                <div className="flex flex-col gap-[6px]">
                  {strategy.topWinners.map((w) => (
                    <div
                      key={w.symbol}
                      className="h-[36px] px-[10px] rounded-[8px] bg-[#20293e] flex items-center justify-between text-[12.5px]"
                    >
                      <div className="flex items-center gap-[8px]">
                        <span className="w-[22px] h-[22px] rounded-full bg-[#334155] text-[11px] font-bold text-white inline-flex items-center justify-center">
                          {w.symbol[0]}
                        </span>
                        <span className="text-white font-medium">{w.symbol}</span>
                      </div>
                      <div className="flex items-center gap-[6px] tabular-nums font-semibold text-white">
                        <span
                          className="w-[7px] h-[7px] rounded-full"
                          style={{ backgroundColor: w.color }}
                        />
                        <span>{w.pct}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-[14px] bg-[#182032] border border-[#242f46] p-[18px] flex flex-col justify-between">
              <div className="py-[8px]">
                <DonutChartSvg
                  size={142}
                  thickness={20}
                  slices={strategy.topLosers.map((l) => ({ pct: l.pct, color: l.color }))}
                />
              </div>
              <div>
                <div className="text-[13.5px] font-semibold text-white mb-[8px]">
                  Top Losers
                </div>
                <div className="flex flex-col gap-[6px]">
                  {strategy.topLosers.map((l) => (
                    <div
                      key={l.symbol}
                      className="h-[36px] px-[10px] rounded-[8px] bg-[#20293e] flex items-center justify-between text-[12.5px]"
                    >
                      <div className="flex items-center gap-[8px]">
                        <span className="w-[22px] h-[22px] rounded-full bg-[#334155] text-[11px] font-bold text-white inline-flex items-center justify-center">
                          {l.symbol[0]}
                        </span>
                        <span className="text-white font-medium">{l.symbol}</span>
                      </div>
                      <div className="flex items-center gap-[6px] tabular-nums font-semibold text-white">
                        <span
                          className="w-[7px] h-[7px] rounded-full"
                          style={{ backgroundColor: l.color }}
                        />
                        <span>{l.pct}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ====================================================================
          Mid Row: Monthly Returns/Investors/Invested Bar Chart + Asset Allocation
          ==================================================================== */}
      <div className="mt-[16px] grid grid-cols-1 min-[1366px]:grid-cols-12 gap-[16px]">
        {/* Left Bar Chart */}
        <div className="min-[1366px]:col-span-8 rounded-[16px] bg-[#161e31] border border-[#242f46] p-[18px] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-[10px] flex-wrap mb-[16px]">
            <div className="flex items-center gap-[8px]">
              {(
                [
                  { id: 'returns', label: 'Returns' },
                  { id: 'investors', label: 'Investors' },
                  { id: 'invested', label: 'Invested' },
                ] as const
              ).map((m) => {
                const active = monthlyTab === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMonthlyTab(m.id)}
                    className={`h-[40px] px-[18px] rounded-full text-[13.5px] font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#f8f9fd] text-[#0c111d]'
                        : 'bg-[#222c42] text-[#94a3b8] hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>

            <span className="h-[40px] px-[14px] rounded-[8px] border border-[#2d3850] bg-[#101729] text-white text-[13.5px] font-medium inline-flex items-center gap-[8px]">
              <span>2026</span>
              <ChevronDown16Icon className="w-[15px] h-[15px] text-[#94a3b8]" />
            </span>
          </div>

          <svg viewBox="0 0 650 220" className="w-full h-[230px] block">
            <defs>
              <linearGradient id={`${uid}-bar-green`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(71,205,137,1)" />
                <stop offset="100%" stopColor="rgba(71,205,137,0.22)" />
              </linearGradient>
            </defs>

            {[0, 0.2, 0.4, 0.6, 0.8, 1].map((frac, idx) => {
              const y = 185 - frac * 160;
              const val = Math.round(frac * maxBarVal);
              return (
                <g key={idx}>
                  <text x="28" y={y + 3} textAnchor="end" fill="#94a3b8" fontSize="10.5">
                    {val}
                  </text>
                  <line
                    x1="40"
                    y1={y}
                    x2="638"
                    y2={y}
                    stroke="rgba(148,163,184,0.12)"
                    strokeWidth="1"
                  />
                </g>
              );
            })}

            {monthlySeries.map((val, idx) => {
              const slotW = 590 / 12;
              const barW = 28;
              const x = 46 + idx * slotW + (slotW - barW) / 2;
              const h = Math.max(2, (Math.abs(val) / maxBarVal) * 160);
              const y = 185 - h;
              const label = MONTH_LABELS[idx];
              return (
                <g key={idx}>
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={h}
                    rx="6"
                    fill={`url(#${uid}-bar-green)`}
                  />
                  {label && (
                    <text
                      x={x + barW / 2}
                      y="204"
                      textAnchor="middle"
                      fill="#94a3b8"
                      fontSize="10.5"
                    >
                      {label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          <div className="mt-[8px] text-[11.5px] text-[#cbd5e1]">
            Investing is <span className="text-[#2e90fa]">risky</span>. Past performance is not
            indicative of future results
          </div>
        </div>

        {/* Right 4-col Asset Allocation */}
        <div className="min-[1366px]:col-span-4 rounded-[16px] bg-[#161e31] border border-[#242f46] p-[18px] flex flex-col">
          <div className="text-[15px] font-semibold text-white mb-[12px]">
            Asset Allocation ⓘ
          </div>
          <div className="flex items-center gap-[8px] mb-[16px]">
            {(['open', 'closed'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setAllocationTab(t)}
                className={`h-[32px] px-[14px] rounded-full text-[13px] font-semibold capitalize transition-colors cursor-pointer ${
                  allocationTab === t
                    ? 'bg-[#f8f9fd] text-[#0c111d]'
                    : 'bg-[#222c42] text-[#94a3b8] hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {allocationTab === 'open' ? (
            <div className="flex-1 flex flex-col items-center justify-center py-[24px]">
              <ConcentricRingsEmptySvg size={132} />
              <div className="mt-[18px] text-[13px] text-[#94a3b8]">No Open Positions</div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between py-[8px]">
              <DonutChartSvg
                size={142}
                thickness={20}
                slices={strategy.topWinners.map((w) => ({ pct: w.pct, color: w.color }))}
              />
              <div className="mt-[14px] flex flex-col gap-[6px]">
                {strategy.topWinners.map((w) => (
                  <div
                    key={w.symbol}
                    className="h-[34px] px-[10px] rounded-[8px] bg-[#20293e] flex items-center justify-between text-[12px]"
                  >
                    <span className="text-white font-medium">{w.symbol}</span>
                    <span className="text-white font-semibold tabular-nums">{w.pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ====================================================================
          Bottom Row: Portfolio Open / Closed Trades Table (Matches step_92_shot_3)
          ==================================================================== */}
      <div className="mt-[16px] rounded-[16px] bg-[#182032] border border-[#242f46] overflow-hidden">
        <div className="px-[20px] py-[16px] flex items-center justify-between">
          <h3 className="text-[16px] font-semibold text-white m-0">Portfolio</h3>
          <div className="p-[3px] rounded-[8px] bg-[#101729] border border-[#263147] inline-flex items-center">
            {(['open', 'closed'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setPositionsTab(t)}
                className={`h-[30px] px-[14px] rounded-[6px] text-[12.5px] font-semibold capitalize transition-colors cursor-pointer ${
                  positionsTab === t
                    ? 'bg-[#334155] text-white'
                    : 'text-[#94a3b8] hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {positionsTab === 'open' ? (
          <div className="py-[42px] flex flex-col items-center justify-center text-center border-t border-[#242f46]">
            <ConcentricRingsEmptySvg size={120} />
            <div className="mt-[16px] text-[13px] text-[#94a3b8]">
              This strategy has no open positions.
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto border-t border-[#242f46]">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="bg-[#20293e] text-[12px] text-[#94a3b8] font-medium h-[42px]">
                  <th className="px-[20px]">Symbol</th>
                  <th className="px-[12px] text-center">Type</th>
                  <th className="px-[12px] text-center">Volume</th>
                  <th className="px-[12px] text-center">Open Price</th>
                  <th className="px-[12px] text-center">Close Price</th>
                  <th className="px-[12px] text-center">Open Time</th>
                  <th className="px-[12px] text-center">Close Time</th>
                  <th className="px-[12px] text-center">Swaps</th>
                  <th className="px-[20px] text-right">Profit</th>
                </tr>
              </thead>
              <tbody>
                {strategy.closedTrades.map((tr, idx) => (
                  <tr
                    key={idx}
                    className="border-t border-[#222c42] h-[54px] text-[12.5px] hover:bg-white/[0.02]"
                  >
                    <td className="px-[20px]">
                      <div className="flex items-center gap-[10px]">
                        <span className="w-[28px] h-[28px] rounded-full bg-[#334155] text-[11.5px] font-bold text-white inline-flex items-center justify-center shrink-0">
                          {tr.symbol[0]}
                        </span>
                        <span className="text-white font-semibold">{tr.symbol}</span>
                      </div>
                    </td>
                    <td
                      className={`px-[12px] text-center font-semibold ${
                        tr.type === 'BUY' ? 'text-[#47cd89]' : 'text-[#f04438]'
                      }`}
                    >
                      {tr.type}
                    </td>
                    <td className="px-[12px] text-center text-[#cbd5e1] tabular-nums">
                      {tr.volume}
                    </td>
                    <td className="px-[12px] text-center text-[#cbd5e1] tabular-nums">
                      {tr.openPrice}
                    </td>
                    <td className="px-[12px] text-center text-[#cbd5e1] tabular-nums">
                      {tr.closePrice}
                    </td>
                    <td className="px-[12px] text-center text-[#94a3b8] tabular-nums">
                      {tr.openTime}
                    </td>
                    <td className="px-[12px] text-center text-[#94a3b8] tabular-nums">
                      {tr.closeTime}
                    </td>
                    <td className="px-[12px] text-center text-[#cbd5e1] tabular-nums">
                      {tr.swaps}
                    </td>
                    <td
                      className={`px-[20px] text-right font-semibold tabular-nums ${
                        tr.profit >= 0 ? 'text-[#47cd89]' : 'text-[#f04438]'
                      }`}
                    >
                      {tr.profit >= 0
                        ? `$${tr.profit.toFixed(2)}`
                        : `-$${Math.abs(tr.profit).toFixed(2)}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* QR Code Share Modal */}
      {qrOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Share Strategy QR Code"
          onClick={() => setQrOpen(false)}
          className="fixed inset-0 z-[80] bg-black/60 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[360px] rounded-[20px] bg-[#1e273c] border border-white/[0.08] p-[24px] shadow-2xl flex flex-col items-center text-center"
          >
            <div className="w-full flex items-center justify-between mb-[14px]">
              <h3 className="text-[16px] font-semibold text-white m-0">Share Strategy</h3>
              <button
                type="button"
                aria-label="Close QR modal"
                onClick={() => setQrOpen(false)}
                className="text-[#94a3b8] hover:text-white cursor-pointer"
              >
                <XClose24Icon className="w-[22px] h-[22px]" />
              </button>
            </div>
            <div className="p-[14px] rounded-[14px] bg-white">
              <svg width="148" height="148" viewBox="0 0 29 29" fill="#0c111d">
                <path d="M2 2h7v7H2V2zm2 2v3h3V4H4zm16-2h7v7h-7V2zm2 2v3h3V4h-3zM2 20h7v7H2v-7zm2 2v3h3v-3H4zm9-18h2v3h-2V4zm4 2h2v4h-2V6zm-6 5h4v2h-4v-2zm6 2h3v3h-3v-3zm-8 3h2v4h-2v-4zm4 3h5v2h-5v-2zm7-1h3v4h-3v-4zm-4 5h4v3h-4v-3zm5 1h4v2h-4v-2z" />
              </svg>
            </div>
            <div className="mt-[14px] text-[15px] font-bold text-white">{strategy.name}</div>
            <div className="text-[12.5px] text-[#94a3b8] mt-[2px]">{strategy.handle}</div>
            <button
              type="button"
              onClick={() => {
                setQrOpen(false);
                onShowToast(`Copied link for ${strategy.name}`);
              }}
              className="mt-[16px] w-full h-[40px] rounded-[8px] bg-[#1570ef] hover:bg-[#2e90fa] text-white text-[13.5px] font-semibold transition-colors cursor-pointer"
            >
              Copy Share Link
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/* ==========================================================================
   Manager Area View (#/copy-trading/manager-area)
   1:1 Match to step_104_shot_1_copy_trading_manager_area_result_1440x900.png
   and step_106_shot_1_copy_trading_manager_area_bottom_1440x900.png
   ========================================================================== */
export const ManagerAreaView: React.FC<{
  onShowToast: (msg: string) => void;
}> = ({ onShowToast }) => {
  const [perfSubTab, setPerfSubTab] = useState<'return' | 'profitability'>('return');
  const [riskSubTab, setRiskSubTab] = useState<'risk' | 'allocation'>('risk');
  const [invSubTab, setInvSubTab] = useState<'investors' | 'invested'>('investors');
  const [subsTab, setSubsTab] = useState<'active' | 'closed'>('active');
  const [createOpen, setCreateOpen] = useState<boolean>(false);
  const [newName, setNewName] = useState<string>('');
  const [newFee, setNewFee] = useState<number>(20);
  const [newMinInv, setNewMinInv] = useState<string>('100');
  const [createdStrategies, setCreatedStrategies] = useState<
    { name: string; fee: number; minInv: number }[]
  >([]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      onShowToast('Please enter a strategy name');
      return;
    }
    setCreatedStrategies((prev) => [
      ...prev,
      { name: trimmed, fee: newFee, minInv: Math.max(50, Number(newMinInv) || 100) },
    ]);
    setNewName('');
    setCreateOpen(false);
    onShowToast(`Created strategy "${trimmed}" (${newFee}% fee)`);
  };

  return (
    <div className="w-full flex flex-col relative pb-[56px]">
      <h2 className="text-[22px] leading-[28px] font-normal text-white m-0">
        Strategies
      </h2>

      {/* Strategies Empty / Created State */}
      {createdStrategies.length === 0 ? (
        <div className="py-[38px] flex flex-col items-center justify-center text-center">
          <ConcentricRingsEmptySvg size={148} />
          <div className="mt-[22px] text-[13.5px] text-[#94a3b8]">
            There&apos;s nothing here yet.
          </div>
        </div>
      ) : (
        <div className="my-[16px] grid grid-cols-1 md:grid-cols-3 gap-[16px]">
          {createdStrategies.map((st) => (
            <div
              key={st.name}
              className="rounded-[16px] bg-[#182032] border border-[#263147] p-[16px]"
            >
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-semibold text-white">{st.name}</span>
                <span className="h-[20px] px-[10px] rounded-full bg-[#093824] text-[#47cd89] text-[12px] font-medium inline-flex items-center">
                  Active
                </span>
              </div>
              <div className="mt-[10px] text-[12.5px] text-[#94a3b8]">
                Fee: <span className="text-white font-semibold">{st.fee}%</span> · Min.
                Investment: <span className="text-white font-semibold">${st.minInv}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3-Card Analytics Container: Performance | Risk & Allocation | Investors */}
      <div className="rounded-[16px] border border-[#222c42] bg-[#12192b] p-[16px] grid grid-cols-1 desktop:grid-cols-3 gap-[16px]">
        {/* Card 1: Performance */}
        <div className="rounded-[14px] bg-[#182032] border border-[#242f46] p-[18px]">
          <div className="text-[14px] font-semibold text-white mb-[14px]">Performance</div>
          <div className="flex items-center gap-[8px] mb-[18px]">
            {(['return', 'profitability'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setPerfSubTab(t)}
                className={`h-[32px] px-[14px] rounded-full text-[13px] font-semibold capitalize transition-colors cursor-pointer ${
                  perfSubTab === t
                    ? 'bg-[#f8f9fd] text-[#0c111d]'
                    : 'bg-[#222c42] text-[#94a3b8] hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-[16px]">
            {['Day', 'Week', 'Month', 'Quarter', 'Year', 'All Time'].map((period) => (
              <div key={period} className="flex items-center justify-between text-[13px]">
                <span className="text-[#cbd5e1]">{period}</span>
                <span className="text-white font-semibold tabular-nums">
                  {perfSubTab === 'return' ? '0.00%' : '$0.00'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Card 2: Risk & Allocation */}
        <div className="rounded-[14px] bg-[#182032] border border-[#242f46] p-[18px] flex flex-col justify-between">
          <div>
            <div className="text-[14px] font-semibold text-white mb-[14px]">
              Risk &amp; Allocation
            </div>
            <div className="flex items-center gap-[8px] mb-[16px]">
              {(['risk', 'allocation'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setRiskSubTab(t)}
                  className={`h-[32px] px-[14px] rounded-full text-[13px] font-semibold capitalize transition-colors cursor-pointer ${
                    riskSubTab === t
                      ? 'bg-[#f8f9fd] text-[#0c111d]'
                      : 'bg-[#222c42] text-[#94a3b8] hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {riskSubTab === 'risk' ? (
              <div className="grid grid-cols-2 gap-[10px]">
                {[
                  { v: '$0.00', l: 'Profit/Trade' },
                  { v: '$0.00', l: 'Loss/Trade' },
                  { v: '$0.00', l: 'Best Trade' },
                  { v: '$0.00', l: 'Worst Trade' },
                  { v: '0', l: 'Risk Score' },
                  { v: '0.00%', l: 'Max Drawdown' },
                ].map((tile) => (
                  <div
                    key={tile.l}
                    className="rounded-[10px] bg-[#20293e] px-[12px] py-[10px]"
                  >
                    <div className="text-[15px] font-bold text-white tabular-nums">
                      {tile.v}
                    </div>
                    <div className="text-[11.5px] text-[#94a3b8] mt-[2px]">{tile.l}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-[28px] flex flex-col items-center justify-center text-center">
                <ConcentricRingsEmptySvg size={120} />
                <div className="mt-[14px] text-[12.5px] text-[#94a3b8]">
                  There&apos;s nothing here yet.
                </div>
              </div>
            )}
          </div>

          <div className="mt-[16px] pt-[12px] border-t border-white/[0.06] flex items-center justify-between text-[11.5px]">
            <span className="text-[#94a3b8]">Trading Frequency</span>
            <div className="flex items-center gap-[12px] text-center">
              {['7 Days', '15 Days', '30 Days'].map((d) => (
                <div key={d}>
                  <div className="text-[#94a3b8] text-[10.5px]">{d}</div>
                  <div className="text-white font-semibold">-</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Card 3: Investors */}
        <div className="rounded-[14px] bg-[#182032] border border-[#242f46] p-[18px] flex flex-col">
          <div className="text-[14px] font-semibold text-white mb-[14px]">Investors</div>
          <div className="flex items-center gap-[8px] mb-[16px]">
            {(['investors', 'invested'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setInvSubTab(t)}
                className={`h-[32px] px-[14px] rounded-full text-[13px] font-semibold capitalize transition-colors cursor-pointer ${
                  invSubTab === t
                    ? 'bg-[#f8f9fd] text-[#0c111d]'
                    : 'bg-[#222c42] text-[#94a3b8] hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex-1 flex flex-col items-center justify-center text-center py-[20px]">
            <ConcentricRingsEmptySvg size={132} />
            <div className="mt-[18px] text-[13px] text-[#94a3b8]">
              There&apos;s nothing here yet.
            </div>
          </div>
        </div>
      </div>

      {/* Subscriptions Detailed Card */}
      <div className="mt-[16px] rounded-[16px] bg-[#182032] border border-[#242f46] overflow-hidden">
        <div className="px-[20px] py-[16px] flex items-center justify-between border-b border-[#242f46]">
          <h3 className="text-[15px] font-semibold text-white m-0">
            Subscriptions Detailed
          </h3>
          <div className="p-[3px] rounded-[8px] bg-[#101729] border border-[#263147] inline-flex items-center">
            {(['active', 'closed'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSubsTab(t)}
                className={`h-[30px] px-[14px] rounded-[6px] text-[12.5px] font-semibold capitalize transition-colors cursor-pointer ${
                  subsTab === t
                    ? 'bg-[#334155] text-white'
                    : 'text-[#94a3b8] hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <div className="py-[42px] flex flex-col items-center justify-center text-center">
          <ConcentricRingsEmptySvg size={132} />
          <div className="mt-[18px] text-[13px] text-[#94a3b8]">
            There&apos;s nothing here yet.
          </div>
        </div>
      </div>

      {/* Fees Details Card */}
      <div className="mt-[16px] rounded-[16px] bg-[#182032] border border-[#242f46] overflow-hidden">
        <div className="px-[20px] py-[16px] border-b border-[#242f46]">
          <h3 className="text-[15px] font-semibold text-white m-0">Fees Details</h3>
        </div>
        <div className="py-[42px] flex flex-col items-center justify-center text-center">
          <ConcentricRingsEmptySvg size={132} />
          <div className="mt-[18px] text-[13px] text-[#94a3b8]">
            There&apos;s nothing here yet.
          </div>
        </div>
      </div>

      {/* Floating 52x52 Blue '+' FAB at bottom-right (Matches step_93_shot_2.png) */}
      <button
        type="button"
        aria-label="Create New Strategy"
        title="Create Strategy"
        onClick={() => setCreateOpen(true)}
        className="fixed bottom-[24px] right-[24px] desktop:right-[28px] z-30 w-[52px] h-[52px] rounded-full bg-[#0b7eff] hover:bg-[#2e90fa] text-white shadow-xl flex items-center justify-center transition-colors cursor-pointer"
      >
        <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block" fill="none">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 4C12.5523 4 13 4.44772 13 5V11H19C19.5523 11 20 11.4477 20 12C20 12.5523 19.5523 13 19 13H13V19C13 19.5523 12.5523 20 12 20C11.4477 20 11 19.5523 11 19V13H5C4.44772 13 4 12.5523 4 12C4 11.4477 4.44772 11 5 11H11V5C11 4.44772 11.4477 4 12 4Z"
            fill="currentColor"
          />
        </svg>
      </button>

      {/* Create Strategy Modal */}
      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create Strategy"
          onClick={() => setCreateOpen(false)}
          className="fixed inset-0 z-[80] bg-black/60 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] rounded-[20px] bg-[#1a2236] border border-[#2a3650] p-[24px] shadow-2xl flex flex-col gap-[16px]"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-semibold text-white m-0">Create Strategy</h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setCreateOpen(false)}
                className="text-[#94a3b8] hover:text-white cursor-pointer"
              >
                <XClose24Icon className="w-[22px] h-[22px]" />
              </button>
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-[#cbd5e1] mb-[6px]">
                Strategy Name
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Gold Momentum Alpha"
                className="w-full h-[40px] rounded-[8px] bg-[#101729] border border-[#2d3850] px-[12px] text-[13.5px] text-white placeholder-[#64758b] focus:outline-none focus:border-[#2e90fa]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[12.5px] mb-[6px]">
                <span className="text-[#cbd5e1] font-medium">Performance Fee</span>
                <span className="text-white font-semibold tabular-nums">{newFee}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={50}
                step={5}
                value={newFee}
                onChange={(e) => setNewFee(Number(e.target.value))}
                className="w-full accent-[#2e90fa]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-[#cbd5e1] mb-[6px]">
                Min. Investment (USD)
              </label>
              <input
                type="number"
                min={50}
                step={50}
                value={newMinInv}
                onChange={(e) => setNewMinInv(e.target.value)}
                className="w-full h-[40px] rounded-[8px] bg-[#101729] border border-[#2d3850] px-[12px] text-[13.5px] text-white tabular-nums focus:outline-none focus:border-[#2e90fa]"
              />
            </div>

            <div className="flex items-center gap-[10px] pt-[4px]">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="flex-1 h-[40px] rounded-[8px] border border-[#b9c9df]/[0.4] text-white text-[13.5px] font-semibold hover:bg-white/[0.05] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 h-[40px] rounded-[8px] bg-[#1570ef] hover:bg-[#2e90fa] text-white text-[13.5px] font-semibold cursor-pointer"
              >
                Create
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
