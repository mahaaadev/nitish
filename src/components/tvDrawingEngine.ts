import type { UTCTimestamp } from 'lightweight-charts';
import type {
  ChartAnchor,
  ChartDrawing,
  ClonedBarDelta,
  LineDashMode,
} from './tvDrawingCatalog';

/* ==========================================================================
   TradingView Vector Drawing Renderer & Geometric Hit-Testing Engine
   ========================================================================== */

export interface EngineBar {
  time: UTCTimestamp;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface VolumeProfileBucket {
  lowPrice: number;
  highPrice: number;
  midPrice: number;
  upVol: number;
  downVol: number;
  totalVol: number;
  inValueArea: boolean;
  isPoc: boolean;
}

export interface ComputedVolumeProfile {
  buckets: VolumeProfileBucket[];
  pocPrice: number;
  vahPrice: number;
  valPrice: number;
  maxBucketVol: number;
}

export function computeVolumeProfileBuckets(
  bars: EngineBar[],
  tStart: number,
  tEnd: number,
  rowCount = 24
): ComputedVolumeProfile | null {
  const loT = Math.min(tStart, tEnd);
  const hiT = Math.max(tStart, tEnd);
  const slice = bars.filter((b) => b.time >= loT && b.time <= hiT);
  if (slice.length === 0) return null;

  let minP = Infinity;
  let maxP = -Infinity;
  for (const b of slice) {
    if (b.low < minP) minP = b.low;
    if (b.high > maxP) maxP = b.high;
  }
  if (!Number.isFinite(minP) || !Number.isFinite(maxP)) return null;
  const span = Math.max(maxP - minP, Math.abs(minP) * 0.0005, 1e-6);
  const rows = Math.max(8, Math.min(64, rowCount));
  const step = span / rows;

  const buckets: VolumeProfileBucket[] = Array.from({ length: rows }, (_, idx) => {
    const lp = minP + idx * step;
    const hp = lp + step;
    return {
      lowPrice: lp,
      highPrice: hp,
      midPrice: (lp + hp) / 2,
      upVol: 0,
      downVol: 0,
      totalVol: 0,
      inValueArea: false,
      isPoc: false,
    };
  });

  slice.forEach((b, idx) => {
    const rawVol =
      typeof b.volume === 'number' && b.volume > 0
        ? b.volume
        : Math.max(
            100,
            Math.round(
              15000 *
                (0.5 +
                  (Math.abs(b.high - b.low) / Math.max(step, 1e-8)) * 0.25 +
                  0.35 * Math.abs(Math.sin(b.time * 0.017 + idx)))
            )
          );
    const bull = b.close >= b.open;
    const firstIdx = Math.max(0, Math.min(rows - 1, Math.floor((b.low - minP) / step)));
    const lastIdx = Math.max(firstIdx, Math.min(rows - 1, Math.floor((b.high - minP) / step)));
    const covered = lastIdx - firstIdx + 1;
    const share = rawVol / covered;
    for (let r = firstIdx; r <= lastIdx; r++) {
      if (bull) buckets[r].upVol += share;
      else buckets[r].downVol += share;
      buckets[r].totalVol += share;
    }
  });

  let pocIdx = 0;
  let maxBucketVol = 0;
  let grandTotal = 0;
  buckets.forEach((bk, i) => {
    grandTotal += bk.totalVol;
    if (bk.totalVol > maxBucketVol) {
      maxBucketVol = bk.totalVol;
      pocIdx = i;
    }
  });

  buckets[pocIdx].isPoc = true;
  buckets[pocIdx].inValueArea = true;

  const targetVA = grandTotal * 0.7;
  let accumVA = buckets[pocIdx].totalVol;
  let loIdx = pocIdx;
  let hiIdx = pocIdx;
  while (accumVA < targetVA && (loIdx > 0 || hiIdx < rows - 1)) {
    const nextUp = hiIdx < rows - 1 ? buckets[hiIdx + 1].totalVol : -1;
    const nextDn = loIdx > 0 ? buckets[loIdx - 1].totalVol : -1;
    if (nextUp >= nextDn && hiIdx < rows - 1) {
      hiIdx++;
      buckets[hiIdx].inValueArea = true;
      accumVA += buckets[hiIdx].totalVol;
    } else if (loIdx > 0) {
      loIdx--;
      buckets[loIdx].inValueArea = true;
      accumVA += buckets[loIdx].totalVol;
    } else {
      break;
    }
  }

  return {
    buckets,
    pocPrice: buckets[pocIdx].midPrice,
    vahPrice: buckets[hiIdx].highPrice,
    valPrice: buckets[loIdx].lowPrice,
    maxBucketVol: Math.max(1, maxBucketVol),
  };
}

export function isDrawingVisibleOnTimeframe(
  d: ChartDrawing,
  currentTfSec?: number
): boolean {
  if (d.hidden) return false;
  if (!currentTfSec || !d.visibilityMode || d.visibilityMode === 'all' || !d.createdTfSec) {
    return true;
  }
  if (d.visibilityMode === 'current') return currentTfSec === d.createdTfSec;
  if (d.visibilityMode === 'below') return currentTfSec <= d.createdTfSec;
  return true;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface FibLevelSpec {
  level: number;
  color: string;
  fill: string;
}

export const TV_FIB_LEVELS: FibLevelSpec[] = [
  { level: 0, color: '#787b86', fill: 'rgba(120, 123, 134, 0.08)' },
  { level: 0.236, color: '#f23645', fill: 'rgba(242, 54, 69, 0.09)' },
  { level: 0.382, color: '#ff9800', fill: 'rgba(255, 152, 0, 0.09)' },
  { level: 0.5, color: '#4caf50', fill: 'rgba(76, 175, 80, 0.09)' },
  { level: 0.618, color: '#089981', fill: 'rgba(8, 153, 129, 0.10)' },
  { level: 0.786, color: '#2962ff', fill: 'rgba(41, 98, 255, 0.09)' },
  { level: 1, color: '#787b86', fill: 'rgba(120, 123, 134, 0.07)' },
  { level: 1.618, color: '#a855f7', fill: 'rgba(168, 85, 247, 0.08)' },
];

const TV_FONT = "-apple-system, BlinkMacSystemFont, 'Trebuchet MS', Roboto, Ubuntu, sans-serif";

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  return `rgba(41, 98, 255, ${alpha})`;
}

function applyDash(ctx: CanvasRenderingContext2D, dash: LineDashMode) {
  if (dash === 'dashed') ctx.setLineDash([6, 5]);
  else if (dash === 'dotted') ctx.setLineDash([2, 3]);
  else ctx.setLineDash([]);
}

export function distToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function pointInBox(px: number, py: number, x0: number, y0: number, x1: number, y1: number): boolean {
  const minX = Math.min(x0, x1);
  const maxX = Math.max(x0, x1);
  const minY = Math.min(y0, y1);
  const maxY = Math.max(y0, y1);
  return px >= minX && px <= maxX && py >= minY && py <= maxY;
}

function pointInPolygon(px: number, py: number, poly: ScreenPoint[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function extendLinePoints(
  p0: ScreenPoint,
  p1: ScreenPoint,
  bothWays: boolean,
  maxSpan = 4200
): [ScreenPoint, ScreenPoint] {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.hypot(dx, dy);
  if (len < 0.5) return [p0, { x: p0.x + maxSpan, y: p0.y }];
  const ux = dx / len;
  const uy = dy / len;
  const start = bothWays ? { x: p0.x - ux * maxSpan, y: p0.y - uy * maxSpan } : p0;
  const end = { x: p0.x + ux * maxSpan, y: p0.y + uy * maxSpan };
  return [start, end];
}

export function formatSpanDuration(totalSec: number): string {
  const abs = Math.max(0, Math.round(Math.abs(totalSec)));
  if (abs < 60) return `${abs}s`;
  const mins = Math.floor(abs / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remM = mins % 60;
  if (hrs < 24) return remM > 0 ? `${hrs}h ${remM}m` : `${hrs}h`;
  const days = Math.floor(hrs / 24);
  const remH = hrs % 24;
  return remH > 0 ? `${days}d ${remH}h` : `${days}d`;
}

function formatAxisTimestamp(tsSec: number): string {
  const d = new Date(tsSec * 1000);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = String(d.getUTCDate()).padStart(2, '0');
  const mon = months[d.getUTCMonth()] ?? 'Dec';
  const yr = String(d.getUTCFullYear()).slice(-2);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${day} ${mon} '${yr}  ${hh}:${mm}`;
}

function drawAnchorHandle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  stroke = '#2962ff',
  radius = 4.5
) {
  ctx.save();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#0f172a';
  ctx.fill();
  ctx.lineWidth = 1.75;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.restore();
}

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  from: ScreenPoint,
  to: ScreenPoint,
  color: string,
  headLen = 10
) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  ctx.save();
  ctx.setLineDash([]);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(to.x - headLen * Math.cos(angle - Math.PI / 6), to.y - headLen * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(to.x, to.y);
  ctx.lineTo(to.x - headLen * Math.cos(angle + Math.PI / 6), to.y - headLen * Math.sin(angle + Math.PI / 6));
  ctx.stroke();
  ctx.restore();
}

export function extractClonedBars(
  bars: EngineBar[],
  tA: UTCTimestamp,
  tB: UTCTimestamp
): ClonedBarDelta[] {
  if (bars.length === 0) return [];
  const lo = Math.min(tA, tB);
  const hi = Math.max(tA, tB);
  const slice = bars.filter((b) => b.time >= lo && b.time <= hi).slice(0, 48);
  if (slice.length === 0) return [];
  const baseOpen = slice[0].open;
  return slice.map((b, i) => ({
    barOffset: i,
    dOpen: b.open - baseOpen,
    dHigh: b.high - baseOpen,
    dLow: b.low - baseOpen,
    dClose: b.close - baseOpen,
  }));
}

/* ==========================================================================
   Render Parameters & Canvas Drawing Engine
   ========================================================================== */

export interface ActiveDrawingCrosshair {
  x: number;
  y: number;
  snapX?: number;
  snapY?: number;
  priceText: string;
  timeText: string;
  color: string;
  scalePlacement: 'left' | 'right';
}

export interface RenderDrawingsParams {
  ctx: CanvasRenderingContext2D;
  fullW: number;
  fullH: number;
  plotW: number;
  plotH: number;
  toXY: (a: ChartAnchor) => ScreenPoint | null;
  priceToY: (price: number) => number | null;
  timeOffsetToX: (baseTime: UTCTimestamp, barCountOffset: number) => number | null;
  bars: EngineBar[];
  stepSec: number;
  currentTfSec?: number;
  decimals: number;
  formatPriceFn: (p: number, dec: number) => string;
  drawings: ChartDrawing[];
  draftDrawing: ChartDrawing | null;
  ephemeralMeasure: ChartDrawing | null;
  selectedId: string | null;
  hoveredId: string | null;
  isEraserMode: boolean;
  zoomMarquee: { x0: number; y0: number; x1: number; y1: number } | null;
  dotCursorPos: ScreenPoint | null;
  cursorGuideMode?: 'horz' | 'vert' | null;
  laserTrail?: ScreenPoint[];
  activeDrawingCrosshair?: ActiveDrawingCrosshair | null;
}

export function renderDrawingsCanvas(params: RenderDrawingsParams): void {
  const {
    ctx,
    fullW,
    fullH,
    plotW,
    plotH,
    toXY,
    priceToY,
    timeOffsetToX,
    bars,
    stepSec,
    currentTfSec,
    decimals,
    formatPriceFn,
    drawings,
    draftDrawing,
    ephemeralMeasure,
    selectedId,
    hoveredId,
    isEraserMode,
    zoomMarquee,
    dotCursorPos,
    cursorGuideMode = null,
    laserTrail = [],
    activeDrawingCrosshair = null,
  } = params;

  const axisBadges: {
    type: 'price' | 'time';
    coord: number;
    text: string;
    color: string;
  }[] = [];

  const allList: ChartDrawing[] = drawings.filter((d) =>
    isDrawingVisibleOnTimeframe(d, currentTfSec)
  );
  if (draftDrawing) allList.push(draftDrawing);
  if (ephemeralMeasure) allList.push(ephemeralMeasure);

  // Clip main geometric drawings strictly inside [0..plotW, 0..plotH]
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, plotW, plotH);
  ctx.clip();

  for (const d of allList) {
    const isDraft = draftDrawing?.id === d.id;
    const isSelected = selectedId === d.id || isDraft;
    const isHovered = hoveredId === d.id;
    const eraseHighlight = isEraserMode && isHovered;

    let pts: ScreenPoint[] = [];
    if (d.viewportPos && (d.kind === 'anchored-text' || d.kind === 'anchored-note')) {
      pts = [{ x: d.viewportPos.u * plotW, y: d.viewportPos.v * plotH }];
    } else {
      const resolved = d.points.map(toXY);
      if (resolved.some((c) => c === null)) continue;
      pts = resolved as ScreenPoint[];
    }
    if (pts.length === 0) continue;

    const strokeColor = eraseHighlight ? '#f23645' : d.style.color || '#2962ff';
    const fillAlpha = isSelected || isHovered ? 0.20 : 0.14;
    const fillStyle = d.style.fillColor || hexToRgba(strokeColor, fillAlpha);
    const lw = eraseHighlight ? d.style.lineWidth + 1.2 : d.style.lineWidth;
    const opacityAlpha = Math.max(0.08, Math.min(1, (d.style.opacity ?? 100) / 100));

    ctx.save();
    ctx.globalAlpha = opacityAlpha;
    applyDash(ctx, d.style.dash);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const showHandles = isSelected || (isHovered && !isEraserMode);

    // Highlight selected drawing anchor endpoints on Price & Time axes in #2962ff (matches step_330_shot_1)
    if (
      selectedId === d.id &&
      !d.viewportPos &&
      d.kind !== 'horz-line' &&
      d.kind !== 'horz-ray' &&
      d.kind !== 'vert-line' &&
      d.kind !== 'cross-line' &&
      d.kind !== 'brush' &&
      d.kind !== 'highlighter'
    ) {
      const endpointIndices =
        d.points.length >= 2 ? [0, d.points.length - 1] : [0];
      endpointIndices.forEach((eIdx) => {
        const pt = pts[eIdx];
        const anc = d.points[eIdx];
        if (!pt || !anc) return;
        axisBadges.push({
          type: 'price',
          coord: pt.y,
          text: formatPriceFn(anc.price, decimals),
          color: '#2962ff',
        });
        axisBadges.push({
          type: 'time',
          coord: pt.x,
          text: formatAxisTimestamp(anc.time),
          color: '#2962ff',
        });
      });
    }

    /* --- 1. TREND LINE TOOLS --- */
    if (
      (d.kind === 'trendline' ||
        d.kind === 'ray' ||
        d.kind === 'extended-line' ||
        d.kind === 'info-line' ||
        d.kind === 'trend-angle') &&
      pts.length >= 2
    ) {
      const extRight = d.kind === 'ray' || d.kind === 'extended-line' || Boolean(d.extendRight);
      const extLeft = d.kind === 'extended-line' || Boolean(d.extendLeft);
      let sPt = pts[0];
      let ePt = pts[1];
      if (extRight && extLeft) {
        [sPt, ePt] = extendLinePoints(pts[0], pts[1], true);
      } else if (extRight) {
        [sPt, ePt] = extendLinePoints(pts[0], pts[1], false);
      } else if (extLeft) {
        const [, leftFar] = extendLinePoints(pts[1], pts[0], false);
        sPt = leftFar;
        ePt = pts[1];
      }

      ctx.beginPath();
      ctx.moveTo(sPt.x, sPt.y);
      ctx.lineTo(ePt.x, ePt.y);
      ctx.stroke();

      if (d.showStats && d.kind !== 'info-line') {
        const pDiff = d.points[1].price - d.points[0].price;
        const pct = (pDiff / Math.max(Math.abs(d.points[0].price), 1e-6)) * 100;
        const dtSec = Math.abs(d.points[1].time - d.points[0].time);
        const barCnt = Math.round(dtSec / Math.max(1, stepSec));
        ctx.save();
        ctx.setLineDash([]);
        ctx.font = `600 10.5px ${TV_FONT}`;
        ctx.fillStyle = strokeColor;
        ctx.fillText(
          `${pDiff >= 0 ? '+' : ''}${formatPriceFn(pDiff, decimals)} (${pct.toFixed(2)}%) · ${barCnt}b`,
          (pts[0].x + pts[1].x) / 2 + 6,
          (pts[0].y + pts[1].y) / 2 - 6
        );
        ctx.restore();
      }

      if (d.kind === 'trend-angle') {
        const dx = pts[1].x - pts[0].x;
        const dy = pts[1].y - pts[0].y;
        const rad = Math.atan2(dy, dx);
        const deg = (-rad * 180) / Math.PI;
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        ctx.lineTo(pts[0].x + 76, pts[0].y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, 34, Math.min(0, rad), Math.max(0, rad));
        ctx.stroke();
        ctx.font = `600 11.5px ${TV_FONT}`;
        ctx.fillStyle = strokeColor;
        ctx.fillText(`${deg >= 0 ? '+' : ''}${deg.toFixed(1)}°`, pts[0].x + 40, pts[0].y - 6);
        ctx.restore();
      }

      if (d.kind === 'info-line') {
        const pDiff = d.points[1].price - d.points[0].price;
        const pct = (pDiff / Math.max(Math.abs(d.points[0].price), 1e-6)) * 100;
        const dtSec = Math.abs(d.points[1].time - d.points[0].time);
        const barCnt = Math.round(dtSec / Math.max(1, stepSec));
        const deg = (-Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) * 180) / Math.PI;

        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = hexToRgba(strokeColor, 0.55);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        ctx.lineTo(pts[1].x, pts[0].y);
        ctx.lineTo(pts[1].x, pts[1].y);
        ctx.stroke();

        ctx.setLineDash([]);
        const l1 = `${pDiff >= 0 ? '+' : ''}${formatPriceFn(pDiff, decimals)} (${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%)`;
        const l2 = `${barCnt} bars, ${formatSpanDuration(dtSec)} · ${deg.toFixed(1)}°`;
        ctx.font = `600 11px ${TV_FONT}`;
        const bw = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width) + 18;
        const mx = (pts[0].x + pts[1].x) / 2 + 10;
        const my = (pts[0].y + pts[1].y) / 2 - 22;
        ctx.fillStyle = 'rgba(24, 33, 53, 0.94)';
        ctx.strokeStyle = hexToRgba(strokeColor, 0.7);
        ctx.beginPath();
        ctx.roundRect(mx, my, bw, 38, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(l1, mx + 9, my + 15);
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(l2, mx + 9, my + 30);
        ctx.restore();
      }

      if (showHandles) {
        drawAnchorHandle(ctx, pts[0].x, pts[0].y, strokeColor);
        drawAnchorHandle(ctx, pts[1].x, pts[1].y, strokeColor);
      }
    } else if (d.kind === 'horz-line' || d.kind === 'horz-ray') {
      const startX = d.kind === 'horz-ray' ? pts[0].x : 0;
      ctx.beginPath();
      ctx.moveTo(startX, pts[0].y);
      ctx.lineTo(plotW, pts[0].y);
      ctx.stroke();
      axisBadges.push({
        type: 'price',
        coord: pts[0].y,
        text: formatPriceFn(d.points[0].price, decimals),
        color: strokeColor,
      });
      if (showHandles) drawAnchorHandle(ctx, pts[0].x, pts[0].y, strokeColor);
    } else if (d.kind === 'vert-line') {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, 0);
      ctx.lineTo(pts[0].x, plotH);
      ctx.stroke();
      axisBadges.push({
        type: 'time',
        coord: pts[0].x,
        text: formatAxisTimestamp(d.points[0].time),
        color: strokeColor,
      });
      if (showHandles) drawAnchorHandle(ctx, pts[0].x, pts[0].y, strokeColor);
    } else if (d.kind === 'cross-line') {
      ctx.beginPath();
      ctx.moveTo(0, pts[0].y);
      ctx.lineTo(plotW, pts[0].y);
      ctx.moveTo(pts[0].x, 0);
      ctx.lineTo(pts[0].x, plotH);
      ctx.stroke();
      axisBadges.push({
        type: 'price',
        coord: pts[0].y,
        text: formatPriceFn(d.points[0].price, decimals),
        color: strokeColor,
      });
      axisBadges.push({
        type: 'time',
        coord: pts[0].x,
        text: formatAxisTimestamp(d.points[0].time),
        color: strokeColor,
      });
      if (showHandles) drawAnchorHandle(ctx, pts[0].x, pts[0].y, strokeColor);
    } else if (
      (d.kind === 'parallel-channel' ||
        d.kind === 'flat-top-bottom' ||
        d.kind === 'disjoint-channel') &&
      pts.length >= 2
    ) {
      const p0 = pts[0];
      const p1 = pts[1];
      let q0: ScreenPoint;
      let q1: ScreenPoint;
      if (pts.length >= 3) {
        const p2 = pts[2];
        if (d.kind === 'flat-top-bottom') {
          q0 = { x: p0.x, y: p2.y };
          q1 = { x: p1.x, y: p2.y };
        } else if (d.kind === 'disjoint-channel') {
          const dy0 = p2.y - p0.y;
          q0 = { x: p0.x, y: p0.y + dy0 };
          q1 = { x: p1.x, y: p1.y + dy0 * 1.45 };
        } else {
          const t =
            Math.abs(p1.x - p0.x) > 1 ? (p2.x - p0.x) / (p1.x - p0.x) : 0;
          const baseAtP2Y = p0.y + t * (p1.y - p0.y);
          const dy = p2.y - baseAtP2Y;
          q0 = { x: p0.x, y: p0.y + dy };
          q1 = { x: p1.x, y: p1.y + dy };
        }
      } else {
        q0 = { x: p0.x, y: p0.y - 36 };
        q1 = { x: p1.x, y: p1.y - 36 };
      }

      ctx.fillStyle = fillStyle;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(q1.x, q1.y);
      ctx.lineTo(q0.x, q0.y);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.moveTo(q0.x, q0.y);
      ctx.lineTo(q1.x, q1.y);
      ctx.stroke();

      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo((p0.x + q0.x) / 2, (p0.y + q0.y) / 2);
      ctx.lineTo((p1.x + q1.x) / 2, (p1.y + q1.y) / 2);
      ctx.stroke();
      ctx.restore();

      if (showHandles) pts.forEach((pt) => drawAnchorHandle(ctx, pt.x, pt.y, strokeColor));
    } else if (d.kind === 'regression-trend' && pts.length >= 2) {
      const loT = Math.min(d.points[0].time, d.points[1].time);
      const hiT = Math.max(d.points[0].time, d.points[1].time);
      const sub = bars.filter((b) => b.time >= loT && b.time <= hiT);
      const leftX = Math.min(pts[0].x, pts[1].x);
      const rightX = Math.max(pts[0].x, pts[1].x);

      let yStart = pts[0].y;
      let yEnd = pts[1].y;
      let bandPx = 28;
      let pearsonR = 0.85;

      if (sub.length >= 3) {
        const n = sub.length;
        let sumX = 0;
        let sumY = 0;
        let sumXY = 0;
        let sumXX = 0;
        let sumYY = 0;
        sub.forEach((b, i) => {
          sumX += i;
          sumY += b.close;
          sumXY += i * b.close;
          sumXX += i * i;
          sumYY += b.close * b.close;
        });
        const denom = n * sumXX - sumX * sumX || 1;
        const slope = (n * sumXY - sumX * sumY) / denom;
        const intercept = (sumY - slope * sumX) / n;
        let sse = 0;
        sub.forEach((b, i) => {
          const pred = intercept + slope * i;
          sse += (b.close - pred) ** 2;
        });
        const std = Math.sqrt(sse / n);
        const rDen = Math.sqrt((n * sumXX - sumX ** 2) * Math.max(1e-9, n * sumYY - sumY ** 2));
        pearsonR = rDen > 0 ? (n * sumXY - sumX * sumY) / rDen : 0;

        const pStart = intercept;
        const pEnd = intercept + slope * (n - 1);
        const ys = priceToY(pStart);
        const ye = priceToY(pEnd);
        const yUp = priceToY(pStart + 2 * std);
        if (ys !== null && ye !== null) {
          yStart = d.points[0].time <= d.points[1].time ? ys : ye;
          yEnd = d.points[0].time <= d.points[1].time ? ye : ys;
          if (yUp !== null) bandPx = Math.max(12, Math.abs(ys - yUp));
        }
      }

      const lx = d.points[0].time <= d.points[1].time ? leftX : rightX;
      const rx = d.points[0].time <= d.points[1].time ? rightX : leftX;

      // Upper green/blue zone & lower coral zone matching TradingView Regression Trend
      ctx.fillStyle = 'rgba(41, 98, 255, 0.14)';
      ctx.beginPath();
      ctx.moveTo(lx, yStart - bandPx);
      ctx.lineTo(rx, yEnd - bandPx);
      ctx.lineTo(rx, yEnd);
      ctx.lineTo(lx, yStart);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(242, 54, 69, 0.14)';
      ctx.beginPath();
      ctx.moveTo(lx, yStart);
      ctx.lineTo(rx, yEnd);
      ctx.lineTo(rx, yEnd + bandPx);
      ctx.lineTo(lx, yStart + bandPx);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(lx, yStart - bandPx);
      ctx.lineTo(rx, yEnd - bandPx);
      ctx.moveTo(lx, yStart + bandPx);
      ctx.lineTo(rx, yEnd + bandPx);
      ctx.stroke();

      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#f23645';
      ctx.beginPath();
      ctx.moveTo(lx, yStart);
      ctx.lineTo(rx, yEnd);
      ctx.stroke();
      ctx.font = `600 11px ${TV_FONT}`;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`R = ${pearsonR.toFixed(3)}`, Math.min(lx, rx) + 6, Math.max(yStart, yEnd) + bandPx + 14);
      ctx.restore();

      if (showHandles) {
        drawAnchorHandle(ctx, pts[0].x, pts[0].y, strokeColor);
        drawAnchorHandle(ctx, pts[1].x, pts[1].y, strokeColor);
      }
    }

    /* --- 2. GANN & FIBONACCI TOOLS --- */
    else if (d.kind === 'fib-retracement' && pts.length >= 2) {
      const x0 = Math.min(pts[0].x, pts[1].x);
      const x1 = d.extendRight ? plotW : Math.max(pts[0].x, pts[1].x, x0 + 130);
      const p0 = d.points[0].price;
      const p1 = d.points[1].price;
      const activeSpecs =
        d.fibLevels && d.fibLevels.length > 0
          ? d.fibLevels
              .filter((fl) => fl.enabled)
              .map((fl) => ({
                level: fl.level,
                color: fl.color,
                fill: hexToRgba(fl.color, 0.09),
              }))
          : TV_FIB_LEVELS;
      const levelYs = activeSpecs.map((fl) => {
        const price = p1 + (p0 - p1) * fl.level;
        const y = priceToY(price) ?? pts[0].y;
        return { ...fl, price, y };
      });

      for (let i = 0; i < levelYs.length - 1; i++) {
        ctx.fillStyle = levelYs[i].fill;
        const topY = Math.min(levelYs[i].y, levelYs[i + 1].y);
        const bandH = Math.abs(levelYs[i + 1].y - levelYs[i].y);
        ctx.fillRect(x0, topY, x1 - x0, bandH);
      }

      ctx.save();
      ctx.setLineDash([]);
      ctx.font = `11px ${TV_FONT}`;
      for (const lv of levelYs) {
        ctx.beginPath();
        ctx.moveTo(x0, lv.y);
        ctx.lineTo(x1, lv.y);
        ctx.strokeStyle = lv.color;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = lv.color;
        ctx.fillText(`${lv.level} (${formatPriceFn(lv.price, decimals)})`, x0 + 5, lv.y - 3);
      }
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.strokeStyle = '#787b86';
      ctx.stroke();
      ctx.restore();

      if (showHandles) {
        drawAnchorHandle(ctx, pts[0].x, pts[0].y, '#2962ff');
        drawAnchorHandle(ctx, pts[1].x, pts[1].y, '#2962ff');
      }
    } else if (d.kind === 'fib-extension' && pts.length >= 2) {
      const anchorC = d.points[2] ?? d.points[1];
      const ptC = pts[2] ?? pts[1];
      const swing = d.points[1].price - d.points[0].price;
      const x0 = Math.min(ptC.x, Math.max(pts[0].x, pts[1].x));
      const x1 = Math.max(ptC.x + 160, pts[1].x + 90);
      const levelYs = TV_FIB_LEVELS.map((fl) => {
        const price = anchorC.price + swing * fl.level;
        const y = priceToY(price) ?? ptC.y;
        return { ...fl, price, y };
      });

      for (let i = 0; i < levelYs.length - 1; i++) {
        ctx.fillStyle = levelYs[i].fill;
        const topY = Math.min(levelYs[i].y, levelYs[i + 1].y);
        ctx.fillRect(x0, topY, x1 - x0, Math.abs(levelYs[i + 1].y - levelYs[i].y));
      }

      ctx.save();
      ctx.setLineDash([]);
      ctx.font = `11px ${TV_FONT}`;
      for (const lv of levelYs) {
        ctx.beginPath();
        ctx.moveTo(x0, lv.y);
        ctx.lineTo(x1, lv.y);
        ctx.strokeStyle = lv.color;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = lv.color;
        ctx.fillText(`${lv.level} (${formatPriceFn(lv.price, decimals)})`, x0 + 5, lv.y - 3);
      }
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      if (pts[2]) ctx.lineTo(pts[2].x, pts[2].y);
      ctx.stroke();
      ctx.restore();

      if (showHandles) pts.forEach((pt) => drawAnchorHandle(ctx, pt.x, pt.y, '#2962ff'));
    } else if (d.kind === 'fib-channel' && pts.length >= 2) {
      const p0 = pts[0];
      const p1 = pts[1];
      const dyTotal = pts[2] ? pts[2].y - p0.y : -90;
      ctx.save();
      ctx.font = `10.5px ${TV_FONT}`;
      TV_FIB_LEVELS.slice(0, 7).forEach((lv, idx, arr) => {
        const yA = p0.y + dyTotal * lv.level;
        const yB = p1.y + dyTotal * lv.level;
        if (idx < arr.length - 1) {
          const nextLv = arr[idx + 1];
          ctx.fillStyle = lv.fill;
          ctx.beginPath();
          ctx.moveTo(p0.x, yA);
          ctx.lineTo(p1.x, yB);
          ctx.lineTo(p1.x, p1.y + dyTotal * nextLv.level);
          ctx.lineTo(p0.x, p0.y + dyTotal * nextLv.level);
          ctx.closePath();
          ctx.fill();
        }
        ctx.setLineDash([]);
        ctx.strokeStyle = lv.color;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(p0.x, yA);
        ctx.lineTo(p1.x, yB);
        ctx.stroke();
        ctx.fillStyle = lv.color;
        ctx.fillText(String(lv.level), p0.x + 4, yA - 3);
      });
      ctx.restore();
      if (showHandles) pts.forEach((pt) => drawAnchorHandle(ctx, pt.x, pt.y, strokeColor));
    } else if (d.kind === 'fib-timezone' && pts.length >= 2) {
      const baseDx = pts[1].x - pts[0].x || 24;
      const fibNums = [0, 1, 2, 3, 5, 8, 13, 21, 34];
      ctx.save();
      ctx.font = `600 11px ${TV_FONT}`;
      fibNums.forEach((fn, i) => {
        const x = pts[0].x + baseDx * fn;
        if (x < -20 || x > plotW + 20) return;
        if (i < fibNums.length - 1 && i % 2 === 0) {
          const nextX = pts[0].x + baseDx * fibNums[i + 1];
          ctx.fillStyle = hexToRgba(strokeColor, 0.07);
          ctx.fillRect(Math.min(x, nextX), 0, Math.abs(nextX - x), plotH);
        }
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, plotH);
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.fillStyle = strokeColor;
        ctx.fillText(String(fn), x + 4, plotH - 10);
      });
      ctx.restore();
      if (showHandles) {
        drawAnchorHandle(ctx, pts[0].x, pts[0].y, strokeColor);
        drawAnchorHandle(ctx, pts[1].x, pts[1].y, strokeColor);
      }
    } else if (
      (d.kind === 'pitchfork' ||
        d.kind === 'schiff-pitchfork' ||
        d.kind === 'mod-schiff-pitchfork' ||
        d.kind === 'inside-pitchfork') &&
      pts.length >= 2
    ) {
      const p0 = pts[0];
      const p1 = pts[1];
      const p2 = pts[2] ?? { x: p1.x + 40, y: p1.y + 70 };
      const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      const origin =
        d.kind === 'schiff-pitchfork'
          ? { x: p0.x, y: (p0.y + p1.y) / 2 }
          : d.kind === 'mod-schiff-pitchfork'
            ? { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 }
            : d.kind === 'inside-pitchfork'
              ? { x: (p0.x + mid.x) / 2, y: (p0.y + mid.y) / 2 }
              : p0;
      const [, medEnd] = extendLinePoints(origin, mid, false);
      const dx = medEnd.x - origin.x;
      const dy = medEnd.y - origin.y;
      const upEnd = { x: p1.x + dx, y: p1.y + dy };
      const dnEnd = { x: p2.x + dx, y: p2.y + dy };

      ctx.fillStyle = hexToRgba('#089981', 0.10);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(upEnd.x, upEnd.y);
      ctx.lineTo(medEnd.x, medEnd.y);
      ctx.lineTo(mid.x, mid.y);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = hexToRgba('#2962ff', 0.10);
      ctx.beginPath();
      ctx.moveTo(mid.x, mid.y);
      ctx.lineTo(medEnd.x, medEnd.y);
      ctx.lineTo(dnEnd.x, dnEnd.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(medEnd.x, medEnd.y);
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(upEnd.x, upEnd.y);
      ctx.moveTo(p2.x, p2.y);
      ctx.lineTo(dnEnd.x, dnEnd.y);
      ctx.stroke();

      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      const h1 = { x: (p1.x + mid.x) / 2, y: (p1.y + mid.y) / 2 };
      const h2 = { x: (p2.x + mid.x) / 2, y: (p2.y + mid.y) / 2 };
      ctx.beginPath();
      ctx.moveTo(h1.x, h1.y);
      ctx.lineTo(h1.x + dx, h1.y + dy);
      ctx.moveTo(h2.x, h2.y);
      ctx.lineTo(h2.x + dx, h2.y + dy);
      ctx.stroke();
      ctx.restore();

      if (showHandles) pts.forEach((pt) => drawAnchorHandle(ctx, pt.x, pt.y, strokeColor));
    } else if (
      (d.kind === 'gann-box' || d.kind === 'gann-square' || d.kind === 'gann-square-fixed') &&
      pts.length >= 2
    ) {
      const x0 = Math.min(pts[0].x, pts[1].x);
      const y0 = Math.min(pts[0].y, pts[1].y);
      const bw = Math.abs(pts[1].x - pts[0].x);
      const bh = Math.abs(pts[1].y - pts[0].y);
      const ratios = [0, 0.25, 0.382, 0.5, 0.618, 0.75, 1];

      ctx.fillStyle = fillStyle;
      ctx.fillRect(x0, y0, bw, bh);
      ctx.strokeRect(x0, y0, bw, bh);

      ctx.save();
      ctx.lineWidth = 0.9;
      ctx.strokeStyle = hexToRgba(strokeColor, 0.65);
      ctx.font = `10px ${TV_FONT}`;
      ctx.fillStyle = '#cbd5e1';
      ratios.forEach((r) => {
        const rx = x0 + bw * r;
        const ry = y0 + bh * r;
        ctx.beginPath();
        ctx.moveTo(rx, y0);
        ctx.lineTo(rx, y0 + bh);
        ctx.moveTo(x0, ry);
        ctx.lineTo(x0 + bw, ry);
        ctx.stroke();
        if (r > 0 && r < 1) ctx.fillText(String(r), x0 + 3, ry - 2);
      });

      if (d.kind === 'gann-square') {
        ctx.beginPath();
        ctx.moveTo(x0, y0 + bh);
        ctx.lineTo(x0 + bw, y0);
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0 + bw, y0 + bh);
        ctx.stroke();

        ctx.beginPath();
        ctx.rect(x0, y0, bw, bh);
        ctx.clip();
        [0.382, 0.618, 1].forEach((ar) => {
          ctx.beginPath();
          ctx.arc(x0, y0 + bh, Math.hypot(bw, bh) * ar * 0.72, -Math.PI / 2, 0);
          ctx.stroke();
        });
      }
      ctx.restore();

      if (showHandles) {
        drawAnchorHandle(ctx, pts[0].x, pts[0].y, strokeColor);
        drawAnchorHandle(ctx, pts[1].x, pts[1].y, strokeColor);
      }
    } else if (d.kind === 'gann-fan' && pts.length >= 2) {
      const dx = pts[1].x - pts[0].x || 40;
      const dy = pts[1].y - pts[0].y || -40;
      const fans: { mult: number; label: string; color: string }[] = [
        { mult: 0.125, label: '8/1', color: '#38bdf8' },
        { mult: 0.25, label: '4/1', color: '#60a5fa' },
        { mult: 0.333, label: '3/1', color: '#a855f7' },
        { mult: 0.5, label: '2/1', color: '#089981' },
        { mult: 1, label: '1/1', color: '#f59e0b' },
        { mult: 2, label: '1/2', color: '#089981' },
        { mult: 3, label: '1/3', color: '#a855f7' },
        { mult: 4, label: '1/4', color: '#60a5fa' },
        { mult: 8, label: '1/8', color: '#38bdf8' },
      ];
      ctx.save();
      ctx.font = `600 10.5px ${TV_FONT}`;
      fans.forEach((f) => {
        const target = { x: pts[0].x + dx, y: pts[0].y + dy * f.mult };
        const [, far] = extendLinePoints(pts[0], target, false, 1800);
        ctx.strokeStyle = f.color;
        ctx.lineWidth = f.mult === 1 ? 1.8 : 1.1;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        ctx.lineTo(far.x, far.y);
        ctx.stroke();
        const lx = pts[0].x + dx * 1.35;
        const ly = pts[0].y + dy * f.mult * 1.35;
        if (lx > 4 && lx < plotW - 26 && ly > 12 && ly < plotH - 8) {
          ctx.fillStyle = f.color;
          ctx.fillText(f.label, lx, ly - 3);
        }
      });
      ctx.restore();
      if (showHandles) {
        drawAnchorHandle(ctx, pts[0].x, pts[0].y, strokeColor);
        drawAnchorHandle(ctx, pts[1].x, pts[1].y, strokeColor);
      }
    } else if (
      (d.kind === 'fib-fan' || d.kind === 'fib-wedge' || d.kind === 'pitchfan') &&
      pts.length >= 2
    ) {
      const p0 = pts[0];
      const p1 = pts[1];
      const ratios = [0.236, 0.382, 0.5, 0.618, 0.786, 1];
      ctx.save();
      ctx.font = `600 10.5px ${TV_FONT}`;
      ratios.forEach((r, idx) => {
        const col = TV_FIB_LEVELS[idx + 1]?.color ?? strokeColor;
        if (d.kind === 'fib-wedge') {
          const rad = Math.hypot(p1.x - p0.x, p1.y - p0.y) * r;
          const a0 = Math.atan2(p1.y - p0.y, p1.x - p0.x);
          const p2 = pts[2] ?? { x: p1.x, y: p1.y + 60 };
          const a1 = Math.atan2(p2.y - p0.y, p2.x - p0.x);
          ctx.strokeStyle = col;
          ctx.beginPath();
          ctx.arc(p0.x, p0.y, Math.max(4, rad), Math.min(a0, a1), Math.max(a0, a1));
          ctx.stroke();
        } else {
          const target = { x: p1.x, y: p0.y + (p1.y - p0.y) * r };
          const [, far] = extendLinePoints(p0, target, false, 1800);
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(far.x, far.y);
          ctx.stroke();
          ctx.fillStyle = col;
          ctx.fillText(String(r), target.x + 6, target.y - 3);
        }
      });
      ctx.restore();
      if (showHandles) pts.forEach((pt) => drawAnchorHandle(ctx, pt.x, pt.y, strokeColor));
    } else if (
      (d.kind === 'fib-circles' || d.kind === 'fib-arcs' || d.kind === 'fib-spiral') &&
      pts.length >= 2
    ) {
      const p0 = pts[0];
      const p1 = pts[1];
      const baseR = Math.max(8, Math.hypot(p1.x - p0.x, p1.y - p0.y));
      ctx.save();
      if (d.kind === 'fib-spiral') {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        const startA = Math.atan2(p1.y - p0.y, p1.x - p0.x);
        for (let step = 0; step <= 130; step++) {
          const theta = (step / 20) * Math.PI;
          const r = Math.max(3, baseR * 0.12 * Math.pow(1.618, theta / (Math.PI / 2)));
          if (r > 2400) break;
          const x = p0.x + r * Math.cos(startA + theta);
          const y = p0.y + r * Math.sin(startA + theta);
          if (step === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else {
        const ratios = [0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618];
        ctx.font = `10px ${TV_FONT}`;
        ratios.forEach((r, idx) => {
          const col = TV_FIB_LEVELS[idx + 1]?.color ?? strokeColor;
          const rad = baseR * r;
          ctx.strokeStyle = col;
          ctx.fillStyle = hexToRgba(col, 0.04);
          ctx.beginPath();
          if (d.kind === 'fib-arcs') {
            ctx.arc(p0.x, p0.y, rad, 0, Math.PI, p1.y < p0.y);
          } else {
            ctx.arc(p0.x, p0.y, rad, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.stroke();
          ctx.fillStyle = col;
          ctx.fillText(String(r), p0.x + rad + 3, p0.y);
        });
      }
      ctx.restore();
      if (showHandles) {
        drawAnchorHandle(ctx, p0.x, p0.y, strokeColor);
        drawAnchorHandle(ctx, p1.x, p1.y, strokeColor);
      }
    } else if (d.kind === 'fib-time-ext' && pts.length >= 2) {
      const p0 = pts[0];
      const p1 = pts[1];
      const p2 = pts[2] ?? p1;
      const baseDx = Math.max(8, Math.abs(p1.x - p0.x));
      const ratios = [0, 0.382, 0.618, 1, 1.382, 1.618, 2, 2.618];
      ctx.save();
      ctx.font = `600 10.5px ${TV_FONT}`;
      ratios.forEach((r, i) => {
        const x = p2.x + baseDx * r;
        if (x < -10 || x > plotW + 10) return;
        const col = TV_FIB_LEVELS[i % TV_FIB_LEVELS.length]?.color ?? strokeColor;
        ctx.strokeStyle = col;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, plotH);
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.fillText(String(r), x + 3, plotH - 10);
      });
      ctx.restore();
      if (showHandles) pts.forEach((pt) => drawAnchorHandle(ctx, pt.x, pt.y, strokeColor));
    }

    /* --- 3. HARMONIC, CHART & ELLIOTT PATTERNS --- */
    else if (
      (d.kind === 'xabcd-pattern' ||
        d.kind === 'cypher-pattern' ||
        d.kind === 'abcd-pattern' ||
        d.kind === 'triangle-pattern' ||
        d.kind === 'three-drives' ||
        d.kind === 'head-and-shoulders' ||
        d.kind === 'elliott-impulse' ||
        d.kind === 'elliott-triangle' ||
        d.kind === 'elliott-correction' ||
        d.kind === 'elliott-double-combo' ||
        d.kind === 'elliott-triple-combo') &&
      pts.length >= 2
    ) {
      // Wing fills
      if (
        (d.kind === 'xabcd-pattern' || d.kind === 'cypher-pattern') &&
        pts.length >= 3
      ) {
        ctx.fillStyle = hexToRgba(strokeColor, 0.16);
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        ctx.lineTo(pts[1].x, pts[1].y);
        ctx.lineTo(pts[2].x, pts[2].y);
        ctx.closePath();
        ctx.fill();
        if (pts.length >= 5) {
          ctx.fillStyle = 'rgba(8, 153, 129, 0.17)';
          ctx.beginPath();
          ctx.moveTo(pts[2].x, pts[2].y);
          ctx.lineTo(pts[3].x, pts[3].y);
          ctx.lineTo(pts[4].x, pts[4].y);
          ctx.closePath();
          ctx.fill();
        }
      }

      if (d.kind === 'head-and-shoulders' && pts.length >= 5) {
        const neck1 = pts[2];
        const neck2 = pts[4];
        const [nStart, nEnd] = extendLinePoints(neck1, neck2, true, 500);
        const neckYAt = (x: number) =>
          Math.abs(neck2.x - neck1.x) > 1
            ? neck1.y + ((x - neck1.x) / (neck2.x - neck1.x)) * (neck2.y - neck1.y)
            : neck1.y;

        // Shade Left Shoulder, Head, and Right Shoulder
        const wings: [number, number, number][] = [[0, 1, 2], [2, 3, 4]];
        if (pts.length >= 7) wings.push([4, 5, 6]);
        ctx.fillStyle = hexToRgba(strokeColor, 0.16);
        wings.forEach(([i0, i1, i2]) => {
          ctx.beginPath();
          ctx.moveTo(pts[i0].x, neckYAt(pts[i0].x));
          ctx.lineTo(pts[i1].x, pts[i1].y);
          ctx.lineTo(pts[i2].x, neckYAt(pts[i2].x));
          ctx.closePath();
          ctx.fill();
        });

        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(nStart.x, nStart.y);
        ctx.lineTo(nEnd.x, nEnd.y);
        ctx.stroke();
        ctx.restore();
      }

      if ((d.kind === 'triangle-pattern' || d.kind === 'elliott-triangle') && pts.length >= 4) {
        const i0 = d.kind === 'elliott-triangle' ? 1 : 0;
        if (pts.length >= i0 + 4) {
          const [, upEnd] = extendLinePoints(pts[i0], pts[i0 + 2], false, 220);
          const [, dnEnd] = extendLinePoints(pts[i0 + 1], pts[i0 + 3], false, 220);
          ctx.fillStyle = hexToRgba(strokeColor, 0.11);
          ctx.beginPath();
          ctx.moveTo(pts[i0].x, pts[i0].y);
          ctx.lineTo(pts[i0 + 2].x, pts[i0 + 2].y);
          ctx.lineTo(pts[i0 + 3].x, pts[i0 + 3].y);
          ctx.lineTo(pts[i0 + 1].x, pts[i0 + 1].y);
          ctx.closePath();
          ctx.fill();
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(pts[i0].x, pts[i0].y);
          ctx.lineTo(upEnd.x, upEnd.y);
          ctx.moveTo(pts[i0 + 1].x, pts[i0 + 1].y);
          ctx.lineTo(dnEnd.x, dnEnd.y);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Main pattern polyline
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();

      // Harmonic dashed ratio connectors (AB/XA, BC/AB, CD/BC)
      if (
        (d.kind === 'xabcd-pattern' || d.kind === 'cypher-pattern' || d.kind === 'abcd-pattern') &&
        pts.length >= 3
      ) {
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#94a3b8';
        ctx.font = `600 10.5px ${TV_FONT}`;
        for (let i = 0; i + 2 < pts.length; i++) {
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[i + 2].x, pts[i + 2].y);
          ctx.stroke();
          const leg1 = Math.abs(d.points[i + 1].price - d.points[i].price);
          const leg2 = Math.abs(d.points[i + 2].price - d.points[i + 1].price);
          if (leg1 > 1e-8) {
            const ratio = (leg2 / leg1).toFixed(3);
            const mx = (pts[i].x + pts[i + 2].x) / 2;
            const my = (pts[i].y + pts[i + 2].y) / 2;
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(mx - 16, my - 8, 34, 15);
            ctx.fillStyle = '#e2e8f0';
            ctx.fillText(ratio, mx - 13, my + 3);
          }
        }
        ctx.restore();
      }

      const labelsMap: Record<string, string[]> = {
        'xabcd-pattern': ['X', 'A', 'B', 'C', 'D'],
        'cypher-pattern': ['X', 'A', 'B', 'C', 'D'],
        'abcd-pattern': ['A', 'B', 'C', 'D'],
        'triangle-pattern': ['A', 'B', 'C', 'D'],
        'three-drives': ['0', '1', 'A', '2', 'B', '3', 'C'],
        'head-and-shoulders': ['', 'LS', '', 'Head', '', 'RS', ''],
        'elliott-impulse': ['(0)', '(1)', '(2)', '(3)', '(4)', '(5)'],
        'elliott-triangle': ['(0)', '(A)', '(B)', '(C)', '(D)', '(E)'],
        'elliott-correction': ['(0)', '(A)', '(B)', '(C)'],
        'elliott-double-combo': ['(0)', '(W)', '(X)', '(Y)'],
        'elliott-triple-combo': ['(0)', '(W)', '(X)', '(Y)', '(X)', '(Z)'],
      };
      const labels = labelsMap[d.kind] ?? [];
      ctx.save();
      ctx.setLineDash([]);
      ctx.font = `600 11.5px ${TV_FONT}`;
      pts.forEach((pt, idx) => {
        if (showHandles) drawAnchorHandle(ctx, pt.x, pt.y, strokeColor);
        const lbl = labels[idx];
        if (lbl) {
          const above = idx === 0 ? true : pt.y <= pts[idx - 1].y;
          ctx.fillStyle = '#f8fafc';
          ctx.fillText(lbl, pt.x - 6, above ? pt.y - 9 : pt.y + 16);
        }
      });
      ctx.restore();
    } else if (
      (d.kind === 'cyclic-lines' || d.kind === 'time-cycles' || d.kind === 'sine-line') &&
      pts.length >= 2
    ) {
      const periodPx = Math.max(18, Math.abs(pts[1].x - pts[0].x));
      ctx.save();
      if (d.kind === 'cyclic-lines') {
        for (let x = pts[0].x % periodPx; x <= plotW; x += periodPx) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, plotH);
          ctx.stroke();
        }
      } else if (d.kind === 'time-cycles') {
        const baseY = pts[0].y;
        const r = periodPx / 2;
        ctx.fillStyle = hexToRgba(strokeColor, 0.08);
        for (let x = pts[0].x - periodPx * 4; x <= plotW + periodPx; x += periodPx) {
          ctx.beginPath();
          ctx.arc(x + r, baseY, r, Math.PI, 0, false);
          ctx.fill();
          ctx.stroke();
        }
      } else {
        const amp = Math.max(12, Math.abs(pts[1].y - pts[0].y));
        const midY = (pts[0].y + pts[1].y) / 2;
        ctx.beginPath();
        for (let x = 0; x <= plotW; x += 3) {
          const phase = ((x - pts[0].x) / periodPx) * Math.PI * 2;
          const y = midY - Math.sin(phase) * (amp / 2);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
      if (showHandles) {
        drawAnchorHandle(ctx, pts[0].x, pts[0].y, strokeColor);
        drawAnchorHandle(ctx, pts[1].x, pts[1].y, strokeColor);
      }
    }

    /* --- 3B. VOLUME-BASED TOOLS: FRVP, ANCHORED VP & ANCHORED VWAP --- */
    else if ((d.kind === 'frvp' || d.kind === 'anchored-vp') && pts.length >= 1) {
      const startTime = d.points[0].time;
      const endTime =
        d.kind === 'frvp' && d.points[1]
          ? d.points[1].time
          : (bars[bars.length - 1]?.time ?? startTime);
      const vp = computeVolumeProfileBuckets(bars, startTime, endTime, 24);
      const xLeft =
        d.kind === 'frvp' && pts[1] ? Math.min(pts[0].x, pts[1].x) : pts[0].x;
      const xRight =
        d.kind === 'frvp' && pts[1]
          ? Math.max(pts[0].x, pts[1].x, xLeft + 80)
          : Math.max(xLeft + 110, plotW - 12);
      const maxBarW = Math.max(48, Math.min(240, (xRight - xLeft) * 0.68));

      if (vp) {
        ctx.save();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(41, 98, 255, 0.05)';
        const yTop = priceToY(vp.buckets[vp.buckets.length - 1].highPrice) ?? 20;
        const yBot = priceToY(vp.buckets[0].lowPrice) ?? plotH - 20;
        ctx.fillRect(xLeft, Math.min(yTop, yBot), xRight - xLeft, Math.abs(yBot - yTop));

        for (const bk of vp.buckets) {
          const yHi = priceToY(bk.highPrice);
          const yLo = priceToY(bk.lowPrice);
          if (yHi === null || yLo === null) continue;
          const top = Math.min(yHi, yLo);
          const rowH = Math.max(1.5, Math.abs(yLo - yHi) - 1);
          const totalW = (bk.totalVol / vp.maxBucketVol) * maxBarW;
          const upW = bk.totalVol > 0 ? (bk.upVol / bk.totalVol) * totalW : 0;
          const dnW = Math.max(0, totalW - upW);

          ctx.fillStyle = bk.inValueArea
            ? 'rgba(41, 98, 255, 0.68)'
            : 'rgba(100, 116, 139, 0.34)';
          ctx.fillRect(xLeft, top, upW, rowH);

          ctx.fillStyle = bk.inValueArea
            ? 'rgba(245, 158, 11, 0.68)'
            : 'rgba(148, 163, 184, 0.26)';
          ctx.fillRect(xLeft + upW, top, dnW, rowH);
        }

        const yPoc = priceToY(vp.pocPrice);
        if (yPoc !== null) {
          ctx.strokeStyle = '#f23645';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(xLeft, yPoc);
          ctx.lineTo(xRight, yPoc);
          ctx.stroke();
          ctx.font = `600 10.5px ${TV_FONT}`;
          ctx.fillStyle = '#f23645';
          ctx.fillText(`POC ${formatPriceFn(vp.pocPrice, decimals)}`, xRight - 88, yPoc - 4);
        }

        const yVah = priceToY(vp.vahPrice);
        const yVal = priceToY(vp.valPrice);
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1;
        if (yVah !== null) {
          ctx.beginPath();
          ctx.moveTo(xLeft, yVah);
          ctx.lineTo(xRight, yVah);
          ctx.stroke();
        }
        if (yVal !== null) {
          ctx.beginPath();
          ctx.moveTo(xLeft, yVal);
          ctx.lineTo(xRight, yVal);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (showHandles) pts.forEach((pt) => drawAnchorHandle(ctx, pt.x, pt.y, strokeColor));
    } else if (d.kind === 'anchored-vwap' && pts.length >= 1) {
      const anchorT = d.points[0].time;
      const sub = bars.filter((b) => b.time >= anchorT);
      if (sub.length >= 1) {
        let cumPV = 0;
        let cumP2V = 0;
        let cumV = 0;
        const vwPts: ScreenPoint[] = [];
        const upPts: ScreenPoint[] = [];
        const dnPts: ScreenPoint[] = [];
        sub.forEach((b, i) => {
          const tp = (b.high + b.low + b.close) / 3;
          const v =
            typeof b.volume === 'number' && b.volume > 0
              ? b.volume
              : Math.max(100, Math.abs(b.high - b.low) * 10000 + 250 + i * 5);
          cumPV += tp * v;
          cumP2V += tp * tp * v;
          cumV += v;
          const vw = cumPV / Math.max(1, cumV);
          const sd = Math.sqrt(Math.max(0, cumP2V / Math.max(1, cumV) - vw * vw));
          const xy = toXY({ time: b.time, price: vw });
          const xyU = toXY({ time: b.time, price: vw + sd });
          const xyD = toXY({ time: b.time, price: vw - sd });
          if (xy) vwPts.push(xy);
          if (xyU) upPts.push(xyU);
          if (xyD) dnPts.push(xyD);
        });
        if (vwPts.length >= 2) {
          ctx.save();
          if (upPts.length === dnPts.length && upPts.length >= 2) {
            ctx.fillStyle = hexToRgba(strokeColor, 0.11);
            ctx.beginPath();
            ctx.moveTo(upPts[0].x, upPts[0].y);
            for (let i = 1; i < upPts.length; i++) ctx.lineTo(upPts[i].x, upPts[i].y);
            for (let i = dnPts.length - 1; i >= 0; i--) ctx.lineTo(dnPts[i].x, dnPts[i].y);
            ctx.closePath();
            ctx.fill();
          }
          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.moveTo(vwPts[0].x, vwPts[0].y);
          for (let i = 1; i < vwPts.length; i++) ctx.lineTo(vwPts[i].x, vwPts[i].y);
          ctx.stroke();
          ctx.restore();
        }
      }
      if (showHandles) drawAnchorHandle(ctx, pts[0].x, pts[0].y, strokeColor);
    }

    /* --- 4. FORECASTING & MEASUREMENT TOOLS --- */
    else if ((d.kind === 'long-position' || d.kind === 'short-position') && pts.length >= 1) {
      const isLong = d.kind === 'long-position';
      const entryPt = pts[0];
      const tpPt = pts[1] ?? { x: entryPt.x + 132, y: isLong ? entryPt.y - 68 : entryPt.y + 68 };
      const slPt = pts[2] ?? { x: tpPt.x, y: isLong ? entryPt.y + 34 : entryPt.y - 34 };

      const x0 = Math.min(entryPt.x, tpPt.x);
      const x1 = Math.max(entryPt.x + 48, tpPt.x);
      const wBox = x1 - x0;
      const entryY = entryPt.y;
      const tpY = tpPt.y;
      const slY = slPt.y;

      // Profit zone
      ctx.fillStyle = 'rgba(8, 153, 129, 0.24)';
      ctx.fillRect(x0, Math.min(entryY, tpY), wBox, Math.abs(entryY - tpY));
      // Stop Loss zone
      ctx.fillStyle = 'rgba(242, 54, 69, 0.24)';
      ctx.fillRect(x0, Math.min(entryY, slY), wBox, Math.abs(entryY - slY));

      ctx.save();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#089981';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x0, tpY);
      ctx.lineTo(x1, tpY);
      ctx.stroke();

      ctx.strokeStyle = '#f23645';
      ctx.beginPath();
      ctx.moveTo(x0, slY);
      ctx.lineTo(x1, slY);
      ctx.stroke();

      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x0, entryY);
      ctx.lineTo(x1, entryY);
      ctx.stroke();

      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.beginPath();
      ctx.moveTo(x0, entryY);
      ctx.lineTo(x1, tpY);
      ctx.stroke();

      const entryPrice = d.points[0].price;
      const tpPrice = d.points[1]?.price ?? entryPrice * (isLong ? 1.006 : 0.994);
      const slPrice = d.points[2]?.price ?? entryPrice * (isLong ? 0.997 : 1.003);
      const reward = Math.abs(tpPrice - entryPrice);
      const risk = Math.max(1e-8, Math.abs(entryPrice - slPrice));
      const rr = reward / risk;
      const tpPct = (reward / Math.max(entryPrice, 1e-6)) * 100;
      const slPct = (risk / Math.max(entryPrice, 1e-6)) * 100;

      ctx.setLineDash([]);
      ctx.font = `600 11px ${TV_FONT}`;
      const midText = `${isLong ? 'Long' : 'Short'} · R/R: ${rr.toFixed(2)}`;
      const mTw = ctx.measureText(midText).width + 14;
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x0 + 6, entryY - 10, mTw, 20, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(midText, x0 + 13, entryY + 4);

      if (showHandles) {
        const tpLabel = `Target: ${formatPriceFn(reward, decimals)} (${tpPct.toFixed(2)}%)`;
        const slLabel = `Stop: ${formatPriceFn(risk, decimals)} (${slPct.toFixed(2)}%)`;
        const tpW = ctx.measureText(tpLabel).width + 14;
        const slW = ctx.measureText(slLabel).width + 14;

        ctx.fillStyle = '#089981';
        ctx.beginPath();
        ctx.roundRect(x0, (isLong ? tpY - 24 : tpY + 4), tpW, 20, 4);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillText(tpLabel, x0 + 7, (isLong ? tpY - 10 : tpY + 18));

        ctx.fillStyle = '#f23645';
        ctx.beginPath();
        ctx.roundRect(x0, (isLong ? slY + 4 : slY - 24), slW, 20, 4);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillText(slLabel, x0 + 7, (isLong ? slY + 18 : slY - 10));

        // 4 handles: 0=Entry Left, 1=TP edge, 2=SL edge, 3=Right Width
        drawAnchorHandle(ctx, x0, entryY, '#e2e8f0');
        drawAnchorHandle(ctx, (x0 + x1) / 2, tpY, '#089981');
        drawAnchorHandle(ctx, (x0 + x1) / 2, slY, '#f23645');
        drawAnchorHandle(ctx, x1, entryY, '#e2e8f0');
      }
      ctx.restore();
    } else if (d.kind === 'forecast' && pts.length >= 2) {
      const ctrl = { x: (pts[0].x + pts[1].x) / 2, y: Math.min(pts[0].y, pts[1].y) - 34 };
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.quadraticCurveTo(ctrl.x, ctrl.y, pts[1].x, pts[1].y);
      ctx.stroke();
      drawArrowHead(ctx, ctrl, pts[1], strokeColor);

      ctx.setLineDash([]);
      const pDiff = d.points[1].price - d.points[0].price;
      const pct = (pDiff / Math.max(d.points[0].price, 1e-6)) * 100;
      const tag = `Forecast ${formatPriceFn(d.points[1].price, decimals)} (${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%)`;
      ctx.font = `600 11px ${TV_FONT}`;
      const tw = ctx.measureText(tag).width + 14;
      ctx.fillStyle = strokeColor;
      ctx.beginPath();
      ctx.roundRect(pts[1].x + 8, pts[1].y - 11, tw, 22, 4);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(tag, pts[1].x + 15, pts[1].y + 4);
      ctx.restore();

      if (showHandles) {
        drawAnchorHandle(ctx, pts[0].x, pts[0].y, strokeColor);
        drawAnchorHandle(ctx, pts[1].x, pts[1].y, strokeColor);
      }
    } else if (d.kind === 'bars-pattern' && pts.length >= 2) {
      const clones =
        d.clonedBars && d.clonedBars.length > 0
          ? d.clonedBars
          : extractClonedBars(bars, d.points[0].time, d.points[1].time);
      const targetAnchor = d.points[2] ?? d.points[1];
      if (clones.length > 0) {
        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;
        ctx.save();
        ctx.setLineDash([]);
        clones.forEach((cb) => {
          const cx = timeOffsetToX(targetAnchor.time, cb.barOffset);
          const yo = priceToY(targetAnchor.price + cb.dOpen);
          const yh = priceToY(targetAnchor.price + cb.dHigh);
          const yl = priceToY(targetAnchor.price + cb.dLow);
          const yc = priceToY(targetAnchor.price + cb.dClose);
          if (cx === null || yo === null || yh === null || yl === null || yc === null) return;
          minX = Math.min(minX, cx - 3);
          maxX = Math.max(maxX, cx + 3);
          minY = Math.min(minY, yh, yl);
          maxY = Math.max(maxY, yh, yl);

          ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx, yh);
          ctx.lineTo(cx, yl);
          ctx.stroke();

          const top = Math.min(yo, yc);
          const bh = Math.max(1.5, Math.abs(yc - yo));
          ctx.fillStyle = cb.dClose >= cb.dOpen ? 'rgba(56, 189, 248, 0.65)' : 'rgba(41, 98, 255, 0.65)';
          ctx.fillRect(cx - 2.2, top, 4.4, bh);
        });
        if (Number.isFinite(minX)) {
          ctx.fillStyle = 'rgba(41, 98, 255, 0.09)';
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
          ctx.setLineDash([4, 4]);
          ctx.fillRect(minX - 4, minY - 6, maxX - minX + 8, maxY - minY + 12);
          ctx.strokeRect(minX - 4, minY - 6, maxX - minX + 8, maxY - minY + 12);
        }
        ctx.restore();
      }
      if (showHandles) pts.forEach((pt) => drawAnchorHandle(ctx, pt.x, pt.y, strokeColor));
    } else if (d.kind === 'ghost-feed' && pts.length >= 2) {
      const steps = 12;
      ctx.save();
      ctx.setLineDash([]);
      let prevPrice = d.points[0].price;
      const totalDp = d.points[1].price - d.points[0].price;
      const amp = Math.max(Math.abs(totalDp) * 0.16, Math.abs(prevPrice) * 0.0012);
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const wave = Math.sin(i * 1.45) * amp;
        const closeP = d.points[0].price + totalDp * t + (i === steps ? 0 : wave);
        const highP = Math.max(prevPrice, closeP) + amp * 0.45;
        const lowP = Math.min(prevPrice, closeP) - amp * 0.45;
        const cx = pts[0].x + (pts[1].x - pts[0].x) * t;
        const yo = priceToY(prevPrice);
        const yc = priceToY(closeP);
        const yh = priceToY(highP);
        const yl = priceToY(lowP);
        if (yo !== null && yc !== null && yh !== null && yl !== null) {
          const bull = closeP >= prevPrice;
          const col = bull ? 'rgba(8, 153, 129, 0.55)' : 'rgba(242, 54, 69, 0.55)';
          ctx.strokeStyle = col;
          ctx.beginPath();
          ctx.moveTo(cx, yh);
          ctx.lineTo(cx, yl);
          ctx.stroke();
          ctx.fillStyle = col;
          ctx.fillRect(cx - 3, Math.min(yo, yc), 6, Math.max(2, Math.abs(yc - yo)));
        }
        prevPrice = closeP;
      }
      ctx.restore();
      if (showHandles) {
        drawAnchorHandle(ctx, pts[0].x, pts[0].y, strokeColor);
        drawAnchorHandle(ctx, pts[1].x, pts[1].y, strokeColor);
      }
    } else if (d.kind === 'projection' && pts.length >= 2) {
      const p0 = pts[0];
      const p1 = pts[1];
      const p2 = pts[2] ?? { x: p1.x, y: p1.y + 56 };
      const r1 = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      const r2 = Math.hypot(p2.x - p0.x, p2.y - p0.y);
      const a1 = Math.atan2(p1.y - p0.y, p1.x - p0.x);
      const a2 = Math.atan2(p2.y - p0.y, p2.x - p0.x);
      ctx.fillStyle = fillStyle;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.arc(p0.x, p0.y, Math.max(r1, r2), Math.min(a1, a2), Math.max(a1, a2));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (showHandles) pts.forEach((pt) => drawAnchorHandle(ctx, pt.x, pt.y, strokeColor));
    } else if (
      (d.kind === 'measure' ||
        d.kind === 'price-range' ||
        d.kind === 'date-range' ||
        d.kind === 'date-price-range') &&
      pts.length >= 2
    ) {
      const x0 = Math.min(pts[0].x, pts[1].x);
      const y0 = Math.min(pts[0].y, pts[1].y);
      const bw = Math.max(2, Math.abs(pts[1].x - pts[0].x));
      const bh = Math.max(2, Math.abs(pts[1].y - pts[0].y));
      const pDiff = d.points[1].price - d.points[0].price;
      const pct = (pDiff / Math.max(Math.abs(d.points[0].price), 1e-6)) * 100;
      const dtSec = Math.abs(d.points[1].time - d.points[0].time);
      const barCnt = Math.round(dtSec / Math.max(1, stepSec));
      const isUp = pDiff >= 0;
      const boxCol =
        d.kind === 'measure' ? (isUp ? '#2962ff' : '#f23645') : strokeColor;

      ctx.save();
      ctx.setLineDash([]);
      ctx.fillStyle = hexToRgba(boxCol, 0.20);
      ctx.strokeStyle = boxCol;
      ctx.lineWidth = 1.25;
      ctx.fillRect(x0, y0, bw, bh);
      ctx.strokeRect(x0, y0, bw, bh);

      // Internal directional arrows
      const midX = x0 + bw / 2;
      const midY = y0 + bh / 2;
      if (d.kind !== 'date-range' && bh > 16) {
        ctx.beginPath();
        ctx.moveTo(midX, pts[0].y);
        ctx.lineTo(midX, pts[1].y);
        ctx.stroke();
        drawArrowHead(ctx, { x: midX, y: pts[0].y }, { x: midX, y: pts[1].y }, boxCol, 7);
      }
      if (d.kind !== 'price-range' && bw > 16) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, midY);
        ctx.lineTo(pts[1].x, midY);
        ctx.stroke();
        drawArrowHead(ctx, { x: pts[0].x, y: midY }, { x: pts[1].x, y: midY }, boxCol, 7);
      }

      const line1 = `${pDiff >= 0 ? '+' : ''}${formatPriceFn(pDiff, decimals)} (${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%)`;
      const line2 = `${barCnt} bars, ${formatSpanDuration(dtSec)}`;
      const lines =
        d.kind === 'price-range'
          ? [line1]
          : d.kind === 'date-range'
            ? [line2]
            : [line1, line2];

      ctx.font = `600 11.5px ${TV_FONT}`;
      const pillW = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 18;
      const pillH = lines.length === 2 ? 38 : 23;
      const bx = Math.max(6, Math.min(plotW - pillW - 6, midX - pillW / 2));
      const by = y0 - pillH - 7 < 6 ? Math.min(plotH - pillH - 6, y0 + bh + 7) : y0 - pillH - 7;

      ctx.fillStyle = boxCol;
      ctx.beginPath();
      ctx.roundRect(bx, by, pillW, pillH, 5);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(lines[0], bx + 9, by + 15);
      if (lines[1]) {
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.font = `500 11px ${TV_FONT}`;
        ctx.fillText(lines[1], bx + 9, by + 31);
      }
      ctx.restore();

      if (showHandles && d.id !== ephemeralMeasure?.id) {
        drawAnchorHandle(ctx, pts[0].x, pts[0].y, boxCol);
        drawAnchorHandle(ctx, pts[1].x, pts[1].y, boxCol);
      }
    }

    /* --- 5. GEOMETRIC SHAPES --- */
    else if ((d.kind === 'brush' || d.kind === 'highlighter') && pts.length >= 1) {
      ctx.save();
      ctx.setLineDash([]);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const hlWidths: Record<number, number> = { 1: 16, 2: 20, 3: 26, 4: 32 };
      const strokeW =
        d.kind === 'highlighter'
          ? hlWidths[d.style.lineWidth] ?? 20
          : lw;
      if (d.kind === 'highlighter') {
        ctx.globalAlpha = opacityAlpha * 0.34;
        ctx.strokeStyle = strokeColor;
        ctx.fillStyle = strokeColor;
      } else {
        ctx.fillStyle = strokeColor;
      }
      ctx.lineWidth = strokeW;

      if (
        pts.length === 1 ||
        (pts.length === 2 &&
          Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) < 0.6)
      ) {
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, Math.max(1, strokeW * 0.5), 0, Math.PI * 2);
        ctx.fill();
      } else if (pts.length === 2) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        ctx.lineTo(pts[1].x, pts[1].y);
        ctx.stroke();
      } else {
        // C1-continuous midpoint quadratic Bezier spline smoothing (zero sharp corners, zero overshoot)
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        ctx.lineTo(
          (pts[0].x + pts[1].x) * 0.5,
          (pts[0].y + pts[1].y) * 0.5
        );
        for (let i = 1; i < pts.length - 1; i++) {
          const midX = (pts[i].x + pts[i + 1].x) * 0.5;
          const midY = (pts[i].y + pts[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last.x, last.y);
        ctx.stroke();
      }
      ctx.restore();

      if (showHandles && !isDraft && pts.length >= 1) {
        drawAnchorHandle(ctx, pts[0].x, pts[0].y, strokeColor, 4);
        if (pts.length >= 2) {
          const endPt = pts[pts.length - 1];
          if (Math.hypot(endPt.x - pts[0].x, endPt.y - pts[0].y) > 8) {
            drawAnchorHandle(ctx, endPt.x, endPt.y, strokeColor, 4);
          }
        }
      }
    } else if (d.kind === 'arrow-line' && pts.length >= 2) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.stroke();
      drawArrowHead(ctx, pts[0], pts[1], strokeColor, 11);
      if (showHandles) {
        drawAnchorHandle(ctx, pts[0].x, pts[0].y, strokeColor);
        drawAnchorHandle(ctx, pts[1].x, pts[1].y, strokeColor);
      }
    } else if (d.kind === 'arrow-marker' && pts.length >= 2) {
      const dx = pts[1].x - pts[0].x;
      const dy = pts[1].y - pts[0].y;
      const len = Math.hypot(dx, dy);
      if (len > 2) {
        const ux = dx / len;
        const uy = dy / len;
        const nx = -uy;
        const ny = ux;
        const headL = Math.min(22, len * 0.4);
        const neck = { x: pts[1].x - ux * headL, y: pts[1].y - uy * headL };
        ctx.fillStyle = hexToRgba(strokeColor, 0.75);
        ctx.beginPath();
        ctx.moveTo(pts[0].x + nx * 1.5, pts[0].y + ny * 1.5);
        ctx.lineTo(neck.x + nx * 5, neck.y + ny * 5);
        ctx.lineTo(neck.x + nx * 11, neck.y + ny * 11);
        ctx.lineTo(pts[1].x, pts[1].y);
        ctx.lineTo(neck.x - nx * 11, neck.y - ny * 11);
        ctx.lineTo(neck.x - nx * 5, neck.y - ny * 5);
        ctx.lineTo(pts[0].x - nx * 1.5, pts[0].y - ny * 1.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      if (showHandles) {
        drawAnchorHandle(ctx, pts[0].x, pts[0].y, strokeColor);
        drawAnchorHandle(ctx, pts[1].x, pts[1].y, strokeColor);
      }
    } else if (d.kind === 'arrow-up' || d.kind === 'arrow-down') {
      const x = pts[0].x;
      const y = pts[0].y;
      const up = d.kind === 'arrow-up';
      const col = eraseHighlight ? '#f23645' : d.style.color || (up ? '#089981' : '#f23645');
      ctx.save();
      ctx.setLineDash([]);
      ctx.fillStyle = col;
      ctx.beginPath();
      if (up) {
        ctx.moveTo(x, y - 12);
        ctx.lineTo(x + 9, y - 2);
        ctx.lineTo(x + 4, y - 2);
        ctx.lineTo(x + 4, y + 10);
        ctx.lineTo(x - 4, y + 10);
        ctx.lineTo(x - 4, y - 2);
        ctx.lineTo(x - 9, y - 2);
      } else {
        ctx.moveTo(x, y + 12);
        ctx.lineTo(x + 9, y + 2);
        ctx.lineTo(x + 4, y + 2);
        ctx.lineTo(x + 4, y - 10);
        ctx.lineTo(x - 4, y - 10);
        ctx.lineTo(x - 4, y + 2);
        ctx.lineTo(x - 9, y + 2);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      if (showHandles) drawAnchorHandle(ctx, x, y, col);
    } else if (d.kind === 'rectangle' && pts.length >= 2) {
      const x0 = Math.min(pts[0].x, pts[1].x);
      const y0 = Math.min(pts[0].y, pts[1].y);
      const bw = Math.abs(pts[1].x - pts[0].x);
      const bh = Math.abs(pts[1].y - pts[0].y);
      ctx.fillStyle = fillStyle;
      ctx.fillRect(x0, y0, bw, bh);
      ctx.strokeRect(x0, y0, bw, bh);
      if (showHandles) {
        drawAnchorHandle(ctx, pts[0].x, pts[0].y, strokeColor);
        drawAnchorHandle(ctx, pts[1].x, pts[1].y, strokeColor);
      }
    } else if (d.kind === 'rotated-rect' && pts.length >= 2) {
      const p0 = pts[0];
      const p1 = pts[1];
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const hProj = pts[2]
        ? (pts[2].x - p0.x) * nx + (pts[2].y - p0.y) * ny
        : -40;
      const c2 = { x: p1.x + nx * hProj, y: p1.y + ny * hProj };
      const c3 = { x: p0.x + nx * hProj, y: p0.y + ny * hProj };
      ctx.fillStyle = fillStyle;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(c2.x, c2.y);
      ctx.lineTo(c3.x, c3.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (showHandles) pts.forEach((pt) => drawAnchorHandle(ctx, pt.x, pt.y, strokeColor));
    } else if (d.kind === 'circle' && pts.length >= 2) {
      const r = Math.max(3, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      ctx.fillStyle = fillStyle;
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (showHandles) {
        drawAnchorHandle(ctx, pts[0].x, pts[0].y, strokeColor);
        drawAnchorHandle(ctx, pts[1].x, pts[1].y, strokeColor);
      }
    } else if (d.kind === 'ellipse' && pts.length >= 2) {
      const cx = (pts[0].x + pts[1].x) / 2;
      const cy = (pts[0].y + pts[1].y) / 2;
      const rx = Math.max(4, Math.abs(pts[1].x - pts[0].x) / 2);
      const ry = Math.max(4, Math.abs(pts[1].y - pts[0].y) / 2);
      ctx.fillStyle = fillStyle;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (showHandles) {
        drawAnchorHandle(ctx, pts[0].x, pts[0].y, strokeColor);
        drawAnchorHandle(ctx, pts[1].x, pts[1].y, strokeColor);
      }
    } else if (d.kind === 'triangle-shape' && pts.length >= 2) {
      ctx.fillStyle = fillStyle;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      if (pts[2]) {
        ctx.lineTo(pts[2].x, pts[2].y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.stroke();
      if (showHandles) pts.forEach((pt) => drawAnchorHandle(ctx, pt.x, pt.y, strokeColor));
    } else if ((d.kind === 'path' || d.kind === 'polyline') && pts.length >= 2) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
      if (d.kind === 'path') {
        drawArrowHead(ctx, pts[pts.length - 2], pts[pts.length - 1], strokeColor, 10);
      }
      if (showHandles) pts.forEach((pt) => drawAnchorHandle(ctx, pt.x, pt.y, strokeColor));
    } else if ((d.kind === 'arc' || d.kind === 'curve') && pts.length >= 2) {
      const p0 = pts[0];
      const pEnd = pts[pts.length - 1];
      const ctrl =
        pts.length >= 3
          ? {
              x: 2 * pts[1].x - 0.5 * (p0.x + pEnd.x),
              y: 2 * pts[1].y - 0.5 * (p0.y + pEnd.y),
            }
          : { x: (p0.x + pEnd.x) / 2, y: Math.min(p0.y, pEnd.y) - 36 };
      if (d.kind === 'arc') {
        ctx.fillStyle = fillStyle;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.quadraticCurveTo(ctrl.x, ctrl.y, pEnd.x, pEnd.y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.quadraticCurveTo(ctrl.x, ctrl.y, pEnd.x, pEnd.y);
      ctx.stroke();
      if (showHandles) pts.forEach((pt) => drawAnchorHandle(ctx, pt.x, pt.y, strokeColor));
    } else if (d.kind === 'double-curve' && pts.length >= 2) {
      const p0 = pts[0];
      const p1 = pts[1];
      const mx = (p0.x + p1.x) / 2;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.bezierCurveTo(mx, p0.y, mx, p1.y, p1.x, p1.y);
      ctx.stroke();
      if (showHandles) {
        drawAnchorHandle(ctx, p0.x, p0.y, strokeColor);
        drawAnchorHandle(ctx, p1.x, p1.y, strokeColor);
      }
    }

    /* --- 6. ANNOTATIONS & ICON STAMPS --- */
    else if (d.kind === 'text' || d.kind === 'anchored-text') {
      const raw = d.text || (d.kind === 'anchored-text' ? 'Anchored Text' : 'Text');
      const lines = raw.split('\n');
      const fs = d.style.fontSize ?? 13;
      const weight = d.style.bold ? '600' : '400';
      const italic = d.style.italic ? 'italic ' : '';
      ctx.save();
      ctx.setLineDash([]);
      ctx.font = `${italic}${weight} ${fs}px ${TV_FONT}`;
      const lineH = fs + 6;
      const maxW = Math.max(...lines.map((l) => ctx.measureText(l).width), 28);
      const boxW = maxW + 18;
      const boxH = lines.length * lineH + 8;
      const bx = pts[0].x;
      const by = pts[0].y - boxH;

      if (d.style.showBackground !== false) {
        ctx.fillStyle = 'rgba(24, 33, 53, 0.93)';
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(bx, by, boxW, boxH, 6);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = d.style.showBackground !== false ? '#f8fafc' : strokeColor;
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, bx + 9, by + 6 + (idx + 0.8) * lineH);
      });
      ctx.restore();
      if (showHandles) drawAnchorHandle(ctx, pts[0].x, pts[0].y, strokeColor);
    } else if (d.kind === 'note' || d.kind === 'anchored-note' || d.kind === 'comment') {
      const label = d.text || 'Note';
      const lines = label.split('\n');
      const fs = d.style.fontSize ?? 12.5;
      ctx.save();
      ctx.setLineDash([]);
      ctx.font = `500 ${fs}px ${TV_FONT}`;
      const lineH = fs + 5;
      const bw = Math.max(...lines.map((l) => ctx.measureText(l).width), 36) + 20;
      const bh = lines.length * lineH + 10;
      const bx = pts[0].x + 8;
      const by = pts[0].y - bh - 8;

      ctx.fillStyle = 'rgba(24, 33, 53, 0.95)';
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 7);
      ctx.fill();
      ctx.stroke();

      // Pin marker dot at anchor
      ctx.fillStyle = strokeColor;
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, bx + 10, by + 7 + (idx + 0.8) * lineH);
      });
      ctx.restore();
      if (showHandles) drawAnchorHandle(ctx, pts[0].x, pts[0].y, strokeColor);
    } else if (d.kind === 'callout' && pts.length >= 1) {
      const tip = pts[0];
      const boxPt = pts[1] ?? { x: tip.x + 70, y: tip.y - 48 };
      const label = d.text || 'Key Level';
      const lines = label.split('\n');
      const fs = d.style.fontSize ?? 13;
      ctx.save();
      ctx.setLineDash([]);
      ctx.font = `600 ${fs}px ${TV_FONT}`;
      const lineH = fs + 5;
      const bw = Math.max(...lines.map((l) => ctx.measureText(l).width), 44) + 20;
      const bh = lines.length * lineH + 10;
      const bx = boxPt.x - bw / 2;
      const by = boxPt.y - bh / 2;

      // Pointer wedge from bubble center to tip
      ctx.fillStyle = 'rgba(24, 33, 53, 0.95)';
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.lineTo(boxPt.x - 7, boxPt.y);
      ctx.lineTo(boxPt.x + 7, boxPt.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, bx + 10, by + 7 + (idx + 0.8) * lineH);
      });
      ctx.restore();
      if (showHandles) pts.forEach((pt) => drawAnchorHandle(ctx, pt.x, pt.y, strokeColor));
    } else if (d.kind === 'price-label') {
      const txt = formatPriceFn(d.points[0].price, decimals);
      ctx.save();
      ctx.setLineDash([]);
      ctx.font = `600 11.5px ${TV_FONT}`;
      const tw = ctx.measureText(txt).width + 14;
      const x = pts[0].x;
      const y = pts[0].y;
      ctx.fillStyle = strokeColor;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 7, y - 10);
      ctx.lineTo(x + 7 + tw, y - 10);
      ctx.lineTo(x + 7 + tw, y + 10);
      ctx.lineTo(x + 7, y + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(txt, x + 13, y + 4);
      ctx.restore();
      if (showHandles) drawAnchorHandle(ctx, x, y, '#ffffff');
    } else if (d.kind === 'pin') {
      const x = pts[0].x;
      const y = pts[0].y;
      ctx.save();
      ctx.setLineDash([]);
      ctx.fillStyle = strokeColor;
      ctx.beginPath();
      ctx.arc(x, y - 13, 8, Math.PI * 0.8, Math.PI * 0.2, false);
      ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(x, y - 13, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (showHandles) drawAnchorHandle(ctx, x, y, strokeColor);
    } else if (d.kind === 'flag-mark') {
      const x = pts[0].x;
      const y = pts[0].y;
      ctx.save();
      ctx.setLineDash([]);
      ctx.strokeStyle = strokeColor;
      ctx.fillStyle = strokeColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - 22);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y - 22);
      ctx.lineTo(x + 15, y - 17);
      ctx.lineTo(x, y - 11);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      if (showHandles) drawAnchorHandle(ctx, x, y, strokeColor);
    } else if (d.kind === 'price-note' && pts.length >= 1) {
      const tip = pts[0];
      const boxPt = pts[1] ?? { x: tip.x + 84, y: tip.y - 44 };
      const priceTxt = formatPriceFn(d.points[0].price, decimals);
      const noteTxt = d.text ? `${priceTxt} · ${d.text}` : priceTxt;
      ctx.save();
      ctx.setLineDash([]);
      ctx.strokeStyle = strokeColor;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.lineTo(boxPt.x, boxPt.y);
      ctx.stroke();
      ctx.font = `600 11.5px ${TV_FONT}`;
      const tw = ctx.measureText(noteTxt).width + 16;
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(boxPt.x, boxPt.y - 12, tw, 24, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(noteTxt, boxPt.x + 8, boxPt.y + 4);
      ctx.restore();
      if (showHandles) pts.forEach((pt) => drawAnchorHandle(ctx, pt.x, pt.y, strokeColor));
    } else if (d.kind === 'table-box') {
      const rows = (d.text || 'Metric | Value\nBias | Bullish')
        .split('\n')
        .map((r) => r.split('|').map((c) => c.trim()));
      ctx.save();
      ctx.setLineDash([]);
      ctx.font = `500 11.5px ${TV_FONT}`;
      const colW = 86;
      const rowH = 22;
      const cols = Math.max(2, ...rows.map((r) => r.length));
      const tw = cols * colW;
      const th = rows.length * rowH;
      ctx.fillStyle = 'rgba(19, 23, 34, 0.94)';
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.2;
      ctx.fillRect(pts[0].x, pts[0].y, tw, th);
      ctx.strokeRect(pts[0].x, pts[0].y, tw, th);
      rows.forEach((r, ri) => {
        if (ri > 0) {
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y + ri * rowH);
          ctx.lineTo(pts[0].x + tw, pts[0].y + ri * rowH);
          ctx.stroke();
        }
        r.forEach((cell, ci) => {
          ctx.fillStyle = ri === 0 ? '#60a5fa' : '#e2e8f0';
          ctx.fillText(cell, pts[0].x + ci * colW + 7, pts[0].y + ri * rowH + 15);
        });
      });
      ctx.restore();
      if (showHandles) drawAnchorHandle(ctx, pts[0].x, pts[0].y, strokeColor);
    } else if (d.kind === 'signpost') {
      const label = d.text || 'BOS';
      const x = pts[0].x;
      const y = pts[0].y;
      ctx.save();
      ctx.setLineDash([]);
      ctx.font = `700 11px ${TV_FONT}`;
      const tw = Math.max(36, ctx.measureText(label).width + 16);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - 16);
      ctx.stroke();
      ctx.fillStyle = strokeColor;
      ctx.beginPath();
      ctx.roundRect(x - tw / 2, y - 36, tw, 20, 4);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, x - tw / 2 + 8, y - 22);
      ctx.restore();
      if (showHandles) drawAnchorHandle(ctx, x, y, strokeColor);
    } else if (d.kind === 'icon-stamp') {
      const scale = d.iconScale ?? 1;
      const sz = Math.round(24 * scale);
      ctx.save();
      ctx.setLineDash([]);
      ctx.font = `${sz}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(d.text || '🎯', pts[0].x, pts[0].y);
      if (showHandles) {
        const half = sz * 0.62;
        ctx.strokeStyle = '#2962ff';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.strokeRect(pts[0].x - half, pts[0].y - half, half * 2, half * 2);
        // Resize corner handle (handleIndex = 99)
        drawAnchorHandle(ctx, pts[0].x + half, pts[0].y + half, '#38bdf8', 4);
      }
      ctx.restore();
    }

    ctx.restore();
  }

  /* --- Marquee Zoom Selection Box --- */
  if (zoomMarquee) {
    const x0 = Math.min(zoomMarquee.x0, zoomMarquee.x1);
    const y0 = Math.min(zoomMarquee.y0, zoomMarquee.y1);
    const bw = Math.abs(zoomMarquee.x1 - zoomMarquee.x0);
    const bh = Math.abs(zoomMarquee.y1 - zoomMarquee.y0);
    ctx.save();
    ctx.fillStyle = 'rgba(41, 98, 255, 0.16)';
    ctx.strokeStyle = '#2962ff';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 3]);
    ctx.fillRect(x0, y0, bw, bh);
    ctx.strokeRect(x0, y0, bw, bh);
    ctx.restore();
  }

  /* --- Dot / Horizontal / Vertical Cursor Marker --- */
  if (
    dotCursorPos &&
    dotCursorPos.x >= 0 &&
    dotCursorPos.x <= plotW &&
    dotCursorPos.y >= 0 &&
    dotCursorPos.y <= plotH
  ) {
    ctx.save();
    if (cursorGuideMode === 'horz') {
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.78)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, dotCursorPos.y);
      ctx.lineTo(plotW, dotCursorPos.y);
      ctx.stroke();
    } else if (cursorGuideMode === 'vert') {
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.78)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(dotCursorPos.x, 0);
      ctx.lineTo(dotCursorPos.x, plotH);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(dotCursorPos.x, dotCursorPos.y, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();
    }
    ctx.restore();
  }

  /* --- Demonstration Laser Pointer Trail --- */
  if (laserTrail.length >= 2) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < laserTrail.length; i++) {
      const alpha = (i / laserTrail.length) * 0.9;
      ctx.strokeStyle = `rgba(242, 54, 69, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 2.5 + (i / laserTrail.length) * 2.2;
      ctx.beginPath();
      ctx.moveTo(laserTrail[i - 1].x, laserTrail[i - 1].y);
      ctx.lineTo(laserTrail[i].x, laserTrail[i].y);
      ctx.stroke();
    }
    const tip = laserTrail[laserTrail.length - 1];
    ctx.fillStyle = '#f23645';
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* --- Sub-Pixel Active Drawing Tool Crosshair & Magnet Snap Ring --- */
  if (
    activeDrawingCrosshair &&
    activeDrawingCrosshair.x >= 0 &&
    activeDrawingCrosshair.x <= plotW &&
    activeDrawingCrosshair.y >= 0 &&
    activeDrawingCrosshair.y <= plotH
  ) {
    const cx = Math.round(activeDrawingCrosshair.x) + 0.5;
    const cy = Math.round(activeDrawingCrosshair.y) + 0.5;
    ctx.save();
    ctx.strokeStyle = hexToRgba(activeDrawingCrosshair.color, 0.65);
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, plotH);
    ctx.moveTo(0, cy);
    ctx.lineTo(plotW, cy);
    ctx.stroke();

    if (
      typeof activeDrawingCrosshair.snapX === 'number' &&
      typeof activeDrawingCrosshair.snapY === 'number'
    ) {
      ctx.setLineDash([]);
      ctx.strokeStyle = '#2962ff';
      ctx.fillStyle = 'rgba(41, 98, 255, 0.18)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(
        activeDrawingCrosshair.snapX,
        activeDrawingCrosshair.snapY,
        4.5,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();

  if (
    activeDrawingCrosshair &&
    activeDrawingCrosshair.x >= 0 &&
    activeDrawingCrosshair.x <= plotW &&
    activeDrawingCrosshair.y >= 8 &&
    activeDrawingCrosshair.y <= plotH - 8
  ) {
    ctx.save();
    const scaleW = Math.max(48, fullW - plotW - 10);
    const px =
      activeDrawingCrosshair.scalePlacement === 'right' ? plotW + 1 : 2;
    ctx.fillStyle = '#3c3c3c';
    ctx.beginPath();
    ctx.roundRect(px, Math.round(activeDrawingCrosshair.y) - 10, scaleW, 20, 3);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `500 11.5px ${TV_FONT}`;
    ctx.fillText(
      activeDrawingCrosshair.priceText,
      px + 6,
      Math.round(activeDrawingCrosshair.y) + 4
    );

    if (activeDrawingCrosshair.timeText) {
      ctx.font = `500 11px ${TV_FONT}`;
      const tw = ctx.measureText(activeDrawingCrosshair.timeText).width + 14;
      const tx = Math.max(
        2,
        Math.min(plotW - tw - 2, Math.round(activeDrawingCrosshair.x) - tw / 2)
      );
      const ty = plotH + 3;
      if (ty + 20 <= fullH) {
        ctx.fillStyle = '#3c3c3c';
        ctx.beginPath();
        ctx.roundRect(tx, ty, tw, 20, 3);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillText(activeDrawingCrosshair.timeText, tx + 7, ty + 14);
      }
    }
    ctx.restore();
  }

  for (const b of axisBadges) {
    if (b.type === 'price' && b.coord >= 8 && b.coord <= plotH - 8) {
      ctx.save();
      const bx = plotW + 1;
      const bw = Math.max(48, fullW - plotW - 10);
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.roundRect(bx, Math.round(b.coord) - 10, bw, 20, 3);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `600 11.5px ${TV_FONT}`;
      ctx.fillText(b.text, bx + 6, Math.round(b.coord) + 4);
      ctx.restore();
    } else if (b.type === 'time' && b.coord >= 20 && b.coord <= plotW - 20) {
      ctx.save();
      ctx.font = `600 11px ${TV_FONT}`;
      const tw = ctx.measureText(b.text).width + 14;
      const bx = Math.max(2, Math.min(plotW - tw - 2, Math.round(b.coord) - tw / 2));
      const by = plotH + 3;
      if (by + 20 <= fullH) {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.roundRect(bx, by, tw, 20, 3);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillText(b.text, bx + 7, by + 14);
      }
      ctx.restore();
    }
  }
}

/* ==========================================================================
   Geometric Hit-Testing (Handles + Body Segments/Polygons)
   ========================================================================== */

export interface HitTestResult {
  drawingId: string;
  /**
   * null => body hit (drag whole object)
   * 0..N => specific anchor point index
   * 100..103 => Long/Short Position special handles (100=EntryLeft, 101=TP, 102=SL, 103=RightWidth)
   * 99 => Icon corner scale handle
   */
  handleIndex: number | null;
}

export function hitTestDrawings(
  px: number,
  py: number,
  plotW: number,
  plotH: number,
  drawings: ChartDrawing[],
  toXY: (a: ChartAnchor) => ScreenPoint | null,
  priceToY: (price: number) => number | null,
  currentTfSec?: number
): HitTestResult | null {
  if (px < 0 || px > plotW || py < 0 || py > plotH) return null;
  const HANDLE_R = 8.5;
  const SEG_TOL = 7.5;

  // Iterate top-most drawing first
  for (let i = drawings.length - 1; i >= 0; i--) {
    const d = drawings[i];
    if (!isDrawingVisibleOnTimeframe(d, currentTfSec)) continue;
    let pts: ScreenPoint[] = [];
    if (d.viewportPos && (d.kind === 'anchored-text' || d.kind === 'anchored-note')) {
      pts = [{ x: d.viewportPos.u * plotW, y: d.viewportPos.v * plotH }];
    } else {
      const resolved = d.points.map(toXY);
      if (resolved.some((c) => c === null)) continue;
      pts = resolved as ScreenPoint[];
    }
    if (pts.length === 0) continue;

    // Special Long / Short Position handles & body
    if (d.kind === 'long-position' || d.kind === 'short-position') {
      const isLong = d.kind === 'long-position';
      const entryPt = pts[0];
      const tpPt = pts[1] ?? { x: entryPt.x + 132, y: isLong ? entryPt.y - 68 : entryPt.y + 68 };
      const slPt = pts[2] ?? { x: tpPt.x, y: isLong ? entryPt.y + 34 : entryPt.y - 34 };
      const x0 = Math.min(entryPt.x, tpPt.x);
      const x1 = Math.max(entryPt.x + 48, tpPt.x);
      const midX = (x0 + x1) / 2;

      if (Math.hypot(px - x0, py - entryPt.y) <= HANDLE_R) return { drawingId: d.id, handleIndex: 100 };
      if (Math.hypot(px - midX, py - tpPt.y) <= HANDLE_R) return { drawingId: d.id, handleIndex: 101 };
      if (Math.hypot(px - midX, py - slPt.y) <= HANDLE_R) return { drawingId: d.id, handleIndex: 102 };
      if (Math.hypot(px - x1, py - entryPt.y) <= HANDLE_R) return { drawingId: d.id, handleIndex: 103 };

      const minY = Math.min(entryPt.y, tpPt.y, slPt.y);
      const maxY = Math.max(entryPt.y, tpPt.y, slPt.y);
      if (px >= x0 && px <= x1 && py >= minY && py <= maxY) {
        return { drawingId: d.id, handleIndex: null };
      }
      continue;
    }

    // Icon stamp corner scale handle & body
    if (d.kind === 'icon-stamp') {
      const sz = Math.round(24 * (d.iconScale ?? 1));
      const half = sz * 0.62;
      if (Math.hypot(px - (pts[0].x + half), py - (pts[0].y + half)) <= HANDLE_R) {
        return { drawingId: d.id, handleIndex: 99 };
      }
      if (Math.abs(px - pts[0].x) <= half + 4 && Math.abs(py - pts[0].y) <= half + 4) {
        return { drawingId: d.id, handleIndex: null };
      }
      continue;
    }

    // Check individual anchor handles first (except dense freehand brushes)
    if (d.kind !== 'brush' && d.kind !== 'highlighter') {
      for (let hIdx = 0; hIdx < pts.length; hIdx++) {
        if (Math.hypot(px - pts[hIdx].x, py - pts[hIdx].y) <= HANDLE_R) {
          return { drawingId: d.id, handleIndex: hIdx };
        }
      }
    }

    // Single-point lines & markers
    if (d.kind === 'horz-line') {
      if (Math.abs(py - pts[0].y) <= SEG_TOL) return { drawingId: d.id, handleIndex: null };
      continue;
    }
    if (d.kind === 'horz-ray') {
      if (px >= pts[0].x - SEG_TOL && Math.abs(py - pts[0].y) <= SEG_TOL) {
        return { drawingId: d.id, handleIndex: null };
      }
      continue;
    }
    if (d.kind === 'vert-line') {
      if (Math.abs(px - pts[0].x) <= SEG_TOL) return { drawingId: d.id, handleIndex: null };
      continue;
    }
    if (d.kind === 'cross-line') {
      if (Math.abs(px - pts[0].x) <= SEG_TOL || Math.abs(py - pts[0].y) <= SEG_TOL) {
        return { drawingId: d.id, handleIndex: null };
      }
      continue;
    }
    if (
      d.kind === 'text' ||
      d.kind === 'anchored-text' ||
      d.kind === 'note' ||
      d.kind === 'anchored-note' ||
      d.kind === 'comment' ||
      d.kind === 'price-label' ||
      d.kind === 'signpost' ||
      d.kind === 'table-box' ||
      d.kind === 'anchored-vp' ||
      d.kind === 'anchored-vwap' ||
      d.kind === 'pin' ||
      d.kind === 'flag-mark' ||
      d.kind === 'arrow-up' ||
      d.kind === 'arrow-down'
    ) {
      const approxW = Math.max(64, (d.text?.length ?? 6) * 8 + 26);
      if (
        px >= pts[0].x - 16 &&
        px <= pts[0].x + approxW &&
        py >= pts[0].y - 44 &&
        py <= pts[0].y + 18
      ) {
        return { drawingId: d.id, handleIndex: null };
      }
      continue;
    }
    if (d.kind === 'callout' && pts.length >= 2) {
      const approxW = Math.max(72, (d.text?.length ?? 9) * 8 + 26);
      if (
        pointInBox(
          px,
          py,
          pts[1].x - approxW / 2,
          pts[1].y - 24,
          pts[1].x + approxW / 2,
          pts[1].y + 24
        ) ||
        distToSegment(px, py, pts[0].x, pts[0].y, pts[1].x, pts[1].y) <= SEG_TOL
      ) {
        return { drawingId: d.id, handleIndex: null };
      }
      continue;
    }

    // Extended / Ray lines
    if ((d.kind === 'ray' || d.kind === 'extended-line') && pts.length >= 2) {
      const [s, e] = extendLinePoints(pts[0], pts[1], d.kind === 'extended-line');
      if (distToSegment(px, py, s.x, s.y, e.x, e.y) <= SEG_TOL) {
        return { drawingId: d.id, handleIndex: null };
      }
      continue;
    }

    // Boxes, Fibs, Gann, Ranges, Ellipses, Circles
    if (
      (d.kind === 'rectangle' ||
        d.kind === 'gann-box' ||
        d.kind === 'gann-square' ||
        d.kind === 'gann-square-fixed' ||
        d.kind === 'frvp' ||
        d.kind === 'fib-circles' ||
        d.kind === 'fib-arcs' ||
        d.kind === 'fib-spiral' ||
        d.kind === 'fib-fan' ||
        d.kind === 'fib-wedge' ||
        d.kind === 'pitchfan' ||
        d.kind === 'fib-time-ext' ||
        d.kind === 'cyclic-lines' ||
        d.kind === 'time-cycles' ||
        d.kind === 'sine-line' ||
        d.kind === 'double-curve' ||
        d.kind === 'price-note' ||
        d.kind === 'measure' ||
        d.kind === 'price-range' ||
        d.kind === 'date-range' ||
        d.kind === 'date-price-range' ||
        d.kind === 'regression-trend') &&
      pts.length >= 2
    ) {
      if (pointInBox(px, py, pts[0].x, pts[0].y - 18, pts[1].x, pts[1].y + 18)) {
        return { drawingId: d.id, handleIndex: null };
      }
      continue;
    }

    if (d.kind === 'fib-retracement' && pts.length >= 2) {
      const x0 = Math.min(pts[0].x, pts[1].x);
      const x1 = Math.max(pts[0].x, pts[1].x, x0 + 130);
      const pTop = d.points[1].price + (d.points[0].price - d.points[1].price) * 1.618;
      const yExtra = priceToY(pTop) ?? pts[0].y;
      const minY = Math.min(pts[0].y, pts[1].y, yExtra);
      const maxY = Math.max(pts[0].y, pts[1].y, yExtra);
      if (px >= x0 && px <= x1 && py >= minY - 6 && py <= maxY + 6) {
        return { drawingId: d.id, handleIndex: null };
      }
      continue;
    }

    if (d.kind === 'circle' && pts.length >= 2) {
      const r = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (Math.hypot(px - pts[0].x, py - pts[0].y) <= r + SEG_TOL) {
        return { drawingId: d.id, handleIndex: null };
      }
      continue;
    }

    if (d.kind === 'ellipse' && pts.length >= 2) {
      if (pointInBox(px, py, pts[0].x, pts[0].y, pts[1].x, pts[1].y)) {
        return { drawingId: d.id, handleIndex: null };
      }
      continue;
    }

    if (d.kind === 'triangle-shape' && pts.length >= 3) {
      if (pointInPolygon(px, py, pts)) return { drawingId: d.id, handleIndex: null };
    }

    // Generic polyline / channel / pattern / brush segments
    for (let s = 0; s + 1 < pts.length; s++) {
      const tol = d.kind === 'highlighter' ? 14 : SEG_TOL;
      if (distToSegment(px, py, pts[s].x, pts[s].y, pts[s + 1].x, pts[s + 1].y) <= tol) {
        return { drawingId: d.id, handleIndex: null };
      }
    }
  }

  return null;
}
