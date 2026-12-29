import React, { useState } from 'react';

/* ==========================================================================
   Verbatim Live https://my.xm.com/markets Candle & Chart Types Catalog
   - All 17 chart types across 5 divided sections
   - Verbatim 28x28 TradingView SVGs extracted directly from live XM DOM
   - Top-toolbar active icon + ☆/★ Pinned Favorites button strip + 208px #262626 menu
   - 420px 5-Tab TradingView Settings Dialog (Adaptive Symbol Tab)
   ========================================================================== */

export type ChartStyleMode =
  | 'bars'
  | 'candles'
  | 'hollow'
  | 'hlc-bars'
  | 'line'
  | 'line-markers'
  | 'step-line'
  | 'area'
  | 'hlc-area'
  | 'baseline'
  | 'columns'
  | 'high-low'
  | 'heikin'
  | 'renko'
  | 'line-break'
  | 'kagi'
  | 'pnf';

export type PriceSourceMode = 'close' | 'open' | 'high' | 'low' | 'hl2' | 'hlc3' | 'ohlc4';

export interface ChartStyleMeta {
  id: ChartStyleMode;
  label: string;
  section: 1 | 2 | 3 | 4 | 5;
  icon: React.ReactNode;
}

export interface SymbolStyleSettings {
  colorBasedOnPrevClose: boolean;
  showBody: boolean;
  bodyUpColor: string;
  bodyDownColor: string;
  showBorders: boolean;
  borderUpColor: string;
  borderDownColor: string;
  showWicks: boolean;
  wickUpColor: string;
  wickDownColor: string;
  thinBars: boolean;
  hlcBarColor: string;
  priceSource: PriceSourceMode;
  lineColor: string;
  lineGradientEndColor: string;
  lineUseGradient: boolean;
  lineWidth: 1 | 2 | 3 | 4;
  areaLineColor: string;
  areaShowFill: boolean;
  areaLineWidth: 1 | 2 | 3 | 4;
  hlcHighColor: string;
  hlcLowColor: string;
  hlcCloseColor: string;
  hlcShowFill: boolean;
  baselineTopColor: string;
  baselineBottomColor: string;
  baselineFillTop: boolean;
  baselineFillBottom: boolean;
  baselinePercent: number;
  columnUpColor: string;
  columnDownColor: string;
  highLowColor: string;
  lineBreakCount: number;
  pnfReversalBoxes: number;
  precisionMode: 'default' | '0' | '1' | '2' | '3' | '4' | '5';
}

export type ChartScaleMode = 'normal' | 'percent' | 'indexed100' | 'log';

export interface ChartDisplaySettings {
  showGrid: boolean;
  showPriceLine: boolean;
  showSymbolTitle: boolean;
  showOhlcLegend: boolean;
  showBarChange: boolean;
  showVolumeInStatus: boolean;
  showIndicatorTitles: boolean;
  showIndicatorInputs: boolean;
  showIndicatorValues: boolean;
  showBuySellButtons: boolean;
  // Scales & Lines
  invertScale: boolean;
  lockPriceToBarRatio: boolean;
  scalePlacement: 'right' | 'left';
  showPlusButton: boolean;
  showCountdown: boolean;
  showBidAskLines: boolean;
  showHighLowLines: boolean;
  // Canvas
  canvasBgType: 'solid' | 'gradient';
  canvasBgColor: string;
  canvasBgGradientEnd: string;
  vertGridColor: string;
  horzGridColor: string;
  crosshairColor: string;
  showWatermark: boolean;
  marginTopPct: number;
  marginBottomPct: number;
  rightOffsetBars: number;
  // Trading & Events
  showPositionsOrdersOnChart: boolean;
  draggableTradingLines: boolean;
  showPnlOnChart: boolean;
  showAlertLines: boolean;
  showTimelineEvents: boolean;
  timezoneId: string;
}

export const DEFAULT_SYMBOL_STYLE_SETTINGS: SymbolStyleSettings = {
  colorBasedOnPrevClose: false,
  showBody: true,
  bodyUpColor: '#089981',
  bodyDownColor: '#f23645',
  showBorders: true,
  borderUpColor: '#089981',
  borderDownColor: '#f23645',
  showWicks: true,
  wickUpColor: '#089981',
  wickDownColor: '#f23645',
  thinBars: false,
  hlcBarColor: '#2962ff',
  priceSource: 'close',
  lineColor: '#aa26f5',
  lineGradientEndColor: '#2962ff',
  lineUseGradient: true,
  lineWidth: 2,
  areaLineColor: '#45cc75',
  areaShowFill: true,
  areaLineWidth: 2,
  hlcHighColor: '#089981',
  hlcLowColor: '#f23645',
  hlcCloseColor: '#787b86',
  hlcShowFill: true,
  baselineTopColor: '#089981',
  baselineBottomColor: '#f23645',
  baselineFillTop: true,
  baselineFillBottom: true,
  baselinePercent: 50,
  columnUpColor: '#089981',
  columnDownColor: '#f23645',
  highLowColor: '#2962ff',
  lineBreakCount: 3,
  pnfReversalBoxes: 3,
  precisionMode: 'default',
};

export const DEFAULT_CHART_DISPLAY_SETTINGS: ChartDisplaySettings = {
  showGrid: true,
  showPriceLine: true,
  showSymbolTitle: true,
  showOhlcLegend: true,
  showBarChange: true,
  showVolumeInStatus: false,
  showIndicatorTitles: true,
  showIndicatorInputs: true,
  showIndicatorValues: true,
  showBuySellButtons: true,
  invertScale: false,
  lockPriceToBarRatio: false,
  scalePlacement: 'right',
  showPlusButton: true,
  showCountdown: false,
  showBidAskLines: false,
  showHighLowLines: false,
  canvasBgType: 'solid',
  canvasBgColor: '#0f172a',
  canvasBgGradientEnd: '#090d16',
  vertGridColor: '#1a2438',
  horzGridColor: '#1a2438',
  crosshairColor: '#9ba0aa',
  showWatermark: false,
  marginTopPct: 5,
  marginBottomPct: 5,
  rightOffsetBars: 11,
  showPositionsOrdersOnChart: true,
  draggableTradingLines: true,
  showPnlOnChart: true,
  showAlertLines: true,
  showTimelineEvents: false,
  timezoneId: 'ath',
};

/* --- All 17 Verbatim 28x28 TradingView Chart Style SVGs from live https://my.xm.com/markets --- */
export const CHART_STYLE_SECTIONS: ChartStyleMeta[][] = [
  // Section 1: Bars, Candles, Hollow candles, HLC bars
  [
    {
      id: 'bars',
      label: 'Bars',
      section: 1,
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
          <path d="M19 6h-1v7h-3v1h3v8h1v-3h3v-1h-3V6ZM11 7h-1v13H7v1h3v2h1V10h3V9h-3V7Z" />
        </svg>
      ),
    },
    {
      id: 'candles',
      label: 'Candles',
      section: 1,
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
          <path d="M17 11v6h3v-6h-3zm-.5-1h4a.5.5 0 0 1 .5.5v7a.5.5 0 0 1-.5.5h-4a.5.5 0 0 1-.5-.5v-7a.5.5 0 0 1 .5-.5z" />
          <path d="M18 7h1v3.5h-1zm0 10.5h1V21h-1z" />
          <path d="M9 8v12h3V8H9zm-.5-1h4a.5.5 0 0 1 .5.5v13a.5.5 0 0 1-.5.5h-4a.5.5 0 0 1-.5-.5v-13a.5.5 0 0 1 .5-.5z" />
          <path d="M10 4h1v3.5h-1zm0 16.5h1V24h-1z" />
        </svg>
      ),
    },
    {
      id: 'hollow',
      label: 'Hollow candles',
      section: 1,
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
          <path d="M17 11v6h3v-6h-3zm-.5-1h4a.5.5 0 0 1 .5.5v7a.5.5 0 0 1-.5.5h-4a.5.5 0 0 1-.5-.5v-7a.5.5 0 0 1 .5-.5z" />
          <path d="M18 7h1v3.5h-1zm0 10.5h1V21h-1z" />
          <path d="M9 8v11h3V8H9zm-.5-1h4a.5.5 0 0 1 .5.5v12a.5.5 0 0 1-.5.5h-4a.5.5 0 0 1-.5-.5v-12a.5.5 0 0 1 .5-.5z" />
          <path d="M10 4h1v5h-1zm0 14h1v5h-1zM8.5 9H10v1H8.5zM11 9h1.5v1H11zm-1 1h1v1h-1zm-1.5 1H10v1H8.5zm2.5 0h1.5v1H11zm-1 1h1v1h-1zm-1.5 1H10v1H8.5zm2.5 0h1.5v1H11zm-1 1h1v1h-1zm-1.5 1H10v1H8.5zm2.5 0h1.5v1H11zm-1 1h1v1h-1zm-1.5 1H10v1H8.5zm2.5 0h1.5v1H11z" />
        </svg>
      ),
    },
    {
      id: 'hlc-bars',
      label: 'HLC bars',
      section: 1,
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
          <path d="M19 6h-1v16h1v-3h3v-1h-3V6ZM11 7h-1v16h1V10h3V9h-3V7Z" />
        </svg>
      ),
    },
  ],
  // Section 2: Line, Line with markers, Step line
  [
    {
      id: 'line',
      label: 'Line',
      section: 2,
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
          <path d="m25.39 7.31-8.83 10.92-6.02-5.47-7.16 8.56-.76-.64 7.82-9.36 6 5.45L24.61 6.7l.78.62Z" />
        </svg>
      ),
    },
    {
      id: 'line-markers',
      label: 'Line with markers',
      section: 2,
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
          <path
            fillRule="evenodd"
            d="m18.43 15.91 6.96-8.6-.78-.62-6.96 8.6a2.49 2.49 0 0 0-2.63.2l-2.21-2.02A2.5 2.5 0 0 0 10.5 10a2.5 2.5 0 1 0 1.73 4.3l2.12 1.92a2.5 2.5 0 1 0 4.08-.31ZM10.5 14a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm7.5 3.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z"
          />
          <path d="M8.37 13.8c.17.3.4.54.68.74l-5.67 6.78-.76-.64 5.75-6.88Z" />
        </svg>
      ),
    },
    {
      id: 'step-line',
      label: 'Step line',
      section: 2,
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
          <path d="M19 5h5v1h-4v13h-6v-7h-4v12H5v-1h4V11h6v7h4V5Z" />
        </svg>
      ),
    },
  ],
  // Section 3: Area, HLC area, Baseline
  [
    {
      id: 'area',
      label: 'Area',
      section: 3,
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
          <path
            fillRule="evenodd"
            d="m25.35 5.35-9.5 9.5-.35.36-.35-.36-4.65-4.64-8.15 8.14-.7-.7 8.5-8.5.35-.36.35.36 4.65 4.64 9.15-9.14.7.7ZM2 21h1v1H2v-1Zm2-1H3v1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h-1v-1h1v-1h-1v-1h1v-1h-1v-1h1v-1h-1v-1h1v-1h-1v-1h1v-1h-1v-1h1V9h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v1H9v1H8v1H7v1H6v1H5v1H4v1Zm1 0v1H4v-1h1Zm1 0H5v-1h1v1Zm1 0v1H6v-1h1Zm0-1H6v-1h1v1Zm1 0H7v1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v1h1v-1h1v-1h-1v-1h1v-1h-1v-1h1v-1h-1v-1h1v-1h-1v-1h1v-1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v1H9v1H8v1H7v1h1v1Zm1 0v1H8v-1h1Zm0-1H8v-1h1v1Zm1 0H9v1h1v1h1v-1h1v1h1v-1h1v1h1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v1H9v1h1v1Zm1 0v1h-1v-1h1Zm0-1v-1h-1v1h1Zm0 0v1h1v1h1v-1h-1v-1h-1Zm6 2v-1h1v1h-1Zm2 0v1h-1v-1h1Zm0-1h-1v-1h1v1Zm1 0h-1v1h1v1h1v-1h1v1h1v-1h-1v-1h1v-1h-1v-1h1v-1h-1v-1h1v-1h-1v1h-1v1h-1v1h-1v1h1v1Zm1 0h-1v1h1v-1Zm0-1h1v1h-1v-1Zm0-1h1v-1h-1v1Zm0 0v1h-1v-1h1Zm-4 3v1h-1v-1h1Z"
          />
        </svg>
      ),
    },
    {
      id: 'hlc-area',
      label: 'HLC area',
      section: 3,
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
          <path
            fillRule="evenodd"
            d="M22 3h1v1h-1V3Zm0 2V4h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1V9h-1V8h-1V7h-1V6h-1V5h-1v1H9v1H8v1H7v1H6v1H5v1H4v1h1v1H4v1h1v-1h1v-1h1v-1h1v-1h1V9h1V8h1v1h1v1h1v1h1v1h1v1h1v-1h1v-1h1v-1h1V9h1V8h1V7h1V6h1V5h-1Zm-1 1V5h1v1h-1Zm-1 1V6h1v1h-1Zm-1 1V7h1v1h-1Zm-1 1V8h1v1h-1Zm-1 1V9h1v1h-1Zm-1 1v-1h1v1h-1Zm-1 0v-1h-1V9h-1V8h-1V7h-1V6h-1v1H9v1H8v1H7v1H6v1H5v1h1v-1h1v-1h1V9h1V8h1V7h1v1h1v1h1v1h1v1h1Zm0 0h1v1h-1v-1Zm.84 6.37 7.5-7-.68-.74-7.15 6.67-4.66-4.65-.33-.34-.36.32-5.5 5 .68.74 5.14-4.68 4.67 4.66.34.35.35-.33ZM6 23H5v1h1v-1Zm0-1H5v-1h1v1Zm1 0v1H6v-1h1Zm0-1H6v-1h1v1Zm1 0v1H7v-1h1Zm0-1H7v-1h1v1Zm1 0v1H8v-1h1Zm0-1H8v-1h1v1Zm1 0v1H9v-1h1Zm0-1H9v-1h1v1Zm1 0h-1v1h1v1h1v1h1v1h1v1h1v1h1v-1h1v-1h1v-1h1v-1h1v-1h1v-1h1v-1h1v-1h1v-1h-1v-1h1v-1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v1h1v1Zm0 0h1v1h-1v-1Zm2 2v1h1v1h1v1h1v-1h1v-1h1v-1h1v-1h1v-1h1v-1h1v-1h1v-1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1Zm0 0v-1h-1v1h1Z"
          />
        </svg>
      ),
    },
    {
      id: 'baseline',
      label: 'Baseline',
      section: 3,
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
          <path d="m10.49 7.55-.42.7-2.1 3.5.86.5 1.68-2.8 1.8 2.82.84-.54-2.23-3.5-.43-.68Zm12.32 4.72-.84-.54 2.61-4 .84.54-2.61 4Zm-5.3 6.3 1.2-1.84.84.54-1.63 2.5-.43.65-.41-.65-1.6-2.5.85-.54 1.17 1.85ZM4.96 16.75l.86.52-2.4 4-.86-.52 2.4-4ZM3 14v1h1v-1H3Zm2 0h1v1H5v-1Zm2 0v1h1v-1H7Zm2 0h1v1H9v-1Zm2 0v1h1v-1h-1Zm2 0h1v1h-1v-1Zm2 0v1h1v-1h-1Zm2 0h1v1h-1v-1Zm2 0v1h1v-1h-1Zm2 0h1v1h-1v-1Zm2 0v1h1v-1h-1Zm2 0h1v1h-1v-1Z" />
        </svg>
      ),
    },
  ],
  // Section 4: Columns, High-low
  [
    {
      id: 'columns',
      label: 'Columns',
      section: 4,
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
          <path
            fillRule="evenodd"
            d="M12 7v14h5V7h-5Zm4 1h-3v12h3V8ZM19 15v6h5v-6h-5Zm4 1h-3v4h3v-4ZM5 12h5v9H5v-9Zm1 1h3v7H6v-7Z"
          />
        </svg>
      ),
    },
    {
      id: 'high-low',
      label: 'High-low',
      section: 4,
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M7.5 7H7v14h5V7H7.5zM8 20V8h3v12H8zm7.5-11H15v10h5V9h-4.5zm.5 9v-8h3v8h-3z"
          />
        </svg>
      ),
    },
  ],
  // Section 5: Heikin Ashi, Renko, Line break, Kagi, Point & figure
  [
    {
      id: 'heikin',
      label: 'Heikin Ashi',
      section: 5,
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
          <path d="M9 8v12h3V8H9zm-1-.502C8 7.223 8.215 7 8.498 7h4.004c.275 0 .498.22.498.498v13.004a.493.493 0 0 1-.498.498H8.498A.496.496 0 0 1 8 20.502V7.498z" />
          <path d="M10 4h1v3.5h-1z" />
          <path d="M17 6v6h3V6h-3zm-1-.5c0-.276.215-.5.498-.5h4.004c.275 0 .498.23.498.5v7c0 .276-.215.5-.498.5h-4.004a.503.503 0 0 1-.498-.5v-7z" />
          <path d="M18 2h1v3.5h-1z" />
        </svg>
      ),
    },
    {
      id: 'renko',
      label: 'Renko',
      section: 5,
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
          <path d="M18 5v5h3V5h-3zm-1-1h5v7h-5V4zm-4 13h3v-5h-3v5zm-1-6h5v7h-5v-7zM8 24h3v-5H8v5zm-1-6h5v7H7v-7z" />
        </svg>
      ),
    },
    {
      id: 'line-break',
      label: 'Line break',
      section: 5,
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
          <path d="M18 24h3V12h-3v12zm-1-13h5v14h-5V11zm-4-8v7h3V3h-3zm-1-1h5v9h-5V2zM8 19h3v-7H8v7zm-1-8h5v9H7v-9z" />
        </svg>
      ),
    },
    {
      id: 'kagi',
      label: 'Kagi',
      section: 5,
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
          <path d="M11 5h3v12h5V8h3v13h1V7h-5v9h-3V4h-5v18H7v-5H6v6h5z" />
        </svg>
      ),
    },
    {
      id: 'pnf',
      label: 'Point & figure',
      section: 5,
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
          <path d="M14.5 16a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5zm0-1a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm0 7a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5zm0-1a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm3.293-15.5l4.707 4.707.707-.707L18.5 4.793z" />
          <path d="M18.5 10.207L23.207 5.5l-.707-.707L17.793 9.5zm-.707 1.293l4.707 4.707.707-.707-4.707-4.707z" />
          <path d="M18.5 16.207l4.707-4.707-.707-.707-4.707 4.707zM5.793 17.5l4.707 4.707.707-.707L6.5 16.793z" />
          <path d="M6.5 22.207l4.707-4.707-.707-.707L5.793 21.5zM5.793 5.5l4.707 4.707.707-.707L6.5 4.793z" />
          <path d="M6.5 10.207L11.207 5.5l-.707-.707L5.793 9.5zM5.793 11.5l4.707 4.707.707-.707L6.5 10.793z" />
          <path d="M6.5 16.207l4.707-4.707-.707-.707L5.793 15.5z" />
        </svg>
      ),
    },
  ],
];

export const ALL_CHART_STYLES: ChartStyleMeta[] = CHART_STYLE_SECTIONS.flat();

export const CHART_STYLE_MAP: Record<ChartStyleMode, ChartStyleMeta> = ALL_CHART_STYLES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ChartStyleMode, ChartStyleMeta>
);

const StarGlyphSvg: React.FC<{ filled: boolean }> = ({ filled }) => (
  <svg viewBox="0 0 18 18" className="w-[15px] h-[15px] block">
    {filled ? (
      <path
        fill="#f59e0b"
        d="M9 1.75l2.18 4.42 4.88.71-3.53 3.44.83 4.86L9 12.88l-4.36 2.3.83-4.86L1.94 6.88l4.88-.71L9 1.75z"
      />
    ) : (
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
        d="M9 2.2l2 4.06 4.48.65-3.24 3.16.77 4.46L9 12.42l-4.01 2.11.77-4.46L2.52 6.91 7 6.26 9 2.2z"
      />
    )}
  </svg>
);

/* ==========================================================================
   Top-Toolbar Candle Style Control + Pinned Favorites Strip + 208px #262626 Menu
   ========================================================================== */

export const TvCandleStyleToolbarControl: React.FC<{
  chartStyle: ChartStyleMode;
  favoriteStyles: ChartStyleMode[];
  isOpen: boolean;
  onToggleOpen: () => void;
  onSelectStyle: (mode: ChartStyleMode) => void;
  onToggleFavoriteStyle: (mode: ChartStyleMode) => void;
}> = ({
  chartStyle,
  favoriteStyles,
  isOpen,
  onToggleOpen,
  onSelectStyle,
  onToggleFavoriteStyle,
}) => {
  const activeMeta = CHART_STYLE_MAP[chartStyle] ?? CHART_STYLE_MAP.candles;
  const orderedFavs = ALL_CHART_STYLES.filter((s) => favoriteStyles.includes(s.id)).map(
    (s) => s.id
  );
  const hasFavs = orderedFavs.length > 0;
  const stripModes: ChartStyleMode[] = hasFavs
    ? orderedFavs.includes(chartStyle)
      ? orderedFavs
      : [...orderedFavs, chartStyle]
    : [];

  return (
    <div className="relative flex items-center">
      {!hasFavs ? (
        <button
          type="button"
          title={activeMeta.label}
          aria-label="Bar's style"
          onClick={onToggleOpen}
          className={`h-[30px] w-[34px] rounded-[4px] hover:bg-[#2a2a2a] flex items-center justify-center cursor-pointer transition-colors ${
            isOpen ? 'bg-[#303030] text-white' : 'text-[#d1d4dc] hover:text-white'
          }`}
        >
          {activeMeta.icon}
        </button>
      ) : (
        <div className="flex items-center gap-[1px]">
          {stripModes.map((mId) => {
            const meta = CHART_STYLE_MAP[mId];
            if (!meta) return null;
            const active = chartStyle === mId;
            return (
              <button
                key={mId}
                type="button"
                title={meta.label}
                aria-checked={active}
                onClick={() => onSelectStyle(mId)}
                className={`h-[30px] w-[30px] rounded-[4px] flex items-center justify-center cursor-pointer transition-colors ${
                  active
                    ? 'text-[#2962ff] bg-[#2a2a2a]/60'
                    : 'text-[#d1d4dc] hover:bg-[#2a2a2a] hover:text-white'
                }`}
              >
                {meta.icon}
              </button>
            );
          })}
          <button
            type="button"
            title="Bar's style"
            aria-label="Bar's style"
            onClick={onToggleOpen}
            className={`h-[30px] w-[20px] rounded-[4px] flex items-center justify-center cursor-pointer transition-colors ${
              isOpen
                ? 'bg-[#303030] text-white'
                : 'text-[#9ca3af] hover:bg-[#2a2a2a] hover:text-white'
            }`}
          >
            <svg viewBox="0 0 10 6" className="w-[8px] h-[5px] block" fill="none">
              <path
                d="M1 1l4 4 4-4"
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      )}

      {/* Verbatim 208px #262626 17-Item 5-Section Dropdown */}
      {isOpen && (
        <div className="absolute left-0 top-[34px] w-[208px] max-h-[calc(100vh-170px)] overflow-y-auto xm-scroll-container rounded-[6px] bg-[#262626] border border-[#383838] shadow-[0_12px_32px_rgba(0,0,0,0.68)] py-[6px] z-50 select-none">
          {CHART_STYLE_SECTIONS.map((sec, sIdx) => (
            <React.Fragment key={sIdx}>
              {sIdx > 0 && <div className="my-[6px] h-[1px] bg-[#363636]" />}
              {sec.map((opt) => {
                const active = chartStyle === opt.id;
                const starred = favoriteStyles.includes(opt.id);
                return (
                  <div
                    key={opt.id}
                    role="row"
                    aria-selected={active}
                    onClick={() => onSelectStyle(opt.id)}
                    className={`group w-full h-[38px] pl-[10px] pr-[8px] flex items-center justify-between cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#f2f2f2] text-[#131722] font-medium'
                        : 'text-[#e0e3eb] hover:bg-[#323232] hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-[10px] min-w-0">
                      <span className="shrink-0">{opt.icon}</span>
                      <span className="text-[13.5px] truncate">{opt.label}</span>
                    </div>
                    <button
                      type="button"
                      title={starred ? 'Remove from favorites' : 'Add to favorites'}
                      aria-label={starred ? 'Remove from favorites' : 'Add to favorites'}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavoriteStyle(opt.id);
                      }}
                      className={`w-[24px] h-[24px] rounded-[4px] flex items-center justify-center shrink-0 cursor-pointer transition-opacity ${
                        starred
                          ? 'opacity-100'
                          : active
                            ? 'opacity-0 group-hover:opacity-100 text-[#575757] hover:text-[#131722]'
                            : 'opacity-0 group-hover:opacity-100 text-[#8c8c8c] hover:text-white'
                      }`}
                    >
                      <StarGlyphSvg filled={starred} />
                    </button>
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
};

/* ==========================================================================
   420px 5-Tab TradingView Settings Dialog (Adaptive Symbol Tab, Dark Mode #262626)
   Matched 1:1 to step_391_shot_1_shot_5_settings_symbol_tab.png & step_391.json
   ========================================================================== */

type SettingsSidebarTab = 'symbol' | 'status' | 'scales' | 'canvas' | 'trading' | 'events';

const SWATCH_CHOICES = [
  '#089981',
  '#f23645',
  '#2962ff',
  '#aa26f5',
  '#45cc75',
  '#f59e0b',
  '#38bdf8',
  '#787b86',
  '#ffffff',
];

const ColorSwatchInput: React.FC<{
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
}> = ({ value, onChange, disabled }) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={`w-[28px] h-[28px] rounded-[5px] border border-[#4a4a4a] p-[3px] bg-[#1e1e1e] flex items-center justify-center ${
          disabled ? 'opacity-35 cursor-default' : 'cursor-pointer hover:border-[#787b86]'
        }`}
      >
        <span
          className="w-full h-full rounded-[3px] block"
          style={{ backgroundColor: value }}
        />
      </button>
      {open && !disabled && (
        <div className="absolute right-0 top-[32px] z-50 w-[166px] rounded-[5px] bg-[#1f1f1f] border border-[#383838] shadow-2xl p-[8px]">
          <div className="grid grid-cols-5 gap-[5px] mb-[6px]">
            {SWATCH_CHOICES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  onChange(c);
                  setOpen(false);
                }}
                className={`w-[24px] h-[24px] rounded-[4px] cursor-pointer ${
                  value.toLowerCase() === c.toLowerCase() ? 'ring-2 ring-white' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <label className="flex items-center justify-between text-[11.5px] text-[#b2b5be] cursor-pointer">
            <span>Custom</span>
            <input
              type="color"
              value={value}
              onChange={(e) => {
                onChange(e.target.value);
                setOpen(false);
              }}
              className="w-[24px] h-[20px] bg-transparent cursor-pointer"
            />
          </label>
        </div>
      )}
    </div>
  );
};

export const TvChartSettingsModal: React.FC<{
  chartStyle: ChartStyleMode;
  symbolSettings: SymbolStyleSettings;
  displaySettings: ChartDisplaySettings;
  scaleMode: ChartScaleMode;
  autoScale: boolean;
  onUpdateSymbolSettings: (next: SymbolStyleSettings) => void;
  onUpdateDisplaySettings: (next: ChartDisplaySettings) => void;
  onChangeScaleMode: (mode: ChartScaleMode) => void;
  onChangeAutoScale: (auto: boolean) => void;
  onClose: () => void;
}> = ({
  chartStyle,
  symbolSettings,
  displaySettings,
  scaleMode,
  autoScale,
  onUpdateSymbolSettings,
  onUpdateDisplaySettings,
  onChangeScaleMode,
  onChangeAutoScale,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsSidebarTab>('symbol');
  const [initialSnap] = useState(() => ({
    sym: { ...symbolSettings },
    disp: { ...displaySettings },
    scale: scaleMode,
    auto: autoScale,
  }));

  const styleMeta = CHART_STYLE_MAP[chartStyle] ?? CHART_STYLE_MAP.candles;
  const isCandleLike =
    chartStyle === 'candles' ||
    chartStyle === 'hollow' ||
    chartStyle === 'heikin' ||
    chartStyle === 'renko' ||
    chartStyle === 'line-break';
  const isLineLike =
    chartStyle === 'line' || chartStyle === 'line-markers' || chartStyle === 'step-line';

  const patchSym = (patch: Partial<SymbolStyleSettings>) =>
    onUpdateSymbolSettings({ ...symbolSettings, ...patch });
  const patchDisp = (patch: Partial<ChartDisplaySettings>) =>
    onUpdateDisplaySettings({ ...displaySettings, ...patch });

  const handleCancel = () => {
    onUpdateSymbolSettings(initialSnap.sym);
    onUpdateDisplaySettings(initialSnap.disp);
    onChangeScaleMode(initialSnap.scale);
    onChangeAutoScale(initialSnap.auto);
    onClose();
  };

  const handleResetDefaults = () => {
    onUpdateSymbolSettings({ ...DEFAULT_SYMBOL_STYLE_SETTINGS });
    onUpdateDisplaySettings({ ...DEFAULT_CHART_DISPLAY_SETTINGS });
    onChangeScaleMode('normal');
    onChangeAutoScale(true);
  };

  const sidebarTabs: { id: SettingsSidebarTab; label: string; icon: React.ReactNode }[] = [
    {
      id: 'symbol',
      label: 'Symbol',
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
          <path d="M12 7h-.75V4h-1.5v3H9a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h.75v3h1.5v-3H12a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1ZM9.5 19.5v-11h2v11h-2Zm8-3v-5h2v5h-2Zm.24-6.5H17a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h.75v3h1.5v-3H20a1 1 0 0 0 1-1v-6a1 1 0 0 0-1-1h-.76V7h-1.5v3Z" />
        </svg>
      ),
    },
    {
      id: 'status',
      label: 'Status line',
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
          <path
            fillRule="evenodd"
            d="M7 7h14a1 1 0 1 1 0 2H7a1 1 0 0 1 0-2ZM5 8c0-1.1.9-2 2-2h14a2 2 0 1 1 0 4H7a2 2 0 0 1-2-2Zm13 5H6v1h12v-1Zm0 4H6v1h12v-1ZM6 21h12v1H6v-1Z"
          />
        </svg>
      ),
    },
    {
      id: 'scales',
      label: 'Scales and lines',
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="none">
          <path
            stroke="currentColor"
            d="M10.5 20.5a2 2 0 1 1-2-2m2 2a2 2 0 0 0-2-2m2 2h14m-16-2v-14m16 16L21 17m3.5 3.5L21 24M8.5 4.5L12 8M8.5 4.5L5 8"
          />
        </svg>
      ),
    },
    {
      id: 'canvas',
      label: 'Canvas',
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
          <path d="M16.73 6.56a2.5 2.5 0 0 1 3.54 0l1.17 1.17a2.5 2.5 0 0 1 0 3.54l-.59.58-9 9-1 1-.14.15H6v-4.7l.15-.15 1-1 9-9 .58-.59Zm2.83.7a1.5 1.5 0 0 0-2.12 0l-.23.24 3.29 3.3.23-.24a1.5 1.5 0 0 0 0-2.12l-1.17-1.17Zm.23 4.24L16.5 8.2l-8.3 8.3 3.3 3.3 8.3-8.3Zm-9 9L7.5 17.2l-.5.5V21h3.3l.5-.5Z" />
        </svg>
      ),
    },
    {
      id: 'trading',
      label: 'Trading',
      icon: (
        <svg viewBox="0 0 28 28" className="w-[26px] h-[26px] block" fill="currentColor">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12.84 8.62c.39-.49 1.1-.54 1.57-.13l3.75 3.38.34.3.33-.3 3.76-3.38c.46-.41 1.18-.36 1.56.13.37.45.3 1.11-.14 1.49L18.5 14.84l-5.52-4.73a1.07 1.07 0 0 1-.14-1.49Zm2.24-.87a2.12 2.12 0 0 0-3.02.24 2.08 2.08 0 0 0 .27 2.88l5.84 5 .33.29.32-.28 5.84-5a2.08 2.08 0 0 0 .28-2.88 2.12 2.12 0 0 0-3.02-.25l-3.42 3.08-3.42-3.08Zm.08 11.13c-.39.48-1.1.54-1.57.13l-3.75-3.38-.34-.3-.33.3-3.76 3.38c-.46.41-1.18.35-1.56-.13a1.07 1.07 0 0 1 .14-1.5l5.51-4.72 5.52 4.73c.44.38.5 1.04.14 1.5Zm-2.24.87c.89.8 2.27.69 3.02-.25a2.08 2.08 0 0 0-.27-2.87l-5.84-5.01-.33-.28-.32.28-5.84 5a2.08 2.08 0 0 0-.28 2.88c.75.94 2.13 1.05 3.02.25l3.42-3.08 3.42 3.08Z"
          />
        </svg>
      ),
    },
    {
      id: 'events',
      label: 'Alerts & Events',
      icon: (
        <svg viewBox="0 0 28 28" className="w-[24px] h-[24px] block" fill="none">
          <path
            d="M15 4L8 15h5.5L13 24l7-11h-5.5L15 4Z"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      onMouseDown={(e) => e.stopPropagation()}
      onClick={handleCancel}
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/55 p-4 select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] rounded-[6px] bg-[#262626] border border-[#383838] shadow-[0_18px_48px_rgba(0,0,0,0.72)] overflow-hidden text-[#e0e3eb] flex flex-col"
      >
        {/* Header */}
        <div className="h-[52px] px-[20px] flex items-center justify-between border-b border-[#363636]">
          <span className="text-[18px] font-semibold text-white">Settings</span>
          <button
            type="button"
            aria-label="Close settings"
            onClick={handleCancel}
            className="w-[28px] h-[28px] rounded-[4px] hover:bg-[#323232] text-[#9ca3af] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <svg viewBox="0 0 18 18" className="w-[15px] h-[15px] block">
              <path
                stroke="currentColor"
                strokeWidth="1.3"
                d="m2.5 2.5 13 13m0-13-13 13"
              />
            </svg>
          </button>
        </div>

        {/* Main 2-Column Content (50px Icon Sidebar + Settings Panel) */}
        <div className="flex min-h-[340px] max-h-[410px]">
          <div
            role="toolbar"
            aria-orientation="vertical"
            className="w-[52px] shrink-0 border-r border-[#363636] py-[8px] flex flex-col items-center gap-[4px]"
          >
            {sidebarTabs.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  title={t.label}
                  onClick={() => setActiveTab(t.id)}
                  className={`relative w-[40px] h-[40px] rounded-[6px] flex items-center justify-center cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#363636] text-white'
                      : 'text-[#9ca3af] hover:bg-[#303030] hover:text-white'
                  }`}
                >
                  {t.icon}
                  {active && (
                    <span className="absolute right-[-6px] top-[8px] bottom-[8px] w-[2.5px] rounded-l bg-[#2962ff]" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex-1 p-[18px] overflow-y-auto xm-scroll-container space-y-[14px] text-[13.5px]">
            {activeTab === 'symbol' && (
              <>
                <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#8c8c8c]">
                  {styleMeta.label.toUpperCase()}
                </div>

                {/* Candle-like styles: Candles, Hollow candles, Heikin Ashi, Renko, Line break */}
                {isCandleLike && (
                  <div className="space-y-[12px]">
                    {(chartStyle === 'candles' || chartStyle === 'hollow') && (
                      <label className="flex items-center gap-[10px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={symbolSettings.colorBasedOnPrevClose}
                          onChange={(e) =>
                            patchSym({ colorBasedOnPrevClose: e.target.checked })
                          }
                          className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                        />
                        <span>Color bars based on previous close</span>
                      </label>
                    )}

                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-[10px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={symbolSettings.showBody}
                          onChange={(e) => patchSym({ showBody: e.target.checked })}
                          className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                        />
                        <span>Body</span>
                      </label>
                      <div className="flex items-center gap-[8px]">
                        <ColorSwatchInput
                          value={symbolSettings.bodyUpColor}
                          disabled={!symbolSettings.showBody}
                          onChange={(c) => patchSym({ bodyUpColor: c })}
                        />
                        <ColorSwatchInput
                          value={symbolSettings.bodyDownColor}
                          disabled={!symbolSettings.showBody}
                          onChange={(c) => patchSym({ bodyDownColor: c })}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-[10px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={symbolSettings.showBorders}
                          onChange={(e) => patchSym({ showBorders: e.target.checked })}
                          className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                        />
                        <span>Borders</span>
                      </label>
                      <div className="flex items-center gap-[8px]">
                        <ColorSwatchInput
                          value={symbolSettings.borderUpColor}
                          disabled={!symbolSettings.showBorders}
                          onChange={(c) => patchSym({ borderUpColor: c })}
                        />
                        <ColorSwatchInput
                          value={symbolSettings.borderDownColor}
                          disabled={!symbolSettings.showBorders}
                          onChange={(c) => patchSym({ borderDownColor: c })}
                        />
                      </div>
                    </div>

                    {(chartStyle === 'candles' ||
                      chartStyle === 'hollow' ||
                      chartStyle === 'heikin') && (
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-[10px] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={symbolSettings.showWicks}
                            onChange={(e) => patchSym({ showWicks: e.target.checked })}
                            className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                          />
                          <span>Wick</span>
                        </label>
                        <div className="flex items-center gap-[8px]">
                          <ColorSwatchInput
                            value={symbolSettings.wickUpColor}
                            disabled={!symbolSettings.showWicks}
                            onChange={(c) => patchSym({ wickUpColor: c })}
                          />
                          <ColorSwatchInput
                            value={symbolSettings.wickDownColor}
                            disabled={!symbolSettings.showWicks}
                            onChange={(c) => patchSym({ wickDownColor: c })}
                          />
                        </div>
                      </div>
                    )}

                    {chartStyle === 'line-break' && (
                      <div className="flex items-center justify-between pt-[2px]">
                        <span className="text-[#b2b5be]">Number of line</span>
                        <select
                          value={symbolSettings.lineBreakCount}
                          onChange={(e) =>
                            patchSym({ lineBreakCount: Number(e.target.value) })
                          }
                          className="h-[32px] w-[132px] rounded-[5px] bg-[#1c1c1c] border border-[#454545] px-[8px] text-white outline-none"
                        >
                          {[2, 3, 4, 5].map((n) => (
                            <option key={n} value={n}>
                              {n}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}

                {/* Bars & HLC bars */}
                {(chartStyle === 'bars' || chartStyle === 'hlc-bars') && (
                  <div className="space-y-[12px]">
                    {chartStyle === 'bars' && (
                      <label className="flex items-center gap-[10px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={symbolSettings.colorBasedOnPrevClose}
                          onChange={(e) =>
                            patchSym({ colorBasedOnPrevClose: e.target.checked })
                          }
                          className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                        />
                        <span>Color bars based on previous close</span>
                      </label>
                    )}
                    <label className="flex items-center gap-[10px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={symbolSettings.thinBars}
                        onChange={(e) => patchSym({ thinBars: e.target.checked })}
                        className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                      />
                      <span>Thin bars</span>
                    </label>
                    <div className="flex items-center justify-between">
                      <span>Bars color</span>
                      {chartStyle === 'bars' ? (
                        <div className="flex items-center gap-[8px]">
                          <ColorSwatchInput
                            value={symbolSettings.bodyUpColor}
                            onChange={(c) => patchSym({ bodyUpColor: c })}
                          />
                          <ColorSwatchInput
                            value={symbolSettings.bodyDownColor}
                            onChange={(c) => patchSym({ bodyDownColor: c })}
                          />
                        </div>
                      ) : (
                        <ColorSwatchInput
                          value={symbolSettings.hlcBarColor}
                          onChange={(c) => patchSym({ hlcBarColor: c })}
                        />
                      )}
                    </div>
                  </div>
                )}

                {/* Line / Line with markers / Step line */}
                {isLineLike && (
                  <div className="space-y-[12px]">
                    <div className="flex items-center justify-between">
                      <span className="text-[#b2b5be]">Price source</span>
                      <select
                        value={symbolSettings.priceSource}
                        onChange={(e) =>
                          patchSym({ priceSource: e.target.value as PriceSourceMode })
                        }
                        className="h-[32px] w-[144px] rounded-[5px] bg-[#1c1c1c] border border-[#454545] px-[8px] text-white outline-none"
                      >
                        <option value="close">Close</option>
                        <option value="open">Open</option>
                        <option value="high">High</option>
                        <option value="low">Low</option>
                        <option value="hl2">(H + L)/2</option>
                        <option value="hlc3">(H + L + C)/3</option>
                        <option value="ohlc4">(O + H + L + C)/4</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Line</span>
                      <div className="flex items-center gap-[8px]">
                        <ColorSwatchInput
                          value={symbolSettings.lineColor}
                          onChange={(c) => patchSym({ lineColor: c })}
                        />
                        <div className="flex items-center gap-[3px]">
                          {([1, 2, 3, 4] as const).map((w) => (
                            <button
                              key={w}
                              type="button"
                              onClick={() => patchSym({ lineWidth: w })}
                              className={`px-[7px] h-[26px] rounded-[4px] text-[12px] cursor-pointer ${
                                symbolSettings.lineWidth === w
                                  ? 'bg-[#2962ff] text-white'
                                  : 'bg-[#1c1c1c] text-[#d1d4dc]'
                              }`}
                            >
                              {w}px
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-[10px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={symbolSettings.lineUseGradient}
                          onChange={(e) =>
                            patchSym({ lineUseGradient: e.target.checked })
                          }
                          className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                        />
                        <span>Gradient</span>
                      </label>
                      <div className="flex items-center gap-[8px]">
                        <ColorSwatchInput
                          value={symbolSettings.lineColor}
                          disabled={!symbolSettings.lineUseGradient}
                          onChange={(c) => patchSym({ lineColor: c })}
                        />
                        <ColorSwatchInput
                          value={symbolSettings.lineGradientEndColor}
                          disabled={!symbolSettings.lineUseGradient}
                          onChange={(c) => patchSym({ lineGradientEndColor: c })}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Area */}
                {chartStyle === 'area' && (
                  <div className="space-y-[12px]">
                    <div className="flex items-center justify-between">
                      <span className="text-[#b2b5be]">Price source</span>
                      <select
                        value={symbolSettings.priceSource}
                        onChange={(e) =>
                          patchSym({ priceSource: e.target.value as PriceSourceMode })
                        }
                        className="h-[32px] w-[144px] rounded-[5px] bg-[#1c1c1c] border border-[#454545] px-[8px] text-white outline-none"
                      >
                        <option value="close">Close</option>
                        <option value="open">Open</option>
                        <option value="high">High</option>
                        <option value="low">Low</option>
                        <option value="hl2">(H + L)/2</option>
                        <option value="hlc3">(H + L + C)/3</option>
                        <option value="ohlc4">(O + H + L + C)/4</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Line</span>
                      <ColorSwatchInput
                        value={symbolSettings.areaLineColor}
                        onChange={(c) => patchSym({ areaLineColor: c })}
                      />
                    </div>
                    <label className="flex items-center gap-[10px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={symbolSettings.areaShowFill}
                        onChange={(e) => patchSym({ areaShowFill: e.target.checked })}
                        className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                      />
                      <span>Fill</span>
                    </label>
                  </div>
                )}

                {/* HLC area */}
                {chartStyle === 'hlc-area' && (
                  <div className="space-y-[12px]">
                    <div className="flex items-center justify-between">
                      <span>High line</span>
                      <ColorSwatchInput
                        value={symbolSettings.hlcHighColor}
                        onChange={(c) => patchSym({ hlcHighColor: c })}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Low line</span>
                      <ColorSwatchInput
                        value={symbolSettings.hlcLowColor}
                        onChange={(c) => patchSym({ hlcLowColor: c })}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Close line</span>
                      <ColorSwatchInput
                        value={symbolSettings.hlcCloseColor}
                        onChange={(c) => patchSym({ hlcCloseColor: c })}
                      />
                    </div>
                    <label className="flex items-center gap-[10px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={symbolSettings.hlcShowFill}
                        onChange={(e) => patchSym({ hlcShowFill: e.target.checked })}
                        className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                      />
                      <span>Fill</span>
                    </label>
                  </div>
                )}

                {/* Baseline */}
                {chartStyle === 'baseline' && (
                  <div className="space-y-[12px]">
                    <div className="flex items-center justify-between">
                      <span>Top line</span>
                      <ColorSwatchInput
                        value={symbolSettings.baselineTopColor}
                        onChange={(c) => patchSym({ baselineTopColor: c })}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Bottom line</span>
                      <ColorSwatchInput
                        value={symbolSettings.baselineBottomColor}
                        onChange={(c) => patchSym({ baselineBottomColor: c })}
                      />
                    </div>
                    <label className="flex items-center gap-[10px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={symbolSettings.baselineFillTop}
                        onChange={(e) => patchSym({ baselineFillTop: e.target.checked })}
                        className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                      />
                      <span>Fill top area</span>
                    </label>
                    <label className="flex items-center gap-[10px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={symbolSettings.baselineFillBottom}
                        onChange={(e) => patchSym({ baselineFillBottom: e.target.checked })}
                        className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                      />
                      <span>Fill bottom area</span>
                    </label>
                    <div className="flex items-center justify-between">
                      <span className="text-[#b2b5be]">Base level</span>
                      <div className="flex items-center gap-[8px]">
                        <input
                          type="range"
                          min={10}
                          max={90}
                          value={symbolSettings.baselinePercent}
                          onChange={(e) =>
                            patchSym({ baselinePercent: Number(e.target.value) })
                          }
                          className="accent-[#2962ff] w-[96px] cursor-pointer"
                        />
                        <span className="w-[40px] text-right tabular-nums">
                          {symbolSettings.baselinePercent}%
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Columns / High-low / Kagi / Point & figure */}
                {chartStyle === 'columns' && (
                  <div className="flex items-center justify-between">
                    <span>Up / Down colors</span>
                    <div className="flex items-center gap-[8px]">
                      <ColorSwatchInput
                        value={symbolSettings.columnUpColor}
                        onChange={(c) => patchSym({ columnUpColor: c })}
                      />
                      <ColorSwatchInput
                        value={symbolSettings.columnDownColor}
                        onChange={(c) => patchSym({ columnDownColor: c })}
                      />
                    </div>
                  </div>
                )}

                {chartStyle === 'high-low' && (
                  <div className="flex items-center justify-between">
                    <span>Body &amp; borders</span>
                    <ColorSwatchInput
                      value={symbolSettings.highLowColor}
                      onChange={(c) => patchSym({ highLowColor: c })}
                    />
                  </div>
                )}

                {(chartStyle === 'kagi' || chartStyle === 'pnf') && (
                  <div className="space-y-[12px]">
                    <div className="flex items-center justify-between">
                      <span>Up / Down colors</span>
                      <div className="flex items-center gap-[8px]">
                        <ColorSwatchInput
                          value={symbolSettings.bodyUpColor}
                          onChange={(c) => patchSym({ bodyUpColor: c })}
                        />
                        <ColorSwatchInput
                          value={symbolSettings.bodyDownColor}
                          onChange={(c) => patchSym({ bodyDownColor: c })}
                        />
                      </div>
                    </div>
                    {chartStyle === 'pnf' && (
                      <div className="flex items-center justify-between">
                        <span className="text-[#b2b5be]">Reversal amount</span>
                        <select
                          value={symbolSettings.pnfReversalBoxes}
                          onChange={(e) =>
                            patchSym({ pnfReversalBoxes: Number(e.target.value) })
                          }
                          className="h-[32px] w-[132px] rounded-[5px] bg-[#1c1c1c] border border-[#454545] px-[8px] text-white outline-none"
                        >
                          {[2, 3, 4, 5].map((n) => (
                            <option key={n} value={n}>
                              {n} boxes
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-[8px] border-t border-[#363636] space-y-[12px]">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#8c8c8c]">
                    DATA MODIFICATION
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#b2b5be]">Precision</span>
                    <select
                      value={symbolSettings.precisionMode}
                      onChange={(e) =>
                        patchSym({
                          precisionMode: e.target.value as SymbolStyleSettings['precisionMode'],
                        })
                      }
                      className="h-[34px] w-[148px] rounded-[5px] bg-[#1c1c1c] border border-[#454545] px-[10px] text-white outline-none"
                    >
                      <option value="default">Default</option>
                      <option value="0">1</option>
                      <option value="1">1/10</option>
                      <option value="2">1/100</option>
                      <option value="3">1/1000</option>
                      <option value="4">1/10000</option>
                      <option value="5">1/100000</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#b2b5be]">Timezone</span>
                    <select
                      value={displaySettings.timezoneId}
                      onChange={(e) => patchDisp({ timezoneId: e.target.value })}
                      className="h-[34px] w-[148px] rounded-[5px] bg-[#1c1c1c] border border-[#454545] px-[10px] text-white outline-none"
                    >
                      <option value="utc">(UTC) Reykjavik</option>
                      <option value="ny">(UTC-5) New York</option>
                      <option value="lon">(UTC+0) London</option>
                      <option value="fra">(UTC+1) Frankfurt</option>
                      <option value="ath">(UTC+2) Athens</option>
                      <option value="dxb">(UTC+4) Dubai</option>
                      <option value="ist">(UTC+5:30) Kolkata</option>
                      <option value="sgp">(UTC+8) Singapore</option>
                      <option value="tyo">(UTC+9) Tokyo</option>
                      <option value="syd">(UTC+11) Sydney</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'status' && (
              <div className="space-y-[11px]">
                <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#8c8c8c]">
                  SYMBOL
                </div>
                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={displaySettings.showSymbolTitle}
                    onChange={(e) => patchDisp({ showSymbolTitle: e.target.checked })}
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>Title</span>
                </label>
                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={displaySettings.showOhlcLegend}
                    onChange={(e) => patchDisp({ showOhlcLegend: e.target.checked })}
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>OHLC values</span>
                </label>
                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={displaySettings.showBarChange}
                    onChange={(e) => patchDisp({ showBarChange: e.target.checked })}
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>Bar change values</span>
                </label>
                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={displaySettings.showVolumeInStatus}
                    onChange={(e) => patchDisp({ showVolumeInStatus: e.target.checked })}
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>Volume</span>
                </label>
                <div className="pt-[6px] border-t border-[#363636] text-[11px] font-semibold uppercase tracking-[0.05em] text-[#8c8c8c]">
                  INDICATORS
                </div>
                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={displaySettings.showIndicatorTitles}
                    onChange={(e) => patchDisp({ showIndicatorTitles: e.target.checked })}
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>Titles</span>
                </label>
                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={displaySettings.showIndicatorInputs}
                    onChange={(e) => patchDisp({ showIndicatorInputs: e.target.checked })}
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>Inputs</span>
                </label>
                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={displaySettings.showIndicatorValues}
                    onChange={(e) => patchDisp({ showIndicatorValues: e.target.checked })}
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>Values</span>
                </label>
              </div>
            )}

            {activeTab === 'scales' && (
              <div className="space-y-[11px]">
                <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#8c8c8c]">
                  PRICE SCALE
                </div>
                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoScale}
                    onChange={(e) => onChangeAutoScale(e.target.checked)}
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>Auto (fits data to screen)</span>
                </label>
                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={displaySettings.invertScale}
                    onChange={(e) => patchDisp({ invertScale: e.target.checked })}
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>Invert scale</span>
                </label>
                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={displaySettings.lockPriceToBarRatio}
                    onChange={(e) => patchDisp({ lockPriceToBarRatio: e.target.checked })}
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>Lock price to bar ratio</span>
                </label>
                <div className="flex items-center justify-between">
                  <span className="text-[#b2b5be]">Scale mode</span>
                  <select
                    value={scaleMode}
                    onChange={(e) => onChangeScaleMode(e.target.value as ChartScaleMode)}
                    className="h-[32px] w-[148px] rounded-[5px] bg-[#1c1c1c] border border-[#454545] px-[8px] text-white outline-none"
                  >
                    <option value="normal">Regular</option>
                    <option value="percent">Percent (%)</option>
                    <option value="indexed100">Indexed to 100</option>
                    <option value="log">Logarithmic</option>
                  </select>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#b2b5be]">Scales placement</span>
                  <select
                    value={displaySettings.scalePlacement}
                    onChange={(e) =>
                      patchDisp({ scalePlacement: e.target.value as 'right' | 'left' })
                    }
                    className="h-[32px] w-[148px] rounded-[5px] bg-[#1c1c1c] border border-[#454545] px-[8px] text-white outline-none"
                  >
                    <option value="right">Right</option>
                    <option value="left">Left</option>
                  </select>
                </div>

                <div className="pt-[6px] border-t border-[#363636] text-[11px] font-semibold uppercase tracking-[0.05em] text-[#8c8c8c]">
                  PRICE LABELS &amp; LINES
                </div>
                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={displaySettings.showPriceLine}
                    onChange={(e) => patchDisp({ showPriceLine: e.target.checked })}
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>Symbol last price label &amp; line</span>
                </label>
                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={displaySettings.showCountdown}
                    onChange={(e) => patchDisp({ showCountdown: e.target.checked })}
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>Countdown to bar close</span>
                </label>
                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={displaySettings.showPlusButton}
                    onChange={(e) => patchDisp({ showPlusButton: e.target.checked })}
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>Plus (+) quick action button</span>
                </label>
                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={displaySettings.showBidAskLines}
                    onChange={(e) => patchDisp({ showBidAskLines: e.target.checked })}
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>Bid and ask lines</span>
                </label>
                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={displaySettings.showHighLowLines}
                    onChange={(e) => patchDisp({ showHighLowLines: e.target.checked })}
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>High and low price lines</span>
                </label>
              </div>
            )}

            {activeTab === 'canvas' && (
              <div className="space-y-[12px]">
                <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#8c8c8c]">
                  CHART BASIC STYLES
                </div>
                <div className="flex items-center justify-between gap-[8px]">
                  <span className="text-[#b2b5be]">Background</span>
                  <div className="flex items-center gap-[6px]">
                    <select
                      value={displaySettings.canvasBgType}
                      onChange={(e) =>
                        patchDisp({
                          canvasBgType: e.target.value as 'solid' | 'gradient',
                        })
                      }
                      className="h-[30px] rounded-[5px] bg-[#1c1c1c] border border-[#454545] px-[8px] text-[12.5px] text-white outline-none"
                    >
                      <option value="solid">Solid</option>
                      <option value="gradient">Gradient</option>
                    </select>
                    <ColorSwatchInput
                      value={displaySettings.canvasBgColor}
                      onChange={(c) => patchDisp({ canvasBgColor: c })}
                    />
                    {displaySettings.canvasBgType === 'gradient' && (
                      <ColorSwatchInput
                        value={displaySettings.canvasBgGradientEnd}
                        onChange={(c) => patchDisp({ canvasBgGradientEnd: c })}
                      />
                    )}
                  </div>
                </div>

                {/* Quick Theme Presets (XM Dark #0f172a | TV Classic #131722 | gDhQWGng Black #000000) */}
                <div className="flex items-center gap-[6px]">
                  {[
                    { label: 'XM Dark', bg: '#0f172a', grid: '#1a2438' },
                    { label: 'TV Dark', bg: '#131722', grid: '#1e222d' },
                    { label: 'Pure Black', bg: '#000000', grid: '#161616' },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() =>
                        patchDisp({
                          canvasBgType: 'solid',
                          canvasBgColor: p.bg,
                          vertGridColor: p.grid,
                          horzGridColor: p.grid,
                        })
                      }
                      className={`px-[8px] py-[4px] rounded-[4px] border text-[11.5px] cursor-pointer ${
                        displaySettings.canvasBgColor.toLowerCase() === p.bg
                          ? 'border-[#2962ff] bg-[#2962ff]/20 text-white'
                          : 'border-[#404040] bg-[#1c1c1c] text-[#cbd5e1] hover:text-white'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-[10px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={displaySettings.showGrid}
                      onChange={(e) => patchDisp({ showGrid: e.target.checked })}
                      className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                    />
                    <span>Grid lines</span>
                  </label>
                  <div className="flex items-center gap-[6px]">
                    <ColorSwatchInput
                      value={displaySettings.vertGridColor}
                      disabled={!displaySettings.showGrid}
                      onChange={(c) => patchDisp({ vertGridColor: c })}
                    />
                    <ColorSwatchInput
                      value={displaySettings.horzGridColor}
                      disabled={!displaySettings.showGrid}
                      onChange={(c) => patchDisp({ horzGridColor: c })}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span>Crosshair</span>
                  <ColorSwatchInput
                    value={displaySettings.crosshairColor}
                    onChange={(c) => patchDisp({ crosshairColor: c })}
                  />
                </div>

                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={displaySettings.showWatermark}
                    onChange={(e) => patchDisp({ showWatermark: e.target.checked })}
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>Watermark</span>
                </label>

                <div className="pt-[6px] border-t border-[#363636] space-y-[8px]">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#8c8c8c]">
                    MARGINS
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#b2b5be]">Top / Bottom (%)</span>
                    <div className="flex items-center gap-[6px]">
                      <input
                        type="number"
                        min={1}
                        max={35}
                        value={displaySettings.marginTopPct}
                        onChange={(e) =>
                          patchDisp({
                            marginTopPct: Math.max(1, Math.min(35, Number(e.target.value) || 5)),
                          })
                        }
                        className="w-[58px] h-[28px] rounded bg-[#1c1c1c] border border-[#454545] px-[6px] text-white tabular-nums outline-none"
                      />
                      <input
                        type="number"
                        min={1}
                        max={35}
                        value={displaySettings.marginBottomPct}
                        onChange={(e) =>
                          patchDisp({
                            marginBottomPct: Math.max(
                              1,
                              Math.min(35, Number(e.target.value) || 5)
                            ),
                          })
                        }
                        className="w-[58px] h-[28px] rounded bg-[#1c1c1c] border border-[#454545] px-[6px] text-white tabular-nums outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#b2b5be]">Right (bars)</span>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={displaySettings.rightOffsetBars}
                      onChange={(e) =>
                        patchDisp({
                          rightOffsetBars: Math.max(
                            0,
                            Math.min(60, Number(e.target.value) || 0)
                          ),
                        })
                      }
                      className="w-[74px] h-[28px] rounded bg-[#1c1c1c] border border-[#454545] px-[6px] text-white tabular-nums outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'trading' && (
              <div className="space-y-[12px]">
                <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#8c8c8c]">
                  GENERAL &amp; APPEARANCE
                </div>
                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={displaySettings.showBuySellButtons}
                    onChange={(e) => patchDisp({ showBuySellButtons: e.target.checked })}
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>Buy/Sell buttons</span>
                </label>
                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={displaySettings.showPositionsOrdersOnChart}
                    onChange={(e) =>
                      patchDisp({ showPositionsOrdersOnChart: e.target.checked })
                    }
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>Positions and orders</span>
                </label>
                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={displaySettings.draggableTradingLines}
                    onChange={(e) =>
                      patchDisp({ draggableTradingLines: e.target.checked })
                    }
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>Draggable TP / SL &amp; pending order lines</span>
                </label>
                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={displaySettings.showPnlOnChart}
                    onChange={(e) => patchDisp({ showPnlOnChart: e.target.checked })}
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>Profit and loss value</span>
                </label>
              </div>
            )}

            {activeTab === 'events' && (
              <div className="space-y-[12px]">
                <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#8c8c8c]">
                  ALERTS &amp; CORPORATE / ECONOMIC EVENTS
                </div>
                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={displaySettings.showAlertLines}
                    onChange={(e) => patchDisp({ showAlertLines: e.target.checked })}
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>Alert lines on chart</span>
                </label>
                <label className="flex items-center gap-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={displaySettings.showTimelineEvents}
                    onChange={(e) => patchDisp({ showTimelineEvents: e.target.checked })}
                    className="accent-[#2962ff] w-[16px] h-[16px] cursor-pointer"
                  />
                  <span>Earnings (E), Dividends (D) &amp; Flash events (⚡)</span>
                </label>
              </div>
            )}
          </div>
        </div>

        {/* Footer: 'ooo' Apply Defaults + Cancel + Ok */}
        <div className="h-[58px] px-[20px] border-t border-[#363636] flex items-center justify-between">
          <button
            type="button"
            title="Apply defaults"
            onClick={handleResetDefaults}
            className="h-[34px] px-[10px] rounded-[6px] border border-[#4a4a4a] hover:bg-[#323232] text-[#d1d4dc] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <svg viewBox="0 0 28 28" className="w-[22px] h-[22px] block" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M7.5 13a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM5 14.5a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0zm9.5-1.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM12 14.5a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0zm9.5-1.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM19 14.5a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0z"
              />
            </svg>
          </button>

          <div className="flex items-center gap-[10px]">
            <button
              type="button"
              onClick={handleCancel}
              className="h-[34px] px-[16px] rounded-[6px] border border-[#4a4a4a] hover:bg-[#323232] text-[13.5px] text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-[34px] px-[18px] rounded-[6px] bg-[#2962ff] hover:bg-[#1e53e5] text-[13.5px] font-medium text-white cursor-pointer"
            >
              Ok
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
