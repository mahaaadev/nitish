import React from 'react';
import type { UTCTimestamp } from 'lightweight-charts';

/* ==========================================================================
   TradingView Charting Library Left-Toolbar Catalog & Drawing Schema
   Matches live https://my.xm.com/markets (15 primary slots + 11 flyout menus)
   ========================================================================== */

export interface ChartAnchor {
  time: UTCTimestamp;
  /** Continuous floating-point timestamp (seconds) for sub-pixel horizontal positioning */
  fracTime?: number;
  price: number;
}

export interface ViewportAnchor {
  /** Normalized [0..1] X coordinate within chart plot area */
  u: number;
  /** Normalized [0..1] Y coordinate within chart plot area */
  v: number;
}

export type LineDashMode = 'solid' | 'dashed' | 'dotted';

export interface DrawingStyle {
  color: string;
  fillColor?: string;
  opacity?: number;
  lineWidth: 1 | 2 | 3 | 4;
  dash: LineDashMode;
  fontSize?: number;
  bold?: boolean;
  italic?: boolean;
  showBackground?: boolean;
}

export type CursorToolId =
  | 'crosshair'
  | 'horz-cursor'
  | 'vert-cursor'
  | 'dot'
  | 'arrow'
  | 'demonstration'
  | 'magic-eraser'
  | 'eraser';

export type DrawingToolId =
  // 1. Trend line tools (17)
  | 'trendline'
  | 'ray'
  | 'info-line'
  | 'extended-line'
  | 'trend-angle'
  | 'horz-line'
  | 'horz-ray'
  | 'vert-line'
  | 'cross-line'
  | 'parallel-channel'
  | 'regression-trend'
  | 'flat-top-bottom'
  | 'disjoint-channel'
  | 'schiff-pitchfork'
  | 'mod-schiff-pitchfork'
  | 'inside-pitchfork'
  // 2. Gann & Fibonacci tools (16)
  | 'fib-retracement'
  | 'fib-extension'
  | 'fib-channel'
  | 'fib-timezone'
  | 'fib-fan'
  | 'fib-time-ext'
  | 'fib-circles'
  | 'fib-spiral'
  | 'fib-arcs'
  | 'fib-wedge'
  | 'pitchfan'
  | 'pitchfork'
  | 'gann-box'
  | 'gann-square-fixed'
  | 'gann-square'
  | 'gann-fan'
  // 3. Patterns & Cycles (14)
  | 'xabcd-pattern'
  | 'cypher-pattern'
  | 'abcd-pattern'
  | 'triangle-pattern'
  | 'three-drives'
  | 'head-and-shoulders'
  | 'elliott-impulse'
  | 'elliott-triangle'
  | 'elliott-correction'
  | 'elliott-double-combo'
  | 'elliott-triple-combo'
  | 'cyclic-lines'
  | 'time-cycles'
  | 'sine-line'
  // 4. Forecasting, Volume-Based & Measurement (12)
  | 'long-position'
  | 'short-position'
  | 'forecast'
  | 'bars-pattern'
  | 'ghost-feed'
  | 'projection'
  | 'anchored-vwap'
  | 'frvp'
  | 'anchored-vp'
  | 'price-range'
  | 'date-range'
  | 'date-price-range'
  // 5. Geometric shapes (16)
  | 'brush'
  | 'highlighter'
  | 'arrow-marker'
  | 'arrow-line'
  | 'arrow-up'
  | 'arrow-down'
  | 'rectangle'
  | 'rotated-rect'
  | 'path'
  | 'circle'
  | 'ellipse'
  | 'polyline'
  | 'triangle-shape'
  | 'arc'
  | 'curve'
  | 'double-curve'
  // 6. Annotation tools (12)
  | 'text'
  | 'anchored-text'
  | 'note'
  | 'anchored-note'
  | 'price-note'
  | 'table-box'
  | 'callout'
  | 'comment'
  | 'price-label'
  | 'signpost'
  | 'pin'
  | 'flag-mark'
  // 7. Icon stamp & Measure (2)
  | 'icon-stamp'
  | 'measure';

export type ActiveToolId = CursorToolId | DrawingToolId | 'zoom-in';

export type MagnetStrength = 'weak' | 'strong';

export interface HideOptionsState {
  drawings: boolean;
  indicators: boolean;
  positionsOrders: boolean;
}

export interface ClonedBarDelta {
  barOffset: number;
  dOpen: number;
  dHigh: number;
  dLow: number;
  dClose: number;
}

export interface CustomFibLevelConfig {
  level: number;
  enabled: boolean;
  color: string;
}

export const DEFAULT_CUSTOM_FIB_LEVELS: CustomFibLevelConfig[] = [
  { level: 0, enabled: true, color: '#787b86' },
  { level: 0.236, enabled: true, color: '#f23645' },
  { level: 0.382, enabled: true, color: '#ff9800' },
  { level: 0.5, enabled: true, color: '#4caf50' },
  { level: 0.618, enabled: true, color: '#089981' },
  { level: 0.786, enabled: true, color: '#2962ff' },
  { level: 1, enabled: true, color: '#787b86' },
  { level: 1.618, enabled: true, color: '#a855f7' },
  { level: 2.618, enabled: false, color: '#ec4899' },
];

export interface SavedDrawingTemplate {
  id: string;
  name: string;
  toolKind?: DrawingToolId;
  style: DrawingStyle;
}

export const DRAWING_TEMPLATES_STORAGE_KEY = 'xm_tv_drawing_templates_v1';

export interface ChartDrawing {
  id: string;
  kind: DrawingToolId;
  name?: string;
  points: ChartAnchor[];
  viewportPos?: ViewportAnchor;
  text?: string;
  iconScale?: number;
  clonedBars?: ClonedBarDelta[];
  locked?: boolean;
  hidden?: boolean;
  visibilityMode?: 'all' | 'below' | 'current';
  createdTfSec?: number;
  syncInLayout?: boolean;
  extendLeft?: boolean;
  extendRight?: boolean;
  showStats?: boolean;
  fibLevels?: CustomFibLevelConfig[];
  style: DrawingStyle;
}

export type ToolPlacementMode = 'points' | 'freehand' | 'poly' | 'position' | 'viewport';

export interface SubToolMeta {
  id: ActiveToolId;
  label: string;
  section?: string;
  shortcut?: string;
  slotId: LeftSlotId;
  mode?: ToolPlacementMode;
  neededPoints?: number;
  opensTextEditor?: boolean;
  defaultColor?: string;
  defaultText?: string;
  icon: React.ReactNode;
}

export type LeftSlotId =
  | 'cursors'
  | 'trend'
  | 'fib'
  | 'patterns'
  | 'forecast'
  | 'shapes'
  | 'annotations'
  | 'icons'
  | 'measure'
  | 'zoom'
  | 'magnet'
  | 'stay-draw'
  | 'lock'
  | 'hide'
  | 'trash';

export const TV_DRAWING_COLORS = [
  '#2962ff',
  '#38bdf8',
  '#089981',
  '#3bbf8c',
  '#eab308',
  '#f59e0b',
  '#f23645',
  '#ec4899',
  '#a855f7',
  '#ffffff',
];

export const TV_COLOR_SWATCH_ROWS: string[][] = [
  // Row 1: Grayscale (verbatim from live XM step_330.json)
  ['#ffffff', '#dbdbdb', '#b8b8b8', '#9c9c9c', '#808080', '#636363', '#4a4a4a', '#303030', '#1a1a1a', '#000000'],
  // Row 2: Base Hues (verbatim from live XM step_330.json)
  ['#f23645', '#ff9800', '#ffeb3b', '#4caf50', '#089981', '#00bcd4', '#2962ff', '#673ab7', '#9c27b0', '#e91e63'],
  // Rows 3-7: Tints & Shades (verbatim from live XM step_330.json & step_330_shot_1)
  ['#fccbcd', '#ffe0b2', '#fff9c4', '#c8e6c9', '#ace5dc', '#b2ebf2', '#bbd9fb', '#d1c4e9', '#e1bee7', '#f8bbd0'],
  ['#faa1a4', '#ffcc80', '#fff59d', '#a5d6a7', '#70ccbd', '#80deea', '#90bff9', '#b39ddb', '#ce93d8', '#f48fb1'],
  ['#f77c80', '#ffb74d', '#fff176', '#81c784', '#42bda8', '#4dd0e1', '#5b9cf6', '#9575cd', '#ba68c8', '#f06292'],
  ['#c12838', '#f57c00', '#fbc02d', '#388e3c', '#067a67', '#0097a7', '#1e53e5', '#512da8', '#7b1fa2', '#c2185b'],
  ['#801922', '#e65100', '#f57f17', '#1b5e20', '#044d40', '#006064', '#0d3299', '#311b92', '#4a148c', '#880e4f'],
];

export const DEFAULT_DRAWING_STYLE: DrawingStyle = {
  color: '#2962ff',
  opacity: 100,
  lineWidth: 2,
  dash: 'solid',
  fontSize: 13,
  bold: false,
  italic: false,
  showBackground: true,
};

export function createDefaultStyleForTool(toolId: DrawingToolId): DrawingStyle {
  switch (toolId) {
    case 'brush':
      return { ...DEFAULT_DRAWING_STYLE, color: '#26c6da', lineWidth: 2 };
    case 'highlighter':
      return { ...DEFAULT_DRAWING_STYLE, color: '#f59e0b', lineWidth: 4 };
    case 'arrow-up':
    case 'long-position':
      return { ...DEFAULT_DRAWING_STYLE, color: '#089981', lineWidth: 2 };
    case 'arrow-down':
    case 'short-position':
      return { ...DEFAULT_DRAWING_STYLE, color: '#f23645', lineWidth: 2 };
    case 'fib-retracement':
    case 'fib-extension':
    case 'fib-channel':
    case 'fib-timezone':
    case 'fib-fan':
    case 'fib-time-ext':
    case 'fib-circles':
    case 'fib-spiral':
    case 'fib-arcs':
    case 'fib-wedge':
    case 'pitchfan':
      return { ...DEFAULT_DRAWING_STYLE, color: '#787b86', lineWidth: 1 };
    case 'anchored-vwap':
      return { ...DEFAULT_DRAWING_STYLE, color: '#fbbf24', lineWidth: 2 };
    case 'frvp':
    case 'anchored-vp':
      return { ...DEFAULT_DRAWING_STYLE, color: '#2962ff', lineWidth: 2 };
    case 'regression-trend':
    case 'parallel-channel':
    case 'pitchfork':
      return { ...DEFAULT_DRAWING_STYLE, color: '#2962ff', fillColor: 'rgba(41, 98, 255, 0.14)', lineWidth: 2 };
    case 'rectangle':
    case 'rotated-rect':
    case 'circle':
    case 'ellipse':
    case 'triangle-shape':
    case 'arc':
      return { ...DEFAULT_DRAWING_STYLE, color: '#2962ff', fillColor: 'rgba(41, 98, 255, 0.16)', lineWidth: 2 };
    case 'text':
    case 'anchored-text':
    case 'note':
    case 'anchored-note':
    case 'price-note':
    case 'table-box':
    case 'callout':
    case 'comment':
    case 'signpost':
      return {
        ...DEFAULT_DRAWING_STYLE,
        color: '#2962ff',
        fontSize: 13,
        bold: true,
        showBackground: true,
      };
    default:
      return { ...DEFAULT_DRAWING_STYLE };
  }
}

/* ==========================================================================
   Reusable 28x28 TradingView Vector Icons
   ========================================================================== */

const SvgWrap: React.FC<{ children: React.ReactNode; size?: number }> = ({
  children,
  size = 28,
}) => (
  <svg
    viewBox="0 0 28 28"
    style={{ width: size, height: size }}
    className="block shrink-0"
    fill="none"
  >
    {children}
  </svg>
);

export const TV_ICONS = {
  cross: (
    <SvgWrap>
      <g fill="currentColor">
        <path d="M18 15h8v-1h-8z" />
        <path d="M14 18v8h1v-8zM14 3v8h1v-8zM3 15h8v-1h-8z" />
      </g>
    </SvgWrap>
  ),
  dot: (
    <SvgWrap>
      <circle cx="14.5" cy="14.5" r="3" fill="currentColor" />
    </SvgWrap>
  ),
  arrowCursor: (
    <SvgWrap>
      <path
        d="M8.5 5.5L20.5 15.2L14.6 16.1L17.3 22L15.1 23L12.4 17.1L8.5 20.6V5.5Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </SvgWrap>
  ),
  demonstration: (
    <SvgWrap>
      <circle cx="14" cy="14" r="9.5" stroke="currentColor" strokeWidth="1.2" />
      <path
        d="M11.5 9.8L19.2 14L11.5 18.2V9.8Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </SvgWrap>
  ),
  eraser: (
    <SvgWrap>
      <path
        d="M16.8 6.2L21.8 11.2L12.4 20.6H7.6L5.5 18.5L16.8 6.2ZM9.5 14.5L13.5 18.5M6 22.5H22"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </SvgWrap>
  ),
  trendline: (
    <SvgWrap>
      <g fill="currentColor" fillRule="nonzero">
        <path d="M7.354 21.354l14-14-.707-.707-14 14z" />
        <path d="M22.5 7c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM5.5 24c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z" />
      </g>
    </SvgWrap>
  ),
  ray: (
    <SvgWrap>
      <g fill="currentColor" fillRule="nonzero">
        <path d="M8.354 20.354l5-5-.707-.707-5 5z" />
        <path d="M16.354 12.354l8-8-.707-.707-8 8z" />
        <path d="M14.5 15c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM6.5 23c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z" />
      </g>
    </SvgWrap>
  ),
  infoLine: (
    <SvgWrap>
      <g fill="currentColor" fillRule="nonzero" clipRule="evenodd">
        <path d="M22.4989 4C21.6705 4 20.9989 4.67157 20.9989 5.5C20.9989 5.91456 21.1664 6.28904 21.4387 6.56106C21.7106 6.83282 22.0848 7 22.4989 7C23.3274 7 23.9989 6.32843 23.9989 5.5C23.9989 4.67157 23.3274 4 22.4989 4ZM19.9989 5.5C19.9989 4.11929 21.1182 3 22.4989 3C23.8796 3 24.9989 4.11929 24.9989 5.5C24.9989 6.88071 23.8796 8 22.4989 8C21.9899 8 21.5159 7.8475 21.1209 7.58617L7.58575 21.1214C7.84733 21.5165 8 21.9907 8 22.5C8 23.8807 6.88071 25 5.5 25C4.11929 25 3 23.8807 3 22.5C3 21.1193 4.11929 20 5.5 20C6.00932 20 6.48351 20.1527 6.87864 20.4143L20.4136 6.87929C20.1518 6.48403 19.9989 6.0096 19.9989 5.5ZM5.5 21C4.67157 21 4 21.6716 4 22.5C4 23.3284 4.67157 24 5.5 24C6.32843 24 7 23.3284 7 22.5C7 22.0856 6.83265 21.7113 6.56066 21.4393C6.28867 21.1673 5.91435 21 5.5 21Z" />
        <path d="M16 19.5C16 18.1193 17.1193 17 18.5 17H23.5C24.8807 17 26 18.1193 26 19.5V22.5C26 23.8807 24.8807 25 23.5 25H18.5C17.1193 25 16 23.8807 16 22.5V19.5ZM18.5 18C17.6716 18 17 18.6716 17 19.5V22.5C17 23.3284 17.6716 24 18.5 24H23.5C24.3284 24 25 23.3284 25 22.5V19.5C25 18.6716 24.3284 18 23.5 18H18.5Z" />
      </g>
    </SvgWrap>
  ),
  extendedLine: (
    <SvgWrap>
      <g fill="currentColor" fillRule="nonzero">
        <path d="M4.354 25.354l5-5-.707-.707-5 5z" />
        <path d="M12.354 17.354l5-5-.707-.707-5 5z" />
        <path d="M20.354 9.354l5-5-.707-.707-5 5z" />
        <path d="M18.5 12c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM10.5 20c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z" />
      </g>
    </SvgWrap>
  ),
  trendAngle: (
    <SvgWrap>
      <path d="M6 21L21 7" stroke="currentColor" strokeWidth="1.2" />
      <path d="M6 21H22" stroke="currentColor" strokeWidth="1.1" strokeDasharray="2 2" />
      <path d="M14.5 21A8.5 8.5 0 0 0 12.2 15.2" stroke="currentColor" strokeWidth="1.1" />
      <circle cx="6" cy="21" r="2" fill="#0f172a" stroke="currentColor" strokeWidth="1.2" />
    </SvgWrap>
  ),
  horzLine: (
    <SvgWrap>
      <path d="M3 14.5H25" stroke="currentColor" strokeWidth="1.25" />
      <circle cx="14" cy="14.5" r="2.1" fill="#0f172a" stroke="currentColor" strokeWidth="1.2" />
    </SvgWrap>
  ),
  horzRay: (
    <SvgWrap>
      <path d="M7 14.5H25" stroke="currentColor" strokeWidth="1.25" />
      <circle cx="7" cy="14.5" r="2.1" fill="#0f172a" stroke="currentColor" strokeWidth="1.2" />
    </SvgWrap>
  ),
  vertLine: (
    <SvgWrap>
      <path d="M14.5 3V25" stroke="currentColor" strokeWidth="1.25" />
      <circle cx="14.5" cy="14" r="2.1" fill="#0f172a" stroke="currentColor" strokeWidth="1.2" />
    </SvgWrap>
  ),
  crossLine: (
    <SvgWrap>
      <path d="M3 14.5H25M14.5 3V25" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="14.5" cy="14.5" r="2.1" fill="#0f172a" stroke="currentColor" strokeWidth="1.2" />
    </SvgWrap>
  ),
  parallelChannel: (
    <SvgWrap>
      <path d="M5 18L21 6M7 23L23 11" stroke="currentColor" strokeWidth="1.2" />
      <path d="M6 20.5L22 8.5" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" />
      <circle cx="5" cy="18" r="1.9" fill="#0f172a" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="21" cy="6" r="1.9" fill="#0f172a" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="7" cy="23" r="1.9" fill="#0f172a" stroke="currentColor" strokeWidth="1.2" />
    </SvgWrap>
  ),
  regressionTrend: (
    <SvgWrap>
      <path d="M5 16L23 7M5 22L23 13" stroke="currentColor" strokeWidth="1.15" />
      <path d="M5 19L23 10" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2.5 2" />
      <path d="M5 14V24M23 5V15" stroke="currentColor" strokeWidth="1" opacity="0.65" />
    </SvgWrap>
  ),
  flatChannel: (
    <SvgWrap>
      <path d="M5 9H23M5 21L23 12" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="5" cy="9" r="1.8" fill="#0f172a" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="5" cy="21" r="1.8" fill="#0f172a" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="23" cy="12" r="1.8" fill="#0f172a" stroke="currentColor" strokeWidth="1.2" />
    </SvgWrap>
  ),
  fib: (
    <SvgWrap>
      <g fill="currentColor" fillRule="nonzero">
        <path d="M3 5h22v-1h-22z" />
        <path d="M3 17h22v-1h-22z" />
        <path d="M3 11h19.5v-1h-19.5z" />
        <path d="M5.5 23h19.5v-1h-19.5z" />
        <path d="M3.5 24c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM24.5 12c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z" />
      </g>
    </SvgWrap>
  ),
  pitchfork: (
    <SvgWrap>
      <path d="M5 23L22 6M10 11L20 1M17 18L26 9M10 11L17 18" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="5" cy="23" r="1.8" fill="#0f172a" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="10" cy="11" r="1.8" fill="#0f172a" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="17" cy="18" r="1.8" fill="#0f172a" stroke="currentColor" strokeWidth="1.2" />
    </SvgWrap>
  ),
  gannBox: (
    <SvgWrap>
      <rect x="5" y="5" width="18" height="18" stroke="currentColor" strokeWidth="1.2" />
      <path d="M5 14H23M14 5V23M5 23L23 5" stroke="currentColor" strokeWidth="1" opacity="0.8" />
    </SvgWrap>
  ),
  gannFan: (
    <SvgWrap>
      <path d="M5 23L23 5M5 23L23 12M5 23L12 5M5 23L23 19" stroke="currentColor" strokeWidth="1.15" />
      <circle cx="5" cy="23" r="2" fill="#0f172a" stroke="currentColor" strokeWidth="1.2" />
    </SvgWrap>
  ),
  fibTimezone: (
    <SvgWrap>
      <path d="M5 4V24M8 4V24M13 4V24M21 4V24" stroke="currentColor" strokeWidth="1.2" />
    </SvgWrap>
  ),
  pattern: (
    <SvgWrap>
      <g fill="currentColor" fillRule="nonzero">
        <path d="M20.449 8.505l2.103 9.112.974-.225-2.103-9.112zM13.943 14.011l7.631 4.856.537-.844-7.631-4.856zM14.379 11.716l4.812-3.609-.6-.8-4.812 3.609zM10.96 13.828l-4.721 6.744.819.573 4.721-6.744zM6.331 20.67l2.31-13.088-.985-.174-2.31 13.088zM9.041 7.454l1.995 3.492.868-.496-1.995-3.492z" />
        <path d="M8.5 7c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM5.5 24c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM12.5 14c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM20.5 8c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM23.5 21c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z" />
      </g>
    </SvgWrap>
  ),
  headShoulders: (
    <SvgWrap>
      <path
        d="M3 20L7 12L10 18L14 6L18 18L21 12L25 20"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path d="M3 18.5H25" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" />
    </SvgWrap>
  ),
  elliott: (
    <SvgWrap>
      <path
        d="M4 22L9 13L12 18L18 7L21 13L25 5"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="7" r="1.7" fill="currentColor" />
      <circle cx="25" cy="5" r="1.7" fill="currentColor" />
    </SvgWrap>
  ),
  longPosition: (
    <SvgWrap>
      <path
        fill="currentColor"
        fillRule="evenodd"
        clipRule="evenodd"
        d="M4.5 5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM2 6.5A2.5 2.5 0 0 1 6.95 6H24v1H6.95A2.5 2.5 0 0 1 2 6.5zM4.5 15a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM2 16.5a2.5 2.5 0 0 1 4.95-.5h13.1a2.5 2.5 0 1 1 0 1H6.95A2.5 2.5 0 0 1 2 16.5zM22.5 15a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm-18 6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM2 22.5a2.5 2.5 0 0 1 4.95-.5H24v1H6.95A2.5 2.5 0 0 1 2 22.5z"
      />
      <path
        fill="currentColor"
        fillRule="evenodd"
        clipRule="evenodd"
        d="M22.4 8.94l-1.39.63-.41-.91 1.39-.63.41.91zm-4 1.8l-1.39.63-.41-.91 1.39-.63.41.91zm-4 1.8l-1.4.63-.4-.91 1.39-.63.41.91zm-4 1.8l-1.4.63-.4-.91 1.39-.63.41.91z"
      />
    </SvgWrap>
  ),
  shortPosition: (
    <SvgWrap>
      <path d="M5 6H23M5 12H23M5 22H23" stroke="currentColor" strokeWidth="1.25" />
      <path d="M7 12L21 21" stroke="currentColor" strokeWidth="1.15" strokeDasharray="2 2" />
      <circle cx="5" cy="6" r="1.8" fill="#0f172a" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="5" cy="12" r="1.8" fill="#0f172a" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="23" cy="22" r="1.8" fill="#0f172a" stroke="currentColor" strokeWidth="1.2" />
    </SvgWrap>
  ),
  barsPattern: (
    <SvgWrap>
      <path
        d="M7 19V11M7 13H9V17H5V13H7ZM14 21V7M14 10H16V17H12V10H14ZM21 17V8M21 10H23V15H19V10H21Z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
    </SvgWrap>
  ),
  rangeBox: (
    <SvgWrap>
      <rect x="5.5" y="6.5" width="17" height="15" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
      <path d="M9 14H19M14 9.5V18.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </SvgWrap>
  ),
  brush: (
    <SvgWrap>
      <g fill="currentColor" fillRule="nonzero">
        <path d="M1.789 23l.859-.854.221-.228c.18-.19.38-.409.597-.655.619-.704 1.238-1.478 1.815-2.298.982-1.396 1.738-2.776 2.177-4.081 1.234-3.667 5.957-4.716 8.923-1.263 3.251 3.785-.037 9.38-5.379 9.38h-9.211zm9.211-1c4.544 0 7.272-4.642 4.621-7.728-2.45-2.853-6.225-2.015-7.216.931-.474 1.408-1.273 2.869-2.307 4.337-.599.852-1.241 1.653-1.882 2.383l-.068.078h6.853z" />
        <path d="M18.182 6.002l-1.419 1.286c-1.031.935-1.075 2.501-.096 3.48l1.877 1.877c.976.976 2.553.954 3.513-.045l5.65-5.874-.721-.693-5.65 5.874c-.574.596-1.507.609-2.086.031l-1.877-1.877c-.574-.574-.548-1.48.061-2.032l1.419-1.286-.672-.741z" />
      </g>
    </SvgWrap>
  ),
  highlighter: (
    <SvgWrap>
      <path
        d="M17.5 5.5L22.5 10.5L12 21H7V16L17.5 5.5ZM5 23H15"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </SvgWrap>
  ),
  arrowLine: (
    <SvgWrap>
      <path
        d="M6 22L22 6M22 6H14.5M22 6V13.5"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </SvgWrap>
  ),
  arrowUp: (
    <SvgWrap>
      <path
        d="M14 6L21 14H17V22H11V14H7L14 6Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </SvgWrap>
  ),
  arrowDown: (
    <SvgWrap>
      <path
        d="M14 22L7 14H11V6H17V14H21L14 22Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </SvgWrap>
  ),
  rectangle: (
    <SvgWrap>
      <rect x="5.5" y="7.5" width="17" height="13" rx="1" stroke="currentColor" strokeWidth="1.3" />
    </SvgWrap>
  ),
  circle: (
    <SvgWrap>
      <circle cx="14" cy="14" r="8" stroke="currentColor" strokeWidth="1.3" />
    </SvgWrap>
  ),
  ellipse: (
    <SvgWrap>
      <ellipse cx="14" cy="14" rx="9" ry="5.8" stroke="currentColor" strokeWidth="1.3" />
    </SvgWrap>
  ),
  triangle: (
    <SvgWrap>
      <path d="M14 6L23 21H5L14 6Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    </SvgWrap>
  ),
  polyPath: (
    <SvgWrap>
      <path
        d="M5 20L11 9L17 17L23 7"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="5" cy="20" r="1.7" fill="currentColor" />
      <circle cx="11" cy="9" r="1.7" fill="currentColor" />
      <circle cx="17" cy="17" r="1.7" fill="currentColor" />
      <circle cx="23" cy="7" r="1.7" fill="currentColor" />
    </SvgWrap>
  ),
  curve: (
    <SvgWrap>
      <path d="M5 21C7 8 19 8 23 19" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="5" cy="21" r="1.8" fill="#0f172a" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="23" cy="19" r="1.8" fill="#0f172a" stroke="currentColor" strokeWidth="1.2" />
    </SvgWrap>
  ),
  text: (
    <SvgWrap>
      <path
        fill="currentColor"
        d="M8 6.5c0-.28.22-.5.5-.5H14v16h-2v1h5v-1h-2V6h5.5c.28 0 .5.22.5.5V9h1V6.5c0-.83-.67-1.5-1.5-1.5h-12C7.67 5 7 5.67 7 6.5V9h1V6.5Z"
      />
    </SvgWrap>
  ),
  anchoredText: (
    <SvgWrap>
      <path
        fill="currentColor"
        d="M7 6.5c0-.28.22-.5.5-.5H12v13h-1.5v1h4v-1H13V6h4.5c.28 0 .5.22.5.5V8.5h1V6.5c0-.83-.67-1.5-1.5-1.5h-10C6.67 5 6 5.67 6 6.5V8.5h1V6.5Z"
      />
      <circle cx="20.5" cy="16.5" r="1.8" stroke="currentColor" strokeWidth="1.15" />
      <path d="M20.5 18.3V23M18 21.2C18.8 22.4 22.2 22.4 23 21.2" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" />
    </SvgWrap>
  ),
  callout: (
    <SvgWrap>
      <path
        d="M6 7.5C6 6.67 6.67 6 7.5 6H20.5C21.33 6 22 6.67 22 7.5V15.5C22 16.33 21.33 17 20.5 17H12L7 22V17H7.5C6.67 17 6 16.33 6 15.5V7.5Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
    </SvgWrap>
  ),
  priceLabel: (
    <SvgWrap>
      <path
        d="M8 8.5H21.5C22.3 8.5 23 9.2 23 10V18C23 18.8 22.3 19.5 21.5 19.5H8L4.5 14L8 8.5Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path d="M12 14H19" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
    </SvgWrap>
  ),
  pin: (
    <SvgWrap>
      <path
        d="M14 23C14 23 20 16.8 20 11.8C20 8.5 17.3 5.8 14 5.8C10.7 5.8 8 8.5 8 11.8C8 16.8 14 23 14 23Z"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <circle cx="14" cy="11.8" r="2.2" fill="currentColor" />
    </SvgWrap>
  ),
  flagMark: (
    <SvgWrap>
      <path
        d="M8 23V6M8 6H20L17.5 10.5L20 15H8"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </SvgWrap>
  ),
  iconSmile: (
    <SvgWrap>
      <path
        fill="currentColor"
        d="M4.05 14a9.95 9.95 0 1 1 19.9 0 9.95 9.95 0 0 1-19.9 0ZM14 3a11 11 0 1 0 0 22 11 11 0 0 0 0-22Zm-3 13.03a.5.5 0 0 1 .64.3 2.5 2.5 0 0 0 4.72 0 .5.5 0 0 1 .94.34 3.5 3.5 0 0 1-6.6 0 .5.5 0 0 1 .3-.64Zm.5-4.53a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm5 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z"
      />
    </SvgWrap>
  ),
  measure: (
    <SvgWrap>
      <path
        fill="currentColor"
        d="M2 9.75a1.5 1.5 0 0 0-1.5 1.5v5.5a1.5 1.5 0 0 0 1.5 1.5h24a1.5 1.5 0 0 0 1.5-1.5v-5.5a1.5 1.5 0 0 0-1.5-1.5zm0 1h3v2.5h1v-2.5h3.25v3.9h1v-3.9h3.25v2.5h1v-2.5h3.25v3.9h1v-3.9H22v2.5h1v-2.5h3a.5.5 0 0 1 .5.5v5.5a.5.5 0 0 1-.5.5H2a.5.5 0 0 1-.5-.5v-5.5a.5.5 0 0 1 .5-.5z"
        transform="rotate(-45 14 14)"
      />
    </SvgWrap>
  ),
  zoomIn: (
    <SvgWrap>
      <g fill="currentColor">
        <path d="M17.646 18.354l4 4 .708-.708-4-4z" />
        <path d="M12.5 21a8.5 8.5 0 1 1 0-17 8.5 8.5 0 0 1 0 17zm0-1a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15z" />
        <path d="M9 13h7v-1H9z" />
        <path d="M13 16V9h-1v7z" />
      </g>
    </SvgWrap>
  ),
  zoomOut: (
    <SvgWrap>
      <g fill="currentColor">
        <path d="M17.646 18.354l4 4 .708-.708-4-4z" />
        <path d="M12.5 21a8.5 8.5 0 1 1 0-17 8.5 8.5 0 0 1 0 17zm0-1a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15z" />
        <path d="M9 13h7v-1H9z" />
      </g>
    </SvgWrap>
  ),
  weakMagnet: (
    <SvgWrap>
      <g fill="currentColor" fillRule="evenodd">
        <path
          fillRule="nonzero"
          d="M14 10a2 2 0 0 0-2 2v11H6V12c0-4.416 3.584-8 8-8s8 3.584 8 8v11h-6V12a2 2 0 0 0-2-2zm-3 2a3 3 0 0 1 6 0v10h4V12c0-3.864-3.136-7-7-7s-7 3.136-7 7v10h4V12z"
        />
        <path d="M6.5 18h5v1h-5zm10 0h5v1h-5z" />
      </g>
    </SvgWrap>
  ),
  strongMagnet: (
    <SvgWrap>
      <g fill="currentColor" fillRule="evenodd">
        <path
          fillRule="nonzero"
          d="M14 10a2 2 0 0 0-2 2v11H6V12c0-4.416 3.584-8 8-8s8 3.584 8 8v11h-6V12a2 2 0 0 0-2-2zm-3 2a3 3 0 0 1 6 0v10h4V12c0-3.864-3.136-7-7-7s-7 3.136-7 7v10h4V12z"
        />
        <path d="M6.5 18h5v1h-5zm10 0h5v1h-5z" />
        <path d="M14.6 1.8L11.8 6h2.1l-.7 3.2L16 5h-2.1l.7-3.2z" />
      </g>
    </SvgWrap>
  ),
  stayDraw: (
    <SvgWrap>
      <path
        fill="currentColor"
        d="M17.27 4.56a2.5 2.5 0 0 0-3.54 0l-.58.59-9 9-1 1-.15.14V20h4.7l.15-.15 1-1 9-9 .59-.58a2.5 2.5 0 0 0 0-3.54l-1.17-1.17Zm-2.83.7a1.5 1.5 0 0 1 2.12 0l1.17 1.18a1.5 1.5 0 0 1 0 2.12l-.23.23-3.3-3.29.24-.23Zm-.94.95 3.3 3.29-8.3 8.3-3.3-3.3 8.3-8.3Zm-9 9 3.3 3.29-.5.5H4v-3.3l.5-.5Zm16.5.29a1.5 1.5 0 0 0-3 0V18h4.5c.83 0 1.5.67 1.5 1.5v4c0 .83-.67 1.5-1.5 1.5h-6a1.5 1.5 0 0 1-1.5-1.5v-4c0-.83.67-1.5 1.5-1.5h.5v-2.5a2.5 2.5 0 0 1 5 0v.5h-1v-.5ZM16.5 19a.5.5 0 0 0-.5.5v4c0 .28.22.5.5.5h6a.5.5 0 0 0 .5-.5v-4a.5.5 0 0 0-.5-.5h-6Zm2.5 4v-2h1v2h-1Z"
      />
    </SvgWrap>
  ),
  lock: (
    <SvgWrap>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M14 6a3 3 0 0 0-3 3v3h8.5a2.5 2.5 0 0 1 2.5 2.5v7a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 6 21.5v-7A2.5 2.5 0 0 1 8.5 12H10V9a4 4 0 0 1 8 0h-1a3 3 0 0 0-3-3zm-1 11a1 1 0 1 1 2 0v2a1 1 0 1 1-2 0v-2zm-6-2.5c0-.83.67-1.5 1.5-1.5h11c.83 0 1.5.67 1.5 1.5v7c0 .83-.67 1.5-1.5 1.5h-11A1.5 1.5 0 0 1 7 21.5v-7z"
      />
    </SvgWrap>
  ),
  hideEye: (
    <SvgWrap>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M5 10.76l-.41-.72-.03-.04.03-.04a15 15 0 012.09-2.9c1.47-1.6 3.6-3.12 6.32-3.12 2.73 0 4.85 1.53 6.33 3.12a15.01 15.01 0 012.08 2.9l.03.04-.03.04a15 15 0 01-2.09 2.9c-1.47 1.6-3.6 3.12-6.32 3.12-2.73 0-4.85-1.53-6.33-3.12a15 15 0 01-1.66-2.18zm17.45-.98L22 10l.45.22-.01.02a5.04 5.04 0 01-.15.28 16.01 16.01 0 01-2.23 3.1c-1.56 1.69-3.94 3.44-7.06 3.44-3.12 0-5.5-1.75-7.06-3.44a16 16 0 01-2.38-3.38v-.02h-.01L4 10l-.45-.22.01-.02a5.4 5.4 0 01.15-.28 16 16 0 012.23-3.1C7.5 4.69 9.88 2.94 13 2.94c3.12 0 5.5 1.75 7.06 3.44a16.01 16.01 0 012.38 3.38v.02h.01zM22 10l.45-.22.1.22-.1.22L22 10zM3.55 9.78L4 10l-.45.22-.1-.22.1-.22zm6.8.22A2.6 2.6 0 0113 7.44 2.6 2.6 0 0115.65 10 2.6 2.6 0 0113 12.56 2.6 2.6 0 0110.35 10zM13 6.44A3.6 3.6 0 009.35 10 3.6 3.6 0 0013 13.56c2 0 3.65-1.58 3.65-3.56A3.6 3.6 0 0013 6.44zm7.85 12l.8-.8.7.71-.79.8a.5.5 0 000 .7l.59.59c.2.2.5.2.7 0l1.8-1.8.7.71-1.79 1.8a1.5 1.5 0 01-2.12 0l-.59-.59a1.5 1.5 0 010-2.12zM16.5 21.5l-.35-.35a.5.5 0 00-.07.07l-1 1.5-1 1.5a.5.5 0 00.42.78h4a2.5 2.5 0 001.73-.77A2.5 2.5 0 0021 22.5a2.5 2.5 0 00-.77-1.73A2.5 2.5 0 0018.5 20a3.1 3.1 0 00-1.65.58 5.28 5.28 0 00-.69.55v.01h-.01l.35.36zm.39.32l-.97 1.46-.49.72h3.07c.34 0 .72-.17 1.02-.48.3-.3.48-.68.48-1.02 0-.34-.17-.72-.48-1.02-.3-.3-.68-.48-1.02-.48-.35 0-.75.18-1.1.42a4.27 4.27 0 00-.51.4z"
      />
    </SvgWrap>
  ),
  /** Verbatim Live XM TradingView tapered outline trash bucket (step_91.json i:24) */
  trash: (
    <SvgWrap>
      <path
        fill="currentColor"
        d="M18 7h5v1h-2.01l-1.33 14.64a1.5 1.5 0 0 1-1.5 1.36H9.84a1.5 1.5 0 0 1-1.49-1.36L7.01 8H5V7h5V6c0-1.1.9-2 2-2h4a2 2 0 0 1 2 2v1Zm-6-2a1 1 0 0 0-1 1v1h6V6a1 1 0 0 0-1-1h-4ZM8.02 8l1.32 14.54a.5.5 0 0 0 .5.46h8.33a.5.5 0 0 0 .5-.46L19.99 8H8.02Z"
      />
    </SvgWrap>
  ),
};

/* ==========================================================================
   Sub-Tool Definitions Across All Flyout Categories (65+ Tools)
   ========================================================================== */

export const SUB_TOOLS_BY_SLOT: Partial<Record<LeftSlotId, SubToolMeta[]>> = {
  cursors: [
    { id: 'crosshair', label: 'Cross', slotId: 'cursors', icon: TV_ICONS.cross },
    { id: 'horz-cursor', label: 'Horizontal cursor', slotId: 'cursors', icon: TV_ICONS.horzLine },
    { id: 'vert-cursor', label: 'Vertical cursor', slotId: 'cursors', icon: TV_ICONS.vertLine },
    { id: 'dot', label: 'Dot', slotId: 'cursors', icon: TV_ICONS.dot },
    { id: 'arrow', label: 'Arrow', slotId: 'cursors', icon: TV_ICONS.arrowCursor },
    { id: 'demonstration', label: 'Demonstration', slotId: 'cursors', icon: TV_ICONS.demonstration },
    { id: 'magic-eraser', label: 'Magic', section: '__DIVIDER_ONLY__', slotId: 'cursors', icon: TV_ICONS.eraser },
    { id: 'eraser', label: 'Eraser', slotId: 'cursors', icon: TV_ICONS.eraser },
  ],
  trend: [
    { id: 'trendline', label: 'Trend Line', section: 'LINES', shortcut: '⌥ T', slotId: 'trend', mode: 'points', neededPoints: 2, icon: TV_ICONS.trendline },
    { id: 'ray', label: 'Ray', section: 'LINES', slotId: 'trend', mode: 'points', neededPoints: 2, icon: TV_ICONS.ray },
    { id: 'info-line', label: 'Info Line', section: 'LINES', slotId: 'trend', mode: 'points', neededPoints: 2, icon: TV_ICONS.infoLine },
    { id: 'extended-line', label: 'Extended Line', section: 'LINES', slotId: 'trend', mode: 'points', neededPoints: 2, icon: TV_ICONS.extendedLine },
    { id: 'trend-angle', label: 'Trend Angle', section: 'LINES', slotId: 'trend', mode: 'points', neededPoints: 2, icon: TV_ICONS.trendAngle },
    { id: 'horz-line', label: 'Horizontal Line', section: 'LINES', shortcut: '⌥ H', slotId: 'trend', mode: 'points', neededPoints: 1, icon: TV_ICONS.horzLine },
    { id: 'horz-ray', label: 'Horizontal Ray', section: 'LINES', shortcut: '⌥ J', slotId: 'trend', mode: 'points', neededPoints: 1, icon: TV_ICONS.horzRay },
    { id: 'vert-line', label: 'Vertical Line', section: 'LINES', shortcut: '⌥ V', slotId: 'trend', mode: 'points', neededPoints: 1, icon: TV_ICONS.vertLine },
    { id: 'cross-line', label: 'Cross Line', section: 'LINES', shortcut: '⌥ C', slotId: 'trend', mode: 'points', neededPoints: 1, icon: TV_ICONS.crossLine },
    { id: 'parallel-channel', label: 'Parallel Channel', section: 'CHANNELS', slotId: 'trend', mode: 'points', neededPoints: 3, icon: TV_ICONS.parallelChannel },
    { id: 'regression-trend', label: 'Regression Trend', section: 'CHANNELS', slotId: 'trend', mode: 'points', neededPoints: 2, icon: TV_ICONS.regressionTrend },
    { id: 'flat-top-bottom', label: 'Flat Top/Bottom', section: 'CHANNELS', slotId: 'trend', mode: 'points', neededPoints: 3, icon: TV_ICONS.flatChannel },
    { id: 'disjoint-channel', label: 'Disjoint Channel', section: 'CHANNELS', slotId: 'trend', mode: 'points', neededPoints: 3, icon: TV_ICONS.parallelChannel },
    { id: 'pitchfork', label: 'Pitchfork', section: 'PITCHFORKS', slotId: 'trend', mode: 'points', neededPoints: 3, icon: TV_ICONS.pitchfork },
    { id: 'schiff-pitchfork', label: 'Schiff Pitchfork', section: 'PITCHFORKS', slotId: 'trend', mode: 'points', neededPoints: 3, icon: TV_ICONS.pitchfork },
    { id: 'mod-schiff-pitchfork', label: 'Modified Schiff Pitchfork', section: 'PITCHFORKS', slotId: 'trend', mode: 'points', neededPoints: 3, icon: TV_ICONS.pitchfork },
    { id: 'inside-pitchfork', label: 'Inside Pitchfork', section: 'PITCHFORKS', slotId: 'trend', mode: 'points', neededPoints: 3, icon: TV_ICONS.pitchfork },
  ],
  fib: [
    { id: 'fib-retracement', label: 'Fib Retracement', section: 'FIBONACCI', shortcut: '⌥ F', slotId: 'fib', mode: 'points', neededPoints: 2, icon: TV_ICONS.fib },
    { id: 'fib-extension', label: 'Trend-Based Fib Extension', section: 'FIBONACCI', slotId: 'fib', mode: 'points', neededPoints: 3, icon: TV_ICONS.fib },
    { id: 'fib-channel', label: 'Fib Channel', section: 'FIBONACCI', slotId: 'fib', mode: 'points', neededPoints: 3, icon: TV_ICONS.parallelChannel },
    { id: 'fib-timezone', label: 'Fib Time Zone', section: 'FIBONACCI', slotId: 'fib', mode: 'points', neededPoints: 2, icon: TV_ICONS.fibTimezone },
    { id: 'fib-fan', label: 'Fib Speed Resistance Fan', section: 'FIBONACCI', slotId: 'fib', mode: 'points', neededPoints: 2, icon: TV_ICONS.gannFan },
    { id: 'fib-time-ext', label: 'Trend-Based Fib Time', section: 'FIBONACCI', slotId: 'fib', mode: 'points', neededPoints: 3, icon: TV_ICONS.fibTimezone },
    { id: 'fib-circles', label: 'Fib Circles', section: 'FIBONACCI', slotId: 'fib', mode: 'points', neededPoints: 2, icon: TV_ICONS.circle },
    { id: 'fib-spiral', label: 'Fib Spiral', section: 'FIBONACCI', slotId: 'fib', mode: 'points', neededPoints: 2, icon: TV_ICONS.curve },
    { id: 'fib-arcs', label: 'Fib Speed Resistance Arcs', section: 'FIBONACCI', slotId: 'fib', mode: 'points', neededPoints: 2, icon: TV_ICONS.curve },
    { id: 'fib-wedge', label: 'Fib Wedge', section: 'FIBONACCI', slotId: 'fib', mode: 'points', neededPoints: 3, icon: TV_ICONS.gannFan },
    { id: 'pitchfan', label: 'Pitchfan', section: 'FIBONACCI', slotId: 'fib', mode: 'points', neededPoints: 3, icon: TV_ICONS.pitchfork },
    { id: 'pitchfork', label: 'Pitchfork', section: 'PITCHFORKS & GANN', slotId: 'fib', mode: 'points', neededPoints: 3, icon: TV_ICONS.pitchfork },
    { id: 'gann-box', label: 'Gann Box', section: 'PITCHFORKS & GANN', slotId: 'fib', mode: 'points', neededPoints: 2, icon: TV_ICONS.gannBox },
    { id: 'gann-square-fixed', label: 'Gann Square Fixed', section: 'PITCHFORKS & GANN', slotId: 'fib', mode: 'points', neededPoints: 2, icon: TV_ICONS.gannBox },
    { id: 'gann-square', label: 'Gann Square', section: 'PITCHFORKS & GANN', slotId: 'fib', mode: 'points', neededPoints: 2, icon: TV_ICONS.gannBox },
    { id: 'gann-fan', label: 'Gann Fan', section: 'PITCHFORKS & GANN', slotId: 'fib', mode: 'points', neededPoints: 2, icon: TV_ICONS.gannFan },
  ],
  patterns: [
    { id: 'xabcd-pattern', label: 'XABCD Pattern', section: 'CHART PATTERNS', slotId: 'patterns', mode: 'points', neededPoints: 5, icon: TV_ICONS.pattern },
    { id: 'cypher-pattern', label: 'Cypher Pattern', section: 'CHART PATTERNS', slotId: 'patterns', mode: 'points', neededPoints: 5, icon: TV_ICONS.pattern },
    { id: 'head-and-shoulders', label: 'Head and Shoulders', section: 'CHART PATTERNS', slotId: 'patterns', mode: 'points', neededPoints: 7, icon: TV_ICONS.headShoulders },
    { id: 'abcd-pattern', label: 'ABCD Pattern', section: 'CHART PATTERNS', slotId: 'patterns', mode: 'points', neededPoints: 4, icon: TV_ICONS.pattern },
    { id: 'triangle-pattern', label: 'Triangle Pattern', section: 'CHART PATTERNS', slotId: 'patterns', mode: 'points', neededPoints: 4, icon: TV_ICONS.triangle },
    { id: 'three-drives', label: 'Three Drives Pattern', section: 'CHART PATTERNS', slotId: 'patterns', mode: 'points', neededPoints: 7, icon: TV_ICONS.headShoulders },
    { id: 'elliott-impulse', label: 'Elliott Impulse Wave (12345)', section: 'ELLIOTT WAVES', slotId: 'patterns', mode: 'points', neededPoints: 6, icon: TV_ICONS.elliott },
    { id: 'elliott-correction', label: 'Elliott Correction Wave (ABC)', section: 'ELLIOTT WAVES', slotId: 'patterns', mode: 'points', neededPoints: 4, icon: TV_ICONS.elliott },
    { id: 'elliott-triangle', label: 'Elliott Triangle Wave (ABCDE)', section: 'ELLIOTT WAVES', slotId: 'patterns', mode: 'points', neededPoints: 6, icon: TV_ICONS.elliott },
    { id: 'elliott-double-combo', label: 'Elliott Double Combo Wave (WXY)', section: 'ELLIOTT WAVES', slotId: 'patterns', mode: 'points', neededPoints: 4, icon: TV_ICONS.elliott },
    { id: 'elliott-triple-combo', label: 'Elliott Triple Combo Wave (WXYXZ)', section: 'ELLIOTT WAVES', slotId: 'patterns', mode: 'points', neededPoints: 6, icon: TV_ICONS.elliott },
    { id: 'cyclic-lines', label: 'Cyclic Lines', section: 'CYCLES', slotId: 'patterns', mode: 'points', neededPoints: 2, icon: TV_ICONS.fibTimezone },
    { id: 'time-cycles', label: 'Time Cycles', section: 'CYCLES', slotId: 'patterns', mode: 'points', neededPoints: 2, icon: TV_ICONS.curve },
    { id: 'sine-line', label: 'Sine Line', section: 'CYCLES', slotId: 'patterns', mode: 'points', neededPoints: 2, icon: TV_ICONS.curve },
  ],
  forecast: [
    { id: 'long-position', label: 'Long Position', section: 'FORECASTING', slotId: 'forecast', mode: 'position', neededPoints: 1, icon: TV_ICONS.longPosition },
    { id: 'short-position', label: 'Short Position', section: 'FORECASTING', slotId: 'forecast', mode: 'position', neededPoints: 1, icon: TV_ICONS.shortPosition },
    { id: 'forecast', label: 'Forecast', section: 'FORECASTING', slotId: 'forecast', mode: 'points', neededPoints: 2, icon: TV_ICONS.curve },
    { id: 'bars-pattern', label: 'Bars Pattern', section: 'FORECASTING', slotId: 'forecast', mode: 'points', neededPoints: 3, icon: TV_ICONS.barsPattern },
    { id: 'ghost-feed', label: 'Ghost Feed', section: 'FORECASTING', slotId: 'forecast', mode: 'points', neededPoints: 2, icon: TV_ICONS.barsPattern },
    { id: 'projection', label: 'Sector / Projection', section: 'FORECASTING', slotId: 'forecast', mode: 'points', neededPoints: 3, icon: TV_ICONS.gannFan },
    { id: 'anchored-vwap', label: 'Anchored VWAP', section: 'VOLUME-BASED', slotId: 'forecast', mode: 'points', neededPoints: 1, icon: TV_ICONS.curve },
    { id: 'frvp', label: 'Fixed Range Volume Profile', section: 'VOLUME-BASED', slotId: 'forecast', mode: 'points', neededPoints: 2, icon: TV_ICONS.fib },
    { id: 'anchored-vp', label: 'Anchored Volume Profile', section: 'VOLUME-BASED', slotId: 'forecast', mode: 'points', neededPoints: 1, icon: TV_ICONS.fib },
    { id: 'price-range', label: 'Price Range', section: 'MEASURERS', slotId: 'forecast', mode: 'points', neededPoints: 2, icon: TV_ICONS.rangeBox },
    { id: 'date-range', label: 'Date Range', section: 'MEASURERS', slotId: 'forecast', mode: 'points', neededPoints: 2, icon: TV_ICONS.rangeBox },
    { id: 'date-price-range', label: 'Date and Price Range', section: 'MEASURERS', slotId: 'forecast', mode: 'points', neededPoints: 2, icon: TV_ICONS.rangeBox },
  ],
  shapes: [
    { id: 'brush', label: 'Brush', section: 'BRUSHES', slotId: 'shapes', mode: 'freehand', icon: TV_ICONS.brush },
    { id: 'highlighter', label: 'Highlighter', section: 'BRUSHES', slotId: 'shapes', mode: 'freehand', icon: TV_ICONS.highlighter },
    { id: 'arrow-marker', label: 'Arrow Marker', section: 'ARROWS', slotId: 'shapes', mode: 'points', neededPoints: 2, icon: TV_ICONS.arrowLine },
    { id: 'arrow-line', label: 'Arrow', section: 'ARROWS', slotId: 'shapes', mode: 'points', neededPoints: 2, icon: TV_ICONS.arrowLine },
    { id: 'arrow-up', label: 'Arrow Mark Up', section: 'ARROWS', slotId: 'shapes', mode: 'points', neededPoints: 1, icon: TV_ICONS.arrowUp },
    { id: 'arrow-down', label: 'Arrow Mark Down', section: 'ARROWS', slotId: 'shapes', mode: 'points', neededPoints: 1, icon: TV_ICONS.arrowDown },
    { id: 'rectangle', label: 'Rectangle', section: 'SHAPES', shortcut: '⌥ ⇧ R', slotId: 'shapes', mode: 'points', neededPoints: 2, icon: TV_ICONS.rectangle },
    { id: 'rotated-rect', label: 'Rotated Rectangle', section: 'SHAPES', slotId: 'shapes', mode: 'points', neededPoints: 3, icon: TV_ICONS.rectangle },
    { id: 'path', label: 'Path', section: 'SHAPES', slotId: 'shapes', mode: 'poly', icon: TV_ICONS.polyPath },
    { id: 'circle', label: 'Circle', section: 'SHAPES', slotId: 'shapes', mode: 'points', neededPoints: 2, icon: TV_ICONS.circle },
    { id: 'ellipse', label: 'Ellipse', section: 'SHAPES', slotId: 'shapes', mode: 'points', neededPoints: 2, icon: TV_ICONS.ellipse },
    { id: 'polyline', label: 'Polyline', section: 'SHAPES', slotId: 'shapes', mode: 'poly', icon: TV_ICONS.polyPath },
    { id: 'triangle-shape', label: 'Triangle', section: 'SHAPES', slotId: 'shapes', mode: 'points', neededPoints: 3, icon: TV_ICONS.triangle },
    { id: 'arc', label: 'Arc', section: 'SHAPES', slotId: 'shapes', mode: 'points', neededPoints: 3, icon: TV_ICONS.curve },
    { id: 'curve', label: 'Curve', section: 'SHAPES', slotId: 'shapes', mode: 'points', neededPoints: 3, icon: TV_ICONS.curve },
    { id: 'double-curve', label: 'Double Curve', section: 'SHAPES', slotId: 'shapes', mode: 'points', neededPoints: 2, icon: TV_ICONS.curve },
  ],
  annotations: [
    { id: 'text', label: 'Text', section: 'TEXT & NOTES', slotId: 'annotations', mode: 'points', neededPoints: 1, opensTextEditor: true, defaultText: 'Text', icon: TV_ICONS.text },
    { id: 'anchored-text', label: 'Anchored Text', section: 'TEXT & NOTES', slotId: 'annotations', mode: 'viewport', neededPoints: 1, opensTextEditor: true, defaultText: 'Anchored Text', icon: TV_ICONS.anchoredText },
    { id: 'note', label: 'Note', section: 'TEXT & NOTES', slotId: 'annotations', mode: 'points', neededPoints: 1, opensTextEditor: true, defaultText: 'Chart Note', icon: TV_ICONS.callout },
    { id: 'anchored-note', label: 'Anchored Note', section: 'TEXT & NOTES', slotId: 'annotations', mode: 'viewport', neededPoints: 1, opensTextEditor: true, defaultText: 'Pinned Note', icon: TV_ICONS.anchoredText },
    { id: 'price-note', label: 'Price Note', section: 'TEXT & NOTES', slotId: 'annotations', mode: 'points', neededPoints: 2, opensTextEditor: true, defaultText: 'Key Liquidity Zone', icon: TV_ICONS.priceLabel },
    { id: 'table-box', label: 'Table', section: 'TEXT & NOTES', slotId: 'annotations', mode: 'points', neededPoints: 1, opensTextEditor: true, defaultText: 'Setup | Bullish\nTarget | +2.5R', icon: TV_ICONS.gannBox },
    { id: 'callout', label: 'Callout', section: 'CALLOUTS & MARKERS', slotId: 'annotations', mode: 'points', neededPoints: 2, opensTextEditor: true, defaultText: 'Key Level', icon: TV_ICONS.callout },
    { id: 'comment', label: 'Comment', section: 'CALLOUTS & MARKERS', slotId: 'annotations', mode: 'points', neededPoints: 1, opensTextEditor: true, defaultText: 'Watch breakout', icon: TV_ICONS.callout },
    { id: 'price-label', label: 'Price Label', section: 'CALLOUTS & MARKERS', slotId: 'annotations', mode: 'points', neededPoints: 1, icon: TV_ICONS.priceLabel },
    { id: 'signpost', label: 'Signpost', section: 'CALLOUTS & MARKERS', slotId: 'annotations', mode: 'points', neededPoints: 1, opensTextEditor: true, defaultText: 'BOS', icon: TV_ICONS.flagMark },
    { id: 'pin', label: 'Pin', section: 'CALLOUTS & MARKERS', slotId: 'annotations', mode: 'points', neededPoints: 1, icon: TV_ICONS.pin },
    { id: 'flag-mark', label: 'Flag Mark', section: 'CALLOUTS & MARKERS', slotId: 'annotations', mode: 'points', neededPoints: 1, icon: TV_ICONS.flagMark },
  ],
};

export const DIRECT_SUB_TOOLS: Record<'icon-stamp' | 'measure' | 'zoom-in', SubToolMeta> = {
  'icon-stamp': {
    id: 'icon-stamp',
    label: 'Icon',
    slotId: 'icons',
    mode: 'points',
    neededPoints: 1,
    icon: TV_ICONS.iconSmile,
  },
  measure: {
    id: 'measure',
    label: 'Measure',
    shortcut: 'Shift + Click',
    slotId: 'measure',
    mode: 'points',
    neededPoints: 2,
    icon: TV_ICONS.measure,
  },
  'zoom-in': {
    id: 'zoom-in',
    label: 'Zoom In',
    slotId: 'zoom',
    icon: TV_ICONS.zoomIn,
  },
};

export const ALL_SUB_TOOLS_MAP: Record<string, SubToolMeta> = (() => {
  const map: Record<string, SubToolMeta> = { ...DIRECT_SUB_TOOLS };
  Object.values(SUB_TOOLS_BY_SLOT).forEach((arr) => {
    arr?.forEach((item) => {
      map[item.id] = item;
    });
  });
  return map;
})();

export interface LeftRailSlotDef {
  slotId: LeftSlotId;
  group: 1 | 2 | 3 | 4;
  defaultToolId?: ActiveToolId;
  label: string;
  flyoutLabel?: string;
  defaultIcon: React.ReactNode;
}

export const LEFT_RAIL_SLOTS: LeftRailSlotDef[] = [
  { slotId: 'cursors', group: 1, defaultToolId: 'crosshair', label: 'Cross', flyoutLabel: 'Cursors', defaultIcon: TV_ICONS.cross },
  { slotId: 'trend', group: 1, defaultToolId: 'trendline', label: 'Trend Line', flyoutLabel: 'Trend line tools', defaultIcon: TV_ICONS.trendline },
  { slotId: 'fib', group: 1, defaultToolId: 'fib-retracement', label: 'Fib Retracement', flyoutLabel: 'Gann and Fibonacci tools', defaultIcon: TV_ICONS.fib },
  { slotId: 'patterns', group: 1, defaultToolId: 'xabcd-pattern', label: 'XABCD Pattern', flyoutLabel: 'Patterns', defaultIcon: TV_ICONS.pattern },
  { slotId: 'forecast', group: 1, defaultToolId: 'long-position', label: 'Long Position', flyoutLabel: 'Forecasting and measurement tools', defaultIcon: TV_ICONS.longPosition },
  { slotId: 'shapes', group: 1, defaultToolId: 'brush', label: 'Brush', flyoutLabel: 'Geometric shapes', defaultIcon: TV_ICONS.brush },
  { slotId: 'annotations', group: 1, defaultToolId: 'text', label: 'Text', flyoutLabel: 'Annotation tools', defaultIcon: TV_ICONS.text },
  { slotId: 'icons', group: 1, defaultToolId: 'icon-stamp', label: 'Icon', flyoutLabel: 'Icons', defaultIcon: TV_ICONS.iconSmile },
  { slotId: 'measure', group: 2, defaultToolId: 'measure', label: 'Measure', defaultIcon: TV_ICONS.measure },
  { slotId: 'zoom', group: 2, defaultToolId: 'zoom-in', label: 'Zoom In', defaultIcon: TV_ICONS.zoomIn },
  {
    slotId: 'magnet',
    group: 3,
    label: 'Magnet Mode snaps drawings placed near price bars to the closest OHLC value',
    flyoutLabel: 'Magnets',
    defaultIcon: TV_ICONS.weakMagnet,
  },
  { slotId: 'stay-draw', group: 3, label: 'Stay in Drawing Mode', defaultIcon: TV_ICONS.stayDraw },
  { slotId: 'lock', group: 3, label: 'Lock all drawings', defaultIcon: TV_ICONS.lock },
  { slotId: 'hide', group: 3, label: 'Hide all drawings', flyoutLabel: 'Hide options', defaultIcon: TV_ICONS.hideEye },
  { slotId: 'trash', group: 4, label: 'Remove 0 drawings', flyoutLabel: 'Remove options', defaultIcon: TV_ICONS.trash },
];

/* ==========================================================================
   Emojis, Stickers & Trading Icons Picker Catalog (Slot 8)
   ========================================================================== */

export interface IconPickerCategory {
  id: 'trading' | 'signals' | 'emojis' | 'badges';
  label: string;
  items: { glyph: string; name: string }[];
}

export const ICON_PICKER_CATEGORIES: IconPickerCategory[] = [
  {
    id: 'trading',
    label: 'Trading',
    items: [
      { glyph: '🎯', name: 'target profit' },
      { glyph: '🚀', name: 'rocket breakout bull' },
      { glyph: '🐂', name: 'bullish market' },
      { glyph: '🐻', name: 'bearish market' },
      { glyph: '💰', name: 'money bag liquidity' },
      { glyph: '💎', name: 'diamond hands hold' },
      { glyph: '📈', name: 'chart up trend' },
      { glyph: '📉', name: 'chart down dump' },
      { glyph: '⚡', name: 'flash momentum spike' },
      { glyph: '🔥', name: 'hot volume surge' },
      { glyph: '🏦', name: 'central bank fed' },
      { glyph: '🐋', name: 'whale order block' },
      { glyph: '🛡️', name: 'stop loss shield' },
      { glyph: '⚖️', name: 'equilibrium balance' },
      { glyph: '🧲', name: 'liquidity magnet' },
      { glyph: '🔔', name: 'alert trigger bell' },
    ],
  },
  {
    id: 'signals',
    label: 'Signals',
    items: [
      { glyph: '⬆️', name: 'up buy long' },
      { glyph: '⬇️', name: 'down sell short' },
      { glyph: '↗️', name: 'bullish continuation' },
      { glyph: '↘️', name: 'bearish continuation' },
      { glyph: '✅', name: 'confirmed entry' },
      { glyph: '❌', name: 'invalidated stop' },
      { glyph: '⚠️', name: 'caution news risk' },
      { glyph: '🛑', name: 'stop resistance' },
      { glyph: '🟢', name: 'green buy dot' },
      { glyph: '🔴', name: 'red sell dot' },
      { glyph: '🔵', name: 'blue pivot dot' },
      { glyph: '🟡', name: 'yellow watch dot' },
      { glyph: '⭐', name: 'key setup star' },
      { glyph: '📌', name: 'pin anchor' },
      { glyph: '🚩', name: 'red flag reversal' },
      { glyph: '🏁', name: 'take profit finish' },
    ],
  },
  {
    id: 'emojis',
    label: 'Emojis',
    items: [
      { glyph: '😀', name: 'smile happy' },
      { glyph: '😎', name: 'cool confident' },
      { glyph: '🤔', name: 'thinking consolidate' },
      { glyph: '👀', name: 'eyes watching level' },
      { glyph: '🤯', name: 'mind blown squeeze' },
      { glyph: '🥳', name: 'celebrate win' },
      { glyph: '😱', name: 'panic crash' },
      { glyph: '🧠', name: 'smart money' },
      { glyph: '👑', name: 'king high' },
      { glyph: '🦁', name: 'lion leader' },
      { glyph: '🦅', name: 'hawkish fed' },
      { glyph: '🕊️', name: 'dovish fed' },
      { glyph: '⏳', name: 'hourglass patience' },
      { glyph: '💡', name: 'trade idea' },
      { glyph: '🔑', name: 'key support level' },
      { glyph: '🏆', name: 'trophy target hit' },
    ],
  },
  {
    id: 'badges',
    label: 'Marks',
    items: [
      { glyph: '①', name: 'wave one 1' },
      { glyph: '②', name: 'wave two 2' },
      { glyph: '③', name: 'wave three 3' },
      { glyph: '④', name: 'wave four 4' },
      { glyph: '⑤', name: 'wave five 5' },
      { glyph: 'Ⓐ', name: 'wave a' },
      { glyph: 'Ⓑ', name: 'wave b' },
      { glyph: 'Ⓒ', name: 'wave c' },
      { glyph: '⊕', name: 'crosshair target' },
      { glyph: '⊗', name: 'cancel cross' },
      { glyph: '▲', name: 'triangle up' },
      { glyph: '▼', name: 'triangle down' },
      { glyph: '◆', name: 'diamond pivot' },
      { glyph: '★', name: 'solid star' },
      { glyph: '₿', name: 'bitcoin symbol' },
      { glyph: '$', name: 'dollar usd' },
    ],
  },
];
