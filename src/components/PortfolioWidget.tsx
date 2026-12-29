import React, { useMemo } from 'react';
import type { InstrumentIconKey, PortfolioPosition } from '../data/dashboardData';
import { formatDisplaySymbol } from '../data/marketsData';
import { useAppState } from '../context/AppStateContext';
import { formatSignedUsdCurrency, parseMoneyValue } from '../utils/accountMath';
import { ChevronRight24Icon, InstrumentIcon, PortfolioEmptyArtwork } from './Icons';

interface PortfolioWidgetProps {
  positions: PortfolioPosition[];
  masked: boolean;
  onOpenPortfolio: () => void;
  onTradeNow?: () => void;
}

interface GroupedSymbolRow {
  displaySymbol: string;
  iconKey: InstrumentIconKey;
  count: number;
  singlePosition: PortfolioPosition | null;
  pnlText: string;
  pnlPositive: boolean;
}

export const PortfolioWidget: React.FC<PortfolioWidgetProps> = ({
  positions,
  masked,
  onOpenPortfolio,
  onTradeNow,
}) => {
  const { selectedAccount } = useAppState();
  const isEmpty = positions.length === 0;

  // Group open positions by display symbol (matches live my.xm.com/member: e.g. GOLD.i# with purple badge '8' & summed PnL)
  const groupedRows = useMemo<GroupedSymbolRow[]>(() => {
    const map = new Map<
      string,
      {
        displaySymbol: string;
        iconKey: InstrumentIconKey;
        items: PortfolioPosition[];
      }
    >();

    for (const pos of positions) {
      const disp = formatDisplaySymbol(pos.symbol, selectedAccount);
      const existing = map.get(disp);
      if (existing) {
        existing.items.push(pos);
      } else {
        map.set(disp, {
          displaySymbol: disp,
          iconKey: pos.iconKey,
          items: [pos],
        });
      }
    }

    return Array.from(map.values()).map((grp) => {
      if (grp.items.length === 1) {
        const only = grp.items[0];
        return {
          displaySymbol: grp.displaySymbol,
          iconKey: grp.iconKey,
          count: 1,
          singlePosition: only,
          pnlText: only.pnl,
          pnlPositive: only.pnlPositive,
        };
      }
      const totalPnl = grp.items.reduce((sum, item) => sum + parseMoneyValue(item.pnl), 0);
      return {
        displaySymbol: grp.displaySymbol,
        iconKey: grp.iconKey,
        count: grp.items.length,
        singlePosition: null,
        pnlText: formatSignedUsdCurrency(totalPnl),
        pnlPositive: totalPnl >= 0,
      };
    });
  }, [positions, selectedAccount]);

  return (
    <section aria-label="Portfolio" className="w-full flex flex-col gap-[12px]">
      {/* Section Header */}
      <button
        type="button"
        onClick={onOpenPortfolio}
        className="w-full h-[32px] flex items-center justify-between desktop:justify-start desktop:gap-[10px] text-left group cursor-pointer focus:outline-none"
      >
        <h2 className="text-[20px] font-semibold leading-[28px] text-white m-0">Portfolio</h2>
        <ChevronRight24Icon className="w-[20px] h-[20px] desktop:w-[18px] desktop:h-[18px] text-white desktop:text-[#94a3b8] group-hover:text-white group-hover:translate-x-0.5 transition-all" />
      </button>

      {isEmpty ? (
        /* Authentic Live XM Empty State (matches xm-my-portfolio-empty.full: 664px outer card, 300x163 animated Rive composition) */
        <div className="w-full min-h-[296px] rounded-[24px] desktop:rounded-[32px] bg-[#182135] px-[24px] py-[28px] flex flex-col items-center justify-center text-center gap-[16px]">
          <PortfolioEmptyArtwork />
          <p className="text-[13.5px] leading-[20px] text-[#8e9bb0] max-w-[300px] m-0">
            No active trades at the moment. Once you create a trade, it will appear here.
          </p>
          <button
            type="button"
            onClick={onTradeNow ?? onOpenPortfolio}
            className="h-[40px] min-w-[148px] px-[24px] rounded-[10px] border border-[#3a4660] hover:border-[#64758b] hover:bg-white/[0.04] text-white text-[13.5px] font-semibold transition-colors cursor-pointer"
          >
            Trade Now
          </button>
        </div>
      ) : (
        <>
          {/* Desktop 5-Column Data Table inside #182135 rounded-[32px] card (matches step_8_shot_1.png & step_16_shot_1.png) */}
          <div className="hidden desktop:block w-full rounded-[32px] bg-[#182135] p-[24px]">
            <div className="w-full overflow-hidden">
              <table className="w-full border-collapse table-fixed">
                <thead>
                  <tr className="h-[42.5px] bg-[#273046] text-[#94a3b8] text-[12px] font-normal">
                    <th className="w-[184px] font-normal text-center px-3 rounded-l-[10px]">
                      Instrument
                    </th>
                    <th className="w-[112px] font-normal text-center px-2">Quantity</th>
                    <th className="w-[114px] font-normal text-center px-2">Direction</th>
                    <th className="w-[114px] font-normal text-center px-2">PnL</th>
                    <th className="w-[92px] font-normal text-center px-2 rounded-r-[10px]">
                      TP/SL
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {groupedRows.map((row, idx) => {
                    const single = row.singlePosition;
                    return (
                      <tr
                        key={row.displaySymbol}
                        onClick={onOpenPortfolio}
                        className={`h-[60.5px] bg-[#182135] hover:bg-[#222b42] transition-colors cursor-pointer ${
                          idx > 0 ? 'border-t border-white/[0.06]' : ''
                        }`}
                      >
                        <td className="pl-[16px] pr-2">
                          <div className="flex items-center gap-[8px]">
                            <InstrumentIcon iconKey={row.iconKey} size={24} />
                            <span className="text-[13px] font-semibold text-white truncate">
                              {row.displaySymbol}
                            </span>
                            {row.count > 1 && (
                              <span className="min-w-[24px] h-[18px] px-[7px] rounded-full bg-[#6172c8] text-white text-[11px] font-semibold inline-flex items-center justify-center tabular-nums leading-none shrink-0">
                                {row.count}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="text-center text-[13px] text-[#94a3b8] px-2 truncate">
                          {single ? single.quantityShort : ''}
                        </td>
                        <td className="text-center px-2">
                          {single ? (
                            <span
                              className={`inline-flex items-center justify-center ${
                                single.direction === 'buy' ? 'text-[#17b26a]' : 'text-[#f04438]'
                              }`}
                            >
                              <svg
                                viewBox="0 0 16 16"
                                className={`w-[14px] h-[14px] ${
                                  single.direction === 'sell' ? 'rotate-90' : ''
                                }`}
                                fill="none"
                              >
                                <path
                                  d="M4.5 11.5L11.5 4.5M11.5 4.5H6M11.5 4.5V10"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </span>
                          ) : null}
                        </td>
                        <td className="text-center px-2">
                          {masked ? (
                            <span className="xm-masked-blur w-[56px]" />
                          ) : (
                            <span
                              className={`text-[13px] font-medium tabular-nums ${
                                row.pnlPositive ? 'text-[#17b26a]' : 'text-[#f04438]'
                              }`}
                            >
                              {row.pnlText}
                            </span>
                          )}
                        </td>
                        <td className="text-center text-[12.5px] text-[#64758b] px-2">
                          {single ? single.tpSl || '' : ''}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Stacked Position Card */}
          <div className="desktop:hidden w-full rounded-[24px] bg-[#182135] overflow-hidden">
            {groupedRows.map((row, idx) => {
              const single = row.singlePosition;
              return (
                <div
                  key={row.displaySymbol}
                  onClick={onOpenPortfolio}
                  className={`w-full px-[18px] py-[20px] flex items-center justify-between cursor-pointer active:bg-[#222b42] ${
                    idx > 0 ? 'border-t border-white/[0.06]' : ''
                  }`}
                >
                  <div className="flex flex-col gap-[6px]">
                    <div className="flex items-center gap-[8px]">
                      <InstrumentIcon iconKey={row.iconKey} size={24} />
                      <span className="text-[15px] font-semibold text-white leading-[20px]">
                        {row.displaySymbol}
                      </span>
                      {row.count > 1 && (
                        <span className="min-w-[24px] h-[18px] px-[7px] rounded-full bg-[#6172c8] text-white text-[11px] font-semibold inline-flex items-center justify-center tabular-nums leading-none">
                          {row.count}
                        </span>
                      )}
                    </div>
                    {single && (
                      <div className="flex items-center gap-[6px] text-[13.5px] text-[#94a3b8] leading-[18px]">
                        <svg
                          viewBox="0 0 16 16"
                          className={`w-[14px] h-[14px] ${
                            single.direction === 'buy'
                              ? 'text-[#17b26a]'
                              : 'text-[#f04438] rotate-90'
                          }`}
                          fill="none"
                        >
                          <path
                            d="M4.5 11.5L11.5 4.5M11.5 4.5H6M11.5 4.5V10"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span>{single.quantityFull}</span>
                      </div>
                    )}
                  </div>
                  <div>
                    {masked ? (
                      <span className="xm-masked-blur w-[60px]" />
                    ) : (
                      <span
                        className={`text-[15px] font-medium tabular-nums ${
                          row.pnlPositive ? 'text-[#17b26a]' : 'text-[#f04438]'
                        }`}
                      >
                        {row.pnlText}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
            <button
              type="button"
              onClick={onOpenPortfolio}
              className="w-full py-[12px] border-t border-white/[0.06] text-center text-[13px] font-medium text-[#cbd5e1] active:bg-[#222b42] cursor-pointer"
            >
              View All Trades
            </button>
          </div>
        </>
      )}
    </section>
  );
};
