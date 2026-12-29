import {
  customSeriesDefaultOptions,
  type CandlestickData,
  type CustomData,
  type CustomSeriesOptions,
  type CustomSeriesPricePlotValues,
  type CustomSeriesWhitespaceData,
  type ICustomSeriesPaneRenderer,
  type ICustomSeriesPaneView,
  type PaneRendererCustomData,
  type PriceToCoordinateConverter,
  type Time,
  type UTCTimestamp,
} from 'lightweight-charts';
import type { CanvasRenderingTarget2D } from 'fancy-canvas';
import type { PriceSourceMode, SymbolStyleSettings } from './tvCandleCatalog';

/* ==========================================================================
   Candle Mathematical Transformers & HiDPI lightweight-charts Custom Series
   Covers all 17 live https://my.xm.com/markets chart types:
   - Hollow candles, Heikin Ashi, Renko [ATR(14)], Line Break [N], Kagi [ATR(14)],
     Point & Figure [ATR(14), N], HLC bars, Gradient Line / Line with markers /
     Step line, HLC area, Columns, and High-low.
   ========================================================================== */

export interface RawOhlcBar {
  time: UTCTimestamp;
  open: number;
  high: number;
  low: number;
  close: number;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  return `rgba(41, 98, 255, ${alpha})`;
}

export function extractPriceSource(bar: RawOhlcBar, source: PriceSourceMode): number {
  switch (source) {
    case 'open':
      return bar.open;
    case 'high':
      return bar.high;
    case 'low':
      return bar.low;
    case 'hl2':
      return (bar.high + bar.low) / 2;
    case 'hlc3':
      return (bar.high + bar.low + bar.close) / 3;
    case 'ohlc4':
      return (bar.open + bar.high + bar.low + bar.close) / 4;
    case 'close':
    default:
      return bar.close;
  }
}

/* --- 14-Period Wilder ATR for Renko / Kagi / Point & Figure Box Sizing --- */
export function computeATR14(bars: RawOhlcBar[], decimals: number): number {
  const minTick = Math.pow(10, -Math.max(0, decimals));
  if (bars.length === 0) return minTick * 10;
  if (bars.length === 1) return Math.max(minTick * 4, bars[0].high - bars[0].low);

  const trs: number[] = [];
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    if (i === 0) {
      trs.push(Math.max(minTick, b.high - b.low));
    } else {
      const pc = bars[i - 1].close;
      const tr = Math.max(b.high - b.low, Math.abs(b.high - pc), Math.abs(b.low - pc));
      trs.push(Math.max(minTick, tr));
    }
  }

  const period = Math.min(14, trs.length);
  let atr = 0;
  for (let i = 0; i < period; i++) atr += trs[i];
  atr /= period;
  for (let i = period; i < trs.length; i++) {
    atr = (atr * (period - 1) + trs[i]) / period;
  }

  // Ensure box size isn't microscopic on quiet ticks so bricks/columns stay crisp
  const lastPrice = bars[bars.length - 1].close;
  const floorBox = Math.max(minTick * 3, lastPrice * 0.00018);
  return Number(Math.max(floorBox, atr).toFixed(Math.min(6, decimals + 1)));
}

/* --- Heikin Ashi Transformer --- */
export function toHeikinAshiBars(bars: RawOhlcBar[]): RawOhlcBar[] {
  const out: RawOhlcBar[] = [];
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    const haClose = (b.open + b.high + b.low + b.close) / 4;
    const haOpen = i === 0 ? (b.open + b.close) / 2 : (out[i - 1].open + out[i - 1].close) / 2;
    const haHigh = Math.max(b.high, haOpen, haClose);
    const haLow = Math.min(b.low, haOpen, haClose);
    out.push({ time: b.time, open: haOpen, high: haHigh, low: haLow, close: haClose });
  }
  return out;
}

/* --- Renko [ATR(14)] Diagonal Fixed-Brick Transformer --- */
export function toRenkoBricks(
  bars: RawOhlcBar[],
  boxSize: number,
  stepSec: number
): RawOhlcBar[] {
  if (bars.length === 0 || boxSize <= 0) return bars;
  const rawBricks: { open: number; high: number; low: number; close: number }[] = [];

  let brickLow = Math.floor(bars[0].close / boxSize) * boxSize;
  let brickHigh = brickLow + boxSize;
  let lastDir: 1 | -1 | 0 = 0;

  for (let i = 1; i < bars.length; i++) {
    const price = bars[i].close;
    let guard = 0;
    while (price >= brickHigh + boxSize && guard < 80) {
      guard++;
      const open = brickHigh;
      const close = brickHigh + boxSize;
      rawBricks.push({ open, close, high: close, low: open });
      brickLow = open;
      brickHigh = close;
      lastDir = 1;
    }
    while (price <= brickLow - boxSize && guard < 80) {
      guard++;
      const open = brickLow;
      const close = brickLow - boxSize;
      rawBricks.push({ open, close, high: open, low: close });
      brickHigh = open;
      brickLow = close;
      lastDir = -1;
    }
  }

  // Fallback when total series range < 1 ATR box: halve box size so diagonal bricks still render
  if (rawBricks.length < 4 && bars.length >= 8) {
    const prices = bars.map((b) => b.close);
    const span = Math.max(...prices) - Math.min(...prices);
    const adaptiveBox = span / 14;
    if (adaptiveBox > 0 && adaptiveBox < boxSize * 0.8) {
      return toRenkoBricks(bars, adaptiveBox, stepSec);
    }
  }

  if (rawBricks.length === 0) {
    const b = bars[bars.length - 1];
    return [
      {
        time: b.time,
        open: brickLow,
        close: lastDir === -1 ? brickLow : brickHigh,
        high: brickHigh,
        low: brickLow,
      },
    ];
  }

  const endTime = bars[bars.length - 1].time;
  const dt = Math.max(1, stepSec);
  return rawBricks.map((rb, idx) => ({
    time: (endTime - (rawBricks.length - 1 - idx) * dt) as UTCTimestamp,
    open: rb.open,
    high: rb.high,
    low: rb.low,
    close: rb.close,
  }));
}

/* --- N-Line Break (Default 3-Line Break) Transformer --- */
export function toLineBreakBars(
  bars: RawOhlcBar[],
  lineCount: number,
  stepSec: number
): RawOhlcBar[] {
  if (bars.length < 2) return bars;
  const n = Math.max(2, Math.min(10, Math.round(lineCount || 3)));
  interface Block {
    open: number;
    close: number;
    dir: 1 | -1;
  }

  const firstDir: 1 | -1 = bars[1].close >= bars[0].close ? 1 : -1;
  const blocks: Block[] = [
    {
      open: bars[0].close,
      close: bars[1].close === bars[0].close ? bars[0].open : bars[1].close,
      dir: firstDir,
    },
  ];

  for (let i = 2; i < bars.length; i++) {
    const c = bars[i].close;
    const last = blocks[blocks.length - 1];
    const lastHigh = Math.max(last.open, last.close);
    const lastLow = Math.min(last.open, last.close);
    const lookback = blocks.slice(-n);
    const highestN = Math.max(...lookback.map((b) => Math.max(b.open, b.close)));
    const lowestN = Math.min(...lookback.map((b) => Math.min(b.open, b.close)));

    if (last.dir === 1) {
      if (c > lastHigh) {
        blocks.push({ open: lastHigh, close: c, dir: 1 });
      } else if (c < lowestN) {
        blocks.push({ open: lastLow, close: c, dir: -1 });
      }
    } else {
      if (c < lastLow) {
        blocks.push({ open: lastLow, close: c, dir: -1 });
      } else if (c > highestN) {
        blocks.push({ open: lastHigh, close: c, dir: 1 });
      }
    }
  }

  const endTime = bars[bars.length - 1].time;
  const dt = Math.max(1, stepSec);
  return blocks.map((bl, idx) => ({
    time: (endTime - (blocks.length - 1 - idx) * dt) as UTCTimestamp,
    open: bl.open,
    high: Math.max(bl.open, bl.close),
    low: Math.min(bl.open, bl.close),
    close: bl.close,
  }));
}

/* --- Per-Bar Candlestick Styling (Candles, True TradingView Hollow Candles, HA, Renko, Line Break) --- */
export function buildStyledCandles(
  bars: RawOhlcBar[],
  mode: 'candles' | 'hollow' | 'heikin' | 'renko' | 'line-break',
  sym: SymbolStyleSettings
): CandlestickData<UTCTimestamp>[] {
  const showWicks =
    sym.showWicks && mode !== 'renko' && mode !== 'line-break';

  return bars.map((b, i) => {
    const comparePrev =
      mode === 'hollow' ||
      ((mode === 'candles' || mode === 'heikin') && sym.colorBasedOnPrevClose);
    const isUp = comparePrev
      ? i === 0
        ? b.close >= b.open
        : b.close >= bars[i - 1].close
      : b.close >= b.open;

    const bodyClr = isUp ? sym.bodyUpColor : sym.bodyDownColor;
    const borderClr = isUp ? sym.borderUpColor : sym.borderDownColor;
    const wickClr = isUp ? sym.wickUpColor : sym.wickDownColor;

    // TradingView Hollow Candles rule: hollow interior when close > open, solid when close <= open
    const isHollowBody = mode === 'hollow' && b.close > b.open;

    const fill = !sym.showBody || isHollowBody ? '#0f172a' : bodyClr;
    const border = sym.showBorders
      ? borderClr
      : isHollowBody
        ? bodyClr
        : sym.showBody
          ? bodyClr
          : 'transparent';
    const wick = showWicks ? wickClr : 'transparent';

    return {
      time: b.time,
      open: b.open,
      high: b.high,
      low: b.low,
      close: b.close,
      color: fill,
      borderColor: border,
      wickColor: wick,
    };
  });
}

/* ==========================================================================
   1. Custom Series: HLC Bars (#2962ff Vertical [Low, High] + Right Close Tick)
   ========================================================================== */

export interface CustomOhlcPoint extends CustomData<Time> {
  time: UTCTimestamp;
  open: number;
  high: number;
  low: number;
  close: number;
}

class HlcBarsRenderer implements ICustomSeriesPaneRenderer {
  private _data: PaneRendererCustomData<Time, CustomOhlcPoint> | null = null;
  private _barColor = '#2962ff';
  private _thin = false;

  update(
    data: PaneRendererCustomData<Time, CustomOhlcPoint>,
    barColor: string,
    thin: boolean
  ): void {
    this._data = data;
    this._barColor = barColor;
    this._thin = thin;
  }

  draw(target: CanvasRenderingTarget2D, priceConverter: PriceToCoordinateConverter): void {
    const data = this._data;
    if (!data || data.bars.length === 0 || !data.visibleRange) return;

    target.useMediaCoordinateSpace(({ context: ctx }) => {
      const start = Math.max(0, Math.floor(data.visibleRange!.from) - 2);
      const end = Math.min(data.bars.length - 1, Math.ceil(data.visibleRange!.to) + 2);
      const tickLen = Math.max(2, Math.min(7, data.barSpacing * data.conflationFactor * 0.42));

      ctx.save();
      ctx.strokeStyle = this._barColor;
      ctx.lineWidth = this._thin ? 1 : 1.5;
      ctx.beginPath();

      for (let i = start; i <= end; i++) {
        const item = data.bars[i];
        const d = item.originalData;
        const yHigh = priceConverter(d.high);
        const yLow = priceConverter(d.low);
        const yClose = priceConverter(d.close);
        if (yHigh === null || yLow === null || yClose === null) continue;

        const x = Math.round(item.x) + 0.5;
        ctx.moveTo(x, yHigh);
        ctx.lineTo(x, Math.max(yHigh + 1, yLow));
        ctx.moveTo(x, yClose);
        ctx.lineTo(x + tickLen, yClose);
      }

      ctx.stroke();
      ctx.restore();
    });
  }
}

export class HlcBarsSeriesView
  implements ICustomSeriesPaneView<Time, CustomOhlcPoint, CustomSeriesOptions>
{
  private readonly _renderer = new HlcBarsRenderer();
  private _barColor: string;
  private _thin: boolean;

  constructor(barColor = '#2962ff', thin = false) {
    this._barColor = barColor;
    this._thin = thin;
  }

  setStyle(barColor: string, thin: boolean): void {
    this._barColor = barColor;
    this._thin = thin;
  }

  renderer(): ICustomSeriesPaneRenderer {
    return this._renderer;
  }

  update(data: PaneRendererCustomData<Time, CustomOhlcPoint>): void {
    this._renderer.update(data, this._barColor, this._thin);
  }

  priceValueBuilder(row: CustomOhlcPoint): CustomSeriesPricePlotValues {
    return [row.low, row.high, row.close];
  }

  isWhitespace(
    data: CustomOhlcPoint | CustomSeriesWhitespaceData<Time>
  ): data is CustomSeriesWhitespaceData<Time> {
    return typeof (data as Partial<CustomOhlcPoint>).close !== 'number';
  }

  defaultOptions(): CustomSeriesOptions {
    return { ...customSeriesDefaultOptions, color: this._barColor };
  }
}

/* ==========================================================================
   2. Custom Series: Gradient Line, Line with Markers, & Step Line
      Matches live XM's vertical #aa26f5 (top) -> #2962ff (bottom) gradient
   ========================================================================== */

export interface CustomLinePoint extends CustomData<Time> {
  time: UTCTimestamp;
  open: number;
  high: number;
  low: number;
  close: number;
  value: number;
}

export interface GradientLineConfig {
  mode: 'line' | 'line-markers' | 'step-line';
  topColor: string;
  bottomColor: string;
  useGradient: boolean;
  lineWidth: number;
}

class GradientLineRenderer implements ICustomSeriesPaneRenderer {
  private _data: PaneRendererCustomData<Time, CustomLinePoint> | null = null;
  private _cfg: GradientLineConfig;

  constructor(cfg: GradientLineConfig) {
    this._cfg = cfg;
  }

  update(
    data: PaneRendererCustomData<Time, CustomLinePoint>,
    cfg: GradientLineConfig
  ): void {
    this._data = data;
    this._cfg = cfg;
  }

  draw(target: CanvasRenderingTarget2D, priceConverter: PriceToCoordinateConverter): void {
    const data = this._data;
    if (!data || data.bars.length === 0 || !data.visibleRange) return;

    target.useMediaCoordinateSpace(({ context: ctx }) => {
      const start = Math.max(0, Math.floor(data.visibleRange!.from) - 2);
      const end = Math.min(data.bars.length - 1, Math.ceil(data.visibleRange!.to) + 2);

      const coords: { x: number; y: number; idx: number }[] = [];
      let minY = Infinity;
      let maxY = -Infinity;

      for (let i = start; i <= end; i++) {
        const item = data.bars[i];
        const y = priceConverter(item.originalData.value);
        if (y === null) continue;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        coords.push({ x: item.x, y, idx: i });
      }

      if (coords.length === 0) return;

      ctx.save();
      let strokeStyle: string | CanvasGradient = this._cfg.topColor;
      if (this._cfg.useGradient) {
        const grad = ctx.createLinearGradient(0, minY, 0, Math.max(minY + 1, maxY));
        grad.addColorStop(0, this._cfg.topColor);
        grad.addColorStop(1, this._cfg.bottomColor);
        strokeStyle = grad;
      }

      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = this._cfg.lineWidth;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.moveTo(coords[0].x, coords[0].y);
      if (this._cfg.mode === 'step-line') {
        for (let k = 1; k < coords.length; k++) {
          ctx.lineTo(coords[k].x, coords[k - 1].y);
          ctx.lineTo(coords[k].x, coords[k].y);
        }
      } else {
        for (let k = 1; k < coords.length; k++) {
          ctx.lineTo(coords[k].x, coords[k].y);
        }
      }
      ctx.stroke();

      // Circular node markers for 'Line with markers' when bar spacing shows distinct nodes
      const effSpacing = data.barSpacing * data.conflationFactor;
      if (this._cfg.mode === 'line-markers' && effSpacing >= 4.5) {
        const r = Math.min(3.4, Math.max(2.1, effSpacing * 0.22));
        ctx.fillStyle = strokeStyle;
        for (let k = 0; k < coords.length; k++) {
          ctx.beginPath();
          ctx.arc(coords[k].x, coords[k].y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Signature live rightmost endpoint dot (seen in step_364_shot_2 & step_380_shot_1)
      const lastCoord = coords[coords.length - 1];
      if (lastCoord.idx === data.bars.length - 1) {
        ctx.fillStyle = strokeStyle;
        ctx.beginPath();
        ctx.arc(lastCoord.x, lastCoord.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    });
  }
}

export class GradientLineSeriesView
  implements ICustomSeriesPaneView<Time, CustomLinePoint, CustomSeriesOptions>
{
  private readonly _renderer: GradientLineRenderer;
  private _cfg: GradientLineConfig;

  constructor(cfg: GradientLineConfig) {
    this._cfg = cfg;
    this._renderer = new GradientLineRenderer(cfg);
  }

  setConfig(cfg: GradientLineConfig): void {
    this._cfg = cfg;
  }

  renderer(): ICustomSeriesPaneRenderer {
    return this._renderer;
  }

  update(data: PaneRendererCustomData<Time, CustomLinePoint>): void {
    this._renderer.update(data, this._cfg);
  }

  priceValueBuilder(row: CustomLinePoint): CustomSeriesPricePlotValues {
    return [row.value];
  }

  isWhitespace(
    data: CustomLinePoint | CustomSeriesWhitespaceData<Time>
  ): data is CustomSeriesWhitespaceData<Time> {
    return typeof (data as Partial<CustomLinePoint>).value !== 'number';
  }

  defaultOptions(): CustomSeriesOptions {
    return { ...customSeriesDefaultOptions, color: this._cfg.topColor };
  }
}

/* ==========================================================================
   3. Custom Series: HLC Area (High #089981, Close #787b86, Low #f23645 + Dual Bands)
   ========================================================================== */

export interface HlcAreaConfig {
  highColor: string;
  lowColor: string;
  closeColor: string;
  showFill: boolean;
}

class HlcAreaRenderer implements ICustomSeriesPaneRenderer {
  private _data: PaneRendererCustomData<Time, CustomOhlcPoint> | null = null;
  private _cfg: HlcAreaConfig;

  constructor(cfg: HlcAreaConfig) {
    this._cfg = cfg;
  }

  update(data: PaneRendererCustomData<Time, CustomOhlcPoint>, cfg: HlcAreaConfig): void {
    this._data = data;
    this._cfg = cfg;
  }

  draw(target: CanvasRenderingTarget2D, priceConverter: PriceToCoordinateConverter): void {
    const data = this._data;
    if (!data || data.bars.length === 0 || !data.visibleRange) return;

    target.useMediaCoordinateSpace(({ context: ctx }) => {
      const start = Math.max(0, Math.floor(data.visibleRange!.from) - 2);
      const end = Math.min(data.bars.length - 1, Math.ceil(data.visibleRange!.to) + 2);

      const pts: { x: number; yh: number; yl: number; yc: number }[] = [];
      for (let i = start; i <= end; i++) {
        const item = data.bars[i];
        const d = item.originalData;
        const yh = priceConverter(d.high);
        const yl = priceConverter(d.low);
        const yc = priceConverter(d.close);
        if (yh === null || yl === null || yc === null) continue;
        pts.push({ x: item.x, yh, yl, yc });
      }
      if (pts.length < 2) return;

      ctx.save();

      if (this._cfg.showFill) {
        // Upper band: High -> Close (translucent green)
        ctx.fillStyle = hexToRgba(this._cfg.highColor, 0.2);
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].yh);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].yh);
        for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i].x, pts[i].yc);
        ctx.closePath();
        ctx.fill();

        // Lower band: Close -> Low (translucent red)
        ctx.fillStyle = hexToRgba(this._cfg.lowColor, 0.2);
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].yc);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].yc);
        for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i].x, pts[i].yl);
        ctx.closePath();
        ctx.fill();
      }

      const strokeCurve = (key: 'yh' | 'yl' | 'yc', color: string, width: number) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0][key]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i][key]);
        ctx.stroke();
      };

      strokeCurve('yh', this._cfg.highColor, 1.5);
      strokeCurve('yl', this._cfg.lowColor, 1.5);
      strokeCurve('yc', this._cfg.closeColor, 1.35);

      ctx.restore();
    });
  }
}

export class HlcAreaSeriesView
  implements ICustomSeriesPaneView<Time, CustomOhlcPoint, CustomSeriesOptions>
{
  private readonly _renderer: HlcAreaRenderer;
  private _cfg: HlcAreaConfig;

  constructor(cfg: HlcAreaConfig) {
    this._cfg = cfg;
    this._renderer = new HlcAreaRenderer(cfg);
  }

  setConfig(cfg: HlcAreaConfig): void {
    this._cfg = cfg;
  }

  renderer(): ICustomSeriesPaneRenderer {
    return this._renderer;
  }

  update(data: PaneRendererCustomData<Time, CustomOhlcPoint>): void {
    this._renderer.update(data, this._cfg);
  }

  priceValueBuilder(row: CustomOhlcPoint): CustomSeriesPricePlotValues {
    return [row.low, row.high, row.close];
  }

  isWhitespace(
    data: CustomOhlcPoint | CustomSeriesWhitespaceData<Time>
  ): data is CustomSeriesWhitespaceData<Time> {
    return typeof (data as Partial<CustomOhlcPoint>).close !== 'number';
  }

  defaultOptions(): CustomSeriesOptions {
    return { ...customSeriesDefaultOptions, color: this._cfg.closeColor };
  }
}

/* ==========================================================================
   4. Custom Series: Columns (Pane-Bottom-to-Close Translucent Histogram Columns)
   ========================================================================== */

export interface CustomColumnPoint extends CustomData<Time> {
  time: UTCTimestamp;
  open: number;
  high: number;
  low: number;
  close: number;
  isUp: boolean;
}

class ColumnsRenderer implements ICustomSeriesPaneRenderer {
  private _data: PaneRendererCustomData<Time, CustomColumnPoint> | null = null;
  private _upColor = '#089981';
  private _downColor = '#f23645';

  update(
    data: PaneRendererCustomData<Time, CustomColumnPoint>,
    upColor: string,
    downColor: string
  ): void {
    this._data = data;
    this._upColor = upColor;
    this._downColor = downColor;
  }

  draw(target: CanvasRenderingTarget2D, priceConverter: PriceToCoordinateConverter): void {
    const data = this._data;
    if (!data || data.bars.length === 0 || !data.visibleRange) return;

    target.useMediaCoordinateSpace(({ context: ctx, mediaSize }) => {
      const start = Math.max(0, Math.floor(data.visibleRange!.from) - 2);
      const end = Math.min(data.bars.length - 1, Math.ceil(data.visibleRange!.to) + 2);
      const effSpacing = data.barSpacing * data.conflationFactor;
      const colW = Math.max(1, effSpacing - (effSpacing > 3.5 ? 1.2 : 0.4));
      const upFill = hexToRgba(this._upColor, 0.5);
      const downFill = hexToRgba(this._downColor, 0.5);
      const upCap = hexToRgba(this._upColor, 0.9);
      const downCap = hexToRgba(this._downColor, 0.9);

      ctx.save();
      for (let i = start; i <= end; i++) {
        const item = data.bars[i];
        const d = item.originalData;
        const yTop = priceConverter(d.close);
        if (yTop === null) continue;
        const xLeft = item.x - colW / 2;
        const h = Math.max(1, mediaSize.height - yTop);
        ctx.fillStyle = d.isUp ? upFill : downFill;
        ctx.fillRect(xLeft, yTop, colW, h);
        ctx.fillStyle = d.isUp ? upCap : downCap;
        ctx.fillRect(xLeft, yTop, colW, 1.2);
      }
      ctx.restore();
    });
  }
}

export class ColumnsSeriesView
  implements ICustomSeriesPaneView<Time, CustomColumnPoint, CustomSeriesOptions>
{
  private readonly _renderer = new ColumnsRenderer();
  private _upColor: string;
  private _downColor: string;

  constructor(upColor = '#089981', downColor = '#f23645') {
    this._upColor = upColor;
    this._downColor = downColor;
  }

  setColors(upColor: string, downColor: string): void {
    this._upColor = upColor;
    this._downColor = downColor;
  }

  renderer(): ICustomSeriesPaneRenderer {
    return this._renderer;
  }

  update(data: PaneRendererCustomData<Time, CustomColumnPoint>): void {
    this._renderer.update(data, this._upColor, this._downColor);
  }

  priceValueBuilder(row: CustomColumnPoint): CustomSeriesPricePlotValues {
    return [row.close];
  }

  isWhitespace(
    data: CustomColumnPoint | CustomSeriesWhitespaceData<Time>
  ): data is CustomSeriesWhitespaceData<Time> {
    return typeof (data as Partial<CustomColumnPoint>).close !== 'number';
  }

  defaultOptions(): CustomSeriesOptions {
    return { ...customSeriesDefaultOptions, color: this._upColor };
  }
}

/* ==========================================================================
   5. Custom Series: High-low (Solid #2962ff Floating [Low, High] Range Bars)
   ========================================================================== */

class HighLowRenderer implements ICustomSeriesPaneRenderer {
  private _data: PaneRendererCustomData<Time, CustomOhlcPoint> | null = null;
  private _barColor = '#2962ff';

  update(data: PaneRendererCustomData<Time, CustomOhlcPoint>, barColor: string): void {
    this._data = data;
    this._barColor = barColor;
  }

  draw(target: CanvasRenderingTarget2D, priceConverter: PriceToCoordinateConverter): void {
    const data = this._data;
    if (!data || data.bars.length === 0 || !data.visibleRange) return;

    target.useMediaCoordinateSpace(({ context: ctx }) => {
      const start = Math.max(0, Math.floor(data.visibleRange!.from) - 2);
      const end = Math.min(data.bars.length - 1, Math.ceil(data.visibleRange!.to) + 2);
      const effSpacing = data.barSpacing * data.conflationFactor;
      const barW = Math.max(1.4, Math.min(20, effSpacing * 0.68));

      ctx.save();
      ctx.fillStyle = this._barColor;
      for (let i = start; i <= end; i++) {
        const item = data.bars[i];
        const d = item.originalData;
        const yHigh = priceConverter(d.high);
        const yLow = priceConverter(d.low);
        if (yHigh === null || yLow === null) continue;
        const top = Math.min(yHigh, yLow);
        const h = Math.max(1.6, Math.abs(yLow - yHigh));
        ctx.fillRect(item.x - barW / 2, top, barW, h);
      }
      ctx.restore();
    });
  }
}

export class HighLowSeriesView
  implements ICustomSeriesPaneView<Time, CustomOhlcPoint, CustomSeriesOptions>
{
  private readonly _renderer = new HighLowRenderer();
  private _barColor: string;

  constructor(barColor = '#2962ff') {
    this._barColor = barColor;
  }

  setColor(barColor: string): void {
    this._barColor = barColor;
  }

  renderer(): ICustomSeriesPaneRenderer {
    return this._renderer;
  }

  update(data: PaneRendererCustomData<Time, CustomOhlcPoint>): void {
    this._renderer.update(data, this._barColor);
  }

  priceValueBuilder(row: CustomOhlcPoint): CustomSeriesPricePlotValues {
    return [row.low, row.high, row.close];
  }

  isWhitespace(
    data: CustomOhlcPoint | CustomSeriesWhitespaceData<Time>
  ): data is CustomSeriesWhitespaceData<Time> {
    return typeof (data as Partial<CustomOhlcPoint>).high !== 'number';
  }

  defaultOptions(): CustomSeriesOptions {
    return { ...customSeriesDefaultOptions, color: this._barColor };
  }
}

/* ==========================================================================
   6. Custom Series: Kagi [ATR(14)] (Orthogonal Shoulder/Waist Yang/Yin Line)
   ========================================================================== */

export interface CustomKagiPoint extends CustomData<Time> {
  time: UTCTimestamp;
  open: number;
  high: number;
  low: number;
  close: number;
  fromPrice: number;
  toPrice: number;
  isYangStart: boolean;
  isYangEnd: boolean;
  flipPrice: number | null;
}

export function toKagiColumns(
  bars: RawOhlcBar[],
  reversalAmount: number,
  stepSec: number
): CustomKagiPoint[] {
  if (bars.length === 0) return [];
  if (bars.length === 1 || reversalAmount <= 0) {
    const b = bars[bars.length - 1];
    return [
      {
        time: b.time,
        open: b.open,
        high: b.high,
        low: b.low,
        close: b.close,
        fromPrice: b.open,
        toPrice: b.close,
        isYangStart: b.close >= b.open,
        isYangEnd: b.close >= b.open,
        flipPrice: null,
      },
    ];
  }

  interface Leg {
    from: number;
    to: number;
    dir: 1 | -1;
    yangStart: boolean;
    yangEnd: boolean;
    flipAt: number | null;
  }

  const initDir: 1 | -1 = bars[1].close >= bars[0].close ? 1 : -1;
  let priorShoulder: number | null = null;
  let priorWaist: number | null = null;
  let isYang = initDir === 1;

  const legs: Leg[] = [
    {
      from: bars[0].close,
      to: bars[1].close,
      dir: initDir,
      yangStart: isYang,
      yangEnd: isYang,
      flipAt: null,
    },
  ];

  for (let i = 2; i < bars.length; i++) {
    const p = bars[i].close;
    const cur = legs[legs.length - 1];

    if (cur.dir === 1) {
      if (p > cur.to) {
        cur.to = p;
        if (!cur.yangEnd && priorShoulder !== null && p > priorShoulder) {
          cur.yangEnd = true;
          cur.flipAt = priorShoulder;
          isYang = true;
        }
      } else if (cur.to - p >= reversalAmount) {
        priorShoulder = cur.to;
        const startYang = isYang;
        let endYang = startYang;
        let flipAt: number | null = null;
        if (startYang && priorWaist !== null && p < priorWaist) {
          endYang = false;
          flipAt = priorWaist;
          isYang = false;
        }
        legs.push({
          from: cur.to,
          to: p,
          dir: -1,
          yangStart: startYang,
          yangEnd: endYang,
          flipAt,
        });
      }
    } else {
      if (p < cur.to) {
        cur.to = p;
        if (cur.yangEnd && priorWaist !== null && p < priorWaist) {
          cur.yangEnd = false;
          cur.flipAt = priorWaist;
          isYang = false;
        }
      } else if (p - cur.to >= reversalAmount) {
        priorWaist = cur.to;
        const startYang = isYang;
        let endYang = startYang;
        let flipAt: number | null = null;
        if (!startYang && priorShoulder !== null && p > priorShoulder) {
          endYang = true;
          flipAt = priorShoulder;
          isYang = true;
        }
        legs.push({
          from: cur.to,
          to: p,
          dir: 1,
          yangStart: startYang,
          yangEnd: endYang,
          flipAt,
        });
      }
    }
  }

  // Adaptive fallback if reversal threshold was wider than total session swing
  if (legs.length < 4 && bars.length >= 10) {
    const prices = bars.map((b) => b.close);
    const span = Math.max(...prices) - Math.min(...prices);
    const smallerRev = span / 12;
    if (smallerRev > 0 && smallerRev < reversalAmount * 0.8) {
      return toKagiColumns(bars, smallerRev, stepSec);
    }
  }

  const endTime = bars[bars.length - 1].time;
  const dt = Math.max(1, stepSec);
  return legs.map((lg, idx) => ({
    time: (endTime - (legs.length - 1 - idx) * dt) as UTCTimestamp,
    open: lg.from,
    high: Math.max(lg.from, lg.to),
    low: Math.min(lg.from, lg.to),
    close: lg.to,
    fromPrice: lg.from,
    toPrice: lg.to,
    isYangStart: lg.yangStart,
    isYangEnd: lg.yangEnd,
    flipPrice: lg.flipAt,
  }));
}

class KagiRenderer implements ICustomSeriesPaneRenderer {
  private _data: PaneRendererCustomData<Time, CustomKagiPoint> | null = null;
  private _yangColor = '#089981';
  private _yinColor = '#f23645';

  update(
    data: PaneRendererCustomData<Time, CustomKagiPoint>,
    yangColor: string,
    yinColor: string
  ): void {
    this._data = data;
    this._yangColor = yangColor;
    this._yinColor = yinColor;
  }

  draw(target: CanvasRenderingTarget2D, priceConverter: PriceToCoordinateConverter): void {
    const data = this._data;
    if (!data || data.bars.length === 0 || !data.visibleRange) return;

    target.useMediaCoordinateSpace(({ context: ctx }) => {
      const start = Math.max(0, Math.floor(data.visibleRange!.from) - 2);
      const end = Math.min(data.bars.length - 1, Math.ceil(data.visibleRange!.to) + 2);

      const drawSeg = (
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        yang: boolean
      ) => {
        ctx.strokeStyle = yang ? this._yangColor : this._yinColor;
        ctx.lineWidth = yang ? 2.4 : 1.45;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      };

      ctx.save();
      ctx.lineCap = 'square';
      for (let i = start; i <= end; i++) {
        const item = data.bars[i];
        const d = item.originalData;
        const yFrom = priceConverter(d.fromPrice);
        const yTo = priceConverter(d.toPrice);
        if (yFrom === null || yTo === null) continue;

        // Horizontal shoulder/waist connector from previous column
        if (i > 0) {
          const prevX = data.bars[i - 1].x;
          drawSeg(prevX, yFrom, item.x, yFrom, d.isYangStart);
        }

        // Vertical leg (splitting mid-leg if Yang/Yin state flips at prior shoulder/waist)
        if (d.flipPrice !== null && d.isYangStart !== d.isYangEnd) {
          const yFlip = priceConverter(d.flipPrice);
          if (yFlip !== null) {
            drawSeg(item.x, yFrom, item.x, yFlip, d.isYangStart);
            drawSeg(item.x, yFlip, item.x, yTo, d.isYangEnd);
            continue;
          }
        }
        drawSeg(item.x, yFrom, item.x, yTo, d.isYangEnd);
      }
      ctx.restore();
    });
  }
}

export class KagiSeriesView
  implements ICustomSeriesPaneView<Time, CustomKagiPoint, CustomSeriesOptions>
{
  private readonly _renderer = new KagiRenderer();
  private _yangColor: string;
  private _yinColor: string;

  constructor(yangColor = '#089981', yinColor = '#f23645') {
    this._yangColor = yangColor;
    this._yinColor = yinColor;
  }

  setColors(yangColor: string, yinColor: string): void {
    this._yangColor = yangColor;
    this._yinColor = yinColor;
  }

  renderer(): ICustomSeriesPaneRenderer {
    return this._renderer;
  }

  update(data: PaneRendererCustomData<Time, CustomKagiPoint>): void {
    this._renderer.update(data, this._yangColor, this._yinColor);
  }

  priceValueBuilder(row: CustomKagiPoint): CustomSeriesPricePlotValues {
    return [row.low, row.high, row.close];
  }

  isWhitespace(
    data: CustomKagiPoint | CustomSeriesWhitespaceData<Time>
  ): data is CustomSeriesWhitespaceData<Time> {
    return typeof (data as Partial<CustomKagiPoint>).close !== 'number';
  }

  defaultOptions(): CustomSeriesOptions {
    return { ...customSeriesDefaultOptions, color: this._yangColor };
  }
}

/* ==========================================================================
   7. Custom Series: Point & Figure [ATR(14), N] (Stacked X and O Box Columns)
   ========================================================================== */

export interface CustomPnfPoint extends CustomData<Time> {
  time: UTCTimestamp;
  open: number;
  high: number;
  low: number;
  close: number;
  colType: 'X' | 'O';
  lowBoxIdx: number;
  highBoxIdx: number;
  boxSize: number;
}

export function toPointAndFigureColumns(
  bars: RawOhlcBar[],
  boxSize: number,
  reversalBoxes: number,
  stepSec: number
): CustomPnfPoint[] {
  if (bars.length === 0 || boxSize <= 0) return [];
  const rev = Math.max(1, Math.round(reversalBoxes || 3));

  interface PnfCol {
    type: 'X' | 'O';
    lowIdx: number;
    highIdx: number;
  }

  const startIdx = Math.floor(bars[0].close / boxSize);
  const cols: PnfCol[] = [{ type: 'X', lowIdx: startIdx, highIdx: startIdx + 1 }];

  for (let i = 1; i < bars.length; i++) {
    const b = bars[i];
    const cur = cols[cols.length - 1];
    const hiIdx = Math.floor(b.high / boxSize);
    const loIdx = Math.floor(b.low / boxSize);

    if (cur.type === 'X') {
      if (hiIdx > cur.highIdx) {
        cur.highIdx = Math.min(cur.highIdx + 40, hiIdx);
      } else if (cur.highIdx - loIdx >= rev) {
        const nextHigh = cur.highIdx - 1;
        const nextLow = Math.max(nextHigh - 40, loIdx);
        cols.push({
          type: 'O',
          lowIdx: Math.min(nextLow, nextHigh - 1),
          highIdx: nextHigh,
        });
      }
    } else {
      if (loIdx < cur.lowIdx) {
        cur.lowIdx = Math.max(cur.lowIdx - 40, loIdx);
      } else if (hiIdx - cur.lowIdx >= rev) {
        const nextLow = cur.lowIdx + 1;
        const nextHigh = Math.min(nextLow + 40, hiIdx);
        cols.push({
          type: 'X',
          lowIdx: nextLow,
          highIdx: Math.max(nextHigh, nextLow + 1),
        });
      }
    }
  }

  if (cols.length < 3 && bars.length >= 10) {
    const prices = bars.map((b) => b.close);
    const span = Math.max(...prices) - Math.min(...prices);
    const adaptiveBox = span / 18;
    if (adaptiveBox > 0 && adaptiveBox < boxSize * 0.8) {
      return toPointAndFigureColumns(bars, adaptiveBox, rev, stepSec);
    }
  }

  const endTime = bars[bars.length - 1].time;
  const dt = Math.max(1, stepSec);
  return cols.map((col, idx) => {
    const lowP = col.lowIdx * boxSize;
    const highP = col.highIdx * boxSize;
    const openP = col.type === 'X' ? lowP : highP;
    const closeP = col.type === 'X' ? highP : lowP;
    return {
      time: (endTime - (cols.length - 1 - idx) * dt) as UTCTimestamp,
      open: openP,
      high: highP,
      low: lowP,
      close: closeP,
      colType: col.type,
      lowBoxIdx: col.lowIdx,
      highBoxIdx: col.highIdx,
      boxSize,
    };
  });
}

class PointAndFigureRenderer implements ICustomSeriesPaneRenderer {
  private _data: PaneRendererCustomData<Time, CustomPnfPoint> | null = null;
  private _xColor = '#089981';
  private _oColor = '#f23645';

  update(
    data: PaneRendererCustomData<Time, CustomPnfPoint>,
    xColor: string,
    oColor: string
  ): void {
    this._data = data;
    this._xColor = xColor;
    this._oColor = oColor;
  }

  draw(target: CanvasRenderingTarget2D, priceConverter: PriceToCoordinateConverter): void {
    const data = this._data;
    if (!data || data.bars.length === 0 || !data.visibleRange) return;

    target.useMediaCoordinateSpace(({ context: ctx }) => {
      const start = Math.max(0, Math.floor(data.visibleRange!.from) - 2);
      const end = Math.min(data.bars.length - 1, Math.ceil(data.visibleRange!.to) + 2);
      const effSpacing = data.barSpacing * data.conflationFactor;
      const halfW = Math.max(1.5, Math.min(9, effSpacing * 0.36));

      ctx.save();
      ctx.lineWidth = 1.45;
      for (let i = start; i <= end; i++) {
        const item = data.bars[i];
        const d = item.originalData;
        const count = Math.min(60, Math.max(1, d.highBoxIdx - d.lowBoxIdx));

        ctx.strokeStyle = d.colType === 'X' ? this._xColor : this._oColor;
        for (let b = 0; b < count; b++) {
          const pBot = (d.lowBoxIdx + b) * d.boxSize;
          const pTop = pBot + d.boxSize;
          const yBot = priceConverter(pBot);
          const yTop = priceConverter(pTop);
          if (yBot === null || yTop === null) continue;

          const cy = (yTop + yBot) / 2;
          const boxH = Math.max(2, Math.abs(yBot - yTop) * 0.78);
          const halfH = Math.min(10, boxH / 2);

          if (d.colType === 'X') {
            ctx.beginPath();
            ctx.moveTo(item.x - halfW, cy - halfH);
            ctx.lineTo(item.x + halfW, cy + halfH);
            ctx.moveTo(item.x + halfW, cy - halfH);
            ctx.lineTo(item.x - halfW, cy + halfH);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.ellipse(
              item.x,
              cy,
              Math.max(1.4, halfW * 0.92),
              Math.max(1.4, halfH * 0.92),
              0,
              0,
              Math.PI * 2
            );
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    });
  }
}

export class PointAndFigureSeriesView
  implements ICustomSeriesPaneView<Time, CustomPnfPoint, CustomSeriesOptions>
{
  private readonly _renderer = new PointAndFigureRenderer();
  private _xColor: string;
  private _oColor: string;

  constructor(xColor = '#089981', oColor = '#f23645') {
    this._xColor = xColor;
    this._oColor = oColor;
  }

  setColors(xColor: string, oColor: string): void {
    this._xColor = xColor;
    this._oColor = oColor;
  }

  renderer(): ICustomSeriesPaneRenderer {
    return this._renderer;
  }

  update(data: PaneRendererCustomData<Time, CustomPnfPoint>): void {
    this._renderer.update(data, this._xColor, this._oColor);
  }

  priceValueBuilder(row: CustomPnfPoint): CustomSeriesPricePlotValues {
    return [row.low, row.high, row.close];
  }

  isWhitespace(
    data: CustomPnfPoint | CustomSeriesWhitespaceData<Time>
  ): data is CustomSeriesWhitespaceData<Time> {
    return typeof (data as Partial<CustomPnfPoint>).close !== 'number';
  }

  defaultOptions(): CustomSeriesOptions {
    return { ...customSeriesDefaultOptions, color: this._xColor };
  }
}
