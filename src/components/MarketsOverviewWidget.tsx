import React, { useState } from 'react';
import {
  TOP_MOVERS_GAINERS,
  TOP_MOVERS_LOSERS,
  type TopMoverItem,
} from '../data/dashboardData';
import { InstrumentIcon, TopMoverArrow16Icon } from './Icons';

interface MarketsOverviewWidgetProps {
  onSelectInstrument: (item: { symbol: string }) => void;
}

export const MarketsOverviewWidget: React.FC<MarketsOverviewWidgetProps> = ({
  onSelectInstrument,
}) => {
  const [activeTab, setActiveTab] = useState<'gainers' | 'losers'>('gainers');
  const items: TopMoverItem[] =
    activeTab === 'gainers' ? TOP_MOVERS_GAINERS : TOP_MOVERS_LOSERS;

  return (
    <section aria-label="Top Movers" className="w-full flex flex-col gap-[12px]">
      {/* Verbatim .markets-overview__title: font-size: 20px; font-weight: 600; line-height: 32px */}
      <h2 className="text-[20px] font-semibold leading-[32px] text-white m-0">Top Movers</h2>

      {/* Verbatim .markets-overview__tabs: flex, items-center, gap: 4px; .tab-solid-grey.size-28: h-28px, px-12px, rounded-8px, 12px/16px, font-weight: 500 */}
      <div role="tablist" className="flex items-center min-w-0 gap-[4px]">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'gainers'}
          onClick={() => setActiveTab('gainers')}
          className={`h-[28px] px-[12px] rounded-[8px] text-[12px] leading-[16px] font-medium inline-flex items-center whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'gainers'
              ? 'bg-[#313a4f] text-white'
              : 'bg-transparent text-white hover:bg-[#94a3b8]/[0.12]'
          }`}
        >
          Top Gainers
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'losers'}
          onClick={() => setActiveTab('losers')}
          className={`h-[28px] px-[12px] rounded-[8px] text-[12px] leading-[16px] font-medium inline-flex items-center whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'losers'
              ? 'bg-[#313a4f] text-white'
              : 'bg-transparent text-white hover:bg-[#94a3b8]/[0.12]'
          }`}
        >
          Top Losers
        </button>
      </div>

      {/* Verbatim mi-markets-overview-list (5 cols x 2 rows, 12px gap, 123.2x112px cards, p-16px, gap-4px, 14px/20px font-semibold) */}
      <div className="w-full grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-5 gap-[12px]">
        {items.map((item) => {
          const cleanPct = item.changePercent.replace(/^[+-]/, '');
          const isZero = /^0(?:\.0+)?%$/.test(cleanPct);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectInstrument({ symbol: item.marketSymbol })}
              className="w-full min-w-0 h-[112px] p-[16px] rounded-[12px] bg-[#182135] hover:bg-[#253048] flex flex-col items-center justify-center gap-[4px] text-[14px] leading-[20px] font-semibold transition-colors cursor-pointer focus:outline-none"
            >
              <InstrumentIcon iconKey={item.iconKey} size={32} variant="dark" />
              <span
                title={item.symbol}
                className="max-w-full truncate text-[#f1f5f9] text-[14px] leading-[20px] font-semibold"
              >
                {item.symbol}
              </span>
              <span
                className={`inline-flex items-center gap-[4px] text-[14px] leading-[20px] font-semibold tabular-nums ${
                  isZero
                    ? 'text-[#8e9bb0]'
                    : item.isPositive
                      ? 'text-[#17b26a]'
                      : 'text-[#f04438]'
                }`}
              >
                {!isZero && <TopMoverArrow16Icon isPositive={item.isPositive} />}
                <span>{cleanPct}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
