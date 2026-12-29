import React from 'react';
import { useAppState } from '../context/AppStateContext';
import { ChevronRight24Icon, XmcCoinArtwork, TierMedalArtwork } from './Icons';

interface TradersClubWidgetProps {
  onOpenClub: () => void;
}

export const TradersClubWidget: React.FC<TradersClubWidgetProps> = ({ onOpenClub }) => {
  const { realTradingVolumeUsd } = useAppState();
  const earnedXmc = Math.floor((realTradingVolumeUsd / 100_000) * 10);
  const progressPct = Math.min(100, (realTradingVolumeUsd / 1_000_000) * 100);
  return (
    <section aria-label="XM Traders Club" className="w-full flex flex-col gap-[12px]">
      {/* Section Header */}
      <button
        type="button"
        onClick={onOpenClub}
        className="w-full h-[32px] flex items-center justify-between desktop:justify-start desktop:gap-[10px] text-left group cursor-pointer focus:outline-none"
      >
        <h2 className="text-[20px] font-semibold leading-[28px] text-white m-0">
          XM Traders Club
        </h2>
        <ChevronRight24Icon className="w-[20px] h-[20px] desktop:w-[18px] desktop:h-[18px] text-white desktop:text-[#94a3b8] group-hover:text-white group-hover:translate-x-0.5 transition-all" />
      </button>

      {/* Outer Card (Exact live XM: 664x250 desktop, rounded-[32px] desktop, #182135) */}
      <div
        onClick={onOpenClub}
        className="w-full desktop:h-[250px] rounded-[24px] desktop:rounded-[32px] bg-[#182135] p-[16px] desktop:p-[24px] flex flex-col desktop:flex-row items-stretch gap-[20px] desktop:gap-[24px] cursor-pointer hover:bg-[#1c263d] transition-colors"
      >
        {/* Left Balance Sub-card: 264x202, rounded-[24px], #334155, gap-16px */}
        <div className="w-full desktop:w-[264px] h-[144px] desktop:h-[202px] shrink-0 rounded-[24px] bg-[#334155] p-[16px] flex flex-col justify-start gap-[16px]">
          <XmcCoinArtwork className="w-[52px] h-[52px] desktop:w-[56px] desktop:h-[56px]" />
          <div className="flex flex-col">
            <span className="text-[14px] text-[#94a3b8] font-normal leading-[20px]">Balance</span>
            <div className="flex items-baseline gap-[5px] mt-[2px]">
              <span className="text-[24px] font-semibold text-white leading-[32px] tabular-nums">
                {earnedXmc.toLocaleString('en-US')}
              </span>
              <span className="text-[14px] font-normal text-white leading-[20px]">XMC</span>
            </div>
          </div>
        </div>

        {/* Right Tier Status & Volume Progress (328x202 desktop) */}
        <div className="flex-1 flex flex-col justify-between min-w-0">
          {/* Top Status & Large 3D Bronze Rosette Medal (68.37x86, items-center matching live XM) */}
          <div className="flex items-center justify-between gap-[8px]">
            <div>
              <div className="text-[14px] text-[#cbd5e1] font-normal leading-[20px]">
                Your Status in
              </div>
              <div className="text-[14px] font-semibold text-white leading-[20px]">
                XM Traders Club
              </div>
              <div className="text-[30px] font-semibold text-white leading-[40px] mt-[8px]">
                Bronze
              </div>
            </div>
            <TierMedalArtwork tier="bronze" variant="status" className="h-[86px] w-auto" />
          </div>

          {/* Progress Bar with 32px tall Bronze -> Silver 3D Medallions (-mx-[14px] tucked track) */}
          <div className="my-[8px] flex items-center">
            <div className="relative z-10 shrink-0">
              <TierMedalArtwork tier="bronze" className="h-[32px] w-auto" />
            </div>
            <div className="flex-1 h-[8px] rounded-full bg-[#29364f]/40 -mx-[14px] overflow-hidden relative">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${progressPct}%`,
                  background:
                    'linear-gradient(90deg, rgba(166, 182, 202, 0) 54.05%, #a6b6ca 100%), #dea485',
                }}
              />
            </div>
            <div className="relative z-10 shrink-0">
              <TierMedalArtwork tier="silver" className="h-[32px] w-auto" />
            </div>
          </div>

          {/* Current vs Target Trading Volume */}
          <div className="flex items-end justify-between gap-[16px]">
            <div>
              <div className="text-[11px] text-[#8e9bb0] font-normal leading-[16px]">
                Current Trading Volume
              </div>
              <div className="text-[18px] font-semibold text-white leading-[28px] tabular-nums">
                ${realTradingVolumeUsd.toLocaleString('en-US')}
              </div>
            </div>
            <div className="text-left">
              <div className="text-[11px] text-[#8e9bb0] font-normal leading-[16px]">
                Target Trading Volume
              </div>
              <div className="text-[18px] font-semibold text-white leading-[28px] tabular-nums">
                $1,000,000
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
