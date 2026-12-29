import React, { useEffect, useRef, useState } from 'react';
import type { PortfolioPosition } from '../data/dashboardData';
import { formatPrice, type MarketInstrument } from '../data/marketsData';
import type { PendingOrderItem, PriceAlertItem } from '../types/navigation';
import { computePositionPnlUsd, formatSignedUsdCurrency } from '../utils/accountMath';

/* ==========================================================================
   Interactive TradingView On-Chart Position, TP, SL, Order & Alert Chips
   - Drag [TP] / [SL] vertically directly off an Open Position chip to create
     or adjust Take Profit / Stop Loss with real-time projected $ P/L
   - Click [⇅] Reverse or [✕] Close directly on the Position chip
   - Drag Pending Order or Price Alert lines vertically along the chart
   ========================================================================== */

export interface TvTradingLinesOverlayProps {
  instrument: MarketInstrument;
  plotHeight: number;
  priceToY: (price: number) => number | null;
  yToPrice: (y: number) => number | null;
  positions: PortfolioPosition[];
  pendingOrders: PendingOrderItem[];
  priceAlerts: PriceAlertItem[];
  showPositionsOrders: boolean;
  showAlertLines: boolean;
  draggableEnabled: boolean;
  showPnlOnChip: boolean;
  lookupInstrument: (symbol: string) => MarketInstrument;
  onSetPositionTpSl: (
    positionId: string,
    patch: { tpPrice?: number | null; slPrice?: number | null }
  ) => void;
  onReversePosition: (positionId: string) => void;
  onClosePosition: (positionId: string) => void;
  onUpdatePendingOrder: (
    orderId: string,
    patch: {
      triggerPrice?: string;
      orderType?: PendingOrderItem['orderType'];
    }
  ) => void;
  onCancelPendingOrder: (orderId: string) => void;
  onUpdatePriceAlert: (alertId: string, targetPrice: string) => void;
  onRemovePriceAlert: (alertId: string) => void;
  onToast?: (msg: string) => void;
}

interface ActiveLineDrag {
  kind: 'tp' | 'sl' | 'order' | 'alert';
  id: string;
  position?: PortfolioPosition;
  order?: PendingOrderItem;
  alert?: PriceAlertItem;
  livePrice: number;
}

export const TvTradingLinesOverlay: React.FC<TvTradingLinesOverlayProps> = ({
  instrument,
  plotHeight,
  priceToY,
  yToPrice,
  positions,
  pendingOrders,
  priceAlerts,
  showPositionsOrders,
  showAlertLines,
  draggableEnabled,
  showPnlOnChip,
  lookupInstrument,
  onSetPositionTpSl,
  onReversePosition,
  onClosePosition,
  onUpdatePendingOrder,
  onCancelPendingOrder,
  onUpdatePriceAlert,
  onRemovePriceAlert,
  onToast,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [dragState, setDragState] = useState<ActiveLineDrag | null>(null);

  useEffect(() => {
    if (!dragState) return;
    const onMove = (ev: MouseEvent) => {
      const host = hostRef.current;
      if (!host) return;
      const rect = host.getBoundingClientRect();
      const ly = Math.max(8, Math.min(plotHeight - 8, ev.clientY - rect.top));
      const p = yToPrice(ly);
      if (p !== null && Number.isFinite(p) && p > 0) {
        setDragState((curr) => (curr ? { ...curr, livePrice: p } : null));
      }
    };
    const onUp = () => {
      setDragState((curr) => {
        if (!curr) return null;
        const formatted = formatPrice(curr.livePrice, instrument.decimals);
        if (curr.kind === 'tp') {
          onSetPositionTpSl(curr.id, { tpPrice: Number(curr.livePrice.toFixed(instrument.decimals)) });
          onToast?.(`Take Profit updated to ${formatted}`);
        } else if (curr.kind === 'sl') {
          onSetPositionTpSl(curr.id, { slPrice: Number(curr.livePrice.toFixed(instrument.decimals)) });
          onToast?.(`Stop Loss updated to ${formatted}`);
        } else if (curr.kind === 'order' && curr.order) {
          const dir = curr.order.direction;
          const ref = dir === 'buy' ? instrument.ask : instrument.bid;
          const nextType: PendingOrderItem['orderType'] =
            dir === 'buy'
              ? curr.livePrice < ref
                ? 'Buy Limit'
                : 'Buy Stop'
              : curr.livePrice > ref
                ? 'Sell Limit'
                : 'Sell Stop';
          onUpdatePendingOrder(curr.id, {
            triggerPrice: formatted,
            orderType: nextType,
          });
          onToast?.(`${nextType} moved to ${formatted}`);
        } else if (curr.kind === 'alert') {
          onUpdatePriceAlert(curr.id, formatted);
          onToast?.(`Price alert moved to ${formatted}`);
        }
        return null;
      });
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [
    dragState,
    instrument.ask,
    instrument.bid,
    instrument.decimals,
    onSetPositionTpSl,
    onToast,
    onUpdatePendingOrder,
    onUpdatePriceAlert,
    plotHeight,
    yToPrice,
  ]);

  const startDrag = (e: React.MouseEvent, next: ActiveLineDrag) => {
    if (!draggableEnabled) return;
    e.preventDefault();
    e.stopPropagation();
    setDragState(next);
  };

  const clampInPlot = (y: number | null): number | null => {
    if (y === null || !Number.isFinite(y)) return null;
    if (y < 6 || y > plotHeight - 6) return null;
    return Math.round(y);
  };

  const estimatePnlAtPrice = (pos: PortfolioPosition, exitPrice: number): string => {
    const entry = pos.entryPrice ?? instrument.bid;
    const units = pos.units ?? 1;
    const pnl = computePositionPnlUsd({
      entryPrice: entry,
      exitPrice,
      direction: pos.direction,
      units,
      symbol: pos.symbol,
      lookupInstrument,
    });
    return formatSignedUsdCurrency(pnl);
  };

  const formatUnitsBadge = (pos: PortfolioPosition): string => {
    if (typeof pos.units === 'number' && Number.isFinite(pos.units) && pos.units > 0) {
      return Number.isInteger(pos.units) ? pos.units.toFixed(1) : String(Number(pos.units.toFixed(2)));
    }
    const numMatch = pos.quantityShort.match(/[\d.,]+/);
    if (numMatch) {
      const parsed = Number(numMatch[0].replace(/,/g, ''));
      if (Number.isFinite(parsed) && parsed > 0) {
        return Number.isInteger(parsed) ? parsed.toFixed(1) : String(parsed);
      }
    }
    return pos.quantityShort;
  };

  const formatUsdChipPnl = (rawPnl: string): string => {
    const cleaned = rawPnl.replace(/\$/g, '').trim();
    return `${cleaned} USD`;
  };

  return (
    <div
      ref={hostRef}
      className="pointer-events-none absolute inset-x-0 top-0 z-[25] overflow-hidden select-none"
      style={{ height: plotHeight }}
    >
      {/* 1. OPEN POSITIONS + ATTACHED DRAGGABLE TP / SL CHIPS (Matches live real_xm.mov 1:1) */}
      {showPositionsOrders &&
        positions.map((pos) => {
          const entry = pos.entryPrice ?? instrument.bid;
          const entryY = clampInPlot(priceToY(entry));
          const isBuy = pos.direction === 'buy';
          const accent = isBuy ? '#2962ff' : '#ef5350';

          const activeTpPrice =
            dragState?.kind === 'tp' && dragState.id === pos.id
              ? dragState.livePrice
              : pos.tpPrice;
          const activeSlPrice =
            dragState?.kind === 'sl' && dragState.id === pos.id
              ? dragState.livePrice
              : pos.slPrice;

          const tpY = activeTpPrice ? clampInPlot(priceToY(activeTpPrice)) : null;
          const slY = activeSlPrice ? clampInPlot(priceToY(activeSlPrice)) : null;

          return (
            <React.Fragment key={pos.id}>
              {/* Entry Line + Right Price-Scale Badge + Interactive TradingView Position Chip */}
              {entryY !== null && (
                <div
                  style={{ top: entryY }}
                  className="absolute inset-x-0 -translate-y-1/2 flex items-center"
                >
                  <div
                    className="absolute left-0 right-[68px] h-[1px]"
                    style={{ backgroundColor: accent }}
                  />
                  {/* Right Price-Axis Entry Price Badge (Matches live real_xm.mov blue 3,592.50 axis tag) */}
                  <div
                    style={{ backgroundColor: accent }}
                    className="pointer-events-none absolute right-[2px] w-[65px] h-[19px] px-[5px] rounded-[3px] text-white text-[11.5px] font-medium tabular-nums flex items-center leading-none"
                  >
                    {formatPrice(entry, instrument.decimals)}
                  </div>
                  <div
                    onMouseDown={(e) => e.stopPropagation()}
                    className="group/poschip pointer-events-auto relative ml-auto mr-[76px] h-[21px] rounded-[4px] bg-[#0f172a] border flex items-center text-[11.5px] font-medium shadow-md overflow-hidden"
                    style={{ borderColor: accent }}
                  >
                    <span
                      className="h-full px-[6px] flex items-center text-white font-semibold tabular-nums"
                      style={{ backgroundColor: accent }}
                    >
                      {formatUnitsBadge(pos)}
                    </span>
                    {showPnlOnChip && (
                      <span
                        className={`px-[7px] tabular-nums font-medium ${
                          pos.pnlPositive ? 'text-[#17b26a]' : 'text-[#f23645]'
                        }`}
                      >
                        {formatUsdChipPnl(pos.pnl)}
                      </span>
                    )}
                    {draggableEnabled && (
                      <span className="hidden group-hover/poschip:flex h-full items-center">
                        <button
                          type="button"
                          title="Drag up/down to set Take Profit"
                          onMouseDown={(e) =>
                            startDrag(e, {
                              kind: 'tp',
                              id: pos.id,
                              position: pos,
                              livePrice: pos.tpPrice ?? entry * (isBuy ? 1.003 : 0.997),
                            })
                          }
                          className="h-full px-[5px] border-l border-white/10 text-[#17b26a] hover:bg-[#17b26a]/20 cursor-ns-resize font-semibold"
                        >
                          TP
                        </button>
                        <button
                          type="button"
                          title="Drag up/down to set Stop Loss"
                          onMouseDown={(e) =>
                            startDrag(e, {
                              kind: 'sl',
                              id: pos.id,
                              position: pos,
                              livePrice: pos.slPrice ?? entry * (isBuy ? 0.997 : 1.003),
                            })
                          }
                          className="h-full px-[5px] border-l border-white/10 text-[#f23645] hover:bg-[#f23645]/20 cursor-ns-resize font-semibold"
                        >
                          SL
                        </button>
                      </span>
                    )}
                    <button
                      type="button"
                      title="Reverse position"
                      onClick={() => onReversePosition(pos.id)}
                      className="hidden group-hover/poschip:flex h-full px-[5px] items-center border-l border-white/10 text-[#cbd5e1] hover:bg-white/10 hover:text-white cursor-pointer"
                    >
                      ⇅
                    </button>
                    <button
                      type="button"
                      title="Close position at market"
                      onClick={() => onClosePosition(pos.id)}
                      className="h-full px-[6px] border-l flex items-center text-[#94a3b8] hover:bg-[#f23645] hover:text-white cursor-pointer transition-colors"
                      style={{ borderColor: accent }}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}

              {/* Draggable Take Profit Chip */}
              {tpY !== null && activeTpPrice && (
                <div
                  style={{ top: tpY }}
                  className="absolute left-0 right-[76px] -translate-y-1/2 flex items-center"
                >
                  <div className="absolute inset-x-0 h-[1px] border-t border-dashed border-[#17b26a]/85" />
                  <div
                    onMouseDown={(e) =>
                      startDrag(e, {
                        kind: 'tp',
                        id: pos.id,
                        position: pos,
                        livePrice: activeTpPrice,
                      })
                    }
                    className={`pointer-events-auto relative ml-auto mr-[24px] h-[20px] rounded-[4px] bg-[#0f2922] border border-[#17b26a] text-[#47cd89] flex items-center text-[11px] font-semibold shadow ${
                      draggableEnabled ? 'cursor-ns-resize' : ''
                    }`}
                  >
                    <span className="px-[6px] tabular-nums">
                      TP {formatPrice(activeTpPrice, instrument.decimals)} (
                      {estimatePnlAtPrice(pos, activeTpPrice)})
                    </span>
                    <button
                      type="button"
                      title="Cancel Take Profit"
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={() => {
                        onSetPositionTpSl(pos.id, { tpPrice: null });
                        onToast?.('Removed Take Profit');
                      }}
                      className="h-full px-[5px] border-l border-[#17b26a]/40 hover:bg-[#17b26a]/30 text-white cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}

              {/* Draggable Stop Loss Chip */}
              {slY !== null && activeSlPrice && (
                <div
                  style={{ top: slY }}
                  className="absolute left-0 right-[76px] -translate-y-1/2 flex items-center"
                >
                  <div className="absolute inset-x-0 h-[1px] border-t border-dashed border-[#f23645]/85" />
                  <div
                    onMouseDown={(e) =>
                      startDrag(e, {
                        kind: 'sl',
                        id: pos.id,
                        position: pos,
                        livePrice: activeSlPrice,
                      })
                    }
                    className={`pointer-events-auto relative ml-auto mr-[24px] h-[20px] rounded-[4px] bg-[#2c151b] border border-[#f23645] text-[#fca5a5] flex items-center text-[11px] font-semibold shadow ${
                      draggableEnabled ? 'cursor-ns-resize' : ''
                    }`}
                  >
                    <span className="px-[6px] tabular-nums">
                      SL {formatPrice(activeSlPrice, instrument.decimals)} (
                      {estimatePnlAtPrice(pos, activeSlPrice)})
                    </span>
                    <button
                      type="button"
                      title="Cancel Stop Loss"
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={() => {
                        onSetPositionTpSl(pos.id, { slPrice: null });
                        onToast?.('Removed Stop Loss');
                      }}
                      className="h-full px-[5px] border-l border-[#f23645]/40 hover:bg-[#f23645]/30 text-white cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}
            </React.Fragment>
          );
        })}

      {/* 2. DRAGGABLE PENDING ORDERS */}
      {showPositionsOrders &&
        pendingOrders.map((ord) => {
          const basePrice = Number(ord.triggerPrice.replace(/,/g, ''));
          if (!(basePrice > 0)) return null;
          const curPrice =
            dragState?.kind === 'order' && dragState.id === ord.id
              ? dragState.livePrice
              : basePrice;
          const y = clampInPlot(priceToY(curPrice));
          if (y === null) return null;

          return (
            <div
              key={ord.id}
              style={{ top: y }}
              className="absolute left-0 right-[76px] -translate-y-1/2 flex items-center"
            >
              <div className="absolute inset-x-0 h-[1px] border-t border-dashed border-[#f59e0b]/85" />
              <div
                onMouseDown={(e) =>
                  startDrag(e, {
                    kind: 'order',
                    id: ord.id,
                    order: ord,
                    livePrice: curPrice,
                  })
                }
                className={`pointer-events-auto relative ml-auto mr-[20px] h-[20px] rounded-[4px] bg-[#2a2012] border border-[#f59e0b] text-[#fcd34d] flex items-center text-[11px] font-semibold shadow ${
                  draggableEnabled ? 'cursor-ns-resize' : ''
                }`}
              >
                <span className="px-[6px] tabular-nums">
                  {ord.orderType ?? (ord.direction === 'buy' ? 'Buy Order' : 'Sell Order')}{' '}
                  {ord.quantityFull} @ {formatPrice(curPrice, instrument.decimals)}
                </span>
                <button
                  type="button"
                  title="Cancel Pending Order"
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    onCancelPendingOrder(ord.id);
                    onToast?.(`Cancelled ${ord.orderType ?? 'pending order'}`);
                  }}
                  className="h-full px-[5px] border-l border-[#f59e0b]/40 hover:bg-[#f23645] text-white cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>
          );
        })}

      {/* 3. DRAGGABLE ACTIVE PRICE ALERTS */}
      {showAlertLines &&
        priceAlerts.map((al) => {
          const basePrice = Number(al.targetPrice.replace(/,/g, ''));
          if (!(basePrice > 0)) return null;
          const curPrice =
            dragState?.kind === 'alert' && dragState.id === al.id
              ? dragState.livePrice
              : basePrice;
          const y = clampInPlot(priceToY(curPrice));
          if (y === null) return null;

          return (
            <div
              key={al.id}
              style={{ top: y }}
              className="absolute left-0 right-[76px] -translate-y-1/2 flex items-center"
            >
              <div className="absolute inset-x-0 h-[1px] border-t border-dotted border-[#fb923c]/85" />
              <div
                onMouseDown={(e) =>
                  startDrag(e, {
                    kind: 'alert',
                    id: al.id,
                    alert: al,
                    livePrice: curPrice,
                  })
                }
                className={`pointer-events-auto relative ml-auto mr-[28px] h-[20px] rounded-[4px] bg-[#2b1c14] border border-[#fb923c] text-[#fdba74] flex items-center text-[11px] font-medium shadow ${
                  draggableEnabled ? 'cursor-ns-resize' : ''
                }`}
              >
                <span className="px-[6px] tabular-nums">
                  🔔 Alert {al.side.toUpperCase()} @ {formatPrice(curPrice, instrument.decimals)}
                </span>
                <button
                  type="button"
                  title="Delete Alert"
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    onRemovePriceAlert(al.id);
                    onToast?.('Removed price alert');
                  }}
                  className="h-full px-[5px] border-l border-[#fb923c]/40 hover:bg-[#f23645] text-white cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>
          );
        })}
    </div>
  );
};
