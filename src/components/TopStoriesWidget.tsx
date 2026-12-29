import React, { useState } from 'react';
import type { NewsStory } from '../data/dashboardData';
import { ReutersWordmarkIcon, AiSummaryIcon, InstrumentIcon } from './Icons';

interface TopStoriesWidgetProps {
  stories: NewsStory[];
  onOpenAiSummary: (story: NewsStory) => void;
  onSeeAll: () => void;
  onSelectSymbol?: (symbol: string) => void;
}

export const TopStoriesWidget: React.FC<TopStoriesWidgetProps> = ({
  stories,
  onOpenAiSummary,
  onSeeAll,
  onSelectSymbol,
}) => {
  const [expanded, setExpanded] = useState(false);
  const visibleStories = expanded ? stories : stories.slice(0, 3);

  return (
    <section aria-label="Top Stories" className="w-full flex flex-col">
      {/* Header Row (rp-flex rp-justify-between rp-font-semibold rp-text-lg rp-mb-2 -> 20px/28px matching Portfolio, XM Traders Club, and Top Movers) */}
      <div className="flex items-center justify-between h-[28px] mb-[8px]">
        <h2 className="text-[20px] font-semibold leading-[28px] text-white m-0">Top Stories</h2>
        <button
          type="button"
          onClick={onSeeAll}
          className="text-[14px] leading-[20px] font-semibold text-[#5658eb] hover:text-[#7072f5] transition-colors cursor-pointer"
        >
          See all
        </button>
      </div>

      {/* Stories List (.news-card-container + .news-card { padding: 1rem; row+row margin-top: 0.75rem }) */}
      <div className="w-full flex flex-col">
        {visibleStories.map((story, idx) => {
          const hasSymbols = story.symbols.length > 0;
          const parts = story.timestamp.split(/\s+/).filter(Boolean);
          const datePart = story.date ?? parts[0] ?? story.timestamp;
          const timePart = story.time ?? (parts.length > 1 ? parts[parts.length - 1] : '');

          return (
            <article
              key={story.id}
              onClick={() => onOpenAiSummary(story)}
              className={`w-full p-[16px] cursor-pointer hover:bg-[#94a3b8]/[0.12] transition-colors ${
                idx < visibleStories.length - 1 ? 'border-b border-[#2d3344]' : ''
              }`}
            >
              {/* Card Header: 80x24 Reuters Wordmark + 4x4 Dot + Date/Time + 33x33 #212839 AI Summary Button */}
              <div className="flex items-center justify-between min-h-[33px]">
                <div className="flex items-center min-w-0">
                  <ReutersWordmarkIcon />
                  <span
                    aria-hidden="true"
                    className="w-[4px] h-[4px] rounded-full bg-[#b9c9df]/[0.4] mx-[8px] shrink-0"
                  />
                  <span className="inline-flex items-center gap-[8px] text-[12px] leading-[18px] font-normal text-[#94a3b8] tabular-nums">
                    <span>{datePart}</span>
                    {timePart && <span>{timePart}</span>}
                  </span>
                </div>

                <button
                  type="button"
                  aria-label={`AI Summary for ${story.title}`}
                  title="AI Summary"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenAiSummary(story);
                  }}
                  className="w-[33px] h-[33px] rounded-full bg-[#212839] hover:bg-[#2d364c] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                >
                  <AiSummaryIcon className="w-[22px] h-[22px] block text-white" />
                </button>
              </div>

              {/* Story Title */}
              <h3 className="mt-[12px] mb-0 text-[16px] font-semibold leading-[24px] text-white xm-line-clamp-3">
                {story.title}
              </h3>

              {/* Related 24x24 Circular Stock/Instrument Badges */}
              {hasSymbols && (
                <div className="mt-[12px] flex items-center gap-[8px]">
                  {story.symbols.map((sym) => (
                    <button
                      key={sym.name}
                      type="button"
                      aria-label={sym.name}
                      title={sym.name}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectSymbol?.(sym.name);
                      }}
                      className="w-[24px] h-[24px] rounded-full hover:scale-105 transition-transform cursor-pointer focus:outline-none"
                    >
                      <InstrumentIcon iconKey={sym.iconKey} size={24} variant="light" />
                    </button>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Bottom Keep Reading CTA (.keep-reading__btn: var(--background-200-alpha) -> #333a4d, 8px radius, 40px height) */}
      <div className="px-[16px] mt-[8px]">
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="w-full h-[40px] rounded-[8px] bg-[#333a4d] hover:bg-[#252c3d] text-white text-[14px] leading-[20px] font-semibold transition-colors cursor-pointer"
        >
          {expanded ? 'Show Less' : 'Keep Reading'}
        </button>
      </div>
    </section>
  );
};
