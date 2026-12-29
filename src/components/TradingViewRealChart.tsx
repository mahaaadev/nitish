import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AreaSeries,
  BarSeries,
  BaselineSeries,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  LineSeries,
  LineStyle,
  PriceScaleMode,
  createChart,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type LogicalRange,
  type UTCTimestamp,
} from 'lightweight-charts';
import { BINANCE_SYMBOL_BY_ID, useLiveMarketFeed } from '../context/LiveMarketFeedContext';
import type { PortfolioPosition } from '../data/dashboardData';
import {
  MARKET_INSTRUMENTS,
  formatPrice,
  generateOhlcSeries,
  type MarketInstrument,
  type Timeframe,
} from '../data/marketsData';
import type { PendingOrderItem, PriceAlertItem } from '../types/navigation';
import {
  DEFAULT_CHART_DISPLAY_SETTINGS,
  DEFAULT_SYMBOL_STYLE_SETTINGS,
  TvCandleStyleToolbarControl,
  TvChartSettingsModal,
  type ChartDisplaySettings,
  type ChartScaleMode,
  type ChartStyleMode,
  type SymbolStyleSettings,
} from './tvCandleCatalog';
import {
  ColumnsSeriesView,
  GradientLineSeriesView,
  HighLowSeriesView,
  HlcAreaSeriesView,
  HlcBarsSeriesView,
  KagiSeriesView,
  PointAndFigureSeriesView,
  buildStyledCandles,
  computeATR14,
  extractPriceSource,
  hexToRgba,
  toHeikinAshiBars,
  toKagiColumns,
  toLineBreakBars,
  toPointAndFigureColumns,
  toRenkoBricks,
} from './tvCandleTransforms';
import {
  ALL_SUB_TOOLS_MAP,
  createDefaultStyleForTool,
  type ActiveToolId,
  type ChartAnchor,
  type ChartDrawing,
  type DrawingStyle,
  type DrawingToolId,
  type HideOptionsState,
  type MagnetStrength,
  type ViewportAnchor,
} from './tvDrawingCatalog';
import {
  extractClonedBars,
  hitTestDrawings,
  renderDrawingsCanvas,
  type ActiveDrawingCrosshair,
  type HitTestResult,
  type ScreenPoint,
} from './tvDrawingEngine';
import {
  BUILTIN_STUDIES_MAP,
  FAV_STUDIES_STORAGE_KEY,
  TvIndicatorsLibraryModal,
  TvInteractiveStudyRow,
  TvStudySettingsModal,
  USER_STUDY_TEMPLATES_KEY,
  createStudyInstance,
  deriveBarVolume,
  formatCompactVolume,
  mountStudiesOnChart,
  type ActiveStudyInstance,
  type BuiltInStudyId,
  type SavedStudyTemplate,
  type StudyReadoutPoint,
} from './tvIndicatorsEngine';
import {
  TvBarReplayToolbar,
  TvContextMenu,
  TvFloatingCanvasNav,
  TvGoToDatePopover,
  TvObjectTreeDrawer,
  TvSymbolAndCompareModal,
  TvTimelineEventsOverlay,
  TvTimezonePopover,
  downloadChartBarsAsCsv,
  formatBarTimestampInTz,
  formatClockForTimezone,
  formatCountdownToBarClose,
  getTimezoneById,
  type ActiveComparedSymbol,
  type CompareScalePlacement,
  type TvContextMenuState,
} from './tvInteractiveMenus';
import {
  TvFavoriteToolsBar,
  TvFloatingObjectToolbar,
  TvLeftDrawingRail,
  TvTextEditorModal,
  type DrawingOrderAction,
  type TextEditorDraftState,
} from './TvLeftDrawingRail';
import { TvTradingLinesOverlay } from './tvTradingLinesOverlay';

/* ==========================================================================
   Constants, Storage Keys & 22 TradingView Timeframes
   ========================================================================== */

const TV_FONT_FAMILY =
  "-apple-system, BlinkMacSystemFont, 'Trebuchet MS', Roboto, Ubuntu, sans-serif";
const UTC_PLUS_2_SEC = 7200;
const DRAWINGS_STORAGE_KEY = 'xm_tv_drawings_v1';
const FAV_TOOLS_STORAGE_KEY = 'xm_tv_fav_tools_v1';
const FAV_STYLES_STORAGE_KEY = 'xm_tv_fav_chart_styles_v1';
const FAV_TF_STORAGE_KEY = 'xm_tv_fav_timeframes_v1';
const NAMED_LAYOUTS_STORAGE_KEY = 'xm_tv_named_layouts_v1';

interface LiveBar {
  time: UTCTimestamp;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

type SplitLayoutMode = '1' | '2v' | '2h' | '3' | '4';

export type ExtendedTimeframe =
  | '1s'
  | '5s'
  | '15s'
  | '30s'
  | '1m'
  | '2m'
  | '3m'
  | '5m'
  | '10m'
  | '15m'
  | '30m'
  | '45m'
  | '1h'
  | '2h'
  | '3h'
  | '4h'
  | '1D'
  | '1W'
  | '1M'
  | '3M'
  | '6M'
  | '12M';

const INTERVAL_GROUPS: {
  section: string;
  items: { id: ExtendedTimeframe; label: string; baseTf: Timeframe; shortLegend: string }[];
}[] = [
  {
    section: 'SECONDS',
    items: [
      { id: '1s', label: '1 second', baseTf: '1m', shortLegend: '1S' },
      { id: '5s', label: '5 seconds', baseTf: '1m', shortLegend: '5S' },
      { id: '15s', label: '15 seconds', baseTf: '1m', shortLegend: '15S' },
      { id: '30s', label: '30 seconds', baseTf: '1m', shortLegend: '30S' },
    ],
  },
  {
    section: 'MINUTES',
    items: [
      { id: '1m', label: '1 minute', baseTf: '1m', shortLegend: '1' },
      { id: '2m', label: '2 minutes', baseTf: '1m', shortLegend: '2' },
      { id: '3m', label: '3 minutes', baseTf: '5m', shortLegend: '3' },
      { id: '5m', label: '5 minutes', baseTf: '5m', shortLegend: '5' },
      { id: '10m', label: '10 minutes', baseTf: '15m', shortLegend: '10' },
      { id: '15m', label: '15 minutes', baseTf: '15m', shortLegend: '15' },
      { id: '30m', label: '30 minutes', baseTf: '15m', shortLegend: '30' },
      { id: '45m', label: '45 minutes', baseTf: '1H', shortLegend: '45' },
    ],
  },
  {
    section: 'HOURS',
    items: [
      { id: '1h', label: '1 hour', baseTf: '1H', shortLegend: '60' },
      { id: '2h', label: '2 hours', baseTf: '1H', shortLegend: '120' },
      { id: '3h', label: '3 hours', baseTf: '4H', shortLegend: '180' },
      { id: '4h', label: '4 hours', baseTf: '4H', shortLegend: '240' },
    ],
  },
  {
    section: 'DAYS & MONTHS',
    items: [
      { id: '1D', label: '1 day', baseTf: '1D', shortLegend: '1D' },
      { id: '1W', label: '1 week', baseTf: '1W', shortLegend: '1W' },
      { id: '1M', label: '1 month', baseTf: '1W', shortLegend: '1M' },
      { id: '3M', label: '3 months', baseTf: '1W', shortLegend: '3M' },
      { id: '6M', label: '6 months', baseTf: '1W', shortLegend: '6M' },
      { id: '12M', label: '12 months', baseTf: '1W', shortLegend: '12M' },
    ],
  },
];

const ALL_INTERVALS = INTERVAL_GROUPS.flatMap((g) => g.items);

const BINANCE_TF_MAP: Record<ExtendedTimeframe, string> = {
  '1s': '1s',
  '5s': '1m',
  '15s': '1m',
  '30s': '1m',
  '1m': '1m',
  '2m': '1m',
  '3m': '3m',
  '5m': '5m',
  '10m': '15m',
  '15m': '15m',
  '30m': '30m',
  '45m': '30m',
  '1h': '1h',
  '2h': '2h',
  '3h': '4h',
  '4h': '4h',
  '1D': '1d',
  '1W': '1w',
  '1M': '1M',
  '3M': '1M',
  '6M': '1M',
  '12M': '1M',
};

const TF_SECONDS: Record<ExtendedTimeframe, number> = {
  '1s': 1,
  '5s': 5,
  '15s': 15,
  '30s': 30,
  '1m': 60,
  '2m': 120,
  '3m': 180,
  '5m': 300,
  '10m': 600,
  '15m': 900,
  '30m': 1800,
  '45m': 2700,
  '1h': 3600,
  '2h': 7200,
  '3h': 10800,
  '4h': 14400,
  '1D': 86400,
  '1W': 604800,
  '1M': 2592000,
  '3M': 7776000,
  '6M': 15552000,
  '12M': 31536000,
};

const RANGE_BUTTONS: { label: string; targetTf: ExtendedTimeframe; visibleBars: number }[] = [
  { label: '1H', targetTf: '1m', visibleBars: 60 },
  { label: '1D', targetTf: '5m', visibleBars: 144 },
  { label: '1W', targetTf: '15m', visibleBars: 160 },
  { label: '1M', targetTf: '1h', visibleBars: 160 },
  { label: '3M', targetTf: '4h', visibleBars: 160 },
  { label: '1Y', targetTf: '1D', visibleBars: 180 },
  { label: 'MAX', targetTf: '1W', visibleBars: 240 },
];

const COMPARE_PALETTE = ['#f59e0b', '#38bdf8', '#a855f7', '#ec4899', '#10b981'];

export interface ChartOverlayLine {
  id: string;
  price: number;
  label: string;
  color: string;
  style?: 'solid' | 'dashed' | 'dotted';
  category: 'position' | 'order' | 'level';
}

interface NamedChartLayout {
  id: string;
  name: string;
  updatedAt: number;
  timeframe: ExtendedTimeframe;
  chartStyle: ChartStyleMode;
  layoutMode: SplitLayoutMode;
  studies: ActiveStudyInstance[];
  displaySettings: ChartDisplaySettings;
  symbolSettings: SymbolStyleSettings;
}

function loadJsonArray<T>(key: string, fallback: T[] = []): T[] {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

function loadStoredDrawingsMap(): Record<string, ChartDrawing[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(DRAWINGS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, ChartDrawing[]>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveStoredDrawingsForSymbol(symbolId: string, list: ChartDrawing[]) {
  if (typeof window === 'undefined') return;
  try {
    const map = loadStoredDrawingsMap();
    map[symbolId] = list;
    window.localStorage.setItem(DRAWINGS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore quota
  }
}

interface PendingTextRequest {
  mode: 'create' | 'edit';
  drawing: ChartDrawing;
  title: string;
}

interface DragSession {
  drawingId: string;
  handleIndex: number | null;
  startClientX: number;
  startClientY: number;
  startAnchor: ChartAnchor | null;
  initialPointsScreen: {
    logical: number | null;
    y: number | null;
    anchor: ChartAnchor;
  }[];
  initialDrawing: ChartDrawing;
  moved: boolean;
}

/* ==========================================================================
   Individual TradingView Charting Library Pane (lightweight-charts v5 + Vector Canvas)
   ========================================================================== */

const EMPTY_POSITIONS: PortfolioPosition[] = [];
const EMPTY_PENDING_ORDERS: PendingOrderItem[] = [];
const EMPTY_PRICE_ALERTS: PriceAlertItem[] = [];

interface ChartPaneProps {
  paneIndex: number;
  isActivePane: boolean;
  showActiveRing: boolean;
  onActivate: (paneIdx: number) => void;
  getToolStyle: (toolId: DrawingToolId) => DrawingStyle;
  instrument: MarketInstrument;
  comparedSymbols: ActiveComparedSymbol[];
  timeframe: ExtendedTimeframe;
  legendShortTf: string;
  chartStyle: ChartStyleMode;
  activeStudies: ActiveStudyInstance[];
  scaleMode: ChartScaleMode;
  autoScale: boolean;
  onSelectScaleMode: (mode: ChartScaleMode) => void;
  onToggleAutoScale: () => void;
  onPatchDisplaySettings: (patch: Partial<ChartDisplaySettings>) => void;
  activeTool: ActiveToolId;
  selectedIconGlyph: string;
  magnetEnabled: boolean;
  magnetStrength: MagnetStrength;
  stayInDrawingMode: boolean;
  lockDrawings: boolean;
  hideOptions: HideOptionsState;
  drawings: ChartDrawing[];
  selectedDrawingId: string | null;
  onSelectDrawing: (id: string | null) => void;
  onCommitDrawing: (d: ChartDrawing, autoSelect?: boolean) => void;
  onLiveUpdateDrawing: (d: ChartDrawing) => void;
  onFinalizeDragMutation: (before: ChartDrawing, after: ChartDrawing) => void;
  onDeleteDrawing: (id: string) => void;
  onRequestTextEditor: (req: PendingTextRequest) => void;
  onSwitchToCrosshair: () => void;
  onPushZoomRange: (range: LogicalRange) => void;
  visibleBarTarget: number | null;
  displaySettings: ChartDisplaySettings;
  symbolSettings: SymbolStyleSettings;
  positionOverlay?: {
    entryPrice: number;
    label: string;
    isProfit: boolean;
  };
  extraPriceLines?: ChartOverlayLine[];
  symbolPositions: PortfolioPosition[];
  symbolPendingOrders: PendingOrderItem[];
  symbolPriceAlerts: PriceAlertItem[];
  orderQtyLabel: string;
  bars: LiveBar[];
  replaySelectMode: boolean;
  onPickReplayCutTime: (time: UTCTimestamp) => void;
  cursorLockedTime: UTCTimestamp | null;
  showQuickOverlay: boolean;
  onQuickOrder: (side: 'buy' | 'sell') => void;
  onOpenSymbolSearch: () => void;
  onCreateAlertAtPrice: (price: number) => void;
  onPlacePendingAtPrice: (side: 'buy' | 'sell', price: number) => void;
  onPrefillOrderAtPrice: (price: number) => void;
  onSetPositionTpSl?: (
    posId: string,
    patch: { tpPrice?: number | null; slPrice?: number | null }
  ) => void;
  onReversePosition?: (posId: string) => void;
  onClosePosition?: (posId: string) => void;
  onUpdatePendingOrder?: (
    ordId: string,
    patch: { triggerPrice?: string; orderType?: PendingOrderItem['orderType'] }
  ) => void;
  onCancelPendingOrder?: (ordId: string) => void;
  onUpdatePriceAlert?: (alertId: string, targetPrice: string) => void;
  onRemovePriceAlert?: (alertId: string) => void;
  onOpenContextMenu: (state: TvContextMenuState) => void;
  // Study legend callbacks
  onToggleStudyVisible: (instanceId: string) => void;
  onOpenStudySettings: (instanceId: string) => void;
  onDuplicateStudy: (study: ActiveStudyInstance) => void;
  onMoveStudyOrder: (instanceId: string, dir: -1 | 1) => void;
  onRemoveStudy: (instanceId: string) => void;
  // Multi-chart sync hooks
  onPaneCrosshairMove?: (paneIdx: number, time: UTCTimestamp | null, price: number | null) => void;
  onPaneLogicalRangeMove?: (paneIdx: number, range: LogicalRange) => void;
  onRegisterPaneApi?: (
    paneIdx: number,
    api: { chart: IChartApi | null; series: ISeriesApi<any> | null }
  ) => void;
  onReportActiveReadouts?: (
    bar: LiveBar | null,
    barIdx: number,
    byStudy: Record<string, StudyReadoutPoint[]>,
    fullMap: Record<string, Map<number, StudyReadoutPoint[]>>
  ) => void;
  overlayCanvasOutRef?: React.MutableRefObject<HTMLCanvasElement | null>;
  chartApiOutRef?: React.MutableRefObject<IChartApi | null>;
  onOpenChartEngineMenu?: () => void;
  onToast?: (msg: string) => void;
}

const LiveChartPane: React.FC<ChartPaneProps> = React.memo((props) => {
  const {
    paneIndex,
    isActivePane,
    showActiveRing,
    onActivate,
    getToolStyle,
    instrument,
    comparedSymbols,
    timeframe,
    legendShortTf,
    chartStyle,
    activeStudies,
    scaleMode,
    autoScale,
    onSelectScaleMode,
    onToggleAutoScale,
    onPatchDisplaySettings,
    activeTool,
    selectedIconGlyph,
    magnetEnabled,
    magnetStrength,
    stayInDrawingMode,
    lockDrawings,
    hideOptions,
    drawings,
    selectedDrawingId,
    onSelectDrawing,
    onCommitDrawing,
    onLiveUpdateDrawing,
    onFinalizeDragMutation,
    onDeleteDrawing,
    onRequestTextEditor,
    onSwitchToCrosshair,
    onPushZoomRange,
    visibleBarTarget,
    displaySettings,
    symbolSettings,
    positionOverlay,
    extraPriceLines = [],
    symbolPositions,
    symbolPendingOrders,
    symbolPriceAlerts,
    orderQtyLabel,
    bars,
    replaySelectMode,
    onPickReplayCutTime,
    cursorLockedTime,
    showQuickOverlay,
    onQuickOrder,
    onOpenSymbolSearch,
    onCreateAlertAtPrice,
    onPlacePendingAtPrice,
    onPrefillOrderAtPrice,
    onSetPositionTpSl,
    onReversePosition,
    onClosePosition,
    onUpdatePendingOrder,
    onCancelPendingOrder,
    onUpdatePriceAlert,
    onRemovePriceAlert,
    onOpenContextMenu,
    onToggleStudyVisible,
    onOpenStudySettings,
    onDuplicateStudy,
    onMoveStudyOrder,
    onRemoveStudy,
    onPaneCrosshairMove,
    onPaneLogicalRangeMove,
    onRegisterPaneApi,
    onReportActiveReadouts,
    overlayCanvasOutRef,
    chartApiOutRef,
    onOpenChartEngineMenu,
    onToast,
  } = props;

  const { getInstrument } = useLiveMarketFeed();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mainSeriesRef = useRef<ISeriesApi<any> | null>(null);
  const whitespaceSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const studiesCleanupRef = useRef<(() => void) | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const compareSeriesListRef = useRef<ISeriesApi<any>[]>([]);
  const posLineRef = useRef<IPriceLine | null>(null);
  const baselineGuideRef = useRef<IPriceLine | null>(null);
  const extraLinesRef = useRef<IPriceLine[]>([]);
  const bidAskLinesRef = useRef<IPriceLine[]>([]);
  const highLowLinesRef = useRef<IPriceLine[]>([]);
  const currentPriceLineRef = useRef<IPriceLine | null>(null);
  const lastBarRef = useRef<LiveBar | null>(null);
  const rawLastBarRef = useRef<LiveBar | null>(null);
  const rawLastKeyRef = useRef<string>('');
  const viewportInitKeyRef = useRef<string>('');
  const barsRef = useRef<LiveBar[]>(bars);
  barsRef.current = bars;
  const seriesBarsRef = useRef<LiveBar[]>(bars);
  const barsByTimeRef = useRef<Map<number, LiveBar>>(new Map());

  useMemo(() => {
    const map = new Map<number, LiveBar>();
    for (let i = 0; i < bars.length; i++) {
      map.set(bars[i].time, bars[i]);
    }
    barsByTimeRef.current = map;
  }, [bars]);

  const activeTz = useMemo(
    () => getTimezoneById(displaySettings.timezoneId),
    [displaySettings.timezoneId]
  );

  const effectiveDecimals =
    symbolSettings.precisionMode === 'default'
      ? instrument.decimals
      : Number(symbolSettings.precisionMode);

  const atr14 = useMemo(
    () => computeATR14(bars, effectiveDecimals),
    [bars, effectiveDecimals]
  );

  const paneKey = `${instrument.id}:${timeframe}`;
  const stepSec = TF_SECONDS[timeframe];

  const [hoverEntry, setHoverEntry] = useState<{ key: string; bar: LiveBar } | null>(null);
  const [liveBarEntry, setLiveBarEntry] = useState<{ key: string; bar: LiveBar } | null>(null);
  const [axisGearMenuOpen, setAxisGearMenuOpen] = useState(false);
  const [crosshairCursor, setCrosshairCursor] = useState<{
    x: number;
    y: number;
    price: number;
    time?: UTCTimestamp;
  } | null>(null);
  const [plusMenu, setPlusMenu] = useState<{ y: number; price: number } | null>(null);
  const [legendCollapsed, setLegendCollapsed] = useState(false);
  const [studyReadoutsMap, setStudyReadoutsMap] = useState<
    Record<string, Map<number, StudyReadoutPoint[]>>
  >({});
  const [layoutTick, setLayoutTick] = useState(0);
  const [pannedBack, setPannedBack] = useState(false);
  const [countdownText, setCountdownText] = useState(() =>
    formatCountdownToBarClose(stepSec)
  );
  const [hostSize, setHostSize] = useState<{ w: number; h: number }>({ w: 800, h: 520 });

  // Interactive drawing & editing state (high-frequency pointer motion runs in refs + rAF with 0 React re-renders)
  const [hoveredHit, setHoveredHit] = useState<HitTestResult | null>(null);
  const [hasEphemeralOverlay, setHasEphemeralOverlay] = useState(false);
  const [shiftHeld, setShiftHeld] = useState(false);
  const [isDraggingObject, setIsDraggingObject] = useState(false);

  const draftDrawingRef = useRef<ChartDrawing | null>(null);
  const freehandLiveTipRef = useRef<ChartAnchor | null>(null);
  const freehandLastKnotPxRef = useRef<ScreenPoint | null>(null);
  const cursorAnchorRef = useRef<ChartAnchor | null>(null);
  const liveDragDrawingRef = useRef<ChartDrawing | null>(null);
  const pendingCommittedDraftRef = useRef<ChartDrawing | null>(null);
  const ephemeralMeasureRef = useRef<ChartDrawing | null>(null);
  const ephemeralAnchoredRef = useRef<boolean>(false);
  const zoomMarqueeRef = useRef<{
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  } | null>(null);
  const dotCursorPosRef = useRef<ScreenPoint | null>(null);
  const laserTrailRef = useRef<ScreenPoint[]>([]);
  const activeDrawingCrosshairRef = useRef<ActiveDrawingCrosshair | null>(null);
  const rafPaintIdRef = useRef<number | null>(null);
  const layoutTickRafRef = useRef<number | null>(null);
  const crosshairRafRef = useRef<number | null>(null);
  const lastHoverSigRef = useRef<string>('');
  const lastCrosshairPxRef = useRef<{ x: number; y: number } | null>(null);
  const hasDomCoordinateOverlaysRef = useRef<boolean>(false);
  const paintDrawingsRef = useRef<() => void>(() => {});

  hasDomCoordinateOverlaysRef.current =
    symbolPositions.length > 0 ||
    symbolPendingOrders.length > 0 ||
    symbolPriceAlerts.length > 0 ||
    activeStudies.some((s) => BUILTIN_STUDIES_MAP[s.studyId]?.pane === 'sub') ||
    displaySettings.showCountdown ||
    displaySettings.showTimelineEvents;

  const isFreehandRef = useRef(false);
  const twoPtDragStartRef = useRef<{ x: number; y: number } | null>(null);
  const dragSessionRef = useRef<DragSession | null>(null);

  const scheduleCanvasPaint = useCallback(() => {
    if (rafPaintIdRef.current !== null) return;
    rafPaintIdRef.current = window.requestAnimationFrame(() => {
      rafPaintIdRef.current = null;
      paintDrawingsRef.current();
    });
  }, []);

  // Zero-frame synchronous paint for pointerdown/pointermove/pointerup so Brush & Drag track OS cursor at 0.0ms lag
  const paintDrawingsSync = useCallback(() => {
    if (rafPaintIdRef.current !== null) {
      window.cancelAnimationFrame(rafPaintIdRef.current);
      rafPaintIdRef.current = null;
    }
    paintDrawingsRef.current();
  }, []);

  const scheduleLayoutTick = useCallback(() => {
    if (!hasDomCoordinateOverlaysRef.current) return;
    if (layoutTickRafRef.current !== null) return;
    layoutTickRafRef.current = window.requestAnimationFrame(() => {
      layoutTickRafRef.current = null;
      setLayoutTick((n) => n + 1);
    });
  }, []);

  useEffect(() => {
    return () => {
      if (rafPaintIdRef.current !== null) {
        window.cancelAnimationFrame(rafPaintIdRef.current);
        rafPaintIdRef.current = null;
      }
      if (layoutTickRafRef.current !== null) {
        window.cancelAnimationFrame(layoutTickRafRef.current);
        layoutTickRafRef.current = null;
      }
      if (crosshairRafRef.current !== null) {
        window.cancelAnimationFrame(crosshairRafRef.current);
        crosshairRafRef.current = null;
      }
    };
  }, []);

  // Clear seamless bridge refs once committed React `drawings` array lands
  useEffect(() => {
    liveDragDrawingRef.current = null;
    if (
      pendingCommittedDraftRef.current &&
      drawings.some((d) => d.id === pendingCommittedDraftRef.current?.id)
    ) {
      pendingCommittedDraftRef.current = null;
    }
    scheduleCanvasPaint();
  }, [drawings, scheduleCanvasPaint]);

  useEffect(() => {
    if (paneIndex === 0 && overlayCanvasOutRef) {
      overlayCanvasOutRef.current = overlayCanvasRef.current;
    }
  }, [overlayCanvasOutRef, paneIndex]);

  useEffect(() => {
    if (!displaySettings.showCountdown) return;
    setCountdownText(formatCountdownToBarClose(stepSec));
    const timer = window.setInterval(() => {
      setCountdownText(formatCountdownToBarClose(stepSec));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [displaySettings.showCountdown, stepSec]);

  useEffect(() => {
    draftDrawingRef.current = null;
    freehandLiveTipRef.current = null;
    freehandLastKnotPxRef.current = null;
    cursorAnchorRef.current = null;
    zoomMarqueeRef.current = null;
    laserTrailRef.current = [];
    activeDrawingCrosshairRef.current = null;
    isFreehandRef.current = false;
    twoPtDragStartRef.current = null;
    scheduleCanvasPaint();
  }, [activeTool, scheduleCanvasPaint]);

  useEffect(() => {
    if (activeTool !== 'demonstration') return;
    const timer = window.setInterval(() => {
      if (laserTrailRef.current.length === 0) return;
      const drop = Math.max(1, Math.ceil(laserTrailRef.current.length * 0.22));
      laserTrailRef.current = laserTrailRef.current.slice(drop);
      scheduleCanvasPaint();
    }, 50);
    return () => window.clearInterval(timer);
  }, [activeTool, scheduleCanvasPaint]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setShiftHeld(true);
      if (e.key === 'Escape') {
        const draft = draftDrawingRef.current;
        if (draft) {
          if (
            (draft.kind === 'path' || draft.kind === 'polyline') &&
            draft.points.length >= 2
          ) {
            pendingCommittedDraftRef.current = draft;
            onCommitDrawing(draft, true);
          }
          draftDrawingRef.current = null;
          freehandLiveTipRef.current = null;
          freehandLastKnotPxRef.current = null;
          cursorAnchorRef.current = null;
          isFreehandRef.current = false;
          twoPtDragStartRef.current = null;
          scheduleCanvasPaint();
          return;
        }
        if (ephemeralMeasureRef.current || zoomMarqueeRef.current) {
          ephemeralMeasureRef.current = null;
          ephemeralAnchoredRef.current = false;
          zoomMarqueeRef.current = null;
          setHasEphemeralOverlay(false);
          scheduleCanvasPaint();
          return;
        }
        if (activeTool !== 'crosshair') {
          onSwitchToCrosshair();
        }
      }
      if (
        e.key === 'Enter' &&
        draftDrawingRef.current &&
        (draftDrawingRef.current.kind === 'path' ||
          draftDrawingRef.current.kind === 'polyline') &&
        draftDrawingRef.current.points.length >= 2
      ) {
        const finished = draftDrawingRef.current;
        pendingCommittedDraftRef.current = finished;
        draftDrawingRef.current = null;
        cursorAnchorRef.current = null;
        onCommitDrawing(finished, true);
        if (!stayInDrawingMode) onSwitchToCrosshair();
        scheduleCanvasPaint();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setShiftHeld(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    activeTool,
    onCommitDrawing,
    onSwitchToCrosshair,
    scheduleCanvasPaint,
    stayInDrawingMode,
  ]);

  // Exact analytical affine mapping for lightweight-charts TimeScale (avoids integer-only logicalToCoordinate rounding)
  const getTimeScaleMetrics = useCallback((): {
    x0: number;
    barSpacing: number;
  } | null => {
    const chart = chartRef.current;
    if (!chart) return null;
    const ts = chart.timeScale();
    const x0 = ts.logicalToCoordinate(0 as never);
    const x1 = ts.logicalToCoordinate(1 as never);
    if (x0 === null || x1 === null) return null;
    const barSpacing = Number(x1) - Number(x0);
    if (!Number.isFinite(barSpacing) || Math.abs(barSpacing) < 1e-6) return null;
    return { x0: Number(x0), barSpacing };
  }, []);

  const screenXToFloatLogical = useCallback(
    (x: number): number | null => {
      const m = getTimeScaleMetrics();
      if (!m) return null;
      return (x - m.x0) / m.barSpacing;
    },
    [getTimeScaleMetrics]
  );

  const floatLogicalToAnchorTime = useCallback(
    (floatLogical: number): { time: UTCTimestamp; fracTime: number } | null => {
      const arr =
        seriesBarsRef.current.length > 0 ? seriesBarsRef.current : barsRef.current;
      const n = arr.length;
      if (n === 0) return null;
      const dt = Math.max(
        1,
        stepSec || (n >= 2 ? arr[n - 1].time - arr[n - 2].time : 60)
      );
      if (n === 1 || floatLogical <= 0) {
        const ft = arr[0].time + floatLogical * dt;
        return {
          time: (floatLogical <= -0.5
            ? Math.round(ft)
            : arr[0].time) as UTCTimestamp,
          fracTime: ft,
        };
      }
      if (floatLogical >= n - 1) {
        const ft = arr[n - 1].time + (floatLogical - (n - 1)) * dt;
        return {
          time: (floatLogical >= n - 0.5
            ? Math.round(ft)
            : arr[n - 1].time) as UTCTimestamp,
          fracTime: ft,
        };
      }
      const i0 = Math.min(n - 2, Math.max(0, Math.floor(floatLogical)));
      const frac = floatLogical - i0;
      const t0 = arr[i0].time;
      const t1 = arr[i0 + 1].time;
      const ft = t0 + frac * (t1 - t0);
      const nearestIdx = Math.min(n - 1, Math.max(0, Math.round(floatLogical)));
      return {
        time: arr[nearestIdx].time,
        fracTime: ft,
      };
    },
    [stepSec]
  );

  const fracTimeToFloatLogical = useCallback(
    (ft: number): number | null => {
      const arr =
        seriesBarsRef.current.length > 0 ? seriesBarsRef.current : barsRef.current;
      const n = arr.length;
      if (n === 0) return null;
      const dt = Math.max(
        1,
        stepSec || (n >= 2 ? arr[n - 1].time - arr[n - 2].time : 60)
      );
      if (n === 1 || ft <= arr[0].time) {
        return (ft - arr[0].time) / dt;
      }
      if (ft >= arr[n - 1].time) {
        return n - 1 + (ft - arr[n - 1].time) / dt;
      }
      let lo = 0;
      let hi = n - 2;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (arr[mid + 1].time < ft) {
          lo = mid + 1;
        } else if (arr[mid].time > ft) {
          hi = mid - 1;
        } else {
          const span = arr[mid + 1].time - arr[mid].time;
          const frac = span > 0 ? (ft - arr[mid].time) / span : 0;
          return mid + frac;
        }
      }
      const clamped = Math.min(n - 2, Math.max(0, lo));
      const span = arr[clamped + 1].time - arr[clamped].time;
      return clamped + (span > 0 ? (ft - arr[clamped].time) / span : 0);
    },
    [stepSec]
  );

  const anchorToScreen = useCallback(
    (a: ChartAnchor): ScreenPoint | null => {
      const chart = chartRef.current;
      const series = mainSeriesRef.current;
      if (!chart || !series) return null;
      const y = series.priceToCoordinate(a.price);
      if (y === null) return null;

      const ft =
        typeof a.fracTime === 'number' && Number.isFinite(a.fracTime)
          ? a.fracTime
          : a.time;
      const metrics = getTimeScaleMetrics();
      const floatLogical = metrics ? fracTimeToFloatLogical(ft) : null;
      if (metrics && floatLogical !== null && Number.isFinite(floatLogical)) {
        return {
          x: metrics.x0 + floatLogical * metrics.barSpacing,
          y,
        };
      }

      const ts = chart.timeScale();
      const x = ts.timeToCoordinate(a.time);
      if (x === null) return null;
      return { x, y };
    },
    [fracTimeToFloatLogical, getTimeScaleMetrics]
  );

  const priceToScreenY = useCallback((p: number): number | null => {
    const series = mainSeriesRef.current;
    if (!series) return null;
    return series.priceToCoordinate(p);
  }, []);

  const screenYToPrice = useCallback((y: number): number | null => {
    const series = mainSeriesRef.current;
    if (!series) return null;
    const val = series.coordinateToPrice(y);
    return val !== null && Number.isFinite(Number(val)) ? Number(val) : null;
  }, []);

  const timeToScreenX = useCallback((t: UTCTimestamp): number | null => {
    return chartRef.current?.timeScale().timeToCoordinate(t) ?? null;
  }, []);

  const timeOffsetToScreenX = useCallback(
    (baseTime: UTCTimestamp, barCountOffset: number): number | null => {
      const chart = chartRef.current;
      if (!chart) return null;
      const targetTime = (baseTime + barCountOffset * stepSec) as UTCTimestamp;
      const ts = chart.timeScale();
      let x = ts.timeToCoordinate(targetTime);
      if (x === null) {
        const arr = barsRef.current;
        if (arr.length >= 2) {
          const dt = Math.max(1, arr[arr.length - 1].time - arr[arr.length - 2].time);
          const lastIdx = arr.length - 1;
          const logical = lastIdx + (targetTime - arr[lastIdx].time) / dt;
          x = ts.logicalToCoordinate(logical as never);
        }
      }
      return x;
    },
    [stepSec]
  );

  const getMainPlotDimensions = useCallback(() => {
    const chart = chartRef.current;
    const scaleSide = displaySettings.scalePlacement;
    const scaleW = chart ? chart.priceScale(scaleSide).width() : 68;
    const mainPaneH =
      chart && chart.panes().length > 0
        ? chart.panes()[0].getHeight()
        : Math.max(120, hostSize.h - 28);
    return {
      plotW: Math.max(20, hostSize.w - scaleW),
      plotH: Math.max(40, mainPaneH),
      scaleW,
    };
  }, [displaySettings.scalePlacement, hostSize.h, hostSize.w]);

  const paintDrawings = useCallback(() => {
    const canvas = overlayCanvasRef.current;
    const chart = chartRef.current;
    const series = mainSeriesRef.current;
    if (!canvas || !chart || !series) return;

    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, canvas.clientWidth || Math.round(canvas.getBoundingClientRect().width));
    const h = Math.max(1, canvas.clientHeight || Math.round(canvas.getBoundingClientRect().height));
    const targetW = Math.round(w * dpr);
    const targetH = Math.round(h * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const scaleSide = displaySettings.scalePlacement;
    const priceScaleWidth = chart.priceScale(scaleSide).width();
    const plotW = Math.max(10, w - priceScaleWidth);
    const mainPaneH =
      chart.panes().length > 0 ? chart.panes()[0].getHeight() : Math.max(10, h - 28);
    const plotH = Math.max(10, mainPaneH);

    // Locked vertical cursor line by time OR Bar Replay scissor preview line
    if (cursorLockedTime !== null) {
      const lx = chart.timeScale().timeToCoordinate(cursorLockedTime);
      if (lx !== null && lx >= 0 && lx <= plotW) {
        ctx.save();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.25;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, plotH);
        ctx.stroke();
        ctx.restore();
      }
    }
    if (replaySelectMode && crosshairCursor) {
      ctx.save();
      ctx.fillStyle = 'rgba(41, 98, 255, 0.12)';
      ctx.fillRect(crosshairCursor.x, 0, Math.max(0, plotW - crosshairCursor.x), plotH);
      ctx.strokeStyle = '#2962ff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(crosshairCursor.x, 0);
      ctx.lineTo(crosshairCursor.x, plotH);
      ctx.stroke();
      ctx.restore();
    }

    const activeDraft = draftDrawingRef.current;
    const liveTip = freehandLiveTipRef.current;
    const curAnchor = cursorAnchorRef.current;
    let previewDraft: ChartDrawing | null = null;
    if (activeDraft && !hideOptions.drawings) {
      const isFree =
        activeDraft.kind === 'brush' || activeDraft.kind === 'highlighter';
      const pts = isFree
        ? liveTip
          ? [...activeDraft.points, liveTip]
          : activeDraft.points
        : curAnchor
          ? [...activeDraft.points, curAnchor]
          : activeDraft.points;
      previewDraft = { ...activeDraft, points: pts };
    }

    const liveOverride = liveDragDrawingRef.current;
    const pendingCommit = pendingCommittedDraftRef.current;
    let effectiveDrawings: ChartDrawing[] = hideOptions.drawings ? [] : drawings;
    if (!hideOptions.drawings && liveOverride) {
      effectiveDrawings = effectiveDrawings.map((d) =>
        d.id === liveOverride.id ? liveOverride : d
      );
    }
    if (
      !hideOptions.drawings &&
      pendingCommit &&
      !effectiveDrawings.some((d) => d.id === pendingCommit.id)
    ) {
      effectiveDrawings = [...effectiveDrawings, pendingCommit];
    }

    const guideMode =
      activeTool === 'horz-cursor'
        ? 'horz'
        : activeTool === 'vert-cursor'
          ? 'vert'
          : null;

    renderDrawingsCanvas({
      ctx,
      fullW: w,
      fullH: h,
      plotW,
      plotH,
      toXY: anchorToScreen,
      priceToY: priceToScreenY,
      timeOffsetToX: timeOffsetToScreenX,
      bars: barsRef.current,
      stepSec,
      currentTfSec: stepSec,
      decimals: effectiveDecimals,
      formatPriceFn: formatPrice,
      drawings: effectiveDrawings,
      draftDrawing: previewDraft,
      ephemeralMeasure: ephemeralMeasureRef.current,
      selectedId: selectedDrawingId,
      hoveredId: hoveredHit?.drawingId ?? null,
      isEraserMode: activeTool === 'eraser' || activeTool === 'magic-eraser',
      zoomMarquee: zoomMarqueeRef.current,
      dotCursorPos:
        activeTool === 'dot' || guideMode !== null
          ? dotCursorPosRef.current
          : null,
      cursorGuideMode: guideMode,
      laserTrail: activeTool === 'demonstration' ? laserTrailRef.current : [],
      activeDrawingCrosshair: activeDrawingCrosshairRef.current,
    });
  }, [
    activeTool,
    anchorToScreen,
    crosshairCursor,
    cursorLockedTime,
    displaySettings.scalePlacement,
    drawings,
    effectiveDecimals,
    hideOptions.drawings,
    hoveredHit?.drawingId,
    priceToScreenY,
    replaySelectMode,
    selectedDrawingId,
    stepSec,
    timeOffsetToScreenX,
  ]);
  paintDrawingsRef.current = paintDrawings;

  // Mount lightweight-charts instance
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const bgOpt =
      displaySettings.canvasBgType === 'gradient'
        ? {
            type: ColorType.VerticalGradient,
            topColor: displaySettings.canvasBgColor,
            bottomColor: displaySettings.canvasBgGradientEnd,
          }
        : {
            type: ColorType.Solid,
            color: displaySettings.canvasBgColor,
          };

    const isIntraday = !['1D', '1W', '1M', '3M', '6M', '12M'].includes(timeframe);
    const isSeconds = ['1s', '5s', '15s', '30s'].includes(timeframe);

    const chart = createChart(el, {
      layout: {
        background: bgOpt,
        textColor: '#d1d4dc',
        fontFamily: TV_FONT_FAMILY,
        fontSize: 12,
        attributionLogo: false,
      },
      localization: {
        priceFormatter: (p: number) => formatPrice(p, effectiveDecimals),
        timeFormatter: (time: number) =>
          formatBarTimestampInTz(time, activeTz, isIntraday),
      },
      grid: {
        vertLines: {
          color: displaySettings.showGrid ? displaySettings.vertGridColor : 'transparent',
        },
        horzLines: {
          color: displaySettings.showGrid ? displaySettings.horzGridColor : 'transparent',
        },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: hexToRgba(displaySettings.crosshairColor, 0.65),
          width: 1,
          style: LineStyle.LargeDashed,
          labelBackgroundColor: '#3c3c3c',
        },
        horzLine: {
          color: hexToRgba(displaySettings.crosshairColor, 0.65),
          width: 1,
          style: LineStyle.LargeDashed,
          labelBackgroundColor: '#3c3c3c',
        },
      },
      rightPriceScale: {
        visible: displaySettings.scalePlacement === 'right',
        borderVisible: false,
        invertScale: displaySettings.invertScale,
        scaleMargins: {
          top: displaySettings.marginTopPct / 100,
          bottom: displaySettings.marginBottomPct / 100,
        },
        minimumWidth: 68,
        tickMarkDensity: 2.25,
      },
      leftPriceScale: {
        visible: displaySettings.scalePlacement === 'left',
        borderVisible: false,
        invertScale: displaySettings.invertScale,
        scaleMargins: {
          top: displaySettings.marginTopPct / 100,
          bottom: displaySettings.marginBottomPct / 100,
        },
        minimumWidth: 68,
      },
      timeScale: {
        borderVisible: false,
        timeVisible: isIntraday,
        secondsVisible: isSeconds,
        rightOffset: displaySettings.rightOffsetBars,
        barSpacing: 6,
        allowShiftVisibleRangeOnWhitespaceReplacement: true,
      },
      width: Math.max(200, el.clientWidth),
      height: Math.max(180, el.clientHeight),
    });

    const priceFormat = {
      type: 'price' as const,
      precision: effectiveDecimals,
      minMove: Math.pow(10, -effectiveDecimals),
    };
    const targetScaleId = displaySettings.scalePlacement;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let mainSeries: ISeriesApi<any>;
    if (
      chartStyle === 'line' ||
      chartStyle === 'line-markers' ||
      chartStyle === 'step-line'
    ) {
      mainSeries = chart.addCustomSeries(
        new GradientLineSeriesView({
          mode: chartStyle,
          topColor: symbolSettings.lineColor,
          bottomColor: symbolSettings.lineGradientEndColor,
          useGradient: symbolSettings.lineUseGradient,
          lineWidth: symbolSettings.lineWidth,
        }),
        {
          priceScaleId: targetScaleId,
          priceFormat,
          lastValueVisible: false,
          priceLineVisible: false,
          color: symbolSettings.lineColor,
        }
      );
    } else if (chartStyle === 'area') {
      mainSeries = chart.addSeries(AreaSeries, {
        priceScaleId: targetScaleId,
        lineColor: symbolSettings.areaLineColor,
        topColor: symbolSettings.areaShowFill
          ? hexToRgba(symbolSettings.areaLineColor, 0.28)
          : 'rgba(15, 23, 42, 0)',
        bottomColor: 'rgba(15, 23, 42, 0)',
        lineWidth: symbolSettings.areaLineWidth,
        priceFormat,
        lastValueVisible: false,
        priceLineVisible: false,
      });
    } else if (chartStyle === 'hlc-area') {
      mainSeries = chart.addCustomSeries(
        new HlcAreaSeriesView({
          highColor: symbolSettings.hlcHighColor,
          lowColor: symbolSettings.hlcLowColor,
          closeColor: symbolSettings.hlcCloseColor,
          showFill: symbolSettings.hlcShowFill,
        }),
        {
          priceScaleId: targetScaleId,
          priceFormat,
          lastValueVisible: false,
          priceLineVisible: false,
          color: symbolSettings.hlcCloseColor,
        }
      );
    } else if (chartStyle === 'baseline') {
      mainSeries = chart.addSeries(BaselineSeries, {
        priceScaleId: targetScaleId,
        baseValue: { type: 'price', price: instrument.bid },
        topLineColor: symbolSettings.baselineTopColor,
        topFillColor1: symbolSettings.baselineFillTop
          ? hexToRgba(symbolSettings.baselineTopColor, 0.24)
          : 'rgba(15, 23, 42, 0)',
        topFillColor2: symbolSettings.baselineFillTop
          ? hexToRgba(symbolSettings.baselineTopColor, 0.03)
          : 'rgba(15, 23, 42, 0)',
        bottomLineColor: symbolSettings.baselineBottomColor,
        bottomFillColor1: symbolSettings.baselineFillBottom
          ? hexToRgba(symbolSettings.baselineBottomColor, 0.03)
          : 'rgba(15, 23, 42, 0)',
        bottomFillColor2: symbolSettings.baselineFillBottom
          ? hexToRgba(symbolSettings.baselineBottomColor, 0.24)
          : 'rgba(15, 23, 42, 0)',
        lineWidth: 2,
        priceFormat,
        lastValueVisible: false,
        priceLineVisible: false,
      });
    } else if (chartStyle === 'bars') {
      mainSeries = chart.addSeries(BarSeries, {
        priceScaleId: targetScaleId,
        upColor: symbolSettings.bodyUpColor,
        downColor: symbolSettings.bodyDownColor,
        thinBars: symbolSettings.thinBars,
        priceFormat,
        lastValueVisible: false,
        priceLineVisible: false,
      });
    } else if (chartStyle === 'hlc-bars') {
      mainSeries = chart.addCustomSeries(
        new HlcBarsSeriesView(symbolSettings.hlcBarColor, symbolSettings.thinBars),
        {
          priceScaleId: targetScaleId,
          priceFormat,
          lastValueVisible: false,
          priceLineVisible: false,
          color: symbolSettings.hlcBarColor,
        }
      );
    } else if (chartStyle === 'columns') {
      mainSeries = chart.addCustomSeries(
        new ColumnsSeriesView(symbolSettings.columnUpColor, symbolSettings.columnDownColor),
        {
          priceScaleId: targetScaleId,
          priceFormat,
          lastValueVisible: false,
          priceLineVisible: false,
          color: symbolSettings.columnUpColor,
        }
      );
    } else if (chartStyle === 'high-low') {
      mainSeries = chart.addCustomSeries(
        new HighLowSeriesView(symbolSettings.highLowColor),
        {
          priceScaleId: targetScaleId,
          priceFormat,
          lastValueVisible: false,
          priceLineVisible: false,
          color: symbolSettings.highLowColor,
        }
      );
    } else if (chartStyle === 'kagi') {
      mainSeries = chart.addCustomSeries(
        new KagiSeriesView(symbolSettings.bodyUpColor, symbolSettings.bodyDownColor),
        {
          priceScaleId: targetScaleId,
          priceFormat,
          lastValueVisible: false,
          priceLineVisible: false,
          color: symbolSettings.bodyUpColor,
        }
      );
    } else if (chartStyle === 'pnf') {
      mainSeries = chart.addCustomSeries(
        new PointAndFigureSeriesView(
          symbolSettings.bodyUpColor,
          symbolSettings.bodyDownColor
        ),
        {
          priceScaleId: targetScaleId,
          priceFormat,
          lastValueVisible: false,
          priceLineVisible: false,
          color: symbolSettings.bodyUpColor,
        }
      );
    } else {
      mainSeries = chart.addSeries(CandlestickSeries, {
        priceScaleId: targetScaleId,
        upColor: symbolSettings.bodyUpColor,
        downColor: symbolSettings.bodyDownColor,
        borderUpColor: symbolSettings.borderUpColor,
        borderDownColor: symbolSettings.borderDownColor,
        wickVisible:
          symbolSettings.showWicks &&
          chartStyle !== 'renko' &&
          chartStyle !== 'line-break',
        wickUpColor: symbolSettings.wickUpColor,
        wickDownColor: symbolSettings.wickDownColor,
        priceFormat,
        lastValueVisible: false,
        priceLineVisible: false,
      });
    }

    currentPriceLineRef.current = mainSeries.createPriceLine({
      price: instrument.bid,
      color: displaySettings.showPriceLine ? '#ffffff' : 'transparent',
      lineWidth: 1,
      lineStyle: LineStyle.Dotted,
      axisLabelVisible: displaySettings.showPriceLine,
      axisLabelColor: '#ffffff',
      axisLabelTextColor: '#131722',
      title: '',
    });

    const whitespaceSeries = chart.addSeries(LineSeries, {
      visible: false,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });

    chartRef.current = chart;
    if (paneIndex === 0 && chartApiOutRef) {
      chartApiOutRef.current = chart;
    }
    mainSeriesRef.current = mainSeries;
    whitespaceSeriesRef.current = whitespaceSeries;
    onRegisterPaneApi?.(paneIndex, { chart, series: mainSeries });

    let pendingCrosshair: {
      x: number;
      y: number;
      price: number;
      time?: UTCTimestamp;
    } | null = null;
    let pendingHover: { key: string; bar: LiveBar } | null = null;
    let hasPendingCrosshair = false;
    let hasPendingHover = false;

    const flushCrosshairUi = () => {
      crosshairRafRef.current = null;
      if (hasPendingCrosshair) {
        hasPendingCrosshair = false;
        const nextC = pendingCrosshair;
        if (!nextC) {
          if (lastCrosshairPxRef.current !== null) {
            lastCrosshairPxRef.current = null;
            setCrosshairCursor(null);
          }
        } else {
          const rx = Math.round(nextC.x);
          const ry = Math.round(nextC.y);
          const prevPx = lastCrosshairPxRef.current;
          if (!prevPx || Math.abs(prevPx.y - ry) >= 1 || Math.abs(prevPx.x - rx) >= 2) {
            lastCrosshairPxRef.current = { x: rx, y: ry };
            setCrosshairCursor(nextC);
          }
        }
      }
      if (hasPendingHover) {
        hasPendingHover = false;
        const nextH = pendingHover;
        const sig = nextH ? `${nextH.key}:${nextH.bar.time}:${nextH.bar.close}` : '';
        if (sig !== lastHoverSigRef.current) {
          lastHoverSigRef.current = sig;
          setHoverEntry(nextH);
        }
      }
    };

    const queueCrosshairUi = () => {
      if (crosshairRafRef.current !== null) return;
      crosshairRafRef.current = window.requestAnimationFrame(flushCrosshairUi);
    };

    chart.subscribeCrosshairMove((param) => {
      if (isFreehandRef.current || dragSessionRef.current) return;

      let syncedPrice: number | null = null;
      if (param.point && el) {
        const mainH = chart.panes()[0]?.getHeight() ?? Math.max(20, el.clientHeight - 28);
        const liveScaleW = chart.priceScale(displaySettings.scalePlacement).width() || 68;
        const plotW = Math.max(20, el.clientWidth - liveScaleW);
        if (
          param.point.x >= 0 &&
          param.point.x <= plotW &&
          param.point.y >= 8 &&
          param.point.y <= mainH - 8
        ) {
          const pVal = mainSeries.coordinateToPrice(param.point.y);
          if (pVal !== null && Number.isFinite(Number(pVal))) {
            syncedPrice = Number(pVal);
            pendingCrosshair = {
              x: param.point.x,
              y: param.point.y,
              price: syncedPrice,
              time: param.time as UTCTimestamp | undefined,
            };
          } else {
            pendingCrosshair = null;
          }
        } else {
          pendingCrosshair = null;
        }
      } else {
        pendingCrosshair = null;
      }
      hasPendingCrosshair = true;

      onPaneCrosshairMove?.(
        paneIndex,
        (param.time as UTCTimestamp | undefined) ?? null,
        syncedPrice
      );

      if (!param.time || !param.seriesData) {
        pendingHover = null;
        hasPendingHover = true;
        queueCrosshairUi();
        return;
      }
      const d = param.seriesData.get(mainSeries) as
        | {
            time: UTCTimestamp;
            open?: number;
            high?: number;
            low?: number;
            close?: number;
            value?: number;
          }
        | undefined;
      if (!d || typeof d !== 'object') {
        pendingHover = null;
        hasPendingHover = true;
        queueCrosshairUi();
        return;
      }
      const rawMatch = barsByTimeRef.current.get(param.time as number);
      if (
        typeof d.open === 'number' &&
        typeof d.high === 'number' &&
        typeof d.low === 'number' &&
        typeof d.close === 'number'
      ) {
        pendingHover = {
          key: `${instrument.id}:${timeframe}`,
          bar: {
            time: d.time,
            open: d.open,
            high: d.high,
            low: d.low,
            close: d.close,
            volume: rawMatch?.volume,
          },
        };
      } else if (typeof d.value === 'number') {
        pendingHover = {
          key: `${instrument.id}:${timeframe}`,
          bar: rawMatch
            ? { ...rawMatch, close: d.value }
            : {
                time: param.time as UTCTimestamp,
                open: d.value,
                high: d.value,
                low: d.value,
                close: d.value,
              },
        };
      }
      hasPendingHover = true;
      queueCrosshairUi();
    });

    chart.timeScale().subscribeVisibleLogicalRangeChange((range) => {
      if (range) {
        onPaneLogicalRangeMove?.(paneIndex, range);
        const total = barsRef.current.length;
        const nextPanned = total > 0 && range.to < total - 6;
        setPannedBack((prev) => (prev === nextPanned ? prev : nextPanned));
      }
      // Paint vector drawings synchronously in the exact same VSync frame as candlesticks (0-frame lag!)
      paintDrawingsRef.current();
      scheduleLayoutTick();
    });

    setHostSize({ w: el.clientWidth, h: el.clientHeight });
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        const nw = Math.floor(rect.width);
        const nh = Math.floor(rect.height);
        setHostSize((prev) => (prev.w === nw && prev.h === nh ? prev : { w: nw, h: nh }));
        chart.applyOptions({ width: nw, height: nh });
        paintDrawingsRef.current();
        scheduleLayoutTick();
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      studiesCleanupRef.current?.();
      studiesCleanupRef.current = null;
      onRegisterPaneApi?.(paneIndex, { chart: null, series: null });
      if (paneIndex === 0 && chartApiOutRef && chartApiOutRef.current === chart) {
        chartApiOutRef.current = null;
      }
      chart.remove();
      chartRef.current = null;
      mainSeriesRef.current = null;
      whitespaceSeriesRef.current = null;
      compareSeriesListRef.current = [];
      posLineRef.current = null;
      baselineGuideRef.current = null;
      extraLinesRef.current = [];
      bidAskLinesRef.current = [];
      highLowLinesRef.current = [];
      currentPriceLineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeTz,
    chartStyle,
    displaySettings.canvasBgColor,
    displaySettings.canvasBgGradientEnd,
    displaySettings.canvasBgType,
    displaySettings.crosshairColor,
    displaySettings.horzGridColor,
    displaySettings.invertScale,
    displaySettings.marginBottomPct,
    displaySettings.marginTopPct,
    displaySettings.rightOffsetBars,
    displaySettings.scalePlacement,
    displaySettings.showGrid,
    displaySettings.showPriceLine,
    displaySettings.vertGridColor,
    effectiveDecimals,
    instrument.id,
    paneIndex,
    symbolSettings,
    timeframe,
  ]);

  // Synchronize crosshair line visibility with Cursor mode
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const hideBoth = activeTool === 'arrow' || activeTool === 'demonstration';
    const hideVert = hideBoth || activeTool === 'horz-cursor';
    const hideHorz = hideBoth || activeTool === 'vert-cursor';
    chart.applyOptions({
      crosshair: {
        mode: hideBoth ? CrosshairMode.Hidden : CrosshairMode.Normal,
        vertLine: { visible: !hideVert, labelVisible: !hideVert },
        horzLine: { visible: !hideHorz, labelVisible: !hideHorz },
      },
    });
  }, [activeTool]);

  useEffect(() => {
    paintDrawings();
  }, [paintDrawings]);

  // Apply scaleMode (normal / percent / indexed100 / log), autoScale & invertScale (NEVER depends on paintDrawings)
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const mode =
      scaleMode === 'percent'
        ? PriceScaleMode.Percentage
        : scaleMode === 'indexed100'
          ? PriceScaleMode.IndexedTo100
          : scaleMode === 'log'
            ? PriceScaleMode.Logarithmic
            : PriceScaleMode.Normal;
    const targetSide = displaySettings.scalePlacement;
    chart.priceScale(targetSide).applyOptions({
      mode,
      autoScale: displaySettings.lockPriceToBarRatio ? false : autoScale,
      invertScale: displaySettings.invertScale,
    });
    paintDrawingsRef.current();
    scheduleLayoutTick();
  }, [
    scaleMode,
    autoScale,
    displaySettings.invertScale,
    displaySettings.lockPriceToBarRatio,
    displaySettings.scalePlacement,
    scheduleLayoutTick,
  ]);

  const populateSeriesData = useCallback(
    (sourceBars: LiveBar[]): LiveBar[] => {
      const main = mainSeriesRef.current;
      if (!main || sourceBars.length === 0) return sourceBars;
      const bucketSec = TF_SECONDS[timeframe];

      if (baselineGuideRef.current) {
        try {
          main.removePriceLine(baselineGuideRef.current);
        } catch {
          // ignore
        }
        baselineGuideRef.current = null;
      }

      if (
        chartStyle === 'line' ||
        chartStyle === 'line-markers' ||
        chartStyle === 'step-line'
      ) {
        main.setData(
          sourceBars.map((b) => ({
            time: b.time,
            open: b.open,
            high: b.high,
            low: b.low,
            close: b.close,
            value: extractPriceSource(b, symbolSettings.priceSource),
          }))
        );
        return sourceBars;
      }

      if (chartStyle === 'area') {
        main.setData(
          sourceBars.map((b) => ({
            time: b.time,
            value: extractPriceSource(b, symbolSettings.priceSource),
          }))
        );
        return sourceBars;
      }

      if (chartStyle === 'baseline') {
        const recentWindow = sourceBars.slice(-140);
        const vals = recentWindow.map((b) =>
          extractPriceSource(b, symbolSettings.priceSource)
        );
        const minV = Math.min(...vals);
        const maxV = Math.max(...vals);
        const basePrice =
          minV + (symbolSettings.baselinePercent / 100) * Math.max(0, maxV - minV);
        main.applyOptions({ baseValue: { type: 'price', price: basePrice } });
        main.setData(
          sourceBars.map((b) => ({
            time: b.time,
            value: extractPriceSource(b, symbolSettings.priceSource),
          }))
        );
        baselineGuideRef.current = main.createPriceLine({
          price: basePrice,
          color: 'rgba(148, 163, 184, 0.45)',
          lineWidth: 1,
          lineStyle: LineStyle.Dotted,
          axisLabelVisible: false,
          title: '',
        });
        return sourceBars;
      }

      if (chartStyle === 'bars') {
        main.setData(
          sourceBars.map((b, idx) => {
            const isUp = symbolSettings.colorBasedOnPrevClose
              ? idx === 0
                ? b.close >= b.open
                : b.close >= sourceBars[idx - 1].close
              : b.close >= b.open;
            return {
              time: b.time,
              open: b.open,
              high: b.high,
              low: b.low,
              close: b.close,
              color: isUp ? symbolSettings.bodyUpColor : symbolSettings.bodyDownColor,
            };
          })
        );
        return sourceBars;
      }

      if (
        chartStyle === 'hlc-bars' ||
        chartStyle === 'hlc-area' ||
        chartStyle === 'high-low'
      ) {
        main.setData(
          sourceBars.map((b) => ({
            time: b.time,
            open: b.open,
            high: b.high,
            low: b.low,
            close: b.close,
          }))
        );
        return sourceBars;
      }

      if (chartStyle === 'columns') {
        main.setData(
          sourceBars.map((b, idx) => ({
            time: b.time,
            open: b.open,
            high: b.high,
            low: b.low,
            close: b.close,
            isUp: idx === 0 ? b.close >= b.open : b.close >= sourceBars[idx - 1].close,
          }))
        );
        return sourceBars;
      }

      if (chartStyle === 'kagi') {
        const kagiCols = toKagiColumns(sourceBars, atr14, bucketSec);
        main.setData(kagiCols);
        return kagiCols.map((k) => ({
          time: k.time,
          open: k.open,
          high: k.high,
          low: k.low,
          close: k.close,
        }));
      }

      if (chartStyle === 'pnf') {
        const pnfCols = toPointAndFigureColumns(
          sourceBars,
          atr14,
          symbolSettings.pnfReversalBoxes,
          bucketSec
        );
        main.setData(pnfCols);
        return pnfCols.map((p) => ({
          time: p.time,
          open: p.open,
          high: p.high,
          low: p.low,
          close: p.close,
        }));
      }

      let targetBars: LiveBar[] = sourceBars;
      if (chartStyle === 'heikin') {
        targetBars = toHeikinAshiBars(sourceBars);
      } else if (chartStyle === 'renko') {
        targetBars = toRenkoBricks(sourceBars, atr14, bucketSec);
      } else if (chartStyle === 'line-break') {
        targetBars = toLineBreakBars(
          sourceBars,
          symbolSettings.lineBreakCount,
          bucketSec
        );
      }

      main.setData(buildStyledCandles(targetBars, chartStyle, symbolSettings));
      return targetBars;
    },
    [atr14, chartStyle, symbolSettings, timeframe]
  );

  // 1. Load historical bars & initialize viewport ONLY on genuine symbol/timeframe/range changes (NEVER on mousemove/drawing!)
  useEffect(() => {
    const chart = chartRef.current;
    const main = mainSeriesRef.current;
    if (!chart || !main || bars.length === 0) return;

    // Preserve newer live tick if series styles changed on the same symbol:timeframe
    let workingBars = bars;
    if (
      rawLastKeyRef.current === paneKey &&
      rawLastBarRef.current &&
      rawLastBarRef.current.time >= bars[bars.length - 1].time
    ) {
      if (rawLastBarRef.current.time === bars[bars.length - 1].time) {
        workingBars = [...bars.slice(0, -1), rawLastBarRef.current];
      } else {
        workingBars = [...bars, rawLastBarRef.current];
      }
    } else {
      rawLastBarRef.current = { ...bars[bars.length - 1] };
      rawLastKeyRef.current = paneKey;
    }

    const displayBars = populateSeriesData(workingBars);
    seriesBarsRef.current = displayBars;

    const latest = { ...displayBars[displayBars.length - 1] };
    lastBarRef.current = latest;
    setLiveBarEntry({ key: paneKey, bar: latest });
    currentPriceLineRef.current?.applyOptions({
      price: workingBars[workingBars.length - 1].close,
    });

    if (whitespaceSeriesRef.current) {
      const bucketSec = TF_SECONDS[timeframe];
      const futurePoints: { time: UTCTimestamp }[] = displayBars.map((b) => ({
        time: b.time,
      }));
      for (let k = 1; k <= 60; k++) {
        futurePoints.push({ time: (latest.time + k * bucketSec) as UTCTimestamp });
      }
      whitespaceSeriesRef.current.setData(futurePoints);
    }

    // Only reset pan/zoom when symbol, timeframe, chartStyle, or quick-range target actually changes!
    const vpKey = `${paneKey}:${chartStyle}:${visibleBarTarget ?? 'default'}`;
    if (viewportInitKeyRef.current !== vpKey) {
      viewportInitKeyRef.current = vpKey;
      lastHoverSigRef.current = '';
      setHoverEntry(null);
      const targetSide = displaySettings.scalePlacement;
      chart.priceScale(targetSide).applyOptions({ autoScale: true });
      if (visibleBarTarget !== null && displayBars.length > visibleBarTarget) {
        chart.timeScale().setVisibleLogicalRange({
          from: displayBars.length - visibleBarTarget,
          to: displayBars.length - 1 + displaySettings.rightOffsetBars,
        });
      } else if (visibleBarTarget === null) {
        const defaultVisible = Math.min(displayBars.length, 130);
        chart.timeScale().applyOptions({
          barSpacing: 6,
          rightOffset: displaySettings.rightOffsetBars,
        });
        if (displayBars.length > defaultVisible) {
          chart.timeScale().setVisibleLogicalRange({
            from: displayBars.length - defaultVisible,
            to: displayBars.length - 1 + displaySettings.rightOffsetBars,
          });
        } else {
          chart.timeScale().scrollToRealTime();
        }
      } else {
        chart.timeScale().fitContent();
      }
    }

    paintDrawingsRef.current();
    scheduleLayoutTick();
  }, [
    bars,
    chartStyle,
    displaySettings.rightOffsetBars,
    displaySettings.scalePlacement,
    paneKey,
    populateSeriesData,
    scheduleLayoutTick,
    timeframe,
    visibleBarTarget,
  ]);

  // 2. Mount parameterized studies & compared symbols without resetting user's pan/zoom or mainSeries
  useEffect(() => {
    const chart = chartRef.current;
    const displayBars =
      seriesBarsRef.current.length > 0 ? seriesBarsRef.current : bars;
    if (!chart || displayBars.length === 0) return;

    for (const cs of compareSeriesListRef.current) {
      try {
        chart.removeSeries(cs);
      } catch {
        // ignore
      }
    }
    compareSeriesListRef.current = [];
    studiesCleanupRef.current?.();
    studiesCleanupRef.current = null;

    const mounted = mountStudiesOnChart({
      chart,
      bars: displayBars,
      studies: activeStudies,
      hideIndicators: hideOptions.indicators,
      decimals: effectiveDecimals,
      formatPriceFn: formatPrice,
    });
    studiesCleanupRef.current = mounted.cleanup;
    setStudyReadoutsMap(mounted.readoutsByInstance);

    const targetSide = displaySettings.scalePlacement;
    for (const cmp of comparedSymbols) {
      if (cmp.instrument.id === instrument.id) continue;
      const cmpRaw = generateOhlcSeries(cmp.instrument, '5m');
      if (cmpRaw.length === 0 || displayBars.length === 0) continue;
      const baseStart = displayBars[0].close;
      const cmpStart = cmpRaw[0].close || 1;
      const cmpData = displayBars.map((b, i) => {
        const idx = Math.min(
          cmpRaw.length - 1,
          Math.floor((i / displayBars.length) * cmpRaw.length)
        );
        const val =
          cmp.mode === 'same-pct'
            ? baseStart * (cmpRaw[idx].close / cmpStart)
            : cmpRaw[idx].close;
        return { time: b.time, value: val };
      });

      if (cmp.mode === 'new-pane') {
        const cmpPane = chart.addPane();
        try {
          cmpPane.setStretchFactor(0.28);
        } catch {
          // ignore
        }
        const cs = cmpPane.addSeries(LineSeries, {
          color: cmp.color,
          lineWidth: 2,
          priceLineVisible: false,
          lastValueVisible: true,
          title: cmp.instrument.symbol.replace(/#$/, ''),
        });
        cs.setData(cmpData);
        compareSeriesListRef.current.push(cs);
      } else {
        const scaleId =
          cmp.mode === 'new-scale' ? `cmp-${cmp.instrument.id}` : targetSide;
        const cs = chart.addSeries(LineSeries, {
          color: cmp.color,
          lineWidth: 2,
          priceScaleId: scaleId,
          priceLineVisible: false,
          lastValueVisible: true,
          title: cmp.instrument.symbol.replace(/#$/, ''),
        });
        cs.setData(cmpData);
        compareSeriesListRef.current.push(cs);
      }
    }

    paintDrawingsRef.current();
    scheduleLayoutTick();
  }, [
    activeStudies,
    bars,
    chartStyle,
    comparedSymbols,
    displaySettings.scalePlacement,
    effectiveDecimals,
    hideOptions.indicators,
    instrument.id,
    paneKey,
    scheduleLayoutTick,
  ]);

  // 3. Visible range High & Low guide lines
  useEffect(() => {
    const main = mainSeriesRef.current;
    const displayBars =
      seriesBarsRef.current.length > 0 ? seriesBarsRef.current : bars;
    if (!main) return;

    for (const hl of highLowLinesRef.current) {
      try {
        main.removePriceLine(hl);
      } catch {
        // ignore
      }
    }
    highLowLinesRef.current = [];
    if (displaySettings.showHighLowLines && displayBars.length > 0) {
      const slice = displayBars.slice(-130);
      const hi = Math.max(...slice.map((b) => b.high));
      const lo = Math.min(...slice.map((b) => b.low));
      highLowLinesRef.current.push(
        main.createPriceLine({
          price: hi,
          color: 'rgba(148, 163, 184, 0.55)',
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: 'High',
        }),
        main.createPriceLine({
          price: lo,
          color: 'rgba(148, 163, 184, 0.55)',
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: 'Low',
        })
      );
    }
  }, [bars, chartStyle, displaySettings.showHighLowLines, paneKey]);

  // Bid / Ask live lines on price axis (updated in-place via applyOptions to avoid DOM/canvas teardown on ticks)
  useEffect(() => {
    const main = mainSeriesRef.current;
    if (!main) return;
    if (!displaySettings.showBidAskLines) {
      for (const ln of bidAskLinesRef.current) {
        try {
          main.removePriceLine(ln);
        } catch {
          // ignore
        }
      }
      bidAskLinesRef.current = [];
      return;
    }
    if (bidAskLinesRef.current.length === 2) {
      bidAskLinesRef.current[0].applyOptions({ price: instrument.ask });
      bidAskLinesRef.current[1].applyOptions({ price: instrument.bid });
      return;
    }
    for (const ln of bidAskLinesRef.current) {
      try {
        main.removePriceLine(ln);
      } catch {
        // ignore
      }
    }
    bidAskLinesRef.current = [
      main.createPriceLine({
        price: instrument.ask,
        color: '#17b26a',
        lineWidth: 1,
        lineStyle: LineStyle.Dotted,
        axisLabelVisible: true,
        axisLabelColor: '#17b26a',
        axisLabelTextColor: '#ffffff',
        title: 'Ask',
      }),
      main.createPriceLine({
        price: instrument.bid,
        color: '#f23645',
        lineWidth: 1,
        lineStyle: LineStyle.Dotted,
        axisLabelVisible: true,
        axisLabelColor: '#f23645',
        axisLabelTextColor: '#ffffff',
        title: 'Bid',
      }),
    ];
  }, [chartStyle, displaySettings.showBidAskLines, instrument.ask, instrument.bid, paneKey]);

  // Real-time live tick update into rightmost candlestick / custom series
  useEffect(() => {
    const main = mainSeriesRef.current;
    const rawLast = rawLastBarRef.current ?? lastBarRef.current;
    if (!main || !rawLast || !Number.isFinite(instrument.bid) || instrument.bid <= 0) {
      return;
    }

    const nextPrice = instrument.bid;
    const relJump =
      Math.abs(nextPrice - rawLast.close) / Math.max(rawLast.close, 1e-6);
    if (instrument.liveSource !== 'xm-mt5' && relJump > 0.015) return;

    const bucketSec = TF_SECONDS[timeframe];
    const nowUtc2 = Math.floor(Date.now() / 1000) + UTC_PLUS_2_SEC;
    const nowBucket = (Math.floor(nowUtc2 / bucketSec) * bucketSec) as UTCTimestamp;

    let updatedRaw: LiveBar;
    const rolledNewBar =
      nowBucket > rawLast.time && nowBucket - rawLast.time <= bucketSec * 2;
    if (rolledNewBar) {
      updatedRaw = {
        time: nowBucket,
        open: rawLast.close,
        high: Math.max(rawLast.close, nextPrice),
        low: Math.min(rawLast.close, nextPrice),
        close: nextPrice,
        volume: rawLast.volume,
      };
    } else {
      updatedRaw = {
        time: rawLast.time,
        open: rawLast.open,
        high: Math.max(rawLast.high, nextPrice),
        low: Math.min(rawLast.low, nextPrice),
        close: nextPrice,
        volume: rawLast.volume,
      };
    }

    rawLastBarRef.current = updatedRaw;
    rawLastKeyRef.current = paneKey;
    currentPriceLineRef.current?.applyOptions({ price: updatedRaw.close });

    const prevRawClose =
      barsRef.current.length >= 2
        ? barsRef.current[barsRef.current.length - (rolledNewBar ? 1 : 2)].close
        : updatedRaw.open;

    if (
      chartStyle === 'heikin' ||
      chartStyle === 'renko' ||
      chartStyle === 'line-break' ||
      chartStyle === 'kagi' ||
      chartStyle === 'pnf'
    ) {
      const merged = rolledNewBar
        ? [...barsRef.current, updatedRaw]
        : [...barsRef.current.slice(0, -1), updatedRaw];
      const displayBars = populateSeriesData(merged);
      seriesBarsRef.current = displayBars;
      const latestDisp = displayBars[displayBars.length - 1];
      if (latestDisp) {
        lastBarRef.current = latestDisp;
        setLiveBarEntry({ key: paneKey, bar: latestDisp });
      }
    } else {
      if (rolledNewBar) {
        seriesBarsRef.current = [...seriesBarsRef.current, updatedRaw];
      } else if (seriesBarsRef.current.length > 0) {
        const copy = seriesBarsRef.current.slice();
        copy[copy.length - 1] = updatedRaw;
        seriesBarsRef.current = copy;
      }
      lastBarRef.current = updatedRaw;
      setLiveBarEntry({ key: paneKey, bar: updatedRaw });
      const srcVal = extractPriceSource(updatedRaw, symbolSettings.priceSource);

      if (chartStyle === 'area' || chartStyle === 'baseline') {
        main.update({ time: updatedRaw.time, value: srcVal });
      } else if (
        chartStyle === 'line' ||
        chartStyle === 'line-markers' ||
        chartStyle === 'step-line'
      ) {
        main.update({ ...updatedRaw, value: srcVal });
      } else if (
        chartStyle === 'hlc-bars' ||
        chartStyle === 'hlc-area' ||
        chartStyle === 'high-low'
      ) {
        main.update(updatedRaw);
      } else if (chartStyle === 'columns') {
        main.update({ ...updatedRaw, isUp: updatedRaw.close >= prevRawClose });
      } else if (chartStyle === 'bars') {
        const isUp = symbolSettings.colorBasedOnPrevClose
          ? updatedRaw.close >= prevRawClose
          : updatedRaw.close >= updatedRaw.open;
        main.update({
          ...updatedRaw,
          color: isUp ? symbolSettings.bodyUpColor : symbolSettings.bodyDownColor,
        });
      } else {
        const comparePrev =
          chartStyle === 'hollow' || symbolSettings.colorBasedOnPrevClose;
        const isUp = comparePrev
          ? updatedRaw.close >= prevRawClose
          : updatedRaw.close >= updatedRaw.open;
        const isHollow = chartStyle === 'hollow' && updatedRaw.close > updatedRaw.open;
        const bodyClr = isUp
          ? symbolSettings.bodyUpColor
          : symbolSettings.bodyDownColor;
        const borderClr = isUp
          ? symbolSettings.borderUpColor
          : symbolSettings.borderDownColor;
        const wickClr = isUp
          ? symbolSettings.wickUpColor
          : symbolSettings.wickDownColor;
        main.update({
          ...updatedRaw,
          color: !symbolSettings.showBody || isHollow ? displaySettings.canvasBgColor : bodyClr,
          borderColor: symbolSettings.showBorders ? borderClr : bodyClr,
          wickColor: symbolSettings.showWicks ? wickClr : 'transparent',
        });
      }
    }

    if (rolledNewBar && whitespaceSeriesRef.current) {
      whitespaceSeriesRef.current.update({
        time: (updatedRaw.time + 60 * bucketSec) as UTCTimestamp,
      });
    }
    paintDrawingsRef.current();
    scheduleLayoutTick();
  }, [
    chartStyle,
    displaySettings.canvasBgColor,
    instrument.bid,
    instrument.liveSource,
    paneKey,
    populateSeriesData,
    scheduleLayoutTick,
    symbolSettings,
    timeframe,
  ]);

  // Plotted Order Ticket Previews & Signal/Insights Price Lines (positions & pending orders now rendered interactively via TvTradingLinesOverlay when positions array provided)
  useEffect(() => {
    const main = mainSeriesRef.current;
    if (!main) return;

    if (posLineRef.current) {
      try {
        main.removePriceLine(posLineRef.current);
      } catch {
        // ignore
      }
      posLineRef.current = null;
    }
    for (const ln of extraLinesRef.current) {
      try {
        main.removePriceLine(ln);
      } catch {
        // ignore
      }
    }
    extraLinesRef.current = [];

    const hasInteractivePositions = symbolPositions.length > 0;
    if (
      !hasInteractivePositions &&
      !hideOptions.positionsOrders &&
      displaySettings.showPositionsOrdersOnChart &&
      positionOverlay &&
      positionOverlay.entryPrice > 0
    ) {
      posLineRef.current = main.createPriceLine({
        price: positionOverlay.entryPrice,
        color: '#2962ff',
        lineWidth: 1,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
        title: positionOverlay.label,
      });
    }

    for (const item of extraPriceLines) {
      if (!Number.isFinite(item.price) || item.price <= 0) continue;
      // Skip duplicate static pending order lines when TvTradingLinesOverlay renders interactive chips
      if (item.id.startsWith('ord-') && symbolPendingOrders.length > 0) continue;
      if (
        (item.category === 'position' || item.category === 'order') &&
        (hideOptions.positionsOrders || !displaySettings.showPositionsOrdersOnChart)
      ) {
        continue;
      }
      if (item.category === 'level' && hideOptions.drawings) {
        continue;
      }
      const ls =
        item.style === 'solid'
          ? LineStyle.Solid
          : item.style === 'dotted'
            ? LineStyle.Dotted
            : LineStyle.Dashed;
      const pl = main.createPriceLine({
        price: item.price,
        color: item.color,
        lineWidth: 1,
        lineStyle: ls,
        axisLabelVisible: true,
        axisLabelColor: item.color,
        axisLabelTextColor: '#ffffff',
        title: item.label,
      });
      extraLinesRef.current.push(pl);
    }
  }, [
    displaySettings.showPositionsOrdersOnChart,
    extraPriceLines,
    hideOptions.drawings,
    hideOptions.positionsOrders,
    positionOverlay,
    symbolPendingOrders.length,
    symbolPositions.length,
  ]);

  const resolvePointerAnchor = useCallback(
    (
      clientX: number,
      clientY: number,
      ctrlOrMeta = false,
      disableMagnet = false
    ): (ChartAnchor & { snapped?: boolean }) | null => {
      const el = hostRef.current;
      const chart = chartRef.current;
      const series = mainSeriesRef.current;
      const arr =
        seriesBarsRef.current.length > 0 ? seriesBarsRef.current : barsRef.current;
      if (!el || !chart || !series || arr.length === 0) return null;

      const rect = el.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;

      const rawPrice = series.coordinateToPrice(y);
      if (rawPrice === null || !Number.isFinite(rawPrice)) return null;
      let price = Number(rawPrice);

      const floatLogical = screenXToFloatLogical(x);
      let time: UTCTimestamp;
      let fracTime: number;
      if (floatLogical !== null && Number.isFinite(floatLogical)) {
        const resolved = floatLogicalToAnchorTime(floatLogical);
        if (!resolved) return null;
        time = resolved.time;
        fracTime = resolved.fracTime;
      } else {
        const ts = chart.timeScale();
        const fallbackT =
          (ts.coordinateToTime(x) as UTCTimestamp | null) ??
          arr[arr.length - 1].time;
        time = fallbackT;
        fracTime = fallbackT;
      }

      let snapped = false;
      const useMagnet =
        !disableMagnet && (ctrlOrMeta ? !magnetEnabled : magnetEnabled);
      if (useMagnet) {
        const nearestIdx =
          floatLogical !== null
            ? Math.max(0, Math.min(arr.length - 1, Math.round(floatLogical)))
            : arr.findIndex((b) => b.time === time);
        const bar = nearestIdx >= 0 ? arr[nearestIdx] : undefined;
        if (bar) {
          const candidates = [bar.open, bar.high, bar.low, bar.close];
          const bestPrice = candidates.reduce((best, c) =>
            Math.abs(c - price) < Math.abs(best - price) ? c : best
          );
          if (magnetStrength === 'strong' || (ctrlOrMeta && !magnetEnabled)) {
            price = bestPrice;
            time = bar.time;
            fracTime = bar.time;
            snapped = true;
          } else {
            const bestY = series.priceToCoordinate(bestPrice);
            if (bestY !== null && Math.abs(bestY - y) <= 18) {
              price = bestPrice;
              time = bar.time;
              fracTime = bar.time;
              snapped = true;
            }
          }
        }
      }

      return { time, fracTime, price, snapped };
    },
    [
      floatLogicalToAnchorTime,
      magnetEnabled,
      magnetStrength,
      screenXToFloatLogical,
    ]
  );

  const resolveViewportPos = useCallback(
    (clientX: number, clientY: number): ViewportAnchor | null => {
      const el = hostRef.current;
      const chart = chartRef.current;
      if (!el || !chart) return null;
      const rect = el.getBoundingClientRect();
      const { plotW, plotH } = getMainPlotDimensions();
      const u = Math.max(0.02, Math.min(0.92, (clientX - rect.left) / plotW));
      const v = Math.max(0.06, Math.min(0.96, (clientY - rect.top) / plotH));
      return { u, v };
    },
    [getMainPlotDimensions]
  );

  const isCursorMode =
    activeTool === 'crosshair' ||
    activeTool === 'horz-cursor' ||
    activeTool === 'vert-cursor' ||
    activeTool === 'dot' ||
    activeTool === 'arrow' ||
    activeTool === 'demonstration' ||
    activeTool === 'magic-eraser' ||
    activeTool === 'eraser';

  const isEraserLike = activeTool === 'eraser' || activeTool === 'magic-eraser';
  const isDrawingOrZoomTool = !isCursorMode;

  const interceptCanvas =
    replaySelectMode ||
    isDrawingOrZoomTool ||
    shiftHeld ||
    isDraggingObject ||
    hasEphemeralOverlay ||
    (!hideOptions.drawings &&
      hoveredHit !== null &&
      activeTool !== 'demonstration' &&
      (!lockDrawings || isEraserLike));

  // Clear lightweight-charts frozen crosshair whenever overlay canvas takes over pointer input
  useEffect(() => {
    if (isDrawingOrZoomTool) {
      try {
        chartRef.current?.clearCrosshairPosition();
      } catch {
        // ignore
      }
      setCrosshairCursor(null);
    } else {
      activeDrawingCrosshairRef.current = null;
      scheduleCanvasPaint();
    }
  }, [isDrawingOrZoomTool, scheduleCanvasPaint]);

  const handleContainerMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = hostRef.current;
    const chart = chartRef.current;
    if (!el || !chart) return;
    const rect = el.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;
    const { plotW, plotH } = getMainPlotDimensions();

    if (
      activeTool === 'dot' ||
      activeTool === 'horz-cursor' ||
      activeTool === 'vert-cursor'
    ) {
      dotCursorPosRef.current = { x: lx, y: ly };
      scheduleCanvasPaint();
    } else if (
      activeTool === 'demonstration' &&
      lx >= 0 &&
      lx <= plotW &&
      ly >= 0 &&
      ly <= plotH
    ) {
      laserTrailRef.current = [...laserTrailRef.current.slice(-28), { x: lx, y: ly }];
      scheduleCanvasPaint();
    }

    if (dragSessionRef.current || isFreehandRef.current) return;

    if (isCursorMode && !hideOptions.drawings) {
      const hit = hitTestDrawings(
        lx,
        ly,
        plotW,
        plotH,
        drawings,
        anchorToScreen,
        priceToScreenY,
        stepSec
      );
      setHoveredHit((prev) => {
        if (
          prev?.drawingId === hit?.drawingId &&
          prev?.handleIndex === hit?.handleIndex
        ) {
          return prev;
        }
        return hit;
      });
    } else if (hoveredHit !== null) {
      setHoveredHit(null);
    }
  };

  const handlePaneContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onActivate(paneIndex);
    setPlusMenu(null);

    // Matching TradingView: right-click while actively drawing cancels draft or exits active drawing tool to Cross
    if (draftDrawingRef.current) {
      const draft = draftDrawingRef.current;
      if (
        (draft.kind === 'path' || draft.kind === 'polyline') &&
        draft.points.length >= 2
      ) {
        pendingCommittedDraftRef.current = draft;
        onCommitDrawing(draft, true);
      }
      draftDrawingRef.current = null;
      freehandLiveTipRef.current = null;
      freehandLastKnotPxRef.current = null;
      cursorAnchorRef.current = null;
      isFreehandRef.current = false;
      twoPtDragStartRef.current = null;
      scheduleCanvasPaint();
      return;
    }
    if (!isCursorMode) {
      activeDrawingCrosshairRef.current = null;
      onSwitchToCrosshair();
      scheduleCanvasPaint();
      return;
    }

    const el = hostRef.current;
    const chart = chartRef.current;
    const series = mainSeriesRef.current;
    if (!el || !chart || !series) return;

    const rect = el.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;
    const { plotW, plotH } = getMainPlotDimensions();
    const onScale =
      displaySettings.scalePlacement === 'right'
        ? lx > plotW
        : lx < rect.width - plotW;

    const rawP = series.coordinateToPrice(Math.max(8, Math.min(plotH - 8, ly)));
    const price =
      rawP !== null && Number.isFinite(Number(rawP))
        ? Number(rawP)
        : instrument.bid;
    const time =
      (chart.timeScale().coordinateToTime(lx) as UTCTimestamp | null) ?? undefined;

    if (onScale) {
      onOpenContextMenu({
        target: 'scale',
        x: e.clientX,
        y: e.clientY,
        price,
        time,
      });
      return;
    }

    const hit = !hideOptions.drawings
      ? hitTestDrawings(
          lx,
          ly,
          plotW,
          plotH,
          drawings,
          anchorToScreen,
          priceToScreenY,
          stepSec
        )
      : null;

    if (hit) {
      onSelectDrawing(hit.drawingId);
      onOpenContextMenu({
        target: 'drawing',
        x: e.clientX,
        y: e.clientY,
        price,
        time,
        drawingId: hit.drawingId,
      });
      return;
    }

    onOpenContextMenu({
      target: 'canvas',
      x: e.clientX,
      y: e.clientY,
      price,
      time,
    });
  };

  const drawingHoverRafRef = useRef<number | null>(null);
  const pendingDrawingHoverBarRef = useRef<LiveBar | null>(null);

  const updateActiveDrawingCrosshair = (
    lx: number,
    ly: number,
    resolved: (ChartAnchor & { snapped?: boolean }) | null
  ) => {
    const { plotW, plotH } = getMainPlotDimensions();
    if (
      !isDrawingOrZoomTool ||
      dragSessionRef.current ||
      lx < 0 ||
      lx > plotW ||
      ly < 0 ||
      ly > plotH
    ) {
      if (activeDrawingCrosshairRef.current !== null) {
        activeDrawingCrosshairRef.current = null;
      }
      return;
    }
    const series = mainSeriesRef.current;
    const rawP = series?.coordinateToPrice(ly);
    const pVal =
      rawP !== null && rawP !== undefined && Number.isFinite(Number(rawP))
        ? Number(rawP)
        : resolved?.price ?? instrument.bid;
    const isIntraday = !['1D', '1W', '1M', '3M', '6M', '12M'].includes(timeframe);
    const timeVal =
      resolved?.time ??
      seriesBarsRef.current[seriesBarsRef.current.length - 1]?.time;
    const snappedPt =
      resolved?.snapped ? anchorToScreen(resolved) : null;

    // Live-sync top-left OHLC status line to the candle under the Brush / Drawing cursor (matches live real_xm.mov)
    if (timeVal) {
      const hoveredBar = barsByTimeRef.current.get(timeVal) ?? null;
      const sig = hoveredBar ? `${paneKey}:${hoveredBar.time}:${hoveredBar.close}` : '';
      if (sig !== lastHoverSigRef.current) {
        pendingDrawingHoverBarRef.current = hoveredBar;
        if (drawingHoverRafRef.current === null) {
          drawingHoverRafRef.current = window.requestAnimationFrame(() => {
            drawingHoverRafRef.current = null;
            const b = pendingDrawingHoverBarRef.current;
            const nextSig = b ? `${paneKey}:${b.time}:${b.close}` : '';
            if (nextSig !== lastHoverSigRef.current) {
              lastHoverSigRef.current = nextSig;
              setHoverEntry(b ? { key: paneKey, bar: b } : null);
            }
          });
        }
      }
    }

    activeDrawingCrosshairRef.current = {
      x: lx,
      y: ly,
      snapX: snappedPt?.x,
      snapY: snappedPt?.y,
      priceText: formatPrice(pVal, effectiveDecimals),
      timeText: timeVal
        ? formatBarTimestampInTz(timeVal, activeTz, isIntraday)
        : '',
      color: displaySettings.crosshairColor,
      scalePlacement: displaySettings.scalePlacement,
    };
  };

  const handleOverlayPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button === 2) return;
    onActivate(paneIndex);
    setPlusMenu(null);

    const el = hostRef.current;
    const chart = chartRef.current;
    const series = mainSeriesRef.current;
    if (!el || !chart || !series) return;
    const rect = el.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;

    const tryCapturePointer = () => {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore synthetic events
      }
    };

    // 0. Bar Replay Historical Cut-Bar Selection
    if (replaySelectMode) {
      const anchor = resolvePointerAnchor(e.clientX, e.clientY, false, true);
      if (anchor) {
        onPickReplayCutTime(anchor.time);
      }
      return;
    }

    // 1. Ephemeral Shift+Click Quick Measure from Cursor Mode
    if (isCursorMode && (e.shiftKey || ephemeralMeasureRef.current)) {
      if (ephemeralMeasureRef.current && ephemeralAnchoredRef.current) {
        ephemeralMeasureRef.current = null;
        ephemeralAnchoredRef.current = false;
        setHasEphemeralOverlay(false);
        scheduleCanvasPaint();
        return;
      }
      const rawAnchor = resolvePointerAnchor(
        e.clientX,
        e.clientY,
        e.ctrlKey || e.metaKey
      );
      if (!rawAnchor) return;
      const anchor: ChartAnchor = {
        time: rawAnchor.time,
        fracTime: rawAnchor.fracTime,
        price: rawAnchor.price,
      };
      if (!ephemeralMeasureRef.current) {
        tryCapturePointer();
        ephemeralMeasureRef.current = {
          id: `eph-${Date.now()}`,
          kind: 'measure',
          points: [anchor, anchor],
          style: createDefaultStyleForTool('measure'),
        };
        ephemeralAnchoredRef.current = false;
        setHasEphemeralOverlay(true);
      } else {
        ephemeralMeasureRef.current = {
          ...ephemeralMeasureRef.current,
          points: [ephemeralMeasureRef.current.points[0], anchor],
        };
        ephemeralAnchoredRef.current = true;
      }
      scheduleCanvasPaint();
      return;
    }

    // 2. Cursor Mode Object Selection, Eraser, & Handle/Body Dragging
    if (isCursorMode) {
      if (!hoveredHit) {
        onSelectDrawing(null);
        return;
      }
      const target = drawings.find((d) => d.id === hoveredHit.drawingId);
      if (!target) return;

      if (isEraserLike) {
        if (!target.locked && !lockDrawings) {
          onDeleteDrawing(target.id);
          setHoveredHit(null);
        }
        return;
      }

      onSelectDrawing(target.id);
      if (lockDrawings || target.locked) return;

      tryCapturePointer();
      const rawStart = resolvePointerAnchor(
        e.clientX,
        e.clientY,
        e.ctrlKey || e.metaKey,
        true
      );
      const startAnchor: ChartAnchor | null = rawStart
        ? {
            time: rawStart.time,
            fracTime: rawStart.fracTime,
            price: rawStart.price,
          }
        : null;
      const initialPointsScreen = target.points.map((pt) => ({
        logical: fracTimeToFloatLogical(
          typeof pt.fracTime === 'number' ? pt.fracTime : pt.time
        ),
        y: series.priceToCoordinate(pt.price),
        anchor: { ...pt },
      }));
      dragSessionRef.current = {
        drawingId: target.id,
        handleIndex: hoveredHit.handleIndex,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startAnchor,
        initialPointsScreen,
        initialDrawing: JSON.parse(JSON.stringify(target)) as ChartDrawing,
        moved: false,
      };
      setIsDraggingObject(true);
      return;
    }

    // 3. Marquee Zoom In Tool
    if (activeTool === 'zoom-in') {
      tryCapturePointer();
      zoomMarqueeRef.current = { x0: lx, y0: ly, x1: lx, y1: ly };
      scheduleCanvasPaint();
      return;
    }

    if (lockDrawings) return;

    // 4. Active Drawing Tools Placement
    const toolId = activeTool as DrawingToolId;
    const meta = ALL_SUB_TOOLS_MAP[toolId];
    if (!meta) return;

    if (meta.mode === 'viewport') {
      const vp = resolveViewportPos(e.clientX, e.clientY);
      const fallbackRaw = resolvePointerAnchor(e.clientX, e.clientY, false, true);
      if (!vp || !fallbackRaw) return;
      const newObj: ChartDrawing = {
        id: `dr-${Date.now()}`,
        kind: toolId,
        createdTfSec: stepSec,
        points: [
          {
            time: fallbackRaw.time,
            fracTime: fallbackRaw.fracTime,
            price: fallbackRaw.price,
          },
        ],
        viewportPos: vp,
        text: meta.defaultText ?? 'Anchored Text',
        style: getToolStyle(toolId),
      };
      onRequestTextEditor({
        mode: 'create',
        drawing: newObj,
        title: meta.label,
      });
      if (!stayInDrawingMode) onSwitchToCrosshair();
      return;
    }

    const isFreehandTool = meta.mode === 'freehand';
    const rawAnchor = resolvePointerAnchor(
      e.clientX,
      e.clientY,
      e.ctrlKey || e.metaKey,
      isFreehandTool
    );
    if (!rawAnchor) return;
    const anchor: ChartAnchor = {
      time: rawAnchor.time,
      fracTime: rawAnchor.fracTime,
      price: rawAnchor.price,
    };

    if (meta.mode === 'position') {
      const isLong = toolId === 'long-position';
      const recent = barsRef.current.slice(-30);
      const avgSpan =
        recent.length > 0
          ? recent.reduce((acc, b) => acc + Math.max(0, b.high - b.low), 0) /
            recent.length
          : anchor.price * 0.001;
      const riskDelta = Math.max(avgSpan * 3.5, anchor.price * 0.0022);
      const rewardDelta = riskDelta * 2;
      const endFrac = (anchor.fracTime ?? anchor.time) + 22 * stepSec;
      const endTime = Math.round(endFrac) as UTCTimestamp;
      const tpPrice = isLong ? anchor.price + rewardDelta : anchor.price - rewardDelta;
      const slPrice = isLong ? anchor.price - riskDelta : anchor.price + riskDelta;

      const posDrawing: ChartDrawing = {
        id: `dr-${Date.now()}`,
        kind: toolId,
        createdTfSec: stepSec,
        points: [
          anchor,
          { time: endTime, fracTime: endFrac, price: tpPrice },
          { time: endTime, fracTime: endFrac, price: slPrice },
        ],
        style: getToolStyle(toolId),
      };
      pendingCommittedDraftRef.current = posDrawing;
      onCommitDrawing(posDrawing, true);
      if (!stayInDrawingMode) onSwitchToCrosshair();
      paintDrawingsSync();
      return;
    }

    if (isFreehandTool) {
      tryCapturePointer();
      isFreehandRef.current = true;
      updateActiveDrawingCrosshair(lx, ly, rawAnchor);
      freehandLastKnotPxRef.current = { x: lx, y: ly };
      freehandLiveTipRef.current = null;
      draftDrawingRef.current = {
        id: `dr-${Date.now()}`,
        kind: toolId,
        createdTfSec: stepSec,
        points: [anchor],
        style: getToolStyle(toolId),
      };
      paintDrawingsSync();
      return;
    }

    if (meta.mode === 'poly') {
      const currDraft = draftDrawingRef.current;
      if (!currDraft || currDraft.kind !== toolId) {
        draftDrawingRef.current = {
          id: `dr-${Date.now()}`,
          kind: toolId,
          createdTfSec: stepSec,
          points: [anchor],
          style: getToolStyle(toolId),
        };
        cursorAnchorRef.current = anchor;
      } else {
        const lastPt = anchorToScreen(
          currDraft.points[currDraft.points.length - 1]
        );
        if (
          lastPt &&
          currDraft.points.length >= 2 &&
          Math.hypot(lx - lastPt.x, ly - lastPt.y) <= 10
        ) {
          pendingCommittedDraftRef.current = currDraft;
          draftDrawingRef.current = null;
          cursorAnchorRef.current = null;
          onCommitDrawing(currDraft, true);
          if (!stayInDrawingMode) onSwitchToCrosshair();
        } else {
          draftDrawingRef.current = {
            ...currDraft,
            points: [...currDraft.points, anchor],
          };
        }
      }
      scheduleCanvasPaint();
      return;
    }

    const needed = meta.neededPoints ?? 2;
    if (needed === 1) {
      const created: ChartDrawing = {
        id: `dr-${Date.now()}`,
        kind: toolId,
        createdTfSec: stepSec,
        points: [anchor],
        text: toolId === 'icon-stamp' ? selectedIconGlyph : meta.defaultText,
        iconScale: toolId === 'icon-stamp' ? 1 : undefined,
        style: getToolStyle(toolId),
      };
      if (meta.opensTextEditor) {
        onRequestTextEditor({
          mode: 'create',
          drawing: created,
          title: meta.label,
        });
      } else {
        pendingCommittedDraftRef.current = created;
        onCommitDrawing(created, true);
      }
      if (!stayInDrawingMode) onSwitchToCrosshair();
      scheduleCanvasPaint();
      return;
    }

    const currDraft = draftDrawingRef.current;
    if (!currDraft || currDraft.kind !== toolId) {
      if (needed === 2) {
        tryCapturePointer();
        twoPtDragStartRef.current = { x: lx, y: ly };
      } else {
        twoPtDragStartRef.current = null;
      }
      draftDrawingRef.current = {
        id: `dr-${Date.now()}`,
        kind: toolId,
        createdTfSec: stepSec,
        points: [anchor],
        style: getToolStyle(toolId),
      };
      cursorAnchorRef.current = anchor;
      paintDrawingsSync();
    } else {
      const nextPts = [...currDraft.points, anchor];
      const clonedBars =
        toolId === 'bars-pattern' && nextPts.length === 2
          ? extractClonedBars(barsRef.current, nextPts[0].time, nextPts[1].time)
          : currDraft.clonedBars;

      if (nextPts.length >= needed) {
        const finalObj: ChartDrawing = {
          ...currDraft,
          points: nextPts,
          clonedBars,
          text: meta.defaultText,
        };
        draftDrawingRef.current = null;
        cursorAnchorRef.current = null;
        twoPtDragStartRef.current = null;
        if (meta.opensTextEditor) {
          onRequestTextEditor({
            mode: 'create',
            drawing: finalObj,
            title: meta.label,
          });
        } else {
          pendingCommittedDraftRef.current = finalObj;
          onCommitDrawing(finalObj, true);
        }
        if (!stayInDrawingMode) onSwitchToCrosshair();
      } else {
        draftDrawingRef.current = { ...currDraft, points: nextPts, clonedBars };
      }
      scheduleCanvasPaint();
    }
  };

  const handleOverlayPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const el = hostRef.current;
    const chart = chartRef.current;
    const series = mainSeriesRef.current;
    if (!el || !chart || !series) return;
    const rect = el.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;

    // 1. Zero-latency 60-120fps Object & Handle Dragging (0 React re-renders, 0 localStorage writes during move)
    const session = dragSessionRef.current;
    if (session) {
      const dxPx = e.clientX - session.startClientX;
      const dyPx = e.clientY - session.startClientY;
      if (!session.moved && Math.hypot(dxPx, dyPx) < 1.5) return;
      session.moved = true;

      const init = session.initialDrawing;
      const hIdx = session.handleIndex;

      if (hIdx === 99 && init.kind === 'icon-stamp') {
        const center = anchorToScreen(init.points[0]);
        if (center) {
          const dist = Math.hypot(lx - center.x, ly - center.y);
          const nextScale = Math.max(0.6, Math.min(3.0, dist / 21));
          liveDragDrawingRef.current = {
            ...init,
            iconScale: Number(nextScale.toFixed(2)),
          };
          paintDrawingsSync();
        }
        return;
      }

      if (hIdx !== null) {
        const rawNext = resolvePointerAnchor(
          e.clientX,
          e.clientY,
          e.ctrlKey || e.metaKey
        );
        if (rawNext) {
          const nextAnchor: ChartAnchor = {
            time: rawNext.time,
            fracTime: rawNext.fracTime,
            price: rawNext.price,
          };
          const pts = init.points.map((p) => ({ ...p }));
          if (hIdx === 100) {
            pts[0] = nextAnchor;
          } else if (hIdx === 101 && pts[1]) {
            pts[1] = { ...pts[1], price: nextAnchor.price };
          } else if (hIdx === 102 && pts[2]) {
            pts[2] = { ...pts[2], price: nextAnchor.price };
          } else if (hIdx === 103 && pts[1] && pts[2]) {
            pts[1] = {
              ...pts[1],
              time: nextAnchor.time,
              fracTime: nextAnchor.fracTime,
            };
            pts[2] = {
              ...pts[2],
              time: nextAnchor.time,
              fracTime: nextAnchor.fracTime,
            };
          } else if (hIdx >= 0 && hIdx < pts.length) {
            pts[hIdx] = nextAnchor;
          }
          liveDragDrawingRef.current = { ...init, points: pts };
          paintDrawingsSync();
        }
        return;
      }

      if (init.viewportPos) {
        const { plotW, plotH } = getMainPlotDimensions();
        liveDragDrawingRef.current = {
          ...init,
          viewportPos: {
            u: Math.max(0.02, Math.min(0.92, init.viewportPos.u + dxPx / plotW)),
            v: Math.max(0.06, Math.min(0.96, init.viewportPos.v + dyPx / plotH)),
          },
        };
        paintDrawingsSync();
        return;
      }

      // Smooth sub-pixel logical + screen-Y body translation (zero horizontal candle snapping!)
      const metrics = getTimeScaleMetrics();
      const dLogical = metrics ? dxPx / metrics.barSpacing : 0;
      const shifted: ChartAnchor[] = session.initialPointsScreen.map((item) => {
        let nextTime = item.anchor.time;
        let nextFracTime = item.anchor.fracTime ?? item.anchor.time;
        if (item.logical !== null) {
          const mapped = floatLogicalToAnchorTime(item.logical + dLogical);
          if (mapped) {
            nextTime = mapped.time;
            nextFracTime = mapped.fracTime;
          }
        }
        let nextPrice = item.anchor.price;
        if (item.y !== null) {
          const rawP = series.coordinateToPrice(item.y + dyPx);
          if (rawP !== null && Number.isFinite(Number(rawP))) {
            nextPrice = Number(rawP);
          }
        }
        return {
          time: nextTime,
          fracTime: nextFracTime,
          price: nextPrice,
        };
      });
      liveDragDrawingRef.current = { ...init, points: shifted };
      paintDrawingsSync();
      return;
    }

    // 2. Marquee Zoom Box
    if (zoomMarqueeRef.current) {
      zoomMarqueeRef.current = {
        ...zoomMarqueeRef.current,
        x1: lx,
        y1: ly,
      };
      updateActiveDrawingCrosshair(lx, ly, null);
      paintDrawingsSync();
      return;
    }

    // 3. Ephemeral Shift+Click Quick Measure
    if (ephemeralMeasureRef.current && !ephemeralAnchoredRef.current) {
      const rawAnchor = resolvePointerAnchor(
        e.clientX,
        e.clientY,
        e.ctrlKey || e.metaKey
      );
      if (rawAnchor) {
        ephemeralMeasureRef.current = {
          ...ephemeralMeasureRef.current,
          points: [
            ephemeralMeasureRef.current.points[0],
            {
              time: rawAnchor.time,
              fracTime: rawAnchor.fracTime,
              price: rawAnchor.price,
            },
          ],
        };
        paintDrawingsSync();
      }
      return;
    }

    // 4. Zero-Latency Synchronous Coalesced Freehand Brush / Highlighter Stroke + Live Crosshair (Matches live real_xm.mov 1:1)
    const activeDraft = draftDrawingRef.current;
    if (
      activeDraft &&
      (activeDraft.kind === 'brush' || activeDraft.kind === 'highlighter') &&
      isFreehandRef.current
    ) {
      const nativeEv = e.nativeEvent;
      const coalesced =
        typeof nativeEv.getCoalescedEvents === 'function'
          ? nativeEv.getCoalescedEvents()
          : [];
      const samples = coalesced.length > 0 ? coalesced : [nativeEv];
      let lastKnot = freehandLastKnotPxRef.current ?? { x: lx, y: ly };

      for (const sample of samples) {
        const sx = sample.clientX - rect.left;
        const sy = sample.clientY - rect.top;
        if (Math.hypot(sx - lastKnot.x, sy - lastKnot.y) >= 1.5) {
          const sampleAnchor = resolvePointerAnchor(
            sample.clientX,
            sample.clientY,
            false,
            true
          );
          if (sampleAnchor) {
            activeDraft.points.push({
              time: sampleAnchor.time,
              fracTime: sampleAnchor.fracTime,
              price: sampleAnchor.price,
            });
            lastKnot = { x: sx, y: sy };
          }
        }
      }
      freehandLastKnotPxRef.current = lastKnot;

      const tipRaw = resolvePointerAnchor(e.clientX, e.clientY, false, true);
      if (tipRaw && Math.hypot(lx - lastKnot.x, ly - lastKnot.y) >= 0.25) {
        freehandLiveTipRef.current = {
          time: tipRaw.time,
          fracTime: tipRaw.fracTime,
          price: tipRaw.price,
        };
      } else {
        freehandLiveTipRef.current = null;
      }
      updateActiveDrawingCrosshair(lx, ly, tipRaw);
      paintDrawingsSync();
      return;
    }

    // 5. Sub-Pixel Aiming Crosshair & Multi-Point Rubber-Band Preview
    const isFreeTool =
      activeTool === 'brush' || activeTool === 'highlighter';
    const rawResolved = resolvePointerAnchor(
      e.clientX,
      e.clientY,
      e.ctrlKey || e.metaKey,
      isFreeTool
    );
    updateActiveDrawingCrosshair(lx, ly, rawResolved);

    if (activeDraft && rawResolved) {
      cursorAnchorRef.current = {
        time: rawResolved.time,
        fracTime: rawResolved.fracTime,
        price: rawResolved.price,
      };
    }
    paintDrawingsSync();
  };

  const handleOverlayPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }

    const el = hostRef.current;
    const chart = chartRef.current;
    if (!el || !chart) return;
    const rect = el.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;

    const session = dragSessionRef.current;
    if (session) {
      dragSessionRef.current = null;
      setIsDraggingObject(false);
      if (session.moved && liveDragDrawingRef.current) {
        onFinalizeDragMutation(
          session.initialDrawing,
          liveDragDrawingRef.current
        );
      } else {
        liveDragDrawingRef.current = null;
        scheduleCanvasPaint();
      }
      return;
    }

    if (zoomMarqueeRef.current) {
      const zm = zoomMarqueeRef.current;
      zoomMarqueeRef.current = null;
      const currentRange = chart.timeScale().getVisibleLogicalRange();
      if (currentRange) {
        onPushZoomRange(currentRange);
        const bw = Math.abs(zm.x1 - zm.x0);
        if (bw >= 12) {
          const l0 = screenXToFloatLogical(Math.min(zm.x0, zm.x1));
          const l1 = screenXToFloatLogical(Math.max(zm.x0, zm.x1));
          if (l0 !== null && l1 !== null && l1 - l0 >= 4) {
            chart.timeScale().setVisibleLogicalRange({ from: l0, to: l1 });
          } else if (l0 !== null && l1 !== null) {
            const mid = (l0 + l1) / 2;
            chart.timeScale().setVisibleLogicalRange({ from: mid - 4, to: mid + 4 });
          }
        } else {
          const clickLogical =
            screenXToFloatLogical(lx) ??
            (currentRange.from + currentRange.to) / 2;
          const nextSpan = Math.max(12, (currentRange.to - currentRange.from) * 0.62);
          chart.timeScale().setVisibleLogicalRange({
            from: clickLogical - nextSpan / 2,
            to: clickLogical + nextSpan / 2,
          });
        }
      }
      if (!stayInDrawingMode) onSwitchToCrosshair();
      scheduleCanvasPaint();
      return;
    }

    if (ephemeralMeasureRef.current && !ephemeralAnchoredRef.current) {
      const p0 = anchorToScreen(ephemeralMeasureRef.current.points[0]);
      if (p0 && Math.hypot(lx - p0.x, ly - p0.y) >= 10) {
        ephemeralAnchoredRef.current = true;
      }
      return;
    }

    const activeDraft = draftDrawingRef.current;
    if (
      isFreehandRef.current &&
      activeDraft &&
      (activeDraft.kind === 'brush' || activeDraft.kind === 'highlighter')
    ) {
      isFreehandRef.current = false;
      const endRaw = resolvePointerAnchor(e.clientX, e.clientY, false, true);
      const finalPts = [...activeDraft.points];
      if (endRaw) {
        const lastKnot = freehandLastKnotPxRef.current;
        if (
          !lastKnot ||
          Math.hypot(lx - lastKnot.x, ly - lastKnot.y) >= 0.4 ||
          finalPts.length === 1
        ) {
          finalPts.push({
            time: endRaw.time,
            fracTime: endRaw.fracTime,
            price: endRaw.price,
          });
        }
      } else if (finalPts.length === 1) {
        finalPts.push({ ...finalPts[0] });
      }

      const completedStroke: ChartDrawing = {
        ...activeDraft,
        points: finalPts,
      };
      pendingCommittedDraftRef.current = completedStroke;
      draftDrawingRef.current = null;
      freehandLiveTipRef.current = null;
      freehandLastKnotPxRef.current = null;
      onCommitDrawing(completedStroke, true);
      // Matching live TradingView on my.xm.com: Brush & Highlighter stay active across multiple strokes until Esc / Right-Click / Cross
      updateActiveDrawingCrosshair(lx, ly, endRaw);
      paintDrawingsSync();
      return;
    }

    if (
      activeDraft &&
      twoPtDragStartRef.current &&
      activeDraft.points.length === 1
    ) {
      const dist = Math.hypot(
        lx - twoPtDragStartRef.current.x,
        ly - twoPtDragStartRef.current.y
      );
      const meta = ALL_SUB_TOOLS_MAP[activeDraft.kind];
      if (dist >= 6 && meta?.neededPoints === 2) {
        const rawEnd = resolvePointerAnchor(
          e.clientX,
          e.clientY,
          e.ctrlKey || e.metaKey
        );
        if (rawEnd) {
          const endAnchor: ChartAnchor = {
            time: rawEnd.time,
            fracTime: rawEnd.fracTime,
            price: rawEnd.price,
          };
          const finalObj: ChartDrawing = {
            ...activeDraft,
            points: [activeDraft.points[0], endAnchor],
            text: meta.defaultText,
          };
          draftDrawingRef.current = null;
          cursorAnchorRef.current = null;
          twoPtDragStartRef.current = null;
          if (meta.opensTextEditor) {
            onRequestTextEditor({
              mode: 'create',
              drawing: finalObj,
              title: meta.label,
            });
          } else {
            pendingCommittedDraftRef.current = finalObj;
            onCommitDrawing(finalObj, true);
          }
          if (!stayInDrawingMode) onSwitchToCrosshair();
          scheduleCanvasPaint();
        }
      }
    }
  };

  const handleOverlayDoubleClick = () => {
    const activeDraft = draftDrawingRef.current;
    if (
      activeDraft &&
      (activeDraft.kind === 'path' || activeDraft.kind === 'polyline') &&
      activeDraft.points.length >= 2
    ) {
      pendingCommittedDraftRef.current = activeDraft;
      draftDrawingRef.current = null;
      cursorAnchorRef.current = null;
      onCommitDrawing(activeDraft, true);
      if (!stayInDrawingMode) onSwitchToCrosshair();
      scheduleCanvasPaint();
      return;
    }

    if (isCursorMode && hoveredHit && !lockDrawings) {
      const target = drawings.find((d) => d.id === hoveredHit.drawingId);
      if (
        target &&
        !target.locked &&
        (target.kind === 'text' ||
          target.kind === 'anchored-text' ||
          target.kind === 'note' ||
          target.kind === 'anchored-note' ||
          target.kind === 'price-note' ||
          target.kind === 'table-box' ||
          target.kind === 'signpost' ||
          target.kind === 'callout' ||
          target.kind === 'comment')
      ) {
        const meta = ALL_SUB_TOOLS_MAP[target.kind];
        onRequestTextEditor({
          mode: 'edit',
          drawing: target,
          title: meta?.label ?? 'Edit Text',
        });
      }
    }
  };

  const hoverBar = hoverEntry?.key === paneKey ? hoverEntry.bar : null;
  const liveBar = liveBarEntry?.key === paneKey ? liveBarEntry.bar : null;
  const activeBar = hoverBar ?? liveBar ?? bars[bars.length - 1] ?? null;
  const activeBarIdx = useMemo(() => {
    if (!activeBar || bars.length === 0) return 0;
    const found = bars.findIndex((b) => b.time === activeBar.time);
    return found >= 0 ? found : bars.length - 1;
  }, [activeBar, bars]);

  const activeBarVol = activeBar ? deriveBarVolume(activeBar, activeBarIdx) : 0;
  const barDiff = activeBar ? activeBar.close - activeBar.open : 0;
  const barPct = activeBar && activeBar.open > 0 ? (barDiff / activeBar.open) * 100 : 0;
  const barPos = barDiff >= 0;
  const upHex = symbolSettings.bodyUpColor;
  const downHex = symbolSettings.bodyDownColor;
  const activeHex = barPos ? upHex : downHex;

  const activeReadoutsByStudy = useMemo(() => {
    const out: Record<string, StudyReadoutPoint[]> = {};
    if (!activeBar) return out;
    for (const st of activeStudies) {
      out[st.instanceId] = studyReadoutsMap[st.instanceId]?.get(activeBar.time) ?? [];
    }
    return out;
  }, [activeBar, activeStudies, studyReadoutsMap]);

  const onReportActiveReadoutsRef = useRef(onReportActiveReadouts);
  onReportActiveReadoutsRef.current = onReportActiveReadouts;

  useEffect(() => {
    if (isActivePane) {
      onReportActiveReadoutsRef.current?.(
        activeBar,
        activeBarIdx,
        activeReadoutsByStudy,
        studyReadoutsMap
      );
    }
  }, [
    activeBar,
    activeBarIdx,
    activeReadoutsByStudy,
    isActivePane,
    studyReadoutsMap,
  ]);

  const legendStyleTag =
    chartStyle === 'heikin'
      ? 'Heikin Ashi'
      : chartStyle === 'renko'
        ? `Renko [ATR(14), ${formatPrice(atr14, effectiveDecimals)}]`
        : chartStyle === 'line-break'
          ? `Line Break [${symbolSettings.lineBreakCount}]`
          : chartStyle === 'kagi'
            ? `Kagi [ATR(14), ${formatPrice(atr14, effectiveDecimals)}]`
            : chartStyle === 'pnf'
              ? `PnF [ATR(14), ${formatPrice(atr14, effectiveDecimals)}, ${symbolSettings.pnfReversalBoxes}]`
              : null;

  const canvasCursorClass = replaySelectMode
    ? 'cursor-col-resize'
    : isEraserLike
      ? 'cursor-pointer'
      : activeTool === 'arrow'
        ? hoveredHit
          ? 'cursor-move'
          : 'cursor-default'
        : isCursorMode && hoveredHit
          ? hoveredHit.handleIndex !== null
            ? 'cursor-grab'
            : 'cursor-move'
          : 'cursor-crosshair';

  const { plotW, plotH, scaleW } = useMemo(() => {
    void layoutTick;
    return getMainPlotDimensions();
  }, [getMainPlotDimensions, layoutTick]);

  const livePriceY = useMemo(() => {
    void layoutTick;
    const latestClose = (liveBar ?? bars[bars.length - 1])?.close ?? instrument.bid;
    return priceToScreenY(latestClose);
  }, [bars, instrument.bid, layoutTick, liveBar, priceToScreenY]);

  const mainPaneStudies = useMemo(
    () => activeStudies.filter((s) => BUILTIN_STUDIES_MAP[s.studyId]?.pane !== 'sub'),
    [activeStudies]
  );
  const subPaneStudies = useMemo(
    () => activeStudies.filter((s) => BUILTIN_STUDIES_MAP[s.studyId]?.pane === 'sub'),
    [activeStudies]
  );

  // Sub-pane top pixel offsets for per-oscillator legend headers
  const subPaneTopOffsets = useMemo(() => {
    void layoutTick;
    const chart = chartRef.current;
    if (!chart) return [];
    const panes = chart.panes();
    const offsets: { study: ActiveStudyInstance; top: number; idx: number }[] = [];
    let accumTop = panes[0]?.getHeight() ?? plotH;
    let visibleSubPaneCursor = 1;
    subPaneStudies.forEach((st, idx) => {
      if (st.visible && panes[visibleSubPaneCursor]) {
        offsets.push({ study: st, top: accumTop + 6, idx });
        accumTop += panes[visibleSubPaneCursor].getHeight();
        visibleSubPaneCursor++;
      } else {
        offsets.push({ study: st, top: (panes[0]?.getHeight() ?? plotH) - 24, idx });
      }
    });
    return offsets;
  }, [layoutTick, plotH, subPaneStudies]);

  const handleResetPaneView = useCallback(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const total = barsRef.current.length;
    const defVis = Math.min(total, 130);
    chart.priceScale(displaySettings.scalePlacement).applyOptions({ autoScale: true });
    if (total > defVis) {
      chart.timeScale().setVisibleLogicalRange({
        from: total - defVis,
        to: total - 1 + displaySettings.rightOffsetBars,
      });
    } else {
      chart.timeScale().fitContent();
    }
    onPatchDisplaySettings({ lockPriceToBarRatio: false });
  }, [displaySettings.rightOffsetBars, displaySettings.scalePlacement, onPatchDisplaySettings]);

  const handleStepZoom = (factor: number) => {
    const chart = chartRef.current;
    const r = chart?.timeScale().getVisibleLogicalRange();
    if (!chart || !r) return;
    const mid = (r.from + r.to) / 2;
    const half = Math.max(8, ((r.to - r.from) * factor) / 2);
    chart.timeScale().setVisibleLogicalRange({ from: mid - half, to: mid + half });
  };

  const handleStepScroll = (deltaBars: number) => {
    const chart = chartRef.current;
    const r = chart?.timeScale().getVisibleLogicalRange();
    if (!chart || !r) return;
    chart
      .timeScale()
      .setVisibleLogicalRange({ from: r.from + deltaBars, to: r.to + deltaBars });
  };

  const plusTarget = plusMenu ?? crosshairCursor;
  const plusBuyType =
    plusTarget && plusTarget.price < instrument.ask ? 'limit' : 'stop';
  const plusSellType =
    plusTarget && plusTarget.price > instrument.bid ? 'limit' : 'stop';

  return (
    <div
      onMouseMove={handleContainerMouseMove}
      onContextMenu={handlePaneContextMenu}
      onMouseLeave={() => {
        dotCursorPosRef.current = null;
        activeDrawingCrosshairRef.current = null;
        if (!dragSessionRef.current) setHoveredHit(null);
        scheduleCanvasPaint();
      }}
      onMouseDown={() => {
        setPlusMenu(null);
        onActivate(paneIndex);
        if (isCursorMode && !hoveredHit) {
          onSelectDrawing(null);
          if (ephemeralAnchoredRef.current) {
            ephemeralMeasureRef.current = null;
            ephemeralAnchoredRef.current = false;
            setHasEphemeralOverlay(false);
            scheduleCanvasPaint();
          }
        }
      }}
      style={{
        fontFamily: TV_FONT_FAMILY,
        backgroundColor: displaySettings.canvasBgColor,
      }}
      className={`group/pane relative flex-1 min-w-0 min-h-0 overflow-hidden ${
        activeTool === 'arrow'
          ? 'cursor-default'
          : 'cursor-crosshair [&_canvas]:cursor-crosshair'
      } ${showActiveRing && isActivePane ? 'ring-1 ring-inset ring-[#2962ff]' : ''}`}
    >
      {/* Lightweight-Charts v5 HiDPI Multi-Pane Canvas */}
      <div ref={hostRef} className="w-full h-full" />

      {/* Background Watermark (when enabled in Canvas Settings) */}
      {displaySettings.showWatermark && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center z-[4] opacity-[0.06] select-none"
        >
          <span className="text-[54px] font-extrabold tracking-tight text-white">
            {instrument.symbol.replace(/#$/, '')}
          </span>
          <span className="text-[20px] font-semibold text-white">
            {instrument.chartTitle} · {timeframe}
          </span>
        </div>
      )}

      {/* Right-edge 2px dark trim */}
      {displaySettings.scalePlacement === 'right' && (
        <div
          aria-hidden="true"
          style={{ backgroundColor: displaySettings.canvasBgColor }}
          className="pointer-events-none absolute top-0 bottom-[28px] right-0 w-[2px] z-[5]"
        />
      )}

      {/* Countdown to Bar Close Badge under Live Price Label */}
      {displaySettings.showCountdown &&
        displaySettings.showPriceLine &&
        livePriceY !== null &&
        livePriceY >= 12 &&
        livePriceY <= plotH - 28 && (
          <div
            aria-label="Countdown to bar close"
            style={{
              top: Math.round(livePriceY) + 11,
              ...(displaySettings.scalePlacement === 'right'
                ? { right: 6 }
                : { left: 4 }),
            }}
            className="pointer-events-none absolute z-20 px-[5px] h-[16px] rounded-[3px] bg-[#2a2e39] text-[#cbd5e1] text-[10.5px] font-medium tabular-nums flex items-center justify-center shadow"
          >
            {countdownText}
          </div>
        )}

      {/* TradingView Signature (+) Price-Scale Quick-Action Button */}
      {displaySettings.showPlusButton &&
        plusTarget &&
        activeTool !== 'arrow' &&
        !replaySelectMode && (
          <button
            type="button"
            title={`Quick action at ${formatPrice(plusTarget.price, instrument.decimals)}`}
            aria-label="Add alert or order at crosshair price"
            style={{
              top: Math.round(plusTarget.y) - 10,
              ...(displaySettings.scalePlacement === 'right'
                ? { right: Math.max(67, Math.round(scaleW) - 1) }
                : { left: Math.max(67, Math.round(scaleW) - 1) }),
            }}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setPlusMenu((curr) =>
                curr ? null : { y: plusTarget.y, price: plusTarget.price }
              );
            }}
            className="absolute z-30 w-[22px] h-[20px] rounded-l-[3px] bg-[#3c3c3c] hover:bg-[#4e4e4e] text-[#e5e7eb] flex items-center justify-center cursor-pointer transition-colors"
          >
            <svg viewBox="0 0 18 18" className="w-[14px] h-[14px] block" fill="none">
              <circle cx="9" cy="9" r="6.75" stroke="currentColor" strokeWidth="1.25" />
              <path
                d="M9 5.8V12.2M5.8 9H12.2"
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinecap="round"
              />
            </svg>
          </button>
        )}

      {/* Upgraded TradingView (+) Price-Scale Quick Menu (Real Alert + Real Limit/Stop Orders) */}
      {plusMenu && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            top: Math.max(12, Math.round(plusMenu.y) - 10),
            ...(displaySettings.scalePlacement === 'right'
              ? { right: Math.max(91, Math.round(scaleW) + 23) }
              : { left: Math.max(91, Math.round(scaleW) + 23) }),
          }}
          className="absolute z-40 w-[258px] rounded-[5px] bg-[#262626] border border-[#383838] shadow-2xl py-[6px] text-[13px] text-[#e0e3eb]"
        >
          <button
            type="button"
            onClick={() => {
              onCreateAlertAtPrice(plusMenu.price);
              setPlusMenu(null);
            }}
            className="w-full px-[12px] py-[6px] flex items-center justify-between text-left hover:bg-[#323232] hover:text-white cursor-pointer"
          >
            <span className="truncate">
              Add alert on {instrument.symbol} at{' '}
              {formatPrice(plusMenu.price, instrument.decimals)}
            </span>
            <span className="text-[11px] text-[#8c8c8c] ml-[6px]">⌥ A</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onPlacePendingAtPrice('buy', plusMenu.price);
              setPlusMenu(null);
            }}
            className="w-full px-[12px] py-[6px] text-left text-[#17b26a] hover:bg-[#323232] cursor-pointer truncate"
          >
            Buy {orderQtyLabel} {instrument.symbol} @{' '}
            {formatPrice(plusMenu.price, instrument.decimals)} {plusBuyType}
          </button>
          <button
            type="button"
            onClick={() => {
              onPlacePendingAtPrice('sell', plusMenu.price);
              setPlusMenu(null);
            }}
            className="w-full px-[12px] py-[6px] text-left text-[#f23645] hover:bg-[#323232] cursor-pointer truncate"
          >
            Sell {orderQtyLabel} {instrument.symbol} @{' '}
            {formatPrice(plusMenu.price, instrument.decimals)} {plusSellType}
          </button>
          <button
            type="button"
            onClick={() => {
              onPrefillOrderAtPrice(plusMenu.price);
              setPlusMenu(null);
            }}
            className="w-full px-[12px] py-[6px] flex items-center justify-between text-left hover:bg-[#323232] hover:text-white cursor-pointer"
          >
            <span className="truncate">
              Add order at {formatPrice(plusMenu.price, instrument.decimals)}…
            </span>
            <span className="text-[11px] text-[#8c8c8c] ml-[6px]">⇧ T</span>
          </button>
          <div className="my-[5px] h-[1px] bg-[#363636]" />
          <button
            type="button"
            onClick={() => {
              const latestTime = (barsRef.current[barsRef.current.length - 1]?.time ??
                (Math.floor(Date.now() / 1000) + UTC_PLUS_2_SEC)) as UTCTimestamp;
              onCommitDrawing(
                {
                  id: `dr-${Date.now()}`,
                  kind: 'horz-line',
                  createdTfSec: stepSec,
                  points: [{ time: latestTime, price: plusMenu.price }],
                  style: getToolStyle('horz-line'),
                },
                true
              );
              onToast?.(
                `Horizontal line placed at ${formatPrice(plusMenu.price, instrument.decimals)}`
              );
              setPlusMenu(null);
            }}
            className="w-full px-[12px] py-[6px] flex items-center justify-between text-left hover:bg-[#323232] hover:text-white cursor-pointer"
          >
            <span className="truncate">
              Draw horizontal line at {formatPrice(plusMenu.price, instrument.decimals)}
            </span>
            <span className="text-[11px] text-[#8c8c8c] ml-[6px]">⌥ H</span>
          </button>
        </div>
      )}

      {/* Synchronized High-DPI Vector Drawing Canvas Overlay (60-120fps Coalesced Pointer Events) */}
      <canvas
        ref={overlayCanvasRef}
        style={{ touchAction: 'none' }}
        onPointerDown={handleOverlayPointerDown}
        onPointerMove={handleOverlayPointerMove}
        onPointerUp={handleOverlayPointerUp}
        onPointerCancel={handleOverlayPointerUp}
        onPointerLeave={() => {
          if (!isFreehandRef.current && !dragSessionRef.current) {
            activeDrawingCrosshairRef.current = null;
            scheduleCanvasPaint();
          }
        }}
        onDoubleClick={handleOverlayDoubleClick}
        className={`absolute inset-0 w-full h-full z-10 ${
          interceptCanvas ? `pointer-events-auto ${canvasCursorClass}` : 'pointer-events-none'
        }`}
      />

      {/* Interactive On-Chart Draggable Position, TP, SL, Order & Alert Chips */}
      {paneIndex === 0 &&
        onSetPositionTpSl &&
        onReversePosition &&
        onClosePosition &&
        onUpdatePendingOrder &&
        onCancelPendingOrder &&
        onUpdatePriceAlert &&
        onRemovePriceAlert && (
          <TvTradingLinesOverlay
            instrument={instrument}
            plotHeight={plotH}
            priceToY={priceToScreenY}
            yToPrice={screenYToPrice}
            positions={symbolPositions}
            pendingOrders={symbolPendingOrders}
            priceAlerts={symbolPriceAlerts}
            showPositionsOrders={
              !hideOptions.positionsOrders && displaySettings.showPositionsOrdersOnChart
            }
            showAlertLines={displaySettings.showAlertLines}
            draggableEnabled={displaySettings.draggableTradingLines}
            showPnlOnChip={displaySettings.showPnlOnChart}
            lookupInstrument={getInstrument}
            onSetPositionTpSl={onSetPositionTpSl}
            onReversePosition={onReversePosition}
            onClosePosition={onClosePosition}
            onUpdatePendingOrder={onUpdatePendingOrder}
            onCancelPendingOrder={onCancelPendingOrder}
            onUpdatePriceAlert={onUpdatePriceAlert}
            onRemovePriceAlert={onRemovePriceAlert}
            onToast={onToast}
          />
        )}

      {/* Timeline Corporate / Macro Event Badges (E / D / Lightning) */}
      {displaySettings.showTimelineEvents && subPaneStudies.length === 0 && (
        <TvTimelineEventsOverlay
          instrument={instrument}
          bars={bars}
          timeToX={timeToScreenX}
          plotWidth={plotW}
        />
      )}

      {/* Floating On-Hover Navigation Buttons (- / + / < / > / Reset) + Scroll to Real-Time (>>) */}
      <TvFloatingCanvasNav
        showScrollToLatest={pannedBack}
        onZoomOut={() => handleStepZoom(1.32)}
        onZoomIn={() => handleStepZoom(0.74)}
        onScrollLeft={() => handleStepScroll(-22)}
        onScrollRight={() => handleStepScroll(22)}
        onReset={handleResetPaneView}
        onScrollToRealTime={() => chartRef.current?.timeScale().scrollToRealTime()}
      />

      {/* Top-Left Status Line + Interactive Collapsible Study Legend (Exact 1-Line 26px XM Layout) */}
      {activeBar && (
        <div
          style={{
            left: displaySettings.scalePlacement === 'left' ? Math.round(scaleW) + 8 : 8,
            right: displaySettings.scalePlacement === 'right' ? Math.round(scaleW) + 8 : 8,
          }}
          className="pointer-events-none absolute top-[6px] z-20 flex flex-col gap-[2px] select-none"
        >
          <div className="min-h-[26px] flex flex-nowrap items-center gap-x-[8px] overflow-hidden">
            {displaySettings.showSymbolTitle && (
              <button
                type="button"
                title="Change symbol"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={onOpenSymbolSearch}
                className="pointer-events-auto text-[13px] font-medium text-[#e2e8f0] hover:text-white hover:bg-white/[0.06] px-[4px] -ml-[4px] rounded-[4px] leading-[20px] whitespace-nowrap cursor-pointer transition-colors shrink-0"
              >
                {instrument.chartTitle} · {legendShortTf}
                {legendStyleTag ? ` · ${legendStyleTag}` : ''}
              </button>
            )}

            {displaySettings.showOhlcLegend && (
              <div className="flex flex-nowrap items-baseline gap-x-[6px] text-[12px] leading-[18px] tabular-nums overflow-hidden">
                {chartStyle === 'high-low' ? (
                  <>
                    <span className="text-[#d1d4dc] whitespace-nowrap">
                      H
                      <span style={{ color: symbolSettings.highLowColor }}>
                        {formatPrice(activeBar.high, effectiveDecimals)}
                      </span>
                    </span>
                    <span className="text-[#d1d4dc] whitespace-nowrap">
                      L
                      <span style={{ color: symbolSettings.highLowColor }}>
                        {formatPrice(activeBar.low, effectiveDecimals)}
                      </span>
                    </span>
                  </>
                ) : chartStyle === 'hlc-bars' ? (
                  <>
                    <span className="text-[#d1d4dc] whitespace-nowrap">
                      H
                      <span style={{ color: symbolSettings.hlcBarColor }}>
                        {formatPrice(activeBar.high, effectiveDecimals)}
                      </span>
                    </span>
                    <span className="text-[#d1d4dc] whitespace-nowrap">
                      L
                      <span style={{ color: symbolSettings.hlcBarColor }}>
                        {formatPrice(activeBar.low, effectiveDecimals)}
                      </span>
                    </span>
                    <span className="text-[#d1d4dc] whitespace-nowrap">
                      C
                      <span style={{ color: symbolSettings.hlcBarColor }}>
                        {formatPrice(activeBar.close, effectiveDecimals)}
                      </span>
                    </span>
                    {displaySettings.showBarChange && (
                      <span
                        style={{ color: symbolSettings.hlcBarColor }}
                        className="whitespace-nowrap"
                      >
                        {barPos ? '+' : ''}
                        {formatPrice(barDiff, effectiveDecimals)} ({barPos ? '+' : ''}
                        {barPct.toFixed(2)}%)
                      </span>
                    )}
                  </>
                ) : chartStyle === 'hlc-area' ? (
                  <>
                    <span className="text-[#d1d4dc] whitespace-nowrap">
                      H
                      <span style={{ color: symbolSettings.hlcHighColor }}>
                        {formatPrice(activeBar.high, effectiveDecimals)}
                      </span>
                    </span>
                    <span className="text-[#d1d4dc] whitespace-nowrap">
                      L
                      <span style={{ color: symbolSettings.hlcLowColor }}>
                        {formatPrice(activeBar.low, effectiveDecimals)}
                      </span>
                    </span>
                    <span className="text-[#d1d4dc] whitespace-nowrap">
                      C
                      <span style={{ color: '#94a3b8' }}>
                        {formatPrice(activeBar.close, effectiveDecimals)}
                      </span>
                    </span>
                    {displaySettings.showBarChange && (
                      <span style={{ color: activeHex }} className="whitespace-nowrap">
                        {barPos ? '+' : ''}
                        {formatPrice(barDiff, effectiveDecimals)} ({barPos ? '+' : ''}
                        {barPct.toFixed(2)}%)
                      </span>
                    )}
                  </>
                ) : chartStyle === 'line' ||
                  chartStyle === 'line-markers' ||
                  chartStyle === 'step-line' ||
                  chartStyle === 'area' ||
                  chartStyle === 'baseline' ||
                  chartStyle === 'columns' ? (
                  (() => {
                    const singleClr =
                      chartStyle === 'area'
                        ? symbolSettings.areaLineColor
                        : chartStyle === 'baseline' || chartStyle === 'columns'
                          ? activeHex
                          : symbolSettings.lineColor;
                    const singleVal =
                      chartStyle === 'columns'
                        ? activeBar.close
                        : extractPriceSource(activeBar, symbolSettings.priceSource);
                    return (
                      <>
                        <span style={{ color: singleClr }} className="whitespace-nowrap">
                          {formatPrice(singleVal, effectiveDecimals)}
                        </span>
                        {displaySettings.showBarChange && (
                          <span style={{ color: singleClr }} className="whitespace-nowrap">
                            {barPos ? '+' : ''}
                            {formatPrice(barDiff, effectiveDecimals)} ({barPos ? '+' : ''}
                            {barPct.toFixed(2)}%)
                          </span>
                        )}
                      </>
                    );
                  })()
                ) : (
                  <>
                    <span className="text-[#d1d4dc] whitespace-nowrap">
                      O
                      <span style={{ color: activeHex }}>
                        {formatPrice(activeBar.open, effectiveDecimals)}
                      </span>
                    </span>
                    <span className="text-[#d1d4dc] whitespace-nowrap">
                      H
                      <span style={{ color: activeHex }}>
                        {formatPrice(activeBar.high, effectiveDecimals)}
                      </span>
                    </span>
                    <span className="text-[#d1d4dc] whitespace-nowrap">
                      L
                      <span style={{ color: activeHex }}>
                        {formatPrice(activeBar.low, effectiveDecimals)}
                      </span>
                    </span>
                    <span className="text-[#d1d4dc] whitespace-nowrap">
                      C
                      <span style={{ color: activeHex }}>
                        {formatPrice(activeBar.close, effectiveDecimals)}
                      </span>
                    </span>
                    {displaySettings.showBarChange && (
                      <span style={{ color: activeHex }} className="whitespace-nowrap">
                        {barPos ? '+' : ''}
                        {formatPrice(barDiff, effectiveDecimals)} ({barPos ? '+' : ''}
                        {barPct.toFixed(2)}%)
                      </span>
                    )}
                  </>
                )}

                {displaySettings.showVolumeInStatus && (
                  <span className="text-[#94a3b8] whitespace-nowrap text-[12px]">
                    Vol{' '}
                    <span style={{ color: activeHex }}>
                      {formatCompactVolume(activeBarVol)}
                    </span>
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Floating In-Chart Live SELL | spread | BUY Overlay (Exact 77.3x34 step_71_shot_1) */}
          {showQuickOverlay && displaySettings.showBuySellButtons && paneIndex === 0 && (
            <div
              aria-label="Quick trade overlay"
              onMouseDown={(e) => e.stopPropagation()}
              className="pointer-events-auto mt-[4px] flex items-center gap-[5px] select-none"
            >
              <button
                type="button"
                onClick={() => onQuickOrder('sell')}
                className="min-w-[78px] h-[34px] px-[8px] rounded-[4px] bg-[#ef5350] hover:bg-[#e53935] text-white flex flex-col items-center justify-center transition-colors cursor-pointer shadow-md"
              >
                <span className="text-[12px] font-semibold leading-[14px] tabular-nums">
                  {formatPrice(instrument.bid, instrument.decimals)}
                </span>
                <span className="text-[9.5px] font-medium uppercase tracking-[0.03em] text-white/95 leading-[11px]">
                  SELL
                </span>
              </button>
              <span className="min-w-[24px] text-center text-[11px] font-medium text-[#e2e8f0] tabular-nums">
                {instrument.spreadInt}
              </span>
              <button
                type="button"
                onClick={() => onQuickOrder('buy')}
                className="min-w-[78px] h-[34px] px-[8px] rounded-[4px] bg-[#3bbf8c] hover:bg-[#34b180] text-white flex flex-col items-center justify-center transition-colors cursor-pointer shadow-md"
              >
                <span className="text-[12px] font-semibold leading-[14px] tabular-nums">
                  {formatPrice(instrument.ask, instrument.decimals)}
                </span>
                <span className="text-[9.5px] font-medium uppercase tracking-[0.03em] text-white/95 leading-[11px]">
                  BUY
                </span>
              </button>
            </div>
          )}

          {/* Main-Pane Interactive Indicator Legend Rows + Collapse Chevron (matches gDhQWGng) */}
          {!hideOptions.indicators && mainPaneStudies.length > 0 && (
            <div className="mt-[2px] flex flex-col items-start gap-[1px]">
              {!legendCollapsed &&
                (displaySettings.showIndicatorTitles ||
                  displaySettings.showIndicatorValues) &&
                mainPaneStudies.map((st) => (
                  <TvInteractiveStudyRow
                    key={st.instanceId}
                    study={st}
                    readouts={activeReadoutsByStudy[st.instanceId] ?? []}
                    showTitle={displaySettings.showIndicatorTitles}
                    showInputs={displaySettings.showIndicatorInputs}
                    showValues={displaySettings.showIndicatorValues}
                    onToggleVisible={onToggleStudyVisible}
                    onOpenSettings={onOpenStudySettings}
                    onShowFormula={(s) =>
                      onToast?.(
                        `${BUILTIN_STUDIES_MAP[s.studyId]?.name}: ${
                          BUILTIN_STUDIES_MAP[s.studyId]?.formula
                        }`
                      )
                    }
                    onDuplicate={onDuplicateStudy}
                    onRemove={onRemoveStudy}
                  />
                ))}

              <button
                type="button"
                title={
                  legendCollapsed ? 'Show indicator legend' : 'Hide indicator legend'
                }
                onMouseDown={(e) => e.stopPropagation()}
                onClick={() => setLegendCollapsed((c) => !c)}
                className="pointer-events-auto mt-[2px] h-[18px] px-[6px] rounded-[4px] border border-white/15 bg-[#161c2b]/85 hover:bg-[#262f45] text-[#cbd5e1] text-[10px] flex items-center gap-[4px] cursor-pointer"
              >
                <span>{legendCollapsed ? `▸ ${mainPaneStudies.length}` : '▾'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Lower Oscillator Sub-Pane Interactive Headers (RSI, MACD, Stoch, ATR, ADX, etc.) */}
      {!hideOptions.indicators &&
        subPaneTopOffsets.map(({ study, top, idx }) => (
          <div
            key={study.instanceId}
            style={{
              top,
              left: displaySettings.scalePlacement === 'left' ? 86 : 12,
            }}
            className="pointer-events-none absolute z-20"
          >
            <TvInteractiveStudyRow
              study={study}
              readouts={activeReadoutsByStudy[study.instanceId] ?? []}
              showTitle={displaySettings.showIndicatorTitles}
              showInputs={displaySettings.showIndicatorInputs}
              showValues={displaySettings.showIndicatorValues}
              canMoveUp={idx > 0}
              canMoveDown={idx < subPaneStudies.length - 1}
              onToggleVisible={onToggleStudyVisible}
              onOpenSettings={onOpenStudySettings}
              onShowFormula={(s) =>
                onToast?.(
                  `${BUILTIN_STUDIES_MAP[s.studyId]?.name}: ${
                    BUILTIN_STUDIES_MAP[s.studyId]?.formula
                  }`
                )
              }
              onDuplicate={onDuplicateStudy}
              onMoveOrder={onMoveStudyOrder}
              onRemove={onRemoveStudy}
            />
          </div>
        ))}

      {/* Authentic TradingView 28x28 Circular Logo Badge (Clickable to switch Chart Engine) */}
      <button
        type="button"
        title="TradingView Chart Engine"
        aria-label="TradingView Chart Engine"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onOpenChartEngineMenu?.();
        }}
        style={{
          left: displaySettings.scalePlacement === 'left' ? Math.round(scaleW) + 9 : 9,
        }}
        className={`absolute bottom-[35px] z-20 w-[28px] h-[28px] rounded-full bg-[#131722] border border-[#253048] flex items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.45)] ${
          onOpenChartEngineMenu
            ? 'pointer-events-auto hover:border-[#3b4c6b] cursor-pointer'
            : 'pointer-events-none'
        }`}
      >
        <svg
          viewBox="0 0 28 28"
          className="w-[17px] h-[17px] text-white block"
          fill="currentColor"
        >
          <path d="M4 9h8.2v3.1H9.7V19H6.5v-6.9H4V9Zm11.4 1.85a1.95 1.95 0 1 1-3.9 0 1.95 1.95 0 0 1 3.9 0ZM19.9 9h3.3l-4.25 10h-3.3L19.9 9Z" />
        </svg>
      </button>

      {/* Interactive Price-Scale Axis Settings Hexagon Gear (Full TradingView Gear Menu) */}
      <div
        style={
          displaySettings.scalePlacement === 'right'
            ? { right: Math.max(22, Math.round(scaleW / 2) - 11) }
            : { left: Math.max(22, Math.round(scaleW / 2) - 11) }
        }
        className="absolute bottom-[4px] z-30"
      >
        <button
          type="button"
          title="Price scale settings"
          aria-label="Price scale settings"
          onClick={() => setAxisGearMenuOpen((o) => !o)}
          className="w-[22px] h-[22px] rounded-[4px] hover:bg-[#2a2a2a] flex items-center justify-center text-[#94a3b8] hover:text-white cursor-pointer"
        >
          <svg viewBox="0 0 28 28" className="w-[17px] h-[17px] block" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M18 14a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm-1 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
            />
            <path
              fillRule="evenodd"
              d="M8.5 5h11l5 9-5 9h-11l-5-9 5-9Zm-3.86 9L9.1 6h9.82l4.45 8-4.45 8H9.1l-4.45-8Z"
            />
          </svg>
        </button>

        {axisGearMenuOpen && (
          <div
            onMouseDown={(e) => e.stopPropagation()}
            style={
              displaySettings.scalePlacement === 'right'
                ? { right: 0 }
                : { left: 0 }
            }
            className="absolute bottom-[28px] w-[216px] rounded-[8px] bg-[#262626] border border-[#383838] shadow-2xl py-[6px] text-[12.5px] text-[#d1d4dc] z-50"
          >
            <button
              type="button"
              onClick={() => {
                onToggleAutoScale();
                setAxisGearMenuOpen(false);
              }}
              className="w-full px-[12px] py-[5px] flex items-center justify-between hover:bg-[#323232] cursor-pointer"
            >
              <span>Auto (fits data to screen)</span>
              {autoScale && <span className="text-[#2962ff]">✓</span>}
            </button>
            <button
              type="button"
              onClick={() => {
                onPatchDisplaySettings({
                  lockPriceToBarRatio: !displaySettings.lockPriceToBarRatio,
                });
                setAxisGearMenuOpen(false);
              }}
              className="w-full px-[12px] py-[5px] flex items-center justify-between hover:bg-[#323232] cursor-pointer"
            >
              <span>Lock price to bar ratio</span>
              {displaySettings.lockPriceToBarRatio && (
                <span className="text-[#2962ff]">✓</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                onPatchDisplaySettings({ invertScale: !displaySettings.invertScale });
                setAxisGearMenuOpen(false);
              }}
              className="w-full px-[12px] py-[5px] flex items-center justify-between hover:bg-[#323232] cursor-pointer"
            >
              <span>Invert scale (⌥I)</span>
              {displaySettings.invertScale && <span className="text-[#2962ff]">✓</span>}
            </button>
            <div className="my-[4px] h-[1px] bg-white/[0.08]" />
            {(
              [
                ['normal', 'Regular'],
                ['percent', 'Percent (⌥P)'],
                ['indexed100', 'Indexed to 100'],
                ['log', 'Logarithmic (⌥L)'],
              ] as [ChartScaleMode, string][]
            ).map(([mKey, mLbl]) => (
              <button
                key={mKey}
                type="button"
                onClick={() => {
                  onSelectScaleMode(mKey);
                  setAxisGearMenuOpen(false);
                }}
                className="w-full px-[12px] py-[5px] flex items-center justify-between hover:bg-[#323232] cursor-pointer"
              >
                <span>{mLbl}</span>
                {scaleMode === mKey && <span className="text-[#2962ff]">✓</span>}
              </button>
            ))}
            <div className="my-[4px] h-[1px] bg-white/[0.08]" />
            <button
              type="button"
              onClick={() => {
                onPatchDisplaySettings({
                  scalePlacement:
                    displaySettings.scalePlacement === 'right' ? 'left' : 'right',
                });
                setAxisGearMenuOpen(false);
              }}
              className="w-full px-[12px] py-[5px] text-left hover:bg-[#323232] cursor-pointer"
            >
              {displaySettings.scalePlacement === 'right'
                ? 'Move scale to left'
                : 'Move scale to right'}
            </button>
            <button
              type="button"
              onClick={() => {
                onPatchDisplaySettings({
                  showCountdown: !displaySettings.showCountdown,
                });
                setAxisGearMenuOpen(false);
              }}
              className="w-full px-[12px] py-[5px] flex items-center justify-between hover:bg-[#323232] cursor-pointer"
            >
              <span>Countdown to bar close</span>
              {displaySettings.showCountdown && (
                <span className="text-[#2962ff]">✓</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                handleResetPaneView();
                setAxisGearMenuOpen(false);
              }}
              className="w-full px-[12px] py-[5px] text-left hover:bg-[#323232] cursor-pointer"
            >
              Reset price scale
            </button>
          </div>
        )}
      </div>
    </div>
  );
});

const TvBottomTimezoneClock: React.FC<{
  activeTz: ReturnType<typeof getTimezoneById>;
  isOpen: boolean;
  onToggle: () => void;
}> = React.memo(({ activeTz, isOpen, onToggle }) => {
  const [clockText, setClockText] = useState(() =>
    formatClockForTimezone(new Date(), activeTz)
  );

  useEffect(() => {
    setClockText(formatClockForTimezone(new Date(), activeTz));
    const timer = window.setInterval(
      () => setClockText(formatClockForTimezone(new Date(), activeTz)),
      1000
    );
    return () => window.clearInterval(timer);
  }, [activeTz]);

  return (
    <button
      type="button"
      title="Change timezone"
      onClick={onToggle}
      className={`hidden md:inline-flex h-[28px] px-[6px] rounded-[4px] hover:bg-[#2a2a2a] items-center text-[13px] cursor-pointer transition-colors ${
        isOpen ? 'bg-[#303030] text-white' : 'text-[#d1d4dc] hover:text-white'
      }`}
    >
      {clockText}
    </button>
  );
});

/* ==========================================================================
   Main Pixel-Perfect XM & TradingView (gDhQWGng) Terminal Component
   ========================================================================== */

export interface TradingViewRealChartProps {
  instrument: MarketInstrument;
  showQuickOverlay?: boolean;
  onQuickOrder?: (side: 'buy' | 'sell') => void;
  positionOverlay?: {
    entryPrice: number;
    label: string;
    isProfit: boolean;
  };
  extraPriceLines?: ChartOverlayLine[];
  symbolPositions?: PortfolioPosition[];
  symbolPendingOrders?: PendingOrderItem[];
  symbolPriceAlerts?: PriceAlertItem[];
  orderQtyLabel?: string;
  onSelectInstrument?: (inst: MarketInstrument) => void;
  onCreateAlertAtPrice?: (price: number) => void;
  onPlacePendingAtPrice?: (side: 'buy' | 'sell', price: number) => void;
  onPrefillOrderAtPrice?: (price: number) => void;
  onSetPositionTpSl?: (
    posId: string,
    patch: { tpPrice?: number | null; slPrice?: number | null }
  ) => void;
  onReversePosition?: (posId: string) => void;
  onClosePosition?: (posId: string) => void;
  onUpdatePendingOrder?: (
    ordId: string,
    patch: { triggerPrice?: string; orderType?: PendingOrderItem['orderType'] }
  ) => void;
  onCancelPendingOrder?: (ordId: string) => void;
  onUpdatePriceAlert?: (alertId: string, targetPrice: string) => void;
  onRemovePriceAlert?: (alertId: string) => void;
  onOpenChartEngineMenu?: () => void;
  onToast?: (msg: string) => void;
}

export const TradingViewRealChart: React.FC<TradingViewRealChartProps> = React.memo(({
  instrument,
  showQuickOverlay = false,
  onQuickOrder,
  positionOverlay,
  extraPriceLines = [],
  symbolPositions = [],
  symbolPendingOrders = [],
  symbolPriceAlerts = [],
  orderQtyLabel = '0.01',
  onSelectInstrument,
  onCreateAlertAtPrice,
  onPlacePendingAtPrice,
  onPrefillOrderAtPrice,
  onSetPositionTpSl,
  onReversePosition,
  onClosePosition,
  onUpdatePendingOrder,
  onCancelPendingOrder,
  onUpdatePriceAlert,
  onRemovePriceAlert,
  onOpenChartEngineMenu,
  onToast,
}) => {
  const [timeframe, setTimeframe] = useState<ExtendedTimeframe>('1m');
  const [favoriteTimeframes, setFavoriteTimeframes] = useState<ExtendedTimeframe[]>(() =>
    loadJsonArray<ExtendedTimeframe>(FAV_TF_STORAGE_KEY, [])
  );
  const [openMenu, setOpenMenu] = useState<
    'tf' | 'style' | 'templates' | 'layout' | 'save' | 'snapshot' | 'goToDate' | 'tz' | null
  >(null);
  const [chartStyle, setChartStyle] = useState<ChartStyleMode>('candles');
  const [favoriteStyles, setFavoriteStyles] = useState<ChartStyleMode[]>(() =>
    loadJsonArray<ChartStyleMode>(FAV_STYLES_STORAGE_KEY, [])
  );

  // Parameterized Multi-Pane Studies & User Templates
  const [activeStudies, setActiveStudies] = useState<ActiveStudyInstance[]>([]);
  const [favoriteStudies, setFavoriteStudies] = useState<BuiltInStudyId[]>(() =>
    loadJsonArray<BuiltInStudyId>(FAV_STUDIES_STORAGE_KEY, ['vol', 'ema', 'rsi', 'macd', 'bb'])
  );
  const [userStudyTemplates, setUserStudyTemplates] = useState<SavedStudyTemplate[]>(() =>
    loadJsonArray<SavedStudyTemplate>(USER_STUDY_TEMPLATES_KEY, [])
  );
  const [studyTplNameInput, setStudyTplNameInput] = useState('');
  const [editingStudyId, setEditingStudyId] = useState<string | null>(null);

  // Modals & Drawers
  const [indicatorsModalOpen, setIndicatorsModalOpen] = useState(false);
  const [symbolModalState, setSymbolModalState] = useState<{
    mode: 'symbol' | 'compare';
    initialQuery: string;
  } | null>(null);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [objectTreeTab, setObjectTreeTab] = useState<'objects' | 'data' | null>(null);
  const [contextMenu, setContextMenu] = useState<TvContextMenuState | null>(null);
  const [comparedSymbols, setComparedSymbols] = useState<ActiveComparedSymbol[]>([]);

  // Multi-Chart Split Layout & Per-Pane Overrides + Real Sync
  const [layoutMode, setLayoutMode] = useState<SplitLayoutMode>('1');
  const [activePaneIdx, setActivePaneIdx] = useState(0);
  const [paneOverrides, setPaneOverrides] = useState<
    Record<number, { symbolId?: string; timeframe?: ExtendedTimeframe }>
  >({});
  const [syncOpts, setSyncOpts] = useState({
    symbol: true,
    interval: false,
    crosshair: true,
    time: false,
    dateRange: false,
  });
  const paneApisRef = useRef<
    Record<number, { chart: IChartApi | null; series: ISeriesApi<any> | null }>
  >({});
  const isSyncingCrosshairRef = useRef(false);
  const isSyncingRangeRef = useRef(false);

  // Named Layouts Persistence
  const [activeLayoutName, setActiveLayoutName] = useState('Unnamed');
  const [savedLayouts, setSavedLayouts] = useState<NamedChartLayout[]>(() =>
    loadJsonArray<NamedChartLayout>(NAMED_LAYOUTS_STORAGE_KEY, [])
  );
  const [renamingLayout, setRenamingLayout] = useState(false);
  const [layoutNameDraft, setLayoutNameDraft] = useState('Unnamed');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const [displaySettings, setDisplaySettings] = useState<ChartDisplaySettings>(() => ({
    ...DEFAULT_CHART_DISPLAY_SETTINGS,
  }));
  const [symbolSettings, setSymbolSettings] = useState<SymbolStyleSettings>(() => ({
    ...DEFAULT_SYMBOL_STYLE_SETTINGS,
  }));

  const [activeRange, setActiveRange] = useState<string | null>(null);
  const [visibleBarTarget, setVisibleBarTarget] = useState<number | null>(null);
  const [scaleMode, setScaleMode] = useState<ChartScaleMode>('normal');
  const [autoScale, setAutoScale] = useState(true);

  // Bar Replay State
  const [replayActive, setReplayActive] = useState(false);
  const [replaySelectingCut, setReplaySelectingCut] = useState(false);
  const [replayIndex, setReplayIndex] = useState<number | null>(null);
  const [replayPlaying, setReplayPlaying] = useState(false);
  const [replaySpeedMs, setReplaySpeedMs] = useState(650);

  // Cursor Time Lock & Copied Drawing Clipboard
  const [cursorLockedTime, setCursorLockedTime] = useState<UTCTimestamp | null>(null);
  const [copiedDrawing, setCopiedDrawing] = useState<ChartDrawing | null>(null);

  // Active Data Window Readout Snapshot (stored in refs so live ticks/crosshair NEVER re-render parent unless Data Window tab is open!)
  const [dataWindowState, setDataWindowState] = useState<{
    bar: LiveBar | null;
    barIdx: number;
    byStudy: Record<string, StudyReadoutPoint[]>;
  }>({ bar: null, barIdx: 0, byStudy: {} });
  const latestActiveReadoutRef = useRef<{
    bar: LiveBar | null;
    barIdx: number;
    byStudy: Record<string, StudyReadoutPoint[]>;
  }>({ bar: null, barIdx: 0, byStudy: {} });
  const latestFullReadoutsRef = useRef<
    Record<string, Map<number, StudyReadoutPoint[]>>
  >({});
  const objectTreeTabRef = useRef(objectTreeTab);
  objectTreeTabRef.current = objectTreeTab;

  useEffect(() => {
    if (objectTreeTab === 'data') {
      setDataWindowState(latestActiveReadoutRef.current);
    }
  }, [objectTreeTab]);

  const handleReportActiveReadouts = useCallback(
    (
      bar: LiveBar | null,
      barIdx: number,
      byStudy: Record<string, StudyReadoutPoint[]>,
      fullMap: Record<string, Map<number, StudyReadoutPoint[]>>
    ) => {
      latestFullReadoutsRef.current = fullMap;
      latestActiveReadoutRef.current = { bar, barIdx, byStudy };
      if (objectTreeTabRef.current === 'data') {
        setDataWindowState((prev) =>
          prev.bar?.time === bar?.time &&
          prev.bar?.close === bar?.close &&
          prev.barIdx === barIdx
            ? prev
            : { bar, barIdx, byStudy }
        );
      }
    },
    []
  );

  // Left 52px Drawing Toolbar State + Per-Tool Custom Style Presets
  const [activeTool, setActiveTool] = useState<ActiveToolId>('crosshair');
  const [toolStylesByKind, setToolStylesByKind] = useState<
    Partial<Record<DrawingToolId, DrawingStyle>>
  >({});
  const toolStylesByKindRef = useRef(toolStylesByKind);
  toolStylesByKindRef.current = toolStylesByKind;

  const getToolStyle = useCallback((toolId: DrawingToolId): DrawingStyle => {
    return toolStylesByKindRef.current[toolId] ?? createDefaultStyleForTool(toolId);
  }, []);
  const [selectedIconGlyph, setSelectedIconGlyph] = useState<string>('🎯');
  const [magnetEnabled, setMagnetEnabled] = useState(false);
  const [magnetStrength, setMagnetStrength] = useState<MagnetStrength>('weak');
  const [stayInDrawingMode, setStayInDrawingMode] = useState(false);
  const [lockDrawings, setLockDrawings] = useState(false);
  const [hideOptions, setHideOptions] = useState<HideOptionsState>({
    drawings: false,
    indicators: false,
    positionsOrders: false,
  });
  const [drawingsRailCollapsed, setDrawingsRailCollapsed] = useState(false);
  const [favoriteTools, setFavoriteTools] = useState<ActiveToolId[]>(() =>
    loadJsonArray<ActiveToolId>(FAV_TOOLS_STORAGE_KEY, [])
  );

  // Per-Symbol Drawings + Full Undo/Redo Snapshot Stacks
  const [drawings, setDrawings] = useState<ChartDrawing[]>(
    () => loadStoredDrawingsMap()[instrument.id] ?? []
  );
  const [pastHistory, setPastHistory] = useState<ChartDrawing[][]>([]);
  const [futureHistory, setFutureHistory] = useState<ChartDrawing[][]>([]);
  const [selectedDrawingId, setSelectedDrawingId] = useState<string | null>(null);
  const [pendingTextReq, setPendingTextReq] = useState<PendingTextRequest | null>(null);
  const [zoomStack, setZoomStack] = useState<LogicalRange[]>([]);

  const activeTz = useMemo(
    () => getTimezoneById(displaySettings.timezoneId),
    [displaySettings.timezoneId]
  );
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const primaryChartApiRef = useRef<IChartApi | null>(null);
  const primaryOverlayCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const patchDisplaySettings = useCallback((patch: Partial<ChartDisplaySettings>) => {
    setDisplaySettings((prev) => ({ ...prev, ...patch }));
    setHasUnsavedChanges(true);
  }, []);

  // Reload per-symbol persisted drawings cleanly when switching instruments
  const prevInstIdRef = useRef<string>(instrument.id);
  useEffect(() => {
    if (prevInstIdRef.current !== instrument.id) {
      prevInstIdRef.current = instrument.id;
      const saved = loadStoredDrawingsMap()[instrument.id] ?? [];
      setDrawings(saved);
      setPastHistory([]);
      setFutureHistory([]);
      setSelectedDrawingId(null);
      setZoomStack([]);
    }
  }, [instrument.id]);

  const mutateDrawingsWithHistory = useCallback(
    (updater: (prev: ChartDrawing[]) => ChartDrawing[]) => {
      setDrawings((prev) => {
        const next = updater(prev);
        setPastHistory((h) => [...h.slice(-49), prev]);
        setFutureHistory([]);
        saveStoredDrawingsForSymbol(instrument.id, next);
        return next;
      });
      setHasUnsavedChanges(true);
    },
    [instrument.id]
  );

  const commitDrawing = useCallback(
    (d: ChartDrawing, autoSelect = false) => {
      mutateDrawingsWithHistory((prev) => [...prev, d]);
      if (autoSelect) setSelectedDrawingId(d.id);
    },
    [mutateDrawingsWithHistory]
  );

  const liveUpdateDrawing = useCallback(
    (updated: ChartDrawing) => {
      setDrawings((prev) => {
        const next = prev.map((d) => (d.id === updated.id ? updated : d));
        saveStoredDrawingsForSymbol(instrument.id, next);
        return next;
      });
    },
    [instrument.id]
  );

  const finalizeDragMutation = useCallback(
    (before: ChartDrawing, after: ChartDrawing) => {
      setDrawings((prev) => {
        setPastHistory((h) => [
          ...h.slice(-49),
          prev.map((d) => (d.id === before.id ? before : d)),
        ]);
        setFutureHistory([]);
        const next = prev.map((d) => (d.id === after.id ? after : d));
        saveStoredDrawingsForSymbol(instrument.id, next);
        return next;
      });
      setHasUnsavedChanges(true);
    },
    [instrument.id]
  );

  const deleteSingleDrawing = useCallback(
    (id: string) => {
      mutateDrawingsWithHistory((prev) => prev.filter((d) => d.id !== id));
      setSelectedDrawingId((curr) => (curr === id ? null : curr));
    },
    [mutateDrawingsWithHistory]
  );

  const handleUndo = useCallback(() => {
    setPastHistory((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setDrawings((curr) => {
        setFutureHistory((fut) => [...fut, curr]);
        saveStoredDrawingsForSymbol(instrument.id, previous);
        return previous;
      });
      setSelectedDrawingId(null);
      return past.slice(0, -1);
    });
  }, [instrument.id]);

  const handleRedo = useCallback(() => {
    setFutureHistory((fut) => {
      if (fut.length === 0) return fut;
      const restored = fut[fut.length - 1];
      setDrawings((curr) => {
        setPastHistory((past) => [...past, curr]);
        saveStoredDrawingsForSymbol(instrument.id, restored);
        return restored;
      });
      setSelectedDrawingId(null);
      return fut.slice(0, -1);
    });
  }, [instrument.id]);

  const handleZoomOut = useCallback(() => {
    setZoomStack((prev) => {
      if (prev.length === 0) return prev;
      const lastRange = prev[prev.length - 1];
      const api = primaryChartApiRef.current;
      if (api) {
        api.timeScale().setVisibleLogicalRange(lastRange);
        api.priceScale(displaySettings.scalePlacement).applyOptions({ autoScale: true });
      }
      return prev.slice(0, -1);
    });
  }, [displaySettings.scalePlacement]);

  const toggleFavoriteTool = useCallback((toolId: ActiveToolId) => {
    setFavoriteTools((prev) => {
      const next = prev.includes(toolId)
        ? prev.filter((x) => x !== toolId)
        : [...prev, toolId];
      try {
        window.localStorage.setItem(FAV_TOOLS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleFavoriteStyle = useCallback((mode: ChartStyleMode) => {
    setFavoriteStyles((prev) => {
      const next = prev.includes(mode)
        ? prev.filter((x) => x !== mode)
        : [...prev, mode];
      try {
        window.localStorage.setItem(FAV_STYLES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleFavoriteTimeframe = useCallback((tf: ExtendedTimeframe) => {
    setFavoriteTimeframes((prev) => {
      const next = prev.includes(tf)
        ? prev.filter((x) => x !== tf)
        : [...prev, tf];
      try {
        window.localStorage.setItem(FAV_TF_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleFavoriteStudy = useCallback((id: BuiltInStudyId) => {
    setFavoriteStudies((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      try {
        window.localStorage.setItem(FAV_STUDIES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const { feedMode, setFocusedSymbolId, syncCandleClose, getInstrument } =
    useLiveMarketFeed();
  const currentIntervalMeta =
    ALL_INTERVALS.find((it) => it.id === timeframe) ?? ALL_INTERVALS[4];

  useEffect(() => {
    setFocusedSymbolId(instrument.id);
  }, [instrument.id, setFocusedSymbolId]);

  const makeFallbackBars = useCallback(
    (inst: MarketInstrument, tf: ExtendedTimeframe): LiveBar[] => {
      const baseTf = (ALL_INTERVALS.find((i) => i.id === tf)?.baseTf ??
        '1m') as Timeframe;
      const raw = generateOhlcSeries(inst, baseTf);
      const stepSec = TF_SECONDS[tf];
      const nowUtc2 = Math.floor(Date.now() / 1000) + UTC_PLUS_2_SEC;
      const endBucket = Math.floor(nowUtc2 / stepSec) * stepSec;
      return raw.map((c, idx) => ({
        time: (endBucket - (raw.length - 1 - idx) * stepSec) as UTCTimestamp,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      }));
    },
    []
  );

  const currentBarsKey = `${instrument.id}:${timeframe}`;
  const [barsEntry, setBarsEntry] = useState<{ key: string; bars: LiveBar[] }>(() => ({
    key: currentBarsKey,
    bars: makeFallbackBars(instrument, timeframe),
  }));
  const barsSourceRef = useRef<'fallback' | 'live'>('fallback');
  const barsAnchorPriceRef = useRef<number>(instrument.bid);
  const latestInstrumentRef = useRef<MarketInstrument>(instrument);
  latestInstrumentRef.current = instrument;

  const fullBars = useMemo(() => {
    if (barsEntry.key === currentBarsKey) return barsEntry.bars;
    barsSourceRef.current = 'fallback';
    barsAnchorPriceRef.current = latestInstrumentRef.current.bid;
    return makeFallbackBars(latestInstrumentRef.current, timeframe);
  }, [barsEntry, currentBarsKey, makeFallbackBars, timeframe]);

  // Slice bars when Bar Replay is active
  const bars = useMemo(() => {
    if (!replayActive || replayIndex === null) return fullBars;
    const clamped = Math.max(10, Math.min(fullBars.length - 1, replayIndex));
    return fullBars.slice(0, clamped + 1);
  }, [fullBars, replayActive, replayIndex]);

  useEffect(() => {
    if (!replayActive || !replayPlaying) return;
    const timer = window.setInterval(() => {
      setReplayIndex((curr) => {
        const idx = curr ?? fullBars.length - 1;
        if (idx >= fullBars.length - 1) {
          setReplayPlaying(false);
          return fullBars.length - 1;
        }
        return idx + 1;
      });
    }, replaySpeedMs);
    return () => window.clearInterval(timer);
  }, [fullBars.length, replayActive, replayPlaying, replaySpeedMs]);

  const selectedDrawing = useMemo(
    () =>
      selectedDrawingId
        ? drawings.find((d) => d.id === selectedDrawingId) ?? null
        : null,
    [drawings, selectedDrawingId]
  );

  const isActiveDrawingTool = Boolean(
    activeTool !== 'zoom-in' && ALL_SUB_TOOLS_MAP[activeTool]
  );

  // Active tool preset virtual drawing so Floating Style Toolbar appears immediately when Brush/Shape/Trend tool is selected (matches live real_xm.mov 1:1)
  const activeToolPresetDrawing = useMemo<ChartDrawing | null>(() => {
    if (!isActiveDrawingTool) return null;
    const kind = activeTool as DrawingToolId;
    return {
      id: `__preset_${kind}`,
      kind,
      points: [],
      style: toolStylesByKind[kind] ?? createDefaultStyleForTool(kind),
    };
  }, [activeTool, isActiveDrawingTool, toolStylesByKind]);

  const floatingToolbarDrawing = selectedDrawing ?? activeToolPresetDrawing;

  const handleFloatingToolbarUpdateStyle = useCallback(
    (patch: Partial<DrawingStyle>) => {
      if (isActiveDrawingTool) {
        const kind = activeTool as DrawingToolId;
        setToolStylesByKind((prev) => {
          const base = prev[kind] ?? createDefaultStyleForTool(kind);
          return { ...prev, [kind]: { ...base, ...patch } };
        });
      }
      if (selectedDrawingId) {
        mutateDrawingsWithHistory((prev) =>
          prev.map((d) =>
            d.id === selectedDrawingId ? { ...d, style: { ...d.style, ...patch } } : d
          )
        );
      }
    },
    [activeTool, isActiveDrawingTool, mutateDrawingsWithHistory, selectedDrawingId]
  );

  const handleToggleAutoScale = useCallback(() => {
    setAutoScale((a) => !a);
  }, []);

  const handleSwitchToCrosshair = useCallback(() => {
    setActiveTool('crosshair');
  }, []);

  const handlePushZoomRange = useCallback((r: LogicalRange) => {
    setZoomStack((prev) => [...prev, r]);
  }, []);

  const handlePickReplayCutTime = useCallback(
    (cutTime: UTCTimestamp) => {
      const foundIdx = fullBars.findIndex((b) => b.time >= cutTime);
      setReplayIndex(
        foundIdx >= 5 ? foundIdx : Math.max(5, fullBars.length - 20)
      );
      setReplaySelectingCut(false);
    },
    [fullBars]
  );

  const handleOpenSymbolSearch = useCallback(() => {
    setSymbolModalState({ mode: 'symbol', initialQuery: '' });
  }, []);

  const handlePaneCreateAlert = useCallback(
    (p: number) => {
      const inst = latestInstrumentRef.current;
      if (onCreateAlertAtPrice) onCreateAlertAtPrice(p);
      else
        onToast?.(
          `Price alert set on ${inst.symbol} at ${formatPrice(p, inst.decimals)}`
        );
    },
    [onCreateAlertAtPrice, onToast]
  );

  const handlePanePlacePending = useCallback(
    (side: 'buy' | 'sell', p: number) => {
      if (onPlacePendingAtPrice) onPlacePendingAtPrice(side, p);
      else onQuickOrder?.(side);
    },
    [onPlacePendingAtPrice, onQuickOrder]
  );

  const handlePanePrefillOrder = useCallback(
    (p: number) => {
      if (onPrefillOrderAtPrice) onPrefillOrderAtPrice(p);
      else onQuickOrder?.(p <= latestInstrumentRef.current.bid ? 'buy' : 'sell');
    },
    [onPrefillOrderAtPrice, onQuickOrder]
  );

  const duplicateSelectedDrawing = useCallback(() => {
    if (!selectedDrawing) return;
    const step = TF_SECONDS[timeframe] * 4;
    const dp = Math.max(
      instrument.bid * 0.0008,
      Math.pow(10, -instrument.decimals) * 10
    );
    const cloned: ChartDrawing = {
      ...JSON.parse(JSON.stringify(selectedDrawing)),
      id: `dr-${Date.now()}`,
      locked: false,
      points: selectedDrawing.points.map((p) => ({
        time: (p.time + step) as UTCTimestamp,
        fracTime:
          typeof p.fracTime === 'number' ? p.fracTime + step : undefined,
        price: p.price - dp,
      })),
      viewportPos: selectedDrawing.viewportPos
        ? {
            u: Math.min(0.9, selectedDrawing.viewportPos.u + 0.04),
            v: Math.min(0.92, selectedDrawing.viewportPos.v + 0.05),
          }
        : undefined,
    };
    commitDrawing(cloned, true);
  }, [commitDrawing, instrument.bid, instrument.decimals, selectedDrawing, timeframe]);

  const pasteCopiedDrawingAt = useCallback(
    (targetPrice?: number, targetTime?: UTCTimestamp) => {
      if (!copiedDrawing) return;
      const baseP = copiedDrawing.points[0]?.price ?? instrument.bid;
      const baseT =
        copiedDrawing.points[0]?.time ??
        (fullBars[fullBars.length - 1]?.time as UTCTimestamp);
      const dp =
        typeof targetPrice === 'number'
          ? targetPrice - baseP
          : -Math.max(instrument.bid * 0.0008, Math.pow(10, -instrument.decimals) * 8);
      const dt =
        typeof targetTime === 'number'
          ? targetTime - baseT
          : TF_SECONDS[timeframe] * 4;
      const pasted: ChartDrawing = {
        ...JSON.parse(JSON.stringify(copiedDrawing)),
        id: `dr-${Date.now()}`,
        locked: false,
        points: copiedDrawing.points.map((p) => ({
          time: (p.time + dt) as UTCTimestamp,
          fracTime:
            typeof p.fracTime === 'number' ? p.fracTime + dt : undefined,
          price: p.price + dp,
        })),
      };
      commitDrawing(pasted, true);
      onToast?.(
        `Pasted ${ALL_SUB_TOOLS_MAP[copiedDrawing.kind]?.label ?? 'drawing'}`
      );
    },
    [commitDrawing, copiedDrawing, fullBars, instrument.bid, instrument.decimals, onToast, timeframe]
  );

  const handleSaveNamedLayout = useCallback(
    (asNewName?: string) => {
      saveStoredDrawingsForSymbol(instrument.id, drawings);
      const name = (asNewName ?? activeLayoutName).trim() || 'Unnamed';
      setActiveLayoutName(name);
      const entry: NamedChartLayout = {
        id: `lay-${name.toLowerCase().replace(/\s+/g, '-')}`,
        name,
        updatedAt: Date.now(),
        timeframe,
        chartStyle,
        layoutMode,
        studies: activeStudies,
        displaySettings,
        symbolSettings,
      };
      setSavedLayouts((prev) => {
        const next = [entry, ...prev.filter((l) => l.name !== name)];
        try {
          window.localStorage.setItem(NAMED_LAYOUTS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      setHasUnsavedChanges(false);
      onToast?.(`Saved layout "${name}"`);
    },
    [
      activeLayoutName,
      activeStudies,
      chartStyle,
      displaySettings,
      drawings,
      instrument.id,
      layoutMode,
      onToast,
      symbolSettings,
      timeframe,
    ]
  );

  // Global keyboard shortcuts (Undo/Redo, Copy/Paste drawing, Save layout, Alt+R/A/I/L/P/G/T/H/V/F, Symbol typing)
  useEffect(() => {
    const onDocDown = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setOpenMenu((curr) =>
          curr === 'goToDate' || curr === 'tz' ? curr : null
        );
      }
      setContextMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      const inInput =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        Boolean((e.target as HTMLElement | null)?.isContentEditable);

      if (e.key === 'Escape') {
        setOpenMenu(null);
        setContextMenu(null);
        setIndicatorsModalOpen(false);
        setSymbolModalState(null);
        setSettingsModalOpen(false);
        setEditingStudyId(null);
        setPendingTextReq(null);
        setReplaySelectingCut(false);
        if (!inInput) {
          setSelectedDrawingId(null);
          setActiveTool('crosshair');
        }
        return;
      }

      if (inInput) return;

      if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        selectedDrawingId &&
        !lockDrawings
      ) {
        const sel = drawings.find((d) => d.id === selectedDrawingId);
        if (sel && !sel.locked) {
          e.preventDefault();
          deleteSingleDrawing(selectedDrawingId);
        }
        return;
      }

      if (e.metaKey || e.ctrlKey) {
        const k = e.key.toLowerCase();
        if (k === 'z') {
          e.preventDefault();
          if (e.shiftKey) handleRedo();
          else handleUndo();
          return;
        }
        if (k === 'y') {
          e.preventDefault();
          handleRedo();
          return;
        }
        if (k === 's') {
          e.preventDefault();
          handleSaveNamedLayout();
          return;
        }
        if (k === 'c' && selectedDrawing) {
          e.preventDefault();
          setCopiedDrawing(selectedDrawing);
          onToast?.(
            `Copied ${ALL_SUB_TOOLS_MAP[selectedDrawing.kind]?.label ?? 'drawing'}`
          );
          return;
        }
        if (k === 'v' && copiedDrawing) {
          e.preventDefault();
          pasteCopiedDrawingAt();
          return;
        }
      }

      if (e.altKey) {
        const k = e.key.toLowerCase();
        if (k === 't') {
          e.preventDefault();
          setActiveTool('trendline');
        } else if (k === 'h') {
          e.preventDefault();
          setActiveTool('horz-line');
        } else if (k === 'j') {
          e.preventDefault();
          setActiveTool('horz-ray');
        } else if (k === 'v') {
          e.preventDefault();
          setActiveTool('vert-line');
        } else if (k === 'c') {
          e.preventDefault();
          setActiveTool('cross-line');
        } else if (k === 'f') {
          e.preventDefault();
          setActiveTool('fib-retracement');
        } else if (k === 'r') {
          e.preventDefault();
          primaryChartApiRef.current?.timeScale().scrollToRealTime();
          primaryChartApiRef.current
            ?.priceScale(displaySettings.scalePlacement)
            .applyOptions({ autoScale: true });
        } else if (k === 'i') {
          e.preventDefault();
          patchDisplaySettings({ invertScale: !displaySettings.invertScale });
        } else if (k === 'l') {
          e.preventDefault();
          setScaleMode((m) => (m === 'log' ? 'normal' : 'log'));
        } else if (k === 'p') {
          e.preventDefault();
          setScaleMode((m) => (m === 'percent' ? 'normal' : 'percent'));
        } else if (k === 'g') {
          e.preventDefault();
          setOpenMenu((m) => (m === 'goToDate' ? null : 'goToDate'));
        } else if (k === 'a') {
          e.preventDefault();
          onCreateAlertAtPrice?.(latestInstrumentRef.current.bid);
        }
        return;
      }

      if (replayActive && e.shiftKey && e.key === 'ArrowRight') {
        e.preventDefault();
        setReplayIndex((curr) =>
          Math.min(fullBars.length - 1, (curr ?? fullBars.length - 1) + 1)
        );
        return;
      }

      // Direct letter typing opens TradingView Symbol Search Modal
      if (
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        /^[a-zA-Z]$/.test(e.key) &&
        !indicatorsModalOpen &&
        !settingsModalOpen &&
        !symbolModalState
      ) {
        setSymbolModalState({ mode: 'symbol', initialQuery: e.key.toUpperCase() });
      }
    };
    document.addEventListener('mousedown', onDocDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [
    copiedDrawing,
    deleteSingleDrawing,
    displaySettings.invertScale,
    displaySettings.scalePlacement,
    drawings,
    fullBars.length,
    handleRedo,
    handleSaveNamedLayout,
    handleUndo,
    indicatorsModalOpen,
    lockDrawings,
    onCreateAlertAtPrice,
    onToast,
    pasteCopiedDrawingAt,
    patchDisplaySettings,
    replayActive,
    selectedDrawing,
    selectedDrawingId,
    settingsModalOpen,
    symbolModalState,
  ]);

  // Fetch live real-time historical candles (including genuine Binance r[5] bar volume)
  useEffect(() => {
    let active = true;
    const targetKey = `${instrument.id}:${timeframe}`;
    const inst = latestInstrumentRef.current;

    setBarsEntry((prev) => {
      if (prev.key === targetKey && barsSourceRef.current === 'live') {
        return prev;
      }
      barsSourceRef.current = 'fallback';
      barsAnchorPriceRef.current = inst.bid;
      return { key: targetKey, bars: makeFallbackBars(inst, timeframe) };
    });

    const loadCandles = async () => {
      try {
        const binanceSym = BINANCE_SYMBOL_BY_ID[inst.id];

        // Always try backend /api/live-candles first so XM MT5 Farm candles win for all symbols (including BTCUSD/ETHUSD)
        {
          const res = await fetch(
            `/api/live-candles?id=${encodeURIComponent(
              inst.id
            )}&interval=${encodeURIComponent(timeframe)}&baseTf=${encodeURIComponent(
              currentIntervalMeta.baseTf
            )}`
          );
          if (res.ok && active) {
            const json = (await res.json()) as {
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
            const list: LiveBar[] = (json.candles ?? [])
              .map((c) => ({
                time: (Math.floor(c.time) + UTC_PLUS_2_SEC) as UTCTimestamp,
                open: c.open,
                high: c.high,
                low: c.low,
                close: c.close,
                volume: c.volume,
              }))
              .filter((b) => Number.isFinite(b.close) && b.close > 0);
            if (
              (json.source === 'xm-mt5' && list.length >= 5) ||
              (!binanceSym && list.length >= 20)
            ) {
              barsSourceRef.current = 'live';
              setBarsEntry({ key: targetKey, bars: list });
              if (
                json.source !== 'xm-mt5' &&
                latestInstrumentRef.current.liveSource !== 'xm-mt5' &&
                latestInstrumentRef.current.liveSource !== 'binance-ws'
              ) {
                syncCandleClose(inst.id, list[list.length - 1].close);
              }
              return;
            }
          }
        }

        if (binanceSym) {
          const url = `https://api.binance.com/api/v3/klines?symbol=${binanceSym}&interval=${BINANCE_TF_MAP[timeframe]}&limit=1000`;
          const res = await fetch(url);
          if (res.ok && active) {
            const rows = (await res.json()) as [
              number,
              string,
              string,
              string,
              string,
              string
            ][];
            const list: LiveBar[] = rows
              .map((r) => {
                const open = Number(r[1]);
                const rawHigh = Number(r[2]);
                const rawLow = Number(r[3]);
                const close = Number(r[4]);
                const volume = Number(r[5]) || undefined;
                const body = Math.abs(close - open);
                const bodyTop = Math.max(open, close);
                const bodyBot = Math.min(open, close);
                const isOutlierRange =
                  close > 0 && (rawHigh - rawLow) / close > 0.0022;
                const maxWick =
                  body / Math.max(close, 1) > 0.003
                    ? Math.min(body * 0.12, close * 0.00055)
                    : Math.max(body * 1.4, close * 0.00085);
                const high = isOutlierRange
                  ? Math.min(rawHigh, bodyTop + maxWick)
                  : rawHigh;
                const low = isOutlierRange
                  ? Math.max(rawLow, bodyBot - maxWick)
                  : rawLow;
                return {
                  time: (Math.floor(r[0] / 1000) + UTC_PLUS_2_SEC) as UTCTimestamp,
                  open,
                  high,
                  low,
                  close,
                  volume,
                };
              })
              .filter((b) => Number.isFinite(b.close) && b.close > 0);
            if (list.length >= 20) {
              barsSourceRef.current = 'live';
              setBarsEntry({ key: targetKey, bars: list });
              if (
                latestInstrumentRef.current.liveSource !== 'xm-mt5' &&
                latestInstrumentRef.current.liveSource !== 'binance-ws'
              ) {
                syncCandleClose(inst.id, list[list.length - 1].close);
              }
              return;
            }
          }
        }
      } catch {
        // Fallback bars displayed seamlessly
      }
    };

    loadCandles();
    return () => {
      active = false;
    };
  }, [
    currentIntervalMeta.baseTf,
    feedMode,
    instrument.id,
    makeFallbackBars,
    syncCandleClose,
    timeframe,
  ]);

  useEffect(() => {
    if (barsSourceRef.current !== 'fallback') return;
    const anchor = barsAnchorPriceRef.current;
    if (
      !Number.isFinite(anchor) ||
      anchor <= 0 ||
      !Number.isFinite(instrument.bid) ||
      instrument.bid <= 0
    ) {
      return;
    }
    if (Math.abs(instrument.bid - anchor) / anchor > 0.004) {
      barsAnchorPriceRef.current = instrument.bid;
      setBarsEntry({
        key: `${instrument.id}:${timeframe}`,
        bars: makeFallbackBars(latestInstrumentRef.current, timeframe),
      });
    }
  }, [instrument.bid, instrument.id, makeFallbackBars, timeframe]);

  // Study CRUD actions
  const addStudy = useCallback(
    (
      studyId: BuiltInStudyId,
      presetInputs?: Record<string, number | string | boolean>,
      color?: string
    ) => {
      const created = createStudyInstance(studyId, presetInputs, color);
      setActiveStudies((prev) => [...prev, created]);
      setHasUnsavedChanges(true);
    },
    []
  );

  const toggleStudyVisible = useCallback((instanceId: string) => {
    setActiveStudies((prev) =>
      prev.map((s) =>
        s.instanceId === instanceId ? { ...s, visible: !s.visible } : s
      )
    );
  }, []);

  const updateStudyInstance = useCallback((updated: ActiveStudyInstance) => {
    setActiveStudies((prev) =>
      prev.map((s) => (s.instanceId === updated.instanceId ? updated : s))
    );
    setHasUnsavedChanges(true);
  }, []);

  const duplicateStudyInstance = useCallback((study: ActiveStudyInstance) => {
    const copy: ActiveStudyInstance = {
      ...JSON.parse(JSON.stringify(study)),
      instanceId: `st-${study.studyId}-${Date.now()}`,
    };
    setActiveStudies((prev) => [...prev, copy]);
    setHasUnsavedChanges(true);
  }, []);

  const moveSubPaneStudyOrder = useCallback((instanceId: string, dir: -1 | 1) => {
    setActiveStudies((prev) => {
      const subIndices = prev
        .map((s, idx) => (BUILTIN_STUDIES_MAP[s.studyId]?.pane === 'sub' ? idx : -1))
        .filter((i) => i >= 0);
      const posInSub = subIndices.findIndex(
        (arrIdx) => prev[arrIdx].instanceId === instanceId
      );
      const swapPos = posInSub + dir;
      if (posInSub < 0 || swapPos < 0 || swapPos >= subIndices.length) return prev;
      const copy = [...prev];
      const a = subIndices[posInSub];
      const b = subIndices[swapPos];
      [copy[a], copy[b]] = [copy[b], copy[a]];
      return copy;
    });
  }, []);

  const removeStudyInstance = useCallback((instanceId: string) => {
    setActiveStudies((prev) => prev.filter((s) => s.instanceId !== instanceId));
    setHasUnsavedChanges(true);
  }, []);

  // Composited HiDPI Snapshot (Chart + Vector Drawings Canvas)
  const buildCompositedSnapshotCanvas = useCallback((): HTMLCanvasElement | null => {
    const api = primaryChartApiRef.current;
    if (!api) return null;
    try {
      const baseCanvas = api.takeScreenshot(true);
      const out = document.createElement('canvas');
      out.width = baseCanvas.width;
      out.height = baseCanvas.height;
      const ctx = out.getContext('2d');
      if (!ctx) return baseCanvas;
      ctx.drawImage(baseCanvas, 0, 0);
      const overlay = primaryOverlayCanvasRef.current;
      if (overlay && overlay.width > 0 && overlay.height > 0) {
        ctx.drawImage(overlay, 0, 0, out.width, out.height);
      }
      return out;
    } catch {
      return null;
    }
  }, []);

  const handleDownloadSnapshot = useCallback(() => {
    const snap = buildCompositedSnapshotCanvas();
    if (snap) {
      const link = document.createElement('a');
      link.download = `${instrument.symbol.replace(/#$/, '')}_${timeframe}.png`;
      link.href = snap.toDataURL('image/png');
      link.click();
      onToast?.(`Downloaded chart snapshot (${instrument.symbol})`);
    }
    setOpenMenu(null);
  }, [buildCompositedSnapshotCanvas, instrument.symbol, onToast, timeframe]);

  const handleCopySnapshot = useCallback(() => {
    const snap = buildCompositedSnapshotCanvas();
    setOpenMenu(null);
    if (!snap) return;
    snap.toBlob((blob) => {
      if (blob && navigator.clipboard && 'write' in navigator.clipboard) {
        navigator.clipboard
          .write([new ClipboardItem({ 'image/png': blob })])
          .then(() => onToast?.('Copied chart image to clipboard'))
          .catch(() => onToast?.('Captured chart image'));
      } else {
        onToast?.('Captured chart image');
      }
    }, 'image/png');
  }, [buildCompositedSnapshotCanvas, onToast]);

  const handleOpenSnapshotTab = useCallback(() => {
    const snap = buildCompositedSnapshotCanvas();
    setOpenMenu(null);
    if (!snap) return;
    const dataUrl = snap.toDataURL('image/png');
    const win = window.open();
    if (win) {
      win.document.write(
        `<body style="margin:0;background:#0f172a;display:flex;align-items:center;justify-content:center;min-height:100vh"><img src="${dataUrl}" style="max-width:100%;height:auto"/></body>`
      );
    }
  }, [buildCompositedSnapshotCanvas]);

  // Multi-Chart Split Layout & Sync Handlers
  const paneCount =
    layoutMode === '1' ? 1 : layoutMode === '4' ? 4 : layoutMode === '3' ? 3 : 2;
  const paneGridClass =
    layoutMode === '1'
      ? 'grid-cols-1 grid-rows-1'
      : layoutMode === '2v'
        ? 'grid-cols-2 grid-rows-1'
        : layoutMode === '2h'
          ? 'grid-cols-1 grid-rows-2'
          : layoutMode === '3'
            ? 'grid-cols-3 grid-rows-1'
            : 'grid-cols-2 grid-rows-2';

  const registerPaneApi = useCallback(
    (
      pIdx: number,
      entry: { chart: IChartApi | null; series: ISeriesApi<any> | null }
    ) => {
      paneApisRef.current[pIdx] = entry;
    },
    []
  );

  const handlePaneCrosshairSync = useCallback(
    (sourceIdx: number, time: UTCTimestamp | null, price: number | null) => {
      if (!syncOpts.crosshair || paneCount <= 1 || isSyncingCrosshairRef.current) {
        return;
      }
      isSyncingCrosshairRef.current = true;
      try {
        for (let i = 0; i < paneCount; i++) {
          if (i === sourceIdx) continue;
          const target = paneApisRef.current[i];
          if (!target?.chart || !target.series) continue;
          if (time !== null && price !== null) {
            try {
              target.chart.setCrosshairPosition(price, time, target.series);
            } catch {
              // different bar timestamps
            }
          } else {
            target.chart.clearCrosshairPosition();
          }
        }
      } finally {
        isSyncingCrosshairRef.current = false;
      }
    },
    [paneCount, syncOpts.crosshair]
  );

  const handlePaneRangeSync = useCallback(
    (sourceIdx: number, range: LogicalRange) => {
      if (
        (!syncOpts.time && !syncOpts.dateRange) ||
        paneCount <= 1 ||
        isSyncingRangeRef.current
      ) {
        return;
      }
      isSyncingRangeRef.current = true;
      try {
        for (let i = 0; i < paneCount; i++) {
          if (i === sourceIdx) continue;
          paneApisRef.current[i]?.chart?.timeScale().setVisibleLogicalRange(range);
        }
      } finally {
        isSyncingRangeRef.current = false;
      }
    },
    [paneCount, syncOpts.dateRange, syncOpts.time]
  );

  const handleSelectTimeframe = (nextTf: ExtendedTimeframe) => {
    if (paneCount > 1 && !syncOpts.interval && activePaneIdx > 0) {
      setPaneOverrides((prev) => ({
        ...prev,
        [activePaneIdx]: { ...prev[activePaneIdx], timeframe: nextTf },
      }));
    } else {
      setTimeframe(nextTf);
      if (syncOpts.interval) {
        setPaneOverrides((prev) => {
          const copy = { ...prev };
          Object.keys(copy).forEach((k) => {
            copy[Number(k)] = { ...copy[Number(k)], timeframe: undefined };
          });
          return copy;
        });
      }
    }
    setActiveRange(null);
    setVisibleBarTarget(null);
    setZoomStack([]);
    setHasUnsavedChanges(true);
    setOpenMenu(null);
  };

  const handleQuickOrder = useCallback(
    (side: 'buy' | 'sell') => {
      onQuickOrder?.(side);
    },
    [onQuickOrder]
  );

  const handlePrimaryHideToggle = useCallback(() => {
    setHideOptions((curr) => {
      const any = curr.drawings || curr.indicators || curr.positionsOrders;
      return any
        ? { drawings: false, indicators: false, positionsOrders: false }
        : { ...curr, drawings: true };
    });
  }, []);

  const handleRemoveDrawings = useCallback(() => {
    if (drawings.length > 0) {
      mutateDrawingsWithHistory(() => []);
      setSelectedDrawingId(null);
      onToast?.('Removed all chart drawings');
    }
    setActiveTool('crosshair');
  }, [drawings.length, mutateDrawingsWithHistory, onToast]);

  const handleRemoveIndicators = useCallback(() => {
    if (activeStudies.length > 0) {
      setActiveStudies([]);
      setHasUnsavedChanges(true);
      onToast?.('Removed all indicators');
    }
  }, [activeStudies.length, onToast]);

  const handleRemoveBoth = useCallback(() => {
    if (drawings.length > 0) {
      mutateDrawingsWithHistory(() => []);
      setSelectedDrawingId(null);
    }
    if (activeStudies.length > 0) {
      setActiveStudies([]);
    }
    setHasUnsavedChanges(true);
    setActiveTool('crosshair');
    onToast?.('Removed all drawings & indicators');
  }, [activeStudies.length, drawings.length, mutateDrawingsWithHistory, onToast]);

  const updateSelectedDrawingStyle = useCallback(
    (patch: Partial<DrawingStyle>) => {
      if (!selectedDrawingId) return;
      mutateDrawingsWithHistory((prev) =>
        prev.map((d) =>
          d.id === selectedDrawingId ? { ...d, style: { ...d.style, ...patch } } : d
        )
      );
    },
    [mutateDrawingsWithHistory, selectedDrawingId]
  );

  const updateSelectedDrawingMeta = useCallback(
    (patch: Partial<ChartDrawing>) => {
      if (!selectedDrawingId) return;
      mutateDrawingsWithHistory((prev) =>
        prev.map((d) => (d.id === selectedDrawingId ? { ...d, ...patch } : d))
      );
    },
    [mutateDrawingsWithHistory, selectedDrawingId]
  );

  const toggleSelectedDrawingLock = useCallback(() => {
    if (!selectedDrawingId) return;
    mutateDrawingsWithHistory((prev) =>
      prev.map((d) =>
        d.id === selectedDrawingId ? { ...d, locked: !d.locked } : d
      )
    );
  }, [mutateDrawingsWithHistory, selectedDrawingId]);

  const updateSelectedDrawingText = useCallback(
    (nextText: string) => {
      if (!selectedDrawingId) return;
      mutateDrawingsWithHistory((prev) =>
        prev.map((d) =>
          d.id === selectedDrawingId ? { ...d, text: nextText } : d
        )
      );
    },
    [mutateDrawingsWithHistory, selectedDrawingId]
  );

  const updateSelectedDrawingPoints = useCallback(
    (nextPoints: ChartAnchor[]) => {
      if (!selectedDrawingId) return;
      mutateDrawingsWithHistory((prev) =>
        prev.map((d) =>
          d.id === selectedDrawingId ? { ...d, points: nextPoints } : d
        )
      );
    },
    [mutateDrawingsWithHistory, selectedDrawingId]
  );

  const reorderSelectedDrawing = useCallback(
    (action: DrawingOrderAction) => {
      if (!selectedDrawingId) return;
      mutateDrawingsWithHistory((prev) => {
        const idx = prev.findIndex((d) => d.id === selectedDrawingId);
        if (idx < 0 || prev.length <= 1) return prev;
        const copy = [...prev];
        const [item] = copy.splice(idx, 1);
        if (action === 'front') copy.push(item);
        else if (action === 'back') copy.unshift(item);
        else if (action === 'forward')
          copy.splice(Math.min(copy.length, idx + 1), 0, item);
        else copy.splice(Math.max(0, idx - 1), 0, item);
        return copy;
      });
    },
    [mutateDrawingsWithHistory, selectedDrawingId]
  );

  const textModalInitial: TextEditorDraftState | null = useMemo(() => {
    if (!pendingTextReq) return null;
    const d = pendingTextReq.drawing;
    return {
      title: pendingTextReq.title,
      text: d.text ?? '',
      color: d.style.color,
      fontSize: d.style.fontSize ?? 13,
      bold: d.style.bold ?? true,
      italic: d.style.italic ?? false,
      showBackground: d.style.showBackground !== false,
    };
  }, [pendingTextReq]);

  const editingStudy = useMemo(
    () =>
      editingStudyId
        ? activeStudies.find((s) => s.instanceId === editingStudyId) ?? null
        : null,
    [activeStudies, editingStudyId]
  );

  const handleJumpToDateUnixSec = useCallback(
    (targetUtc2Sec: number) => {
      const api = primaryChartApiRef.current;
      if (!api || bars.length === 0) return;
      let nearestIdx = 0;
      let bestDist = Infinity;
      bars.forEach((b, idx) => {
        const dist = Math.abs(b.time - targetUtc2Sec);
        if (dist < bestDist) {
          bestDist = dist;
          nearestIdx = idx;
        }
      });
      const half = 45;
      api.timeScale().setVisibleLogicalRange({
        from: Math.max(0, nearestIdx - half),
        to: Math.min(bars.length - 1 + 11, nearestIdx + half),
      });
      onToast?.(
        `Jumped to ${formatBarTimestampInTz(bars[nearestIdx].time, activeTz, true)}`
      );
    },
    [activeTz, bars, onToast]
  );

  const activePaneTf =
    paneCount > 1 && !syncOpts.interval
      ? paneOverrides[activePaneIdx]?.timeframe ?? timeframe
      : timeframe;

  return (
    <div
      aria-label={`Live TradingView chart for ${instrument.chartTitle}`}
      style={{ fontFamily: TV_FONT_FAMILY }}
      className="w-full h-full flex flex-col bg-[#0f172a] overflow-hidden select-none relative"
    >
      {/* === 1. TOP 38px TRADINGVIEW CHARTING LIBRARY TOOLBAR (#0f172a) === */}
      <div
        ref={toolbarRef}
        className="h-[38px] shrink-0 px-[8px] flex items-center justify-between text-[14px] text-[#d1d4dc] bg-[#0f172a] z-30"
      >
        {/* Left Controls */}
        <div className="flex items-center gap-[3px] min-w-0">
          {/* Pinned Starred Favorite Timeframes + Active Timeframe Dropdown */}
          {favoriteTimeframes.map((ftf) => (
            <button
              key={ftf}
              type="button"
              onClick={() => handleSelectTimeframe(ftf)}
              className={`hidden md:flex h-[28px] px-[7px] rounded-[4px] text-[13px] items-center cursor-pointer transition-colors ${
                activePaneTf === ftf
                  ? 'bg-[#2a2e39] text-[#2962ff] font-medium'
                  : 'text-[#d1d4dc] hover:bg-[#2a2a2a] hover:text-white'
              }`}
            >
              {ftf}
            </button>
          ))}

          <div className="relative">
            <button
              type="button"
              title="Time Interval"
              onClick={() => setOpenMenu((m) => (m === 'tf' ? null : 'tf'))}
              className={`h-[30px] px-[9px] rounded-[4px] hover:bg-[#2a2a2a] text-[14px] font-normal flex items-center gap-[4px] cursor-pointer transition-colors ${
                openMenu === 'tf' ? 'bg-[#303030] text-white' : 'text-[#e2e8f0]'
              }`}
            >
              <span>{activePaneTf}</span>
            </button>

            {openMenu === 'tf' && (
              <div className="absolute left-0 top-[34px] w-[204px] max-h-[420px] overflow-y-auto xm-scroll-container rounded-[6px] bg-[#262626] border border-[#383838] shadow-2xl py-[6px] z-50 text-[13px]">
                {INTERVAL_GROUPS.map((grp, gIdx) => (
                  <div key={grp.section}>
                    {gIdx > 0 && <div className="my-[4px] h-[1px] bg-white/[0.08]" />}
                    <div className="px-[12px] py-[3px] text-[10px] font-semibold tracking-wider text-[#787b86]">
                      {grp.section}
                    </div>
                    {grp.items.map((it) => {
                      const active = activePaneTf === it.id;
                      const starred = favoriteTimeframes.includes(it.id);
                      return (
                        <div
                          key={it.id}
                          onClick={() => handleSelectTimeframe(it.id)}
                          className={`group w-full px-[12px] py-[5px] flex items-center justify-between cursor-pointer ${
                            active
                              ? 'bg-[#2962ff] text-white'
                              : 'text-[#d1d4dc] hover:bg-[#323232]'
                          }`}
                        >
                          <span>{it.label}</span>
                          <span className="flex items-center gap-[6px]">
                            <span className="text-[11px] opacity-75">{it.id}</span>
                            <button
                              type="button"
                              title={
                                starred
                                  ? 'Remove from favorites'
                                  : 'Add to favorites'
                              }
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleFavoriteTimeframe(it.id);
                              }}
                              className={`text-[12px] cursor-pointer ${
                                starred
                                  ? 'text-[#f59e0b] opacity-100'
                                  : 'opacity-0 group-hover:opacity-100 text-[#9ca3af] hover:text-white'
                              }`}
                            >
                              ★
                            </button>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>

          <span className="h-[20px] w-[1px] bg-[#222f46] mx-[4px]" />

          {/* Verbatim 17-Style Candlestick / Bar Style Dropdown + Pinned Favorites Strip */}
          <TvCandleStyleToolbarControl
            chartStyle={chartStyle}
            favoriteStyles={favoriteStyles}
            isOpen={openMenu === 'style'}
            onToggleOpen={() => setOpenMenu((m) => (m === 'style' ? null : 'style'))}
            onSelectStyle={(nextMode) => {
              setChartStyle(nextMode);
              setHasUnsavedChanges(true);
              setOpenMenu(null);
            }}
            onToggleFavoriteStyle={toggleFavoriteStyle}
          />

          <span className="h-[20px] w-[1px] bg-[#222f46] mx-[4px]" />

          {/* fx Indicators Button */}
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              setIndicatorsModalOpen(true);
            }}
            className="h-[30px] px-[7px] rounded-[4px] hover:bg-[#2a2a2a] flex items-center gap-[4px] text-[14px] text-[#d1d4dc] hover:text-white cursor-pointer transition-colors"
          >
            <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] shrink-0 block" fill="none">
              <path
                stroke="currentColor"
                d="M20 17l-5 5M15 17l5 5M9 11.5h7M17.5 8a2.5 2.5 0 0 0-5 0v11a2.5 2.5 0 0 1-5 0"
              />
            </svg>
            <span>Indicators</span>
            {activeStudies.length > 0 && (
              <span className="px-[5px] py-[0.5px] rounded-full bg-[#2962ff]/25 text-[#60a5fa] text-[10.5px] font-semibold">
                {activeStudies.length}
              </span>
            )}
          </button>

          {/* Indicator Templates (Built-in + User Custom Templates) */}
          <div className="relative hidden sm:block">
            <button
              type="button"
              title="Indicator Templates"
              onClick={() =>
                setOpenMenu((m) => (m === 'templates' ? null : 'templates'))
              }
              className={`h-[30px] w-[32px] rounded-[4px] hover:bg-[#2a2a2a] flex items-center justify-center cursor-pointer transition-colors ${
                openMenu === 'templates'
                  ? 'bg-[#303030] text-white'
                  : 'text-[#d1d4dc] hover:text-white'
              }`}
            >
              <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block">
                <path
                  fill="currentColor"
                  fillRule="evenodd"
                  d="M8 7h3a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM6 8c0-1.1.9-2 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8zm11-1h3a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zm-2 1c0-1.1.9-2 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2V8zm-4 8H8a1 1 0 0 0-1 1v3a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-3a1 1 0 0 0-1-1zm-3-1a2 2 0 0 0-2 2v3c0 1.1.9 2 2 2h3a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H8zm9 1h3a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1zm-2 1c0-1.1.9-2 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2v-3z"
                />
              </svg>
            </button>

            {openMenu === 'templates' && (
              <div className="absolute left-0 top-[34px] w-[252px] rounded-[6px] bg-[#262626] border border-[#383838] shadow-2xl py-[6px] z-50 text-[12.5px] text-[#d1d4dc]">
                <div className="px-[10px] pb-[6px] flex items-center gap-[6px]">
                  <input
                    type="text"
                    value={studyTplNameInput}
                    onChange={(e) => setStudyTplNameInput(e.target.value)}
                    placeholder="Save active studies as..."
                    className="flex-1 h-[28px] rounded-[4px] bg-[#181818] border border-[#3d3d3d] px-[8px] text-[12px] text-white outline-none"
                  />
                  <button
                    type="button"
                    disabled={activeStudies.length === 0}
                    onClick={() => {
                      if (activeStudies.length === 0) return;
                      const nm =
                        studyTplNameInput.trim() ||
                        `Template ${userStudyTemplates.length + 1}`;
                      const next: SavedStudyTemplate[] = [
                        {
                          id: `stpl-${Date.now()}`,
                          name: nm,
                          studies: activeStudies.map(({ instanceId: _i, ...rest }) => rest),
                        },
                        ...userStudyTemplates,
                      ];
                      setUserStudyTemplates(next);
                      try {
                        window.localStorage.setItem(
                          USER_STUDY_TEMPLATES_KEY,
                          JSON.stringify(next)
                        );
                      } catch {
                        // ignore
                      }
                      setStudyTplNameInput('');
                      onToast?.(`Saved indicator template "${nm}"`);
                    }}
                    className="h-[28px] px-[8px] rounded-[4px] bg-[#2962ff] hover:bg-[#1e53e5] text-white text-[11.5px] font-medium cursor-pointer disabled:opacity-40"
                  >
                    Save
                  </button>
                </div>

                {userStudyTemplates.length > 0 && (
                  <>
                    <div className="my-[4px] h-[1px] bg-white/[0.08]" />
                    {userStudyTemplates.map((tpl) => (
                      <div
                        key={tpl.id}
                        className="px-[12px] h-[30px] flex items-center justify-between hover:bg-[#323232]"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveStudies(
                              tpl.studies.map((s, idx) => ({
                                ...s,
                                instanceId: `st-${s.studyId}-${Date.now()}-${idx}`,
                              }))
                            );
                            setOpenMenu(null);
                          }}
                          className="flex-1 text-left truncate cursor-pointer"
                        >
                          {tpl.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = userStudyTemplates.filter(
                              (x) => x.id !== tpl.id
                            );
                            setUserStudyTemplates(next);
                            try {
                              window.localStorage.setItem(
                                USER_STUDY_TEMPLATES_KEY,
                                JSON.stringify(next)
                              );
                            } catch {
                              // ignore
                            }
                          }}
                          className="text-[#8c8c8c] hover:text-[#f23645] ml-[6px] cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </>
                )}

                <div className="my-[4px] h-[1px] bg-white/[0.08]" />
                <button
                  type="button"
                  onClick={() => {
                    setActiveStudies([
                      createStudyInstance('vol'),
                      createStudyInstance('ema', { length: 50 }, '#10b981'),
                      createStudyInstance('ema', { length: 200 }, '#f43f5e'),
                    ]);
                    setOpenMenu(null);
                  }}
                  className="w-full px-[12px] py-[6px] text-left hover:bg-[#323232] cursor-pointer"
                >
                  Volume + Institutional 50 / 200 EMA
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveStudies([
                      createStudyInstance('vol'),
                      createStudyInstance('rsi', { length: 14 }),
                      createStudyInstance('macd'),
                    ]);
                    setOpenMenu(null);
                  }}
                  className="w-full px-[12px] py-[6px] text-left hover:bg-[#323232] cursor-pointer"
                >
                  Volume + RSI (14) + MACD
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveStudies([
                      createStudyInstance('bb'),
                      createStudyInstance('vwap', { showBands: true }),
                    ]);
                    setOpenMenu(null);
                  }}
                  className="w-full px-[12px] py-[6px] text-left hover:bg-[#323232] cursor-pointer"
                >
                  Bollinger Bands + Session VWAP
                </button>
                <div className="my-[4px] h-[1px] bg-white/[0.08]" />
                <button
                  type="button"
                  onClick={() => {
                    setActiveStudies([]);
                    setOpenMenu(null);
                  }}
                  className="w-full px-[12px] py-[6px] text-left text-[#94a3b8] hover:bg-[#323232] cursor-pointer"
                >
                  Clear all indicators
                </button>
              </div>
            )}
          </div>

          <span className="hidden sm:block h-[20px] w-[1px] bg-[#222f46] mx-[4px]" />

          {/* Compare or Add Symbol (+) */}
          <button
            type="button"
            title="Compare or Add Symbol"
            onClick={() => {
              setOpenMenu(null);
              setSymbolModalState({ mode: 'compare', initialQuery: '' });
            }}
            className={`hidden sm:flex h-[30px] w-[32px] rounded-[4px] hover:bg-[#2a2a2a] items-center justify-center cursor-pointer transition-colors ${
              comparedSymbols.length > 0
                ? 'text-[#f59e0b]'
                : 'text-[#d1d4dc] hover:text-white'
            }`}
          >
            <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block">
              <path
                fill="currentColor"
                d="M14 22a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm0 1a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-.5-13.5v4h-4v1h4v4h1v-4h4v-1h-4v-4h-1Z"
              />
            </svg>
          </button>

          <span className="hidden md:block h-[20px] w-[1px] bg-[#222f46] mx-[4px]" />

          {/* Undo / Redo */}
          <div className="hidden md:flex items-center gap-[4px]">
            <button
              type="button"
              aria-label="Undo"
              title="Undo (Ctrl+Z)"
              disabled={pastHistory.length === 0}
              onClick={handleUndo}
              className={`h-[30px] w-[30px] rounded-[4px] flex items-center justify-center transition-colors ${
                pastHistory.length > 0
                  ? 'text-[#d1d4dc] hover:text-white hover:bg-[#2a2a2a] cursor-pointer'
                  : 'text-[#434e63] cursor-default'
              }`}
            >
              <svg viewBox="0 0 28 28" className="w-[25px] h-[25px] block">
                <path
                  fill="currentColor"
                  d="M8.707 13l2.647 2.646-.707.708L6.792 12.5l3.853-3.854.708.708L8.707 12H14.5a5.5 5.5 0 0 1 5.5 5.5V19h-1v-1.5a4.5 4.5 0 0 0-4.5-4.5H8.707z"
                />
              </svg>
            </button>
            <button
              type="button"
              aria-label="Redo"
              title="Redo (Ctrl+Y)"
              disabled={futureHistory.length === 0}
              onClick={handleRedo}
              className={`h-[30px] w-[30px] rounded-[4px] flex items-center justify-center transition-colors ${
                futureHistory.length > 0
                  ? 'text-[#d1d4dc] hover:text-white hover:bg-[#2a2a2a] cursor-pointer'
                  : 'text-[#434e63] cursor-default'
              }`}
            >
              <svg viewBox="0 0 28 28" className="w-[25px] h-[25px] block">
                <path
                  fill="currentColor"
                  d="M18.293 13l-2.647 2.646.707.708 3.854-3.854-3.854-3.854-.707.708L18.293 12H12.5A5.5 5.5 0 0 0 7 17.5V19h1v-1.5a4.5 4.5 0 0 1 4.5-4.5h5.793z"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Right Controls */}
        <div className="hidden sm:flex items-center gap-[5px] text-[#d1d4dc]">
          {/* Select Multi-Chart Layout + Wired Sync Switches */}
          <div className="relative">
            <button
              type="button"
              title="Select Layout"
              aria-label="Select Layout"
              onClick={() => setOpenMenu((m) => (m === 'layout' ? null : 'layout'))}
              className={`h-[30px] w-[32px] rounded-[4px] flex items-center justify-center cursor-pointer transition-colors ${
                openMenu === 'layout' || layoutMode !== '1'
                  ? 'bg-[#303030] text-white'
                  : 'hover:bg-[#2a2a2a] hover:text-white'
              }`}
            >
              <svg viewBox="-1 -1 21 19" className="w-[19px] h-[17px] block">
                <path
                  fill="currentColor"
                  d="M2.5 1C1.67 1 1 1.67 1 2.5v12c0 .83.67 1.5 1.5 1.5h14c.83 0 1.5-.67 1.5-1.5v-12c0-.83-.67-1.5-1.5-1.5h-14ZM0 2.5A2.5 2.5 0 0 1 2.5 0h14A2.5 2.5 0 0 1 19 2.5v12a2.5 2.5 0 0 1-2.5 2.5h-14A2.5 2.5 0 0 1 0 14.5v-12Z"
                />
                {layoutMode === '2v' && (
                  <path d="M9 0.5V16.5" stroke="currentColor" strokeWidth="1.2" />
                )}
                {layoutMode === '2h' && (
                  <path d="M0.5 8.5H18.5" stroke="currentColor" strokeWidth="1.2" />
                )}
                {layoutMode === '3' && (
                  <path d="M6.2 0.5V16.5M12.6 0.5V16.5" stroke="currentColor" strokeWidth="1.2" />
                )}
                {layoutMode === '4' && (
                  <path
                    d="M9 0.5V16.5M0.5 8.5H18.5"
                    stroke="currentColor"
                    strokeWidth="1.2"
                  />
                )}
              </svg>
            </button>

            {openMenu === 'layout' && (
              <div className="absolute right-0 top-[34px] w-[256px] rounded-[8px] bg-[#262626] border border-[#383838] shadow-2xl p-[12px] z-50 text-[12px]">
                <div className="flex items-center gap-[6px] pb-[10px] border-b border-white/[0.08]">
                  {(
                    [
                      ['1', '1'],
                      ['2v', '2|'],
                      ['2h', '2−'],
                      ['3', '3|'],
                      ['4', '4⊞'],
                    ] as [SplitLayoutMode, string][]
                  ).map(([lm, lbl]) => (
                    <button
                      key={lm}
                      type="button"
                      onClick={() => {
                        setLayoutMode(lm);
                        setOpenMenu(null);
                      }}
                      className={`h-[26px] px-[9px] rounded-[5px] font-medium cursor-pointer ${
                        layoutMode === lm
                          ? 'bg-[#2962ff] text-white'
                          : 'bg-[#323232] hover:bg-[#3f3f3f] text-[#cbd5e1]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                <div className="pt-[10px] space-y-[8px]">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8e9bb0]">
                    Sync in layout
                  </div>
                  {(
                    [
                      ['symbol', 'Symbol'],
                      ['interval', 'Interval'],
                      ['crosshair', 'Crosshair'],
                      ['time', 'Time'],
                      ['dateRange', 'Date range'],
                    ] as const
                  ).map(([key, label]) => {
                    const checked = syncOpts[key];
                    return (
                      <div key={key} className="flex items-center justify-between">
                        <span className="text-[12px] text-[#e2e8f0]">{label}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setSyncOpts((prev) => ({ ...prev, [key]: !prev[key] }))
                          }
                          className={`relative w-[32px] h-[18px] rounded-full transition-colors cursor-pointer ${
                            checked ? 'bg-[#2962ff]' : 'bg-[#363c4e]'
                          }`}
                        >
                          <span
                            className={`absolute top-[2px] left-[2px] w-[14px] h-[14px] rounded-full bg-white transition-transform ${
                              checked ? 'translate-x-[14px]' : ''
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Save + Manage Named Layouts (Exact single-line "Save" + chevron matching live XM step_82_shot_1) */}
          <div className="relative flex items-center ml-[2px]">
            <button
              type="button"
              onClick={() => handleSaveNamedLayout()}
              className="h-[30px] px-[10px] rounded-l-[4px] hover:bg-[#2a2a2a] flex items-center justify-center text-[14px] font-normal text-[#e2e8f0] hover:text-white cursor-pointer"
            >
              <span className="max-w-[96px] truncate">
                {activeLayoutName === 'Unnamed'
                  ? hasUnsavedChanges
                    ? 'Save*'
                    : 'Save'
                  : activeLayoutName}
              </span>
            </button>
            <button
              type="button"
              aria-label="Manage layouts"
              onClick={() => setOpenMenu((m) => (m === 'save' ? null : 'save'))}
              className="h-[30px] w-[20px] rounded-r-[4px] hover:bg-[#2a2a2a] flex items-center justify-center text-[#94a3b8] hover:text-white cursor-pointer"
            >
              <svg viewBox="0 0 16 8" className="w-[8px] h-[4.5px] block">
                <path
                  fill="currentColor"
                  d="M0 1.475l7.396 6.04.596.485.593-.49L16 1.39 14.807 0 7.393 6.122 8.58 6.12 1.186.08z"
                />
              </svg>
            </button>

            {openMenu === 'save' && (
              <div className="absolute right-0 top-[34px] w-[238px] rounded-[6px] bg-[#262626] border border-[#383838] shadow-2xl py-[6px] z-50 text-[12.5px] text-[#d1d4dc]">
                <button
                  type="button"
                  onClick={() => {
                    handleSaveNamedLayout();
                    setOpenMenu(null);
                  }}
                  className="w-full px-[12px] py-[6px] flex items-center justify-between hover:bg-[#323232] cursor-pointer"
                >
                  <span>Save layout</span>
                  <span className="text-[11px] text-[#8c8c8c]">⌘ S</span>
                </button>
                <div className="px-[12px] py-[5px] flex items-center justify-between text-[#cbd5e1]">
                  <span>Autosave</span>
                  <span className="text-[#2962ff]">✓</span>
                </div>

                {renamingLayout ? (
                  <div className="px-[10px] py-[5px] flex items-center gap-[5px]">
                    <input
                      type="text"
                      autoFocus
                      value={layoutNameDraft}
                      onChange={(e) => setLayoutNameDraft(e.target.value)}
                      className="flex-1 h-[26px] rounded bg-[#161616] border border-[#444] px-[6px] text-white outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        handleSaveNamedLayout(layoutNameDraft);
                        setRenamingLayout(false);
                        setOpenMenu(null);
                      }}
                      className="px-[7px] h-[26px] rounded bg-[#2962ff] text-white text-[11.5px] cursor-pointer"
                    >
                      Ok
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setLayoutNameDraft(activeLayoutName);
                      setRenamingLayout(true);
                    }}
                    className="w-full px-[12px] py-[6px] text-left hover:bg-[#323232] cursor-pointer"
                  >
                    Rename…
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    handleSaveNamedLayout(`${activeLayoutName} Copy`);
                    setOpenMenu(null);
                  }}
                  className="w-full px-[12px] py-[6px] text-left hover:bg-[#323232] cursor-pointer"
                >
                  Make a copy…
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveLayoutName('Unnamed');
                    setActiveStudies([]);
                    setLayoutMode('1');
                    setOpenMenu(null);
                    onToast?.('Created clean layout');
                  }}
                  className="w-full px-[12px] py-[6px] text-left hover:bg-[#323232] cursor-pointer"
                >
                  Create new layout…
                </button>

                <div className="my-[4px] h-[1px] bg-white/[0.08]" />
                <button
                  type="button"
                  onClick={() => {
                    downloadChartBarsAsCsv({
                      symbol: instrument.symbol,
                      timeframe,
                      bars,
                      studies: activeStudies,
                      readoutsByInstance: latestFullReadoutsRef.current,
                    });
                    setOpenMenu(null);
                    onToast?.(`Exported ${bars.length} bars to CSV`);
                  }}
                  className="w-full px-[12px] py-[6px] text-left hover:bg-[#323232] cursor-pointer"
                >
                  Download chart data (.csv)…
                </button>

                {savedLayouts.length > 0 && (
                  <>
                    <div className="my-[4px] h-[1px] bg-white/[0.08]" />
                    <div className="px-[12px] py-[3px] text-[10px] uppercase tracking-wider text-[#8c8c8c]">
                      Open Layout
                    </div>
                    {savedLayouts.slice(0, 5).map((lay) => (
                      <button
                        key={lay.id}
                        type="button"
                        onClick={() => {
                          setActiveLayoutName(lay.name);
                          setTimeframe(lay.timeframe);
                          setChartStyle(lay.chartStyle);
                          setLayoutMode(lay.layoutMode);
                          setActiveStudies(lay.studies);
                          setDisplaySettings(lay.displaySettings);
                          setSymbolSettings(lay.symbolSettings);
                          setOpenMenu(null);
                          onToast?.(`Loaded layout "${lay.name}"`);
                        }}
                        className="w-full px-[12px] py-[5px] flex items-center justify-between hover:bg-[#323232] cursor-pointer"
                      >
                        <span className="truncate">{lay.name}</span>
                        {lay.name === activeLayoutName && (
                          <span className="text-[#2962ff]">✓</span>
                        )}
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>

          <span className="h-[20px] w-[1px] bg-[#222f46] mx-[2px]" />

          {/* Chart Properties Hexagon Gear */}
          <button
            type="button"
            title="Chart properties"
            onClick={() => {
              setOpenMenu(null);
              setSettingsModalOpen(true);
            }}
            className="h-[30px] w-[30px] rounded-[4px] hover:bg-[#2a2a2a] flex items-center justify-center text-[#d1d4dc] hover:text-white cursor-pointer"
          >
            <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M18 14a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm-1 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
              />
              <path
                fillRule="evenodd"
                d="M8.5 5h11l5 9-5 9h-11l-5-9 5-9Zm-3.86 9L9.1 6h9.82l4.45 8-4.45 8H9.1l-4.45-8Z"
              />
            </svg>
          </button>

          {/* Take a Snapshot Camera (Composited with Drawings!) */}
          <div className="relative">
            <button
              type="button"
              title="Take a snapshot"
              onClick={() =>
                setOpenMenu((m) => (m === 'snapshot' ? null : 'snapshot'))
              }
              className={`h-[30px] w-[30px] rounded-[4px] hover:bg-[#2a2a2a] flex items-center justify-center cursor-pointer ${
                openMenu === 'snapshot'
                  ? 'bg-[#303030] text-white'
                  : 'text-[#d1d4dc] hover:text-white'
              }`}
            >
              <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M11.118 6a.5.5 0 0 0-.447.276L9.809 8H5.5A1.5 1.5 0 0 0 4 9.5v10A1.5 1.5 0 0 0 5.5 21h16a1.5 1.5 0 0 0 1.5-1.5v-10A1.5 1.5 0 0 0 21.5 8h-4.309l-.862-1.724A.5.5 0 0 0 15.882 6h-4.764zm-1.342-.17A1.5 1.5 0 0 1 11.118 5h4.764a1.5 1.5 0 0 1 1.342.83L17.809 7H21.5A2.5 2.5 0 0 1 24 9.5v10a2.5 2.5 0 0 1-2.5 2.5h-16A2.5 2.5 0 0 1 3 19.5v-10A2.5 2.5 0 0 1 5.5 7h3.691l.585-1.17z"
                />
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M13.5 18a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm0 1a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z"
                />
              </svg>
            </button>

            {openMenu === 'snapshot' && (
              <div className="absolute right-0 top-[34px] w-[208px] rounded-[6px] bg-[#262626] border border-[#383838] shadow-2xl py-[6px] z-50 text-[12.5px] text-[#d1d4dc]">
                <button
                  type="button"
                  onClick={handleDownloadSnapshot}
                  className="w-full px-[12px] py-[7px] text-left hover:bg-[#323232] cursor-pointer"
                >
                  Download chart image
                </button>
                <button
                  type="button"
                  onClick={handleCopySnapshot}
                  className="w-full px-[12px] py-[7px] text-left hover:bg-[#323232] cursor-pointer"
                >
                  Copy chart image
                </button>
                <button
                  type="button"
                  onClick={handleOpenSnapshotTab}
                  className="w-full px-[12px] py-[7px] text-left hover:bg-[#323232] cursor-pointer"
                >
                  Open image in new tab
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* === SIGNATURE 4px HORIZONTAL TRADINGVIEW SPLITTER GUTTER (#253048) === */}
      <div className="h-[4px] w-full shrink-0 bg-[#253048]" />

      {/* === 2. MAIN WORKSPACE: LEFT 52px DRAWING RAIL + 4px VERTICAL GUTTER + CHART PANES === */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        <TvLeftDrawingRail
          collapsed={drawingsRailCollapsed}
          onToggleCollapsed={setDrawingsRailCollapsed}
          activeTool={activeTool}
          onSelectTool={setActiveTool}
          selectedIconGlyph={selectedIconGlyph}
          onSelectIconGlyph={setSelectedIconGlyph}
          canZoomOut={zoomStack.length > 0}
          onZoomOut={handleZoomOut}
          magnetEnabled={magnetEnabled}
          magnetStrength={magnetStrength}
          onToggleMagnet={() => setMagnetEnabled((m) => !m)}
          onSelectMagnetStrength={(strength) => {
            setMagnetStrength(strength);
            setMagnetEnabled(true);
          }}
          stayInDrawingMode={stayInDrawingMode}
          onToggleStayInDrawingMode={() => setStayInDrawingMode((s) => !s)}
          lockDrawings={lockDrawings}
          onToggleLockDrawings={() => setLockDrawings((l) => !l)}
          hideOptions={hideOptions}
          onTogglePrimaryHide={handlePrimaryHideToggle}
          onUpdateHideOptions={setHideOptions}
          drawingsCount={drawings.length}
          indicatorsCount={activeStudies.length}
          onRemoveDrawings={handleRemoveDrawings}
          onRemoveIndicators={handleRemoveIndicators}
          onRemoveBoth={handleRemoveBoth}
          favoriteTools={favoriteTools}
          onToggleFavoriteTool={toggleFavoriteTool}
        />

        {/* SIGNATURE 4px VERTICAL TRADINGVIEW SPLITTER GUTTER (#253048) */}
        {!drawingsRailCollapsed && (
          <div className="hidden sm:block w-[4px] h-full shrink-0 bg-[#253048]" />
        )}

        {/* RIGHT CHART COLUMN */}
        <div className="relative flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden bg-[#0f172a]">
          {/* Verbatim 361x38 Borderless #262626 TradingView Floating Drawing Toolbar (Shows on selected object AND immediately when an active drawing tool like Brush is picked) */}
          {floatingToolbarDrawing && !hideOptions.drawings && !lockDrawings && (
            <TvFloatingObjectToolbar
              drawing={floatingToolbarDrawing}
              decimals={instrument.decimals}
              onUpdateStyle={handleFloatingToolbarUpdateStyle}
              onUpdateMeta={selectedDrawing ? updateSelectedDrawingMeta : undefined}
              onUpdateText={selectedDrawing ? updateSelectedDrawingText : undefined}
              onUpdatePoints={selectedDrawing ? updateSelectedDrawingPoints : undefined}
              onToggleLock={
                selectedDrawing
                  ? toggleSelectedDrawingLock
                  : () => setLockDrawings((l) => !l)
              }
              onEditText={
                selectedDrawing
                  ? () => {
                      const meta = ALL_SUB_TOOLS_MAP[selectedDrawing.kind];
                      setPendingTextReq({
                        mode: 'edit',
                        drawing: selectedDrawing,
                        title: meta?.label ?? 'Edit Annotation',
                      });
                    }
                  : undefined
              }
              onDuplicate={selectedDrawing ? duplicateSelectedDrawing : () => {}}
              onCopyToClipboard={
                selectedDrawing ? (d) => setCopiedDrawing(d) : undefined
              }
              onDelete={
                selectedDrawing
                  ? () => deleteSingleDrawing(selectedDrawing.id)
                  : () => setActiveTool('crosshair')
              }
              onReorder={selectedDrawing ? reorderSelectedDrawing : undefined}
              onHideDrawing={
                selectedDrawing
                  ? () => {
                      updateSelectedDrawingMeta({ hidden: true });
                      setSelectedDrawingId(null);
                    }
                  : undefined
              }
              onToast={onToast}
            />
          )}

          {/* Floating Starred Favorite Tools Bar */}
          <TvFavoriteToolsBar
            favoriteTools={favoriteTools}
            activeTool={activeTool}
            onSelectTool={setActiveTool}
          />

          {/* Bar Replay Scrubber Toolbar */}
          {replayActive && (
            <TvBarReplayToolbar
              selectingCut={replaySelectingCut}
              playing={replayPlaying}
              speedMs={replaySpeedMs}
              replayIndex={replayIndex ?? fullBars.length - 1}
              totalBars={fullBars.length}
              onToggleSelectCut={() => setReplaySelectingCut((s) => !s)}
              onTogglePlay={() => setReplayPlaying((p) => !p)}
              onStepForward={() =>
                setReplayIndex((curr) =>
                  Math.min(fullBars.length - 1, (curr ?? fullBars.length - 1) + 1)
                )
              }
              onChangeSpeed={setReplaySpeedMs}
              onJumpToRealTime={() => {
                setReplayPlaying(false);
                setReplayIndex(fullBars.length - 1);
              }}
              onExit={() => {
                setReplayActive(false);
                setReplaySelectingCut(false);
                setReplayPlaying(false);
                setReplayIndex(null);
              }}
            />
          )}

          {/* Slide-Over Object Tree & Data Window Drawer */}
          {objectTreeTab && (
            <TvObjectTreeDrawer
              initialTab={objectTreeTab}
              instrument={instrument}
              activeBar={dataWindowState.bar}
              barIndex={dataWindowState.barIdx}
              timezone={activeTz}
              drawings={drawings}
              selectedDrawingId={selectedDrawingId}
              studies={activeStudies}
              readoutsByStudy={dataWindowState.byStudy}
              onSelectDrawing={setSelectedDrawingId}
              onRenameDrawing={(id, name) =>
                mutateDrawingsWithHistory((prev) =>
                  prev.map((d) => (d.id === id ? { ...d, name } : d))
                )
              }
              onToggleDrawingHidden={(id) =>
                mutateDrawingsWithHistory((prev) =>
                  prev.map((d) => (d.id === id ? { ...d, hidden: !d.hidden } : d))
                )
              }
              onToggleDrawingLock={(id) =>
                mutateDrawingsWithHistory((prev) =>
                  prev.map((d) => (d.id === id ? { ...d, locked: !d.locked } : d))
                )
              }
              onDeleteDrawing={deleteSingleDrawing}
              onToggleStudyVisible={toggleStudyVisible}
              onOpenStudySettings={setEditingStudyId}
              onRemoveStudy={removeStudyInstance}
              onClose={() => setObjectTreeTab(null)}
            />
          )}

          {/* Multi-Pane Chart Grid */}
          <div
            className={`flex-1 min-w-0 min-h-0 grid ${paneGridClass} ${
              paneCount > 1 ? 'gap-[4px] bg-[#293752]' : 'bg-[#0f172a]'
            }`}
          >
            {Array.from({ length: paneCount }).map((_, idx) => {
              const ov = paneOverrides[idx];
              const paneInst =
                !syncOpts.symbol && idx > 0 && ov?.symbolId
                  ? MARKET_INSTRUMENTS.find((m) => m.id === ov.symbolId) ?? instrument
                  : instrument;
              const paneTf =
                !syncOpts.interval && idx > 0 && ov?.timeframe
                  ? ov.timeframe
                  : timeframe;
              const paneTfMeta =
                ALL_INTERVALS.find((it) => it.id === paneTf) ?? currentIntervalMeta;
              const paneBars =
                paneInst.id === instrument.id && paneTf === timeframe
                  ? bars
                  : makeFallbackBars(paneInst, paneTf);
              const paneDrawings =
                idx === 0
                  ? drawings
                  : drawings.filter((d) => d.syncInLayout !== false);

              return (
                <LiveChartPane
                  key={`${layoutMode}-${idx}`}
                  paneIndex={idx}
                  isActivePane={activePaneIdx === idx}
                  showActiveRing={paneCount > 1}
                  onActivate={setActivePaneIdx}
                  getToolStyle={getToolStyle}
                  instrument={paneInst}
                  comparedSymbols={comparedSymbols}
                  timeframe={paneTf}
                  legendShortTf={paneTfMeta.shortLegend}
                  chartStyle={chartStyle}
                  activeStudies={activeStudies}
                  scaleMode={scaleMode}
                  autoScale={autoScale}
                  onSelectScaleMode={setScaleMode}
                  onToggleAutoScale={handleToggleAutoScale}
                  onPatchDisplaySettings={patchDisplaySettings}
                  activeTool={activeTool}
                  selectedIconGlyph={selectedIconGlyph}
                  magnetEnabled={magnetEnabled}
                  magnetStrength={magnetStrength}
                  stayInDrawingMode={stayInDrawingMode}
                  lockDrawings={lockDrawings}
                  hideOptions={hideOptions}
                  drawings={paneDrawings}
                  selectedDrawingId={selectedDrawingId}
                  onSelectDrawing={setSelectedDrawingId}
                  onCommitDrawing={commitDrawing}
                  onLiveUpdateDrawing={liveUpdateDrawing}
                  onFinalizeDragMutation={finalizeDragMutation}
                  onDeleteDrawing={deleteSingleDrawing}
                  onRequestTextEditor={setPendingTextReq}
                  onSwitchToCrosshair={handleSwitchToCrosshair}
                  onPushZoomRange={handlePushZoomRange}
                  visibleBarTarget={visibleBarTarget}
                  displaySettings={displaySettings}
                  symbolSettings={symbolSettings}
                  positionOverlay={idx === 0 ? positionOverlay : undefined}
                  extraPriceLines={idx === 0 ? extraPriceLines : undefined}
                  symbolPositions={idx === 0 ? symbolPositions : EMPTY_POSITIONS}
                  symbolPendingOrders={idx === 0 ? symbolPendingOrders : EMPTY_PENDING_ORDERS}
                  symbolPriceAlerts={idx === 0 ? symbolPriceAlerts : EMPTY_PRICE_ALERTS}
                  orderQtyLabel={orderQtyLabel}
                  bars={paneBars}
                  replaySelectMode={replayActive && replaySelectingCut}
                  onPickReplayCutTime={handlePickReplayCutTime}
                  cursorLockedTime={cursorLockedTime}
                  showQuickOverlay={showQuickOverlay}
                  onQuickOrder={handleQuickOrder}
                  onOpenSymbolSearch={handleOpenSymbolSearch}
                  onCreateAlertAtPrice={handlePaneCreateAlert}
                  onPlacePendingAtPrice={handlePanePlacePending}
                  onPrefillOrderAtPrice={handlePanePrefillOrder}
                  onSetPositionTpSl={onSetPositionTpSl}
                  onReversePosition={onReversePosition}
                  onClosePosition={onClosePosition}
                  onUpdatePendingOrder={onUpdatePendingOrder}
                  onCancelPendingOrder={onCancelPendingOrder}
                  onUpdatePriceAlert={onUpdatePriceAlert}
                  onRemovePriceAlert={onRemovePriceAlert}
                  onOpenContextMenu={setContextMenu}
                  onToggleStudyVisible={toggleStudyVisible}
                  onOpenStudySettings={setEditingStudyId}
                  onDuplicateStudy={duplicateStudyInstance}
                  onMoveStudyOrder={moveSubPaneStudyOrder}
                  onRemoveStudy={removeStudyInstance}
                  onPaneCrosshairMove={handlePaneCrosshairSync}
                  onPaneLogicalRangeMove={handlePaneRangeSync}
                  onRegisterPaneApi={registerPaneApi}
                  onReportActiveReadouts={handleReportActiveReadouts}
                  overlayCanvasOutRef={idx === 0 ? primaryOverlayCanvasRef : undefined}
                  chartApiOutRef={idx === 0 ? primaryChartApiRef : undefined}
                  onOpenChartEngineMenu={idx === 0 ? onOpenChartEngineMenu : undefined}
                  onToast={onToast}
                />
              );
            })}
          </div>

          {/* Go to Date (Alt+G) Popover & Timezone Picker Popover */}
          {openMenu === 'goToDate' && bars.length > 0 && (
            <TvGoToDatePopover
              minTimeSec={bars[0].time}
              maxTimeSec={bars[bars.length - 1].time}
              onJumpToUnixSec={handleJumpToDateUnixSec}
              onClose={() => setOpenMenu(null)}
            />
          )}
          {openMenu === 'tz' && (
            <TvTimezonePopover
              activeTzId={displaySettings.timezoneId}
              onSelectTz={(tzId) => patchDisplaySettings({ timezoneId: tzId })}
              onClose={() => setOpenMenu(null)}
            />
          )}

          {/* === 3. BOTTOM 38px TRADINGVIEW RANGE & CLICKABLE TIMEZONE BAR (Exact Live XM Layout) === */}
          <div className="h-[38px] shrink-0 border-t border-[#253048] pl-[8px] pr-[12px] flex items-center justify-between text-[14px] text-[#d1d4dc] bg-[#0f172a]">
            <div className="flex items-center">
              {RANGE_BUTTONS.map((r) => (
                <button
                  key={r.label}
                  type="button"
                  onClick={() => {
                    setActiveRange(r.label);
                    setTimeframe(r.targetTf);
                    setVisibleBarTarget(r.visibleBars);
                    setZoomStack([]);
                  }}
                  className={`h-[28px] px-[7px] rounded-[4px] hover:bg-[#2a2a2a] cursor-pointer transition-colors hover:text-white flex items-center justify-center ${
                    activeRange === r.label ? 'text-[#2962ff]' : 'text-[#d1d4dc]'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-[10px] tabular-nums">
              {/* Isolated Clickable Timezone Switcher (0 parent re-renders per second) */}
              <TvBottomTimezoneClock
                activeTz={activeTz}
                isOpen={openMenu === 'tz'}
                onToggle={() => setOpenMenu((m) => (m === 'tz' ? null : 'tz'))}
              />
              <button
                type="button"
                aria-label="Toggle Percentage"
                title="Percentage scale (⌥P)"
                onClick={() =>
                  setScaleMode((m) => (m === 'percent' ? 'normal' : 'percent'))
                }
                className={`cursor-pointer transition-colors inline-flex items-center justify-center ${
                  scaleMode === 'percent'
                    ? 'text-[#1e64ff]'
                    : 'text-[#d1d4dc] hover:text-white'
                }`}
              >
                <svg viewBox="0 0 14 14" className="w-[14px] h-[14px] block">
                  <g fill="none" stroke="currentColor" strokeWidth="1.15">
                    <circle cx="3.5" cy="3.5" r="2" />
                    <circle cx="10.5" cy="10.5" r="2" />
                    <path strokeLinecap="square" d="M9.5 1.5l-5 11" />
                  </g>
                </svg>
              </button>
              <button
                type="button"
                title="Logarithmic scale (⌥L)"
                onClick={() => setScaleMode((m) => (m === 'log' ? 'normal' : 'log'))}
                className={`cursor-pointer transition-colors ${
                  scaleMode === 'log'
                    ? 'text-[#1e64ff]'
                    : 'text-[#d1d4dc] hover:text-white'
                }`}
              >
                log
              </button>
              <button
                type="button"
                title="Auto scale"
                onClick={() => setAutoScale((a) => !a)}
                className={`cursor-pointer transition-colors ${
                  autoScale ? 'text-[#1e64ff]' : 'text-[#d1d4dc] hover:text-white'
                }`}
              >
                auto
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* === 4. TRADINGVIEW RIGHT-CLICK CONTEXT MENU === */}
      {contextMenu && (
        <TvContextMenu
          menu={contextMenu}
          instrument={instrument}
          orderQtyLabel={orderQtyLabel}
          hasCopiedDrawing={copiedDrawing !== null}
          cursorTimeLocked={cursorLockedTime !== null}
          drawingsCount={drawings.length}
          studiesCount={activeStudies.length}
          selectedDrawing={selectedDrawing}
          scaleMode={scaleMode}
          autoScale={autoScale}
          invertScale={displaySettings.invertScale}
          lockRatio={displaySettings.lockPriceToBarRatio}
          scalePlacement={displaySettings.scalePlacement}
          showCountdown={displaySettings.showCountdown}
          showBidAsk={displaySettings.showBidAskLines}
          showHighLow={displaySettings.showHighLowLines}
          showPlusBtn={displaySettings.showPlusButton}
          onClose={() => setContextMenu(null)}
          onResetView={() => {
            primaryChartApiRef.current?.timeScale().scrollToRealTime();
            primaryChartApiRef.current
              ?.priceScale(displaySettings.scalePlacement)
              .applyOptions({ autoScale: true });
            patchDisplaySettings({ lockPriceToBarRatio: false });
          }}
          onCopyPrice={(p) => {
            const txt = formatPrice(p, instrument.decimals);
            navigator.clipboard?.writeText(txt).catch(() => {});
            onToast?.(`Copied price ${txt}`);
          }}
          onPasteDrawing={pasteCopiedDrawingAt}
          onAddAlertAtPrice={(p) => {
            if (onCreateAlertAtPrice) onCreateAlertAtPrice(p);
            else
              onToast?.(
                `Price alert set on ${instrument.symbol} at ${formatPrice(
                  p,
                  instrument.decimals
                )}`
              );
          }}
          onPlacePendingAtPrice={(side, p) => {
            if (onPlacePendingAtPrice) onPlacePendingAtPrice(side, p);
            else onQuickOrder?.(side);
          }}
          onOpenOrderTicketAtPrice={(p) => {
            if (onPrefillOrderAtPrice) onPrefillOrderAtPrice(p);
            else onQuickOrder?.(p <= instrument.bid ? 'buy' : 'sell');
          }}
          onDrawHorzLineAtPrice={(p) => {
            const latestTime = (bars[bars.length - 1]?.time ??
              (Math.floor(Date.now() / 1000) + UTC_PLUS_2_SEC)) as UTCTimestamp;
            commitDrawing(
              {
                id: `dr-${Date.now()}`,
                kind: 'horz-line',
                createdTfSec: TF_SECONDS[timeframe],
                points: [{ time: latestTime, price: p }],
                style: createDefaultStyleForTool('horz-line'),
              },
              true
            );
          }}
          onToggleCursorTimeLock={() =>
            setCursorLockedTime((curr) =>
              curr
                ? null
                : contextMenu.time ??
                  (bars[bars.length - 1]?.time as UTCTimestamp)
            )
          }
          onOpenObjectTree={(t) => setObjectTreeTab(t)}
          replayActive={replayActive}
          onToggleReplay={() => {
            if (!replayActive) {
              setReplayActive(true);
              setReplaySelectingCut(true);
              setReplayIndex(Math.max(10, fullBars.length - 30));
            } else {
              setReplayActive(false);
              setReplaySelectingCut(false);
              setReplayPlaying(false);
              setReplayIndex(null);
            }
          }}
          onOpenGoToDate={() => setOpenMenu('goToDate')}
          onRemoveAllDrawings={handleRemoveDrawings}
          onRemoveAllStudies={handleRemoveIndicators}
          onOpenSettings={() => setSettingsModalOpen(true)}
          onCloneDrawing={duplicateSelectedDrawing}
          onCopyDrawing={() => {
            if (selectedDrawing) {
              setCopiedDrawing(selectedDrawing);
              onToast?.('Copied drawing');
            }
          }}
          onReorderDrawing={(dir) => reorderSelectedDrawing(dir)}
          onToggleLockDrawing={toggleSelectedDrawingLock}
          onHideDrawing={() => {
            updateSelectedDrawingMeta({ hidden: true });
            setSelectedDrawingId(null);
          }}
          onDeleteDrawing={() => {
            if (selectedDrawing) deleteSingleDrawing(selectedDrawing.id);
          }}
          onToggleAutoScale={() => setAutoScale((a) => !a)}
          onToggleLockRatio={() =>
            patchDisplaySettings({
              lockPriceToBarRatio: !displaySettings.lockPriceToBarRatio,
            })
          }
          onToggleInvertScale={() =>
            patchDisplaySettings({ invertScale: !displaySettings.invertScale })
          }
          onSelectScaleMode={setScaleMode}
          onToggleScalePlacement={() =>
            patchDisplaySettings({
              scalePlacement:
                displaySettings.scalePlacement === 'right' ? 'left' : 'right',
            })
          }
          onToggleCountdown={() =>
            patchDisplaySettings({ showCountdown: !displaySettings.showCountdown })
          }
          onToggleBidAsk={() =>
            patchDisplaySettings({ showBidAskLines: !displaySettings.showBidAskLines })
          }
          onToggleHighLow={() =>
            patchDisplaySettings({
              showHighLowLines: !displaySettings.showHighLowLines,
            })
          }
          onTogglePlusBtn={() =>
            patchDisplaySettings({ showPlusButton: !displaySettings.showPlusButton })
          }
        />
      )}

      {/* === 5. TEXT / CALLOUT / NOTE ANNOTATION EDITOR MODAL === */}
      {pendingTextReq && textModalInitial && (
        <TvTextEditorModal
          initial={textModalInitial}
          onCancel={() => setPendingTextReq(null)}
          onSave={(res) => {
            const target = pendingTextReq.drawing;
            const nextObj: ChartDrawing = {
              ...target,
              text: res.text,
              style: {
                ...target.style,
                color: res.color,
                fontSize: res.fontSize,
                bold: res.bold,
                italic: res.italic,
                showBackground: res.showBackground,
              },
            };
            if (pendingTextReq.mode === 'create') {
              commitDrawing(nextObj, true);
            } else {
              mutateDrawingsWithHistory((prev) =>
                prev.map((d) => (d.id === nextObj.id ? nextObj : d))
              );
              setSelectedDrawingId(nextObj.id);
            }
            setPendingTextReq(null);
          }}
        />
      )}

      {/* === 6. CATEGORIZED 25+ INDICATORS MODAL & STUDY SETTINGS MODAL === */}
      {indicatorsModalOpen && (
        <TvIndicatorsLibraryModal
          activeStudies={activeStudies}
          favoriteStudies={favoriteStudies}
          onToggleFavorite={toggleFavoriteStudy}
          onAddStudy={(id, presetInputs, color) => {
            addStudy(id, presetInputs, color);
          }}
          onRemoveStudyInstance={removeStudyInstance}
          onClose={() => setIndicatorsModalOpen(false)}
        />
      )}

      {editingStudy && (
        <TvStudySettingsModal
          study={editingStudy}
          onUpdate={updateStudyInstance}
          onClose={() => setEditingStudyId(null)}
        />
      )}

      {/* === 7. SYMBOL SEARCH & MULTI-SCALE COMPARE MODAL === */}
      {symbolModalState && (
        <TvSymbolAndCompareModal
          mode={symbolModalState.mode}
          initialQuery={symbolModalState.initialQuery}
          currentInstrument={instrument}
          comparedList={comparedSymbols}
          onSelectSymbol={(picked) => {
            if (paneCount > 1 && !syncOpts.symbol && activePaneIdx > 0) {
              setPaneOverrides((prev) => ({
                ...prev,
                [activePaneIdx]: { ...prev[activePaneIdx], symbolId: picked.id },
              }));
            } else if (onSelectInstrument) {
              onSelectInstrument(picked);
            } else {
              getInstrument(picked.symbol);
            }
          }}
          onAddCompare={(picked, placement: CompareScalePlacement) => {
            setComparedSymbols((prev) => {
              const filtered = prev.filter((c) => c.instrument.id !== picked.id);
              const color = COMPARE_PALETTE[filtered.length % COMPARE_PALETTE.length];
              return [...filtered, { instrument: picked, mode: placement, color }];
            });
            setSymbolModalState(null);
          }}
          onRemoveCompare={(id) =>
            setComparedSymbols((prev) => prev.filter((c) => c.instrument.id !== id))
          }
          onClose={() => setSymbolModalState(null)}
        />
      )}

      {/* === 8. 6-TAB TRADINGVIEW SETTINGS MODAL === */}
      {settingsModalOpen && (
        <TvChartSettingsModal
          chartStyle={chartStyle}
          symbolSettings={symbolSettings}
          displaySettings={displaySettings}
          scaleMode={scaleMode}
          autoScale={autoScale}
          onUpdateSymbolSettings={(next) => {
            setSymbolSettings(next);
            setHasUnsavedChanges(true);
          }}
          onUpdateDisplaySettings={(next) => {
            setDisplaySettings(next);
            setHasUnsavedChanges(true);
          }}
          onChangeScaleMode={setScaleMode}
          onChangeAutoScale={setAutoScale}
          onClose={() => setSettingsModalOpen(false)}
        />
      )}
    </div>
  );
});
