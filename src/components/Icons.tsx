import React, { useId, useState, useEffect } from 'react';
import type { InstrumentIconKey } from '../data/dashboardData';
import { VerbatimReutersWordmark, VerbatimReutersGlobe } from './ReutersWordmarkSvg';

/* Exact XM Logo SVG extracted verbatim from live DOM (viewBox="0 0 48 28") */
export const XmLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-12 h-7' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 28" fill="none" className={className}>
    <path d="M41.8706 24H47.9975V6.28528L41.8706 14.1588V24Z" fill="currentColor" />
    <path
      d="M48.0001 4V4.56418L37.2019 18.3962L32.5158 12.4074V24H26.3889V4.00606L32.8406 4L37.1949 9.583L41.5407 4H47.9992H48.0001Z"
      fill="currentColor"
    />
    <path
      d="M26.389 4.00598H19.4649L15.1476 9.55437H15.1468L11.6856 14.0012L3.90625 23.9991H10.8304L15.1485 18.4507L19.3396 23.8372L19.4657 23.9991H26.3899L18.6106 14.0021L26.389 4.00598Z"
      fill="currentColor"
    />
    <path d="M0 4.00598V23.9991L7.7793 14.0021L0 4.00598Z" fill="#FF0000" />
    <path
      d="M10.8289 4.00598H3.90479L11.0311 13.103L14.4992 8.6631L10.8289 4.00598Z"
      fill="currentColor"
    />
  </svg>
);

/* --- Verbatim Navigation Rail / Mobile Bottom Bar 30x30 Masked Icons (live my.xm.com/member) --- */
export const NavHomeIcon: React.FC<{ active?: boolean }> = ({ active }) => {
  const uid = useId();
  const gradId = `${uid}-home-grad`;
  const maskId = `${uid}-home-mask`;
  return (
    <svg viewBox="0 0 30 30" xmlns="http://www.w3.org/2000/svg" className="w-[30px] h-[30px] block">
      <defs>
        <linearGradient
          id={gradId}
          x1="15"
          y1="0"
          x2="15"
          y2="30"
          spreadMethod="pad"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#30b5a0" />
          <stop offset="100%" stopColor="#45cb76" />
        </linearGradient>
      </defs>
      <g mask={`url(#${maskId})`}>
        <path
          d="M0,0h30v30h-30Z"
          fill={active ? `url(#${gradId})` : 'currentColor'}
          fillRule="evenodd"
        />
        <mask
          id={maskId}
          style={{ maskType: 'alpha' }}
          x="-150%"
          y="-150%"
          height="400%"
          width="400%"
        >
          <g transform="matrix(.999 0 0 0.999 0.0375 0.032)">
            <g transform="translate(15,24)">
              <g transform="scale(1,1)">
                <g transform="translate(-15,-24)">
                  <g transform="translate(15,20)">
                    <rect
                      width="7.999752"
                      height="0.100006"
                      rx="0"
                      ry="0"
                      transform="translate(-3.999876,0)"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                  <path
                    d="M23,26h-14c-1.10457,0-2-.8954-2-2v-9c0-.6172.31282-1.2211.8-1.6l7-5.98c.7222-.56173,1.6778-.56173,2.4,0l7,5.98c.4872.3789.8.9828.8,1.6v9c0,1.1046-.8954,2-2,2Z"
                    transform="translate(-1 -2)"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                </g>
              </g>
            </g>
          </g>
        </mask>
      </g>
    </svg>
  );
};

export const NavMarketsIcon: React.FC<{ active?: boolean }> = ({ active }) => {
  const uid = useId();
  const gradId = `${uid}-mkts-grad`;
  const maskId = `${uid}-mkts-mask`;
  return (
    <svg viewBox="0 0 30 30" xmlns="http://www.w3.org/2000/svg" className="w-[30px] h-[30px] block">
      <defs>
        <linearGradient
          id={gradId}
          x1="114.5"
          y1="11"
          x2="114.5"
          y2="41"
          spreadMethod="pad"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#30b5a0" />
          <stop offset="100%" stopColor="#45cb76" />
        </linearGradient>
      </defs>
      <g transform="translate(-22.513 -9)" mask={`url(#${maskId})`}>
        <g transform="translate(-74.987 0)">
          <path
            d="M99.5,41v-30h30v30h-30Z"
            transform="translate(-2 -2)"
            fill={active ? `url(#${gradId})` : 'currentColor'}
            fillRule="evenodd"
          />
        </g>
        <mask
          id={maskId}
          style={{ maskType: 'alpha' }}
          x="-150%"
          y="-150%"
          height="400%"
          width="400%"
        >
          <g transform="matrix(.999 0 0 0.999 0.0375 0.032)">
            <g transform="translate(37.5,24) scale(1,1)">
              <g transform="translate(-37.5,-24)">
                <rect
                  width="17"
                  height="17"
                  rx="3"
                  ry="3"
                  transform="translate(29 15.5)"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                <path
                  d="M29,27l6.5-5l4,4L46,21"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          </g>
        </mask>
      </g>
    </svg>
  );
};

export const NavTradeIcon: React.FC<{ active?: boolean }> = ({ active }) => {
  const uid = useId();
  const gradId = `${uid}-trade-grad`;
  const maskId = `${uid}-trade-mask`;
  return (
    <svg viewBox="0 0 30 30" xmlns="http://www.w3.org/2000/svg" className="w-[30px] h-[30px] block">
      <defs>
        <linearGradient
          id={gradId}
          x1="15"
          y1="0"
          x2="15"
          y2="30"
          spreadMethod="pad"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#30b5a0" />
          <stop offset="100%" stopColor="#45cb76" />
        </linearGradient>
      </defs>
      <g mask={`url(#${maskId})`}>
        <g>
          <path
            d="M0,30V0h30v30h-30Z"
            fill={active ? `url(#${gradId})` : 'currentColor'}
            fillRule="evenodd"
          />
        </g>
        <mask
          id={maskId}
          style={{ maskType: 'alpha' }}
          x="-150%"
          y="-150%"
          width="400%"
          height="400%"
        >
          <g>
            <g transform="translate(23,26)">
              <g transform="scale(1,1)">
                <path
                  d="M22.998043,11c0,0-2,0-2,0s0,10,0,10s2,0,2,0s0,5,0,5s0-5,0-5s2,0,2,0s0-10,0-10-2,0-2,0s.001957-3,.001957-3"
                  transform="translate(-22.998043,-26)"
                  fill="none"
                  stroke="#000000"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </g>
            <g transform="translate(15,4)">
              <g transform="scale(1,1)">
                <path
                  d="M14.998043,9c0,0-2,0-2,0s0,4,0,4s2,0,2,0s0,3,0,3s0-3,0-3s2,0,2,0s0-4,0-4-2,0-2,0s.001957-5,.001957-5"
                  transform="translate(-14.998043,-4)"
                  fill="none"
                  stroke="#000000"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </g>
            <g transform="translate(7,8)">
              <g transform="scale(1,1)">
                <path
                  d="M6.998043,12c0,0-2,0-2,0s0,6,0,6s2,0,2,0s0,4,0,4s0-4,0-4s2,0,2,0s0-6,0-6-2,0-2,0C6.998043,12,7,8,7,8"
                  transform="translate(-6.998043,-8)"
                  fill="none"
                  stroke="#000000"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          </g>
        </mask>
      </g>
    </svg>
  );
};

export const NavPortfolioIcon: React.FC<{ active?: boolean; hasDot?: boolean }> = ({
  active,
  hasDot = false,
}) => {
  const uid = useId();
  const gradId = `${uid}-port-grad`;
  const maskId = `${uid}-port-mask`;
  const pocketMaskId = `${uid}-port-pocket`;
  return (
    <div className="relative flex items-center justify-center">
      <svg viewBox="0 0 30 30" xmlns="http://www.w3.org/2000/svg" className="w-[30px] h-[30px] block">
        <defs>
          <linearGradient id={gradId} x1="15" y1="0" x2="15" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#30b5a0" />
            <stop offset="100%" stopColor="#45cb76" />
          </linearGradient>
        </defs>
        <g mask={`url(#${maskId})`}>
          <path
            d="M0 30V0h30v30H0Z"
            fill={active ? `url(#${gradId})` : 'currentColor'}
            fillRule="evenodd"
          />
          <mask
            id={maskId}
            style={{ maskType: 'alpha' }}
            x="-150%"
            y="-150%"
            width="400%"
            height="400%"
          >
            <g transform="translate(15 24)">
              <g transform="scale(1 1)">
                <g transform="translate(-15 -24)">
                  <g mask={`url(#${pocketMaskId})`}>
                    <rect
                      width="20"
                      height="14"
                      rx="2"
                      ry="2"
                      transform="translate(5 10)"
                      fill="#ffffff"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <mask
                      id={pocketMaskId}
                      style={{ maskType: 'alpha' }}
                      x="-150%"
                      y="-150%"
                      width="400%"
                      height="400%"
                    >
                      <g transform="translate(19 27)">
                        <rect
                          width="4"
                          height="4"
                          rx="1"
                          ry="1"
                          transform="translate(-2 -2)"
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="2"
                        />
                      </g>
                      <g transform="translate(11 27)">
                        <circle
                          r="2"
                          transform="translate(0 0)"
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="2"
                        />
                      </g>
                    </mask>
                  </g>
                  <rect
                    width="20"
                    height="14"
                    rx="2"
                    ry="2"
                    transform="translate(5 10)"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M0,3C0,1.343146,1.343146,0,3,0h2C6.656854,0,8,1.343146,8,3"
                    transform="translate(11 6)"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              </g>
            </g>
          </mask>
        </g>
      </svg>
      {hasDot && (
        <span className="absolute top-0 -right-[2px] w-[8px] h-[8px] rounded-full bg-[#717bbc]" />
      )}
    </div>
  );
};

export const NavCopyTradingIcon: React.FC<{ active?: boolean; size?: number }> = ({
  active,
  size = 30,
}) => {
  const uid = useId();
  const gradId = `${uid}-copy-grad`;
  const maskId = `${uid}-copy-mask`;
  return (
    <svg
      viewBox="0 0 30 30"
      width={size}
      height={size}
      xmlns="http://www.w3.org/2000/svg"
      className="block"
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="114.5"
          y1="11"
          x2="114.5"
          y2="41"
          spreadMethod="pad"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#30b5a0" />
          <stop offset="100%" stopColor="#45cb76" />
        </linearGradient>
      </defs>
      <g transform="translate(-172.5 -9)" mask={`url(#${maskId})`}>
        <g transform="translate(75 0)">
          <path
            d="M99.5,41v-30h30v30h-30Z"
            transform="translate(-2 -2)"
            fill={active ? `url(#${gradId})` : 'currentColor'}
            fillRule="evenodd"
          />
        </g>
        <mask
          id={maskId}
          style={{ maskType: 'luminance' }}
          x="-150%"
          y="-150%"
          height="400%"
          width="400%"
        >
          <g>
            <g transform="translate(190.25,21.25)">
              <g transform="rotate(180) scale(-1,1)">
                <rect
                  width="13.5"
                  height="13.5"
                  rx="2"
                  ry="2"
                  transform="translate(-6.75,-6.75)"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDashoffset="4"
                  strokeDasharray="4.3,3.5,1.5,3.5"
                />
              </g>
            </g>
            <g transform="translate(184.75,26.75)">
              <rect
                width="13.5"
                height="13.5"
                rx="2"
                ry="2"
                transform="translate(-6.75,-6.75)"
                stroke="#ffffff"
                strokeWidth="2"
                fill="#000000"
              />
            </g>
          </g>
        </mask>
      </g>
    </svg>
  );
};

export const NavCompetitionsIcon: React.FC<{ active?: boolean; size?: number }> = ({
  active,
  size = 30,
}) => {
  const uid = useId();
  const gradId = `${uid}-comp-grad`;
  const maskId = `${uid}-comp-mask`;
  return (
    <svg
      viewBox="0 0 30 30"
      width={size}
      height={size}
      xmlns="http://www.w3.org/2000/svg"
      className="block"
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="114.5"
          y1="11"
          x2="114.5"
          y2="41"
          spreadMethod="pad"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#30b5a0" />
          <stop offset="100%" stopColor="#45cb76" />
        </linearGradient>
      </defs>
      <g transform="translate(-247.5 -9)" mask={`url(#${maskId})`}>
        <g transform="translate(150 0)">
          <path
            d="M99.5,41v-30h30v30h-30Z"
            transform="translate(-2 -2)"
            fill={active ? `url(#${gradId})` : 'currentColor'}
            fillRule="evenodd"
          />
        </g>
        <mask
          id={maskId}
          style={{ maskType: 'luminance' }}
          x="-150%"
          y="-150%"
          height="400%"
          width="400%"
        >
          <g transform="translate(262.5,33.494565)">
            <g transform="scale(1,1)">
              <g transform="translate(-11,-19.494565)">
                <g transform="translate(11,18.5) scale(1,1)">
                  <path
                    d="M6,18.5h10"
                    transform="translate(-11,-18.5)"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </g>
                <path d="M11,18.5v-4" fill="none" stroke="#ffffff" strokeWidth="2" />
                <g transform="translate(1,6.861111)">
                  <path
                    d="M1,3.5L1,8"
                    transform="translate(-1,-5.75)"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </g>
                <path
                  d="M4.5,2.5c0-.55228.44772-1,1-1h11c.5523,0,1,.44772,1,1v5.5c0,3.5899-2.9101,6.5-6.5,6.5v0c-3.58985,0-6.5-2.9101-6.5-6.5v-5.5Z"
                  stroke="#ffffff"
                  strokeWidth="2"
                  fill="#000000"
                />
                <g transform="translate(21,6.861111)">
                  <path
                    d="M21,3.5v4.5"
                    transform="translate(-21,-5.75)"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </g>
              </g>
            </g>
          </g>
        </mask>
      </g>
    </svg>
  );
};

export const NavMoreIcon: React.FC<{ active?: boolean }> = ({ active }) => {
  const uid = useId();
  const gradId = `${uid}-more-grad`;
  const maskId = `${uid}-more-mask`;
  return (
    <svg viewBox="0 0 30 30" xmlns="http://www.w3.org/2000/svg" className="w-[30px] h-[30px] block">
      <defs>
        <linearGradient
          id={gradId}
          x1="114.5"
          y1="11"
          x2="114.5"
          y2="41"
          spreadMethod="pad"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#30b5a0" />
          <stop offset="100%" stopColor="#45cb76" />
        </linearGradient>
      </defs>
      <g transform="translate(-322.5 -9)" mask={`url(#${maskId})`}>
        <g transform="translate(225 0)">
          <path
            d="M99.5,41v-30h30v30h-30Z"
            transform="translate(-2 -2)"
            fill={active ? `url(#${gradId})` : 'currentColor'}
            fillRule="evenodd"
          />
        </g>
        <mask
          id={maskId}
          style={{ maskType: 'alpha' }}
          x="-150%"
          y="-150%"
          height="400%"
          width="400%"
        >
          <g>
            <g transform="translate(339.25,25.75) scale(1,1)">
              <rect
                width="6.75"
                height="6.75"
                rx="2"
                ry="2"
                fill="none"
                stroke="#64758b"
                strokeWidth="2"
              />
            </g>
            <g transform="translate(335.75,25.75) scale(1,1)">
              <rect
                width="6.75"
                height="6.75"
                rx="2"
                ry="2"
                transform="translate(-6.75,0)"
                fill="none"
                stroke="#64758b"
                strokeWidth="2"
              />
            </g>
            <g transform="translate(342.624771,18.875122)">
              <g transform="rotate(45)">
                <g transform="scale(1,1)">
                  <rect
                    width="6.75"
                    height="6.75"
                    rx="2"
                    ry="2"
                    transform="translate(-3.375,-3.375)"
                    fill="none"
                    stroke="#64758b"
                    strokeWidth="2"
                  />
                </g>
              </g>
            </g>
            <g transform="translate(335.75,22.25) scale(1,1)">
              <rect
                width="6.75"
                height="6.75"
                rx="2"
                ry="2"
                transform="translate(-6.75,-6.75)"
                fill="none"
                stroke="#64758b"
                strokeWidth="2"
              />
            </g>
          </g>
        </mask>
      </g>
    </svg>
  );
};

export const NavSupportIcon: React.FC = () => {
  const uid = useId();
  const maskId = `${uid}-sup-mask`;
  return (
    <svg
      viewBox="0 0 30 30"
      xmlns="http://www.w3.org/2000/svg"
      className="w-[30px] h-[30px] block text-[#94a3b8] group-hover:text-white transition-colors"
    >
      <g mask={`url(#${maskId})`}>
        <path d="M99.5,41v-30h30v30h-30Z" transform="translate(-99.5 -11)" fill="currentColor" />
        <mask
          id={maskId}
          style={{ maskType: 'alpha' }}
          x="-150%"
          y="-150%"
          height="400%"
          width="400%"
        >
          <g transform="translate(15,15) scale(1,1)">
            <g transform="translate(-10,-10.501525)">
              <rect width="5" height="4.00305" rx="2" ry="2" transform="translate(7.49744 16)" />
              <path
                d="M1,11.5L1,10c0-4.97056,4.02944-9,9-9s9,4.02944,9,9v5c0,1.6569-1.3431,3-3,3h-6"
                fill="none"
                stroke="#000000"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <g transform="translate(14.75,11.5)">
                <path
                  d="M17,12c0,1.6569-1.3431,3-3,3h-.5c-.5523,0-1-.4477-1-1v-5c0-.55229.4477-1,1-1h.5c1.6569,0,3,1.34315,3,3v1Z"
                  transform="translate(-14.75,-11.5)"
                />
              </g>
              <g transform="translate(5.24744,11.50154)">
                <path
                  d="M2.99744,11.0098c0-1.65689,1.34314-3.00003,3-3.00003h.5c.55228,0,1,.44771,1,1v5.00003c0,.5523-.44772,1-1,1h-.5c-1.65686,0-3-1.3432-3-3v-1Z"
                  transform="translate(-5.24744,-11.509785)"
                />
              </g>
            </g>
          </g>
        </mask>
      </g>
    </svg>
  );
};

/* --- Top Header Verbatim 30x30 Animated-Icon SVGs (live my.xm.com/member) --- */
export const HeaderBellIcon: React.FC<{ className?: string }> = ({
  className = 'min-w-[30px] min-h-[30px] w-[30px] h-[30px] block shrink-0 pointer-events-none',
}) => (
  <svg viewBox="0 0 30 30" className={className}>
    <g>
      <path
        d="M13.007,25h4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M24.739,20.36c-.01-.08-.03-.14-.04-.18-.03-.09-.06-.18-.1-.25-.06-.14-.15-.3-.25-.47s-.21-.36-.35-.59-.3-.48-.48-.77v-.02c-.15-.22-.28-.47-.41-.73-.03-.06-.06-.11-.08-.17-.13-.27-.25-.56-.36-.88-.02-.05-.03-.11-.05-.16-.1-.3-.19-.62-.27-.96-.01-.06-.03-.12-.05-.19-.08-.38-.15-.79-.19-1.22-.06-.54-.1-1.12-.1-1.76c0-3.87-3.13-7-7-7s-6.99,3.13-6.99,7c0,.63-.04,1.21-.1,1.76-.05.43-.11.85-.19,1.23-.01.07-.03.12-.05.19-.08.34-.17.66-.27.96-.02.05-.03.11-.05.16-.11.32-.23.61-.36.88-.03.06-.06.12-.08.17-.13.26-.26.51-.4.73v.02c-.37.57-.65,1.03-.84,1.36-.1.17-.18.33-.25.47-.03.07-.07.16-.1.25-.01.04-.03.1-.04.18s-.02.17-.01.27c.01.14.04.37.17.61s.32.39.43.47c.25.19.54.23.63.24.15.02.31.03.48.04.06,0,.14,0,.2,0c.31,0,.7,0,1.18,0h13.27c.58,0,1.04,0,1.38-.01.17,0,.34-.02.48-.04.07-.01.25-.04.44-.13.06-.03.13-.07.19-.11.11-.08.29-.23.43-.47.13-.24.16-.48.17-.61c0-.1,0-.19-.01-.27h.02Zm-3.11-.35h-13.22c-.28,0-.52,0-.73,0c.07-.12.15-.25.24-.39s.19-.3.29-.47c.17-.27.33-.57.48-.88.04-.07.07-.15.11-.22.15-.33.3-.67.43-1.04.02-.05.03-.1.05-.15.12-.34.22-.71.31-1.09.02-.09.05-.18.07-.27.09-.43.17-.89.23-1.37c0-.04.01-.06.02-.1.07-.62.12-1.28.12-2c0-2.76,2.24-5,5-5s5,2.24,5,5c0,.71.05,1.37.12,2c0,.04.01.06.02.1.06.48.14.94.23,1.37.02.09.04.18.07.27.09.38.2.75.31,1.09.02.05.03.1.05.15.13.37.28.72.43,1.04.04.08.07.15.11.22.16.32.32.62.48.89.21.34.39.63.54.87-.21,0-.45,0-.73,0l-.03-.02Z"
        clipRule="evenodd"
        fill="currentColor"
        fillRule="evenodd"
      />
    </g>
  </svg>
);

export const HeaderWalletIcon: React.FC<{ className?: string }> = ({
  className = 'min-w-[30px] min-h-[30px] w-[30px] h-[30px] block shrink-0 pointer-events-none',
}) => (
  <svg viewBox="0 0 30 30" className={className}>
    <g transform="translate(-172.5 -9)">
      <g transform="translate(151.475143 -8.01)">
        <g transform="translate(40.024857,28.01)">
          <g className="transition-transform duration-300 ease-out delay-75 group-hover:-translate-y-[6.8px]">
            <rect
              width="4"
              height="4"
              rx="1"
              ry="1"
              transform="translate(-2,-2)"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
          </g>
        </g>
        <g transform="translate(32.024857,27.01)">
          <g className="transition-transform duration-300 ease-out group-hover:-translate-y-[6px]">
            <circle r="2" fill="none" stroke="currentColor" strokeWidth="2" />
          </g>
        </g>
        <g transform="translate(36.024857,32.01)">
          <rect
            width="18"
            height="16"
            rx="2"
            ry="2"
            transform="translate(-9,-8)"
            stroke="currentColor"
            strokeWidth="2"
            fill="var(--canvas-bg, #0f172a)"
          />
        </g>
        <g transform="translate(43.524857,32.01)">
          <rect
            width="7"
            height="5"
            rx="2"
            ry="2"
            transform="translate(-3.5,-2.5)"
            stroke="currentColor"
            strokeWidth="2"
            fill="var(--canvas-bg, #0f172a)"
          />
        </g>
      </g>
    </g>
  </svg>
);

export const HeaderProfileIcon: React.FC<{ className?: string }> = ({
  className = 'min-w-[30px] min-h-[30px] w-[30px] h-[30px] block shrink-0 pointer-events-none',
}) => (
  <svg viewBox="0 0 30 30" className={className}>
    <g transform="translate(15,15) scale(1,1)">
      <circle r="10" fill="none" stroke="currentColor" strokeWidth="2" />
      <g transform="translate(0,6.7)">
        <path
          d="M173.205398,39.551265L173.535,39c.692-1.1956,1.984-2,3.465-2h6c1.481,0,2.773.8044,3.465,2l.31737.510963"
          transform="translate(-179.934093,-38.275633)"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </g>
      <g transform="translate(0,-2.2)">
        <circle r="4" fill="none" stroke="currentColor" strokeWidth="2" />
      </g>
    </g>
  </svg>
);

/* --- Verbatim Shared Micro-Icons (live my.xm.com/member ion-icons) --- */
export const ChevronDown16Icon: React.FC<{ className?: string }> = ({
  className = 'w-[16px] h-[16px] shrink-0 block',
}) => (
  <svg viewBox="0 0 16 16" fill="none" className={className}>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M3.52858 5.5286C3.78892 5.26825 4.21103 5.26825 4.47138 5.5286L7.99998 9.05719L11.5286 5.5286C11.7889 5.26825 12.211 5.26825 12.4714 5.5286C12.7317 5.78895 12.7317 6.21106 12.4714 6.47141L8.47138 10.4714C8.21103 10.7318 7.78892 10.7318 7.52858 10.4714L3.52858 6.47141C3.26823 6.21106 3.26823 5.78895 3.52858 5.5286Z"
      fill="currentColor"
    />
  </svg>
);

export const ChevronRight24Icon: React.FC<{ className?: string }> = ({
  className = 'w-[20px] h-[20px] shrink-0 block',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M8.29289 5.29289C8.68342 4.90237 9.31658 4.90237 9.70711 5.29289L15.7071 11.2929C16.0976 11.6834 16.0976 12.3166 15.7071 12.7071L9.70711 18.7071C9.31658 19.0976 8.68342 19.0976 8.29289 18.7071C7.90237 18.3166 7.90237 17.6834 8.29289 17.2929L13.5858 12L8.29289 6.70711C7.90237 6.31658 7.90237 5.68342 8.29289 5.29289Z"
      fill="currentColor"
    />
  </svg>
);

export const Plus24Icon: React.FC<{ className?: string }> = ({
  className = 'w-[20px] h-[20px] shrink-0 block',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12 4C12.5523 4 13 4.44772 13 5V11H19C19.5523 11 20 11.4477 20 12C20 12.5523 19.5523 13 19 13H13V19C13 19.5523 12.5523 20 12 20C11.4477 20 11 19.5523 11 19V13H5C4.44772 13 4 12.5523 4 12C4 11.4477 4.44772 11 5 11H11V5C11 4.44772 11.4477 4 12 4Z"
      fill="currentColor"
    />
  </svg>
);

export const XClose24Icon: React.FC<{ className?: string }> = ({
  className = 'w-[24px] h-[24px] shrink-0 block',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M5.29289 5.29289C5.68342 4.90237 6.31658 4.90237 6.70711 5.29289L12 10.5858L17.2929 5.29289C17.6834 4.90237 18.3166 4.90237 18.7071 5.29289C19.0976 5.68342 19.0976 6.31658 18.7071 6.70711L13.4142 12L18.7071 17.2929C19.0976 17.6834 19.0976 18.3166 18.7071 18.7071C18.3166 19.0976 17.6834 19.0976 17.2929 18.7071L12 13.4142L6.70711 18.7071C6.31658 19.0976 5.68342 19.0976 5.29289 18.7071C4.90237 18.3166 4.90237 17.6834 5.29289 17.2929L10.5858 12L5.29289 6.70711C4.90237 6.31658 4.90237 5.68342 5.29289 5.29289Z"
      fill="currentColor"
    />
  </svg>
);

export const TopMoverArrow16Icon: React.FC<{ isPositive?: boolean; className?: string }> = ({
  isPositive = true,
  className = 'w-[16px] h-[16px] shrink-0 block',
}) => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    className={`${className} ${isPositive ? 'rotate-180' : ''}`}
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M7.99984 2.66667C8.36803 2.66667 8.6665 2.96515 8.6665 3.33334V11.0572L12.1951 7.5286C12.4554 7.26825 12.8776 7.26825 13.1379 7.5286C13.3983 7.78895 13.3983 8.21106 13.1379 8.47141L8.47124 13.1381C8.21089 13.3984 7.78878 13.3984 7.52843 13.1381L2.86177 8.47141C2.60142 8.21106 2.60142 7.78895 2.86177 7.5286C3.12212 7.26825 3.54423 7.26825 3.80458 7.5286L7.33317 11.0572V3.33334C7.33317 2.96515 7.63165 2.66667 7.99984 2.66667Z"
      fill="currentColor"
    />
  </svg>
);

export const CustomiseHome19Icon: React.FC<{ className?: string }> = ({
  className = 'w-[19px] h-[19px] shrink-0 block',
}) => {
  const clipId = useId();
  return (
    <svg viewBox="0 0 19 19" fill="none" className={className}>
      <g clipPath={`url(#${clipId})`}>
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M14.0819 1.41885C15.0466 0.454133 16.6107 0.454135 17.5754 1.41885C18.5401 2.38356 18.5401 3.94768 17.5754 4.91239L10.0071 12.4806C9.99148 12.4963 9.97596 12.5119 9.96056 12.5273C9.73307 12.7552 9.53249 12.9562 9.29067 13.1043C9.07824 13.2345 8.84664 13.3305 8.60437 13.3886C8.3286 13.4548 8.04468 13.4546 7.72264 13.4543C7.70085 13.4542 7.67888 13.4542 7.65672 13.4542H6.33144C5.89434 13.4542 5.54001 13.0999 5.54001 12.6628V11.3375C5.54001 11.3154 5.53999 11.2934 5.53997 11.2716C5.53967 10.9496 5.5394 10.6656 5.60561 10.3899C5.66377 10.1476 5.7597 9.91601 5.88988 9.70358C6.03807 9.46176 6.23902 9.26118 6.46694 9.03368C6.48237 9.01828 6.49792 9.00276 6.51359 8.98709L14.0819 1.41885ZM16.4561 2.5381C16.1096 2.19153 15.5477 2.19153 15.2011 2.5381L7.63284 10.1063C7.33244 10.4067 7.27705 10.4693 7.23949 10.5306C7.1961 10.6014 7.16412 10.6786 7.14473 10.7594C7.12795 10.8293 7.12287 10.9127 7.12287 11.3375V11.8714H7.65672C8.08154 11.8714 8.16496 11.8663 8.23486 11.8495C8.31562 11.8301 8.39282 11.7981 8.46363 11.7547C8.52492 11.7172 8.5875 11.6618 8.8879 11.3614L16.4561 3.79314C16.8027 3.44657 16.8027 2.88467 16.4561 2.5381ZM5.34906 2.37419L8.70575 2.37419C9.14284 2.37419 9.49718 2.72853 9.49718 3.16562C9.49718 3.60272 9.14284 3.95705 8.70575 3.95705H5.38174C4.70382 3.95705 4.24297 3.95767 3.88676 3.98677C3.53978 4.01512 3.36234 4.0665 3.23856 4.12957C2.94073 4.28133 2.69858 4.52347 2.54683 4.82131C2.48376 4.94509 2.43237 5.12253 2.40402 5.46951C2.37492 5.82572 2.3743 6.28656 2.3743 6.96449V13.6125C2.3743 14.2904 2.37492 14.7513 2.40402 15.1075C2.43237 15.4545 2.48376 15.6319 2.54683 15.7557C2.69858 16.0535 2.94073 16.2957 3.23856 16.4474C3.36234 16.5105 3.53978 16.5619 3.88676 16.5902C4.24297 16.6193 4.70382 16.6199 5.38174 16.6199H12.0298C12.7077 16.6199 13.1685 16.6193 13.5247 16.5902C13.8717 16.5619 14.0492 16.5105 14.1729 16.4474C14.4708 16.2957 14.7129 16.0535 14.8647 15.7557C14.9277 15.6319 14.9791 15.4545 15.0075 15.1075C15.0366 14.7513 15.0372 14.2904 15.0372 13.6125V10.2885C15.0372 9.8514 15.3915 9.49707 15.8286 9.49707C16.2657 9.49707 16.6201 9.8514 16.6201 10.2885V13.6452C16.6201 14.2823 16.6201 14.8081 16.5851 15.2364C16.5487 15.6812 16.4707 16.0902 16.275 16.4743C15.9715 17.07 15.4872 17.5542 14.8915 17.8578C14.5074 18.0535 14.0985 18.1315 13.6536 18.1678C13.2253 18.2028 12.6995 18.2028 12.0625 18.2028H5.34904C4.71197 18.2028 4.18618 18.2028 3.75786 18.1678C3.313 18.1315 2.90407 18.0535 2.51996 17.8578C1.92429 17.5542 1.44 17.07 1.13649 16.4743C0.940773 16.0902 0.862766 15.6812 0.82642 15.2364C0.791425 14.8081 0.791433 14.2823 0.791443 13.6452V6.9318C0.791433 6.29472 0.791425 5.76893 0.82642 5.34061C0.862766 4.89575 0.940773 4.48681 1.13649 4.10271C1.44 3.50704 1.92429 3.02274 2.51996 2.71923C2.90407 2.52352 3.313 2.44551 3.75786 2.40917C4.18618 2.37417 4.71198 2.37418 5.34906 2.37419Z"
          fill="currentColor"
        />
      </g>
      <defs>
        <clipPath id={clipId}>
          <rect width="18.9943" height="18.9943" fill="currentColor" />
        </clipPath>
      </defs>
    </svg>
  );
};

/* --- Banner, Account & Quick Actions Verbatim Icons --- */
export const ShieldCheckIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none">
    <path
      d="M12 2.85L4.6 5.95C4.25 6.1 4 6.45 4 6.84V11.8C4 16.55 7.45 20.55 11.72 21.9C11.9 21.96 12.1 21.96 12.28 21.9C16.55 20.55 20 16.55 20 11.8V6.84C20 6.45 19.75 6.1 19.4 5.95L12 2.85Z"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <path
      d="M8.85 12.1L10.95 14.2L15.35 9.8"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const QuickActionCopyTradingIcon: React.FC<{ useGradient?: boolean }> = ({
  useGradient = false,
}) => {
  const gradId = useId();
  return (
    <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block" fill="none">
      {useGradient && (
        <defs>
          <linearGradient id={gradId} x1="1" y1="1" x2="23" y2="23" gradientUnits="userSpaceOnUse">
            <stop stopColor="#89F7FE" />
            <stop offset="1" stopColor="#66A6FF" />
          </linearGradient>
        </defs>
      )}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M13.0001 2C13.0001 1.44772 13.4478 1 14.0001 1H16C16.5522 1 17 1.44772 17 2C17 2.55228 16.5522 3 16 3H14.0001C13.4478 3 13.0001 2.55228 13.0001 2ZM11.4999 1.98925C11.5074 2.54148 11.0658 2.99522 10.5136 3.0027C9.81968 3.01211 9.63945 3.06138 9.54601 3.10899C9.35785 3.20487 9.20487 3.35785 9.109 3.54601C9.06139 3.63945 9.01211 3.81968 9.00271 4.51355C8.99522 5.06578 8.54148 5.50739 7.98925 5.49991C7.43701 5.49242 6.99541 5.03868 7.00289 4.48645C7.01178 3.83022 7.04067 3.19995 7.32698 2.63803C7.6146 2.07354 8.07354 1.6146 8.63803 1.32698C9.19995 1.04067 9.83022 1.01178 10.4865 1.00289C11.0387 0.995404 11.4924 1.43701 11.4999 1.98925ZM18.5001 1.98925C18.5076 1.43701 18.9613 0.995404 19.5136 1.00289C20.1698 1.01178 20.8001 1.04067 21.362 1.32698C21.9265 1.6146 22.3854 2.07354 22.673 2.63803C22.9593 3.19995 22.9882 3.83021 22.9971 4.48644C23.0046 5.03867 22.563 5.49241 22.0108 5.4999C21.4585 5.50738 21.0048 5.06577 20.9973 4.51354C20.9879 3.81968 20.9386 3.63945 20.891 3.54601C20.7951 3.35785 20.6422 3.20487 20.454 3.10899C20.3606 3.06138 20.1803 3.01211 19.4865 3.0027C18.9342 2.99522 18.4926 2.54148 18.5001 1.98925ZM22 6.99999C22.5523 6.99999 23 7.44771 23 7.99999V9.99999C23 10.5523 22.5523 11 22 11C21.4477 11 21 10.5523 21 9.99999V7.99999C21 7.44771 21.4477 6.99999 22 6.99999ZM5.16146 7H12.8385C13.3657 6.99998 13.8205 6.99997 14.195 7.03057C14.5904 7.06287 14.9836 7.13419 15.362 7.32698C15.9265 7.6146 16.3854 8.07354 16.673 8.63803C16.8658 9.01641 16.9371 9.40963 16.9694 9.80497C17 10.1795 17 10.6343 17 11.1615V18.8385C17 19.3657 17 19.8204 16.9694 20.195C16.9371 20.5904 16.8658 20.9836 16.673 21.362C16.3854 21.9265 15.9265 22.3854 15.362 22.673C14.9836 22.8658 14.5904 22.9371 14.195 22.9694C13.8205 23 13.3657 23 12.8386 23H5.16144C4.6343 23 4.17954 23 3.80497 22.9694C3.40963 22.9371 3.01641 22.8658 2.63803 22.673C2.07354 22.3854 1.6146 21.9265 1.32698 21.362C1.13419 20.9836 1.06287 20.5904 1.03057 20.195C0.999967 19.8205 0.999983 19.3657 1 18.8385V11.1615C0.999983 10.6343 0.999967 10.1795 1.03057 9.80497C1.06287 9.40963 1.13419 9.01641 1.32698 8.63803C1.6146 8.07354 2.07354 7.6146 2.63803 7.32698C3.01641 7.13419 3.40963 7.06287 3.80497 7.03057C4.17955 6.99997 4.63431 6.99998 5.16146 7ZM3.96784 9.02393C3.69617 9.04612 3.59546 9.0838 3.54601 9.10899C3.35785 9.20487 3.20487 9.35785 3.109 9.54601C3.0838 9.59545 3.04612 9.69617 3.02393 9.96784C3.00078 10.2512 3 10.6234 3 11.2V18.8C3 19.3766 3.00078 19.7488 3.02393 20.0322C3.04612 20.3038 3.0838 20.4045 3.109 20.454C3.20487 20.6422 3.35785 20.7951 3.54601 20.891C3.59546 20.9162 3.69617 20.9539 3.96784 20.9761C4.25117 20.9992 4.62345 21 5.2 21H12.8C13.3766 21 13.7488 20.9992 14.0322 20.9761C14.3038 20.9539 14.4045 20.9162 14.454 20.891C14.6422 20.7951 14.7951 20.6422 14.891 20.454C14.9162 20.4045 14.9539 20.3038 14.9761 20.0322C14.9992 19.7488 15 19.3766 15 18.8V11.2C15 10.6234 14.9992 10.2512 14.9761 9.96784C14.9539 9.69617 14.9162 9.59545 14.891 9.54601C14.7951 9.35785 14.6422 9.20487 14.454 9.10899C14.4045 9.0838 14.3038 9.04612 14.0322 9.02393C13.7488 9.00078 13.3766 9 12.8 9H5.2C4.62345 9 4.25118 9.00078 3.96784 9.02393ZM22.0108 12.5001C22.563 12.5076 23.0046 12.9613 22.9971 13.5135C22.9882 14.1698 22.9593 14.8 22.673 15.362C22.3854 15.9265 21.9265 16.3854 21.362 16.673C20.8001 16.9593 20.1698 16.9882 19.5136 16.9971C18.9613 17.0046 18.5076 16.563 18.5001 16.0108C18.4926 15.4585 18.9342 15.0048 19.4865 14.9973C20.1803 14.9879 20.3606 14.9386 20.454 14.891C20.6422 14.7951 20.7951 14.6422 20.891 14.454C20.9386 14.3606 20.9879 14.1803 20.9973 13.4864C21.0048 12.9342 21.4585 12.4926 22.0108 12.5001Z"
        fill={useGradient ? `url(#${gradId})` : 'currentColor'}
      />
    </svg>
  );
};

export const QuickActionCompetitionsIcon: React.FC<{ useGradient?: boolean }> = ({
  useGradient = false,
}) => {
  const gradId = useId();
  return (
    <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block" fill="none">
      {useGradient && (
        <defs>
          <linearGradient
            id={gradId}
            x1="1"
            y1="2"
            x2="20.9095"
            y2="23.9005"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#89F7FE" />
            <stop offset="1" stopColor="#66A6FF" />
          </linearGradient>
        </defs>
      )}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M7.02608 2C7.03589 2 7.04572 2 7.05556 2L16.9739 2C17.2075 1.99998 17.4349 1.99995 17.628 2.01457C17.8396 2.03059 18.0898 2.0683 18.3452 2.18739C18.7714 2.38611 19.1139 2.72862 19.3126 3.15477C19.4317 3.41015 19.4694 3.6604 19.4854 3.872C19.5001 4.06506 19.5 4.29254 19.5 4.52608L19.5 10.5C19.5 14.3031 16.6694 17.445 13 17.9339V20H17C17.5523 20 18 20.4477 18 21C18 21.5523 17.5523 22 17 22H7C6.44772 22 6 21.5523 6 21C6 20.4477 6.44772 20 7 20H11V17.9339C7.33064 17.445 4.5 14.3031 4.5 10.5V4.55556C4.5 4.54572 4.5 4.5359 4.5 4.52608C4.49997 4.29254 4.49995 4.06506 4.51457 3.872C4.53059 3.6604 4.5683 3.41015 4.68738 3.15477C4.8861 2.72862 5.22861 2.38611 5.65476 2.18739C5.91015 2.0683 6.1604 2.03059 6.37199 2.01457C6.56505 1.99995 6.79253 1.99998 7.02608 2ZM6.50992 4.00992C6.50956 4.01403 6.50921 4.01839 6.50886 4.02302C6.50067 4.13116 6.5 4.28123 6.5 4.55556V10.5C6.5 13.5376 8.96243 16 12 16C15.0376 16 17.5 13.5376 17.5 10.5V4.55556C17.5 4.28123 17.4993 4.13116 17.4911 4.02302C17.4908 4.01839 17.4904 4.01403 17.4901 4.00992C17.486 4.00957 17.4816 4.00921 17.477 4.00886C17.3688 4.00067 17.2188 4 16.9444 4H7.05556C6.78123 4 6.63115 4.00067 6.52301 4.00886C6.51838 4.00921 6.51402 4.00957 6.50992 4.00992ZM2 4C2.55228 4 3 4.44772 3 5V10C3 10.5523 2.55228 11 2 11C1.44772 11 1 10.5523 1 10V5C1 4.44772 1.44772 4 2 4ZM22 4C22.5523 4 23 4.44772 23 5V10C23 10.5523 22.5523 11 22 11C21.4477 11 21 10.5523 21 10V5C21 4.44772 21.4477 4 22 4Z"
        fill={useGradient ? `url(#${gradId})` : 'currentColor'}
      />
    </svg>
  );
};

export const DiamondIcon: React.FC<{ useGradient?: boolean }> = ({ useGradient = false }) => {
  const gradId = useId();
  return (
    <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block" fill="none">
      {useGradient && (
        <defs>
          <linearGradient
            id={gradId}
            x1="1.15005"
            y1="21.7192"
            x2="20.7796"
            y2="0.119647"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#D079EE" />
            <stop offset="1" stopColor="#8A88FB" />
          </linearGradient>
        </defs>
      )}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M7.34729 2.00022C7.35742 2.00029 7.36644 2.00036 7.37424 2.00036H9.97619C9.99162 2 10.0071 2 10.0226 2.00036H13.9765C13.992 2 14.0075 2 14.0229 2.00036H16.6248C16.6326 2.00036 16.6417 2.00029 16.6518 2.00022C16.7504 1.99945 16.9544 1.99787 17.1551 2.05187C17.3247 2.09751 17.485 2.17259 17.6286 2.27368C17.7986 2.3933 17.928 2.55099 17.9905 2.62724C17.9969 2.63507 18.0026 2.64205 18.0076 2.64803L22.3538 7.86343C22.4181 7.94053 22.4971 8.0352 22.5611 8.12494C22.6368 8.23101 22.733 8.38507 22.7911 8.58886C22.8679 8.85783 22.8679 9.14289 22.7911 9.41186C22.733 9.61566 22.6368 9.76972 22.5611 9.87579C22.4971 9.96553 22.4181 10.0602 22.3538 10.1373L13.3655 20.9233C13.2751 21.0318 13.1708 21.1571 13.0707 21.2579C12.958 21.3715 12.7773 21.5321 12.5145 21.6282C12.1819 21.7497 11.8171 21.7497 11.4846 21.6282C11.2217 21.5321 11.0411 21.3715 10.9284 21.2579C10.8283 21.1571 10.7239 21.0318 10.6336 20.9233L1.6581 10.1527C1.65389 10.1476 1.6496 10.1425 1.64525 10.1373C1.58095 10.0602 1.50201 9.96552 1.43796 9.87578C1.36225 9.76971 1.26608 9.61565 1.20794 9.41186C1.13121 9.14289 1.13121 8.85783 1.20794 8.58886C1.26608 8.38507 1.36225 8.23101 1.43796 8.12494C1.50201 8.0352 1.58097 7.94053 1.64526 7.86343C1.64961 7.85821 1.6539 7.85308 1.65811 7.84803L5.99144 2.64803C5.99643 2.64205 6.00215 2.63507 6.00858 2.62724C6.07112 2.55099 6.20048 2.3933 6.37044 2.27368C6.5141 2.17259 6.67439 2.09751 6.84402 2.05187C7.04472 1.99787 7.24867 1.99945 7.34729 2.00022ZM13.2788 4.00036H10.7203L9.38696 8.00036H14.6121L13.2788 4.00036ZM16.7203 8.00036L15.387 4.00036H16.5312L19.8645 8.00036H16.7203ZM14.5929 10.0004L11.9995 17.4564L9.40613 10.0004H14.5929ZM7.27878 8.00036L8.61211 4.00036H7.46791L4.13458 8.00036H7.27878ZM4.13458 10.0004H7.2886L9.54819 16.4967L4.13458 10.0004ZM14.4509 16.4967L16.7105 10.0004H19.8645L14.4509 16.4967Z"
        fill={useGradient ? `url(#${gradId})` : 'currentColor'}
      />
    </svg>
  );
};

export const QuickStartIcon: React.FC<{ useGradient?: boolean }> = ({ useGradient = false }) => {
  const gradId = useId();
  return (
    <svg viewBox="0 0 24 21" className="w-[24px] h-[21px] block" fill="none">
      {useGradient && (
        <defs>
          <linearGradient
            id={gradId}
            x1="0"
            x2="20.03"
            y1="0"
            y2="23.669"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#FCCB90" />
            <stop offset="1" stopColor="#D57EEB" />
          </linearGradient>
        </defs>
      )}
      <path
        fill={useGradient ? `url(#${gradId})` : 'currentColor'}
        d="M16.968 0c.511 0 .928.415.928.924s-.417.924-.928.924h-1.031v.612c4.54.467 8.063 4.33 8.063 8.9 0 4.935-4.034 8.95-8.991 8.95a9.01 9.01 0 0 1-7.894-4.668l-.208-.38h1.776a.4.4 0 0 0 .128-.02l.184-.06.11.159a7.15 7.15 0 0 0 5.905 3.12c3.934 0 7.135-3.186 7.135-7.102 0-3.915-3.201-7.101-7.135-7.101a7.18 7.18 0 0 0-5.773 2.934l-.117.16-.185-.072a.4.4 0 0 0-.15-.028H7.01l.226-.386A9 9 0 0 1 14.08 2.46v-.611H13.05a.93.93 0 0 1-.929-.924c0-.51.417-.924.929-.924zM8.683 13.231c.511 0 .927.415.927.924s-.416.924-.927.924H2.785a.93.93 0 0 1-.929-.924c0-.509.418-.924.93-.924zm10.396-6.313a1.03 1.03 0 0 1 1.057 1c.007.274-.094.534-.284.733L15.96 12.73a1.04 1.04 0 0 1-.98.292l-3.95-.912h.001a1.02 1.02 0 0 1-.642-.457 1.02 1.02 0 0 1-.13-.775 1.03 1.03 0 0 1 1.237-.768l3.376.78 3.486-3.652c.19-.199.447-.312.722-.319M6.696 10.297c.512 0 .929.415.929.924s-.417.925-.929.925H.93A.93.93 0 0 1 0 11.22c0-.51.417-.924.929-.924zm2.09-2.841c.51 0 .928.415.928.924s-.417.925-.929.925h-3.92a.93.93 0 0 1-.928-.925c0-.51.417-.924.928-.924z"
      />
    </svg>
  );
};

export const SlidersIcon: React.FC<{ className?: string }> = ({
  className = 'w-[20px] h-[20px] shrink-0 block',
}) => (
  <svg viewBox="0 0 24 24" className={className} fill="none">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M18 6C16.8954 6 16 6.89543 16 8C16 9.10457 16.8954 10 18 10C19.1046 10 20 9.10457 20 8C20 6.89543 19.1046 6 18 6ZM14.126 7C14.5701 5.27477 16.1362 4 18 4C20.2091 4 22 5.79086 22 8C22 10.2091 20.2091 12 18 12C16.1362 12 14.5701 10.7252 14.126 9L3 9C2.44772 9 2 8.55228 2 8C2 7.44772 2.44772 7 3 7L14.126 7ZM6 14C4.89543 14 4 14.8954 4 16C4 17.1046 4.89543 18 6 18C7.10457 18 8 17.1046 8 16C8 14.8954 7.10457 14 6 14ZM2 16C2 13.7909 3.79086 12 6 12C7.86384 12 9.42994 13.2748 9.87398 15L21 15C21.5523 15 22 15.4477 22 16C22 16.5523 21.5523 17 21 17L9.87398 17C9.42994 18.7252 7.86384 20 6 20C3.79086 20 2 18.2091 2 16Z"
      fill="currentColor"
    />
  </svg>
);

export const SetBalanceIcon: React.FC = () => (
  <svg viewBox="0 0 20 20" className="w-[20px] h-[20px] shrink-0 block" fill="none">
    <path
      d="M10 12.6V4.4M10 4.4L6.75 7.65M10 4.4L13.25 7.65"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M3.5 12.6V14.3C3.5 15.4 4.4 16.3 5.5 16.3H14.5C15.6 16.3 16.5 15.4 16.5 14.3V12.6"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
    />
  </svg>
);

export const EyeIcon: React.FC<{ hidden?: boolean }> = ({ hidden }) => (
  <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block" fill="none">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M6.35868 8.24291C4.85239 9.50007 3.79828 10.9774 3.26562 11.8208C3.23028 11.8768 3.20556 11.916 3.1849 11.95C3.17127 11.9724 3.16227 11.988 3.15625 11.9988C3.15625 11.9992 3.15625 11.9996 3.15625 12C3.15625 12.0004 3.15625 12.0008 3.15625 12.0012C3.16227 12.012 3.17127 12.0276 3.1849 12.05C3.20556 12.084 3.23028 12.1232 3.26562 12.1792C3.79828 13.0226 4.85239 14.4999 6.35868 15.7571C7.86262 17.0123 9.75707 18 12.0004 18C14.2437 18 16.1382 17.0123 17.6421 15.7571C19.1484 14.4999 20.2025 13.0226 20.7352 12.1792C20.7705 12.1232 20.7952 12.084 20.8159 12.05C20.8295 12.0276 20.8385 12.012 20.8446 12.0012C20.8446 12.0008 20.8446 12.0004 20.8446 12C20.8446 11.9996 20.8446 11.9992 20.8446 11.9988C20.8385 11.988 20.8295 11.9724 20.8159 11.95C20.7952 11.916 20.7705 11.8768 20.7352 11.8208C20.2025 10.9774 19.1484 9.50007 17.6421 8.24291C16.1382 6.9877 14.2437 6 12.0004 6C9.75707 6 7.86262 6.9877 6.35868 8.24291ZM5.07715 6.70743C6.80575 5.26472 9.13873 4 12.0004 4C14.8621 4 17.1951 5.26472 18.9237 6.70743C20.6499 8.14818 21.8334 9.81429 22.4262 10.7528C22.434 10.7653 22.4421 10.7779 22.4503 10.7908C22.5679 10.976 22.7206 11.2164 22.7978 11.5532C22.8601 11.8251 22.8601 12.1749 22.7978 12.4468C22.7206 12.7836 22.5679 13.024 22.4503 13.2092C22.4421 13.2221 22.434 13.2347 22.4262 13.2472C21.8334 14.1857 20.6499 15.8518 18.9237 17.2926C17.1951 18.7353 14.8621 20 12.0004 20C9.13873 20 6.80575 18.7353 5.07715 17.2926C3.3509 15.8518 2.16737 14.1857 1.57462 13.2472C1.56679 13.2348 1.55875 13.2221 1.55054 13.2092C1.43292 13.024 1.2802 12.7836 1.203 12.4468C1.14067 12.1749 1.14067 11.8251 1.203 11.5532C1.2802 11.2164 1.43292 10.976 1.55054 10.7908C1.55875 10.7779 1.56679 10.7652 1.57462 10.7528C2.16737 9.81429 3.3509 8.14818 5.07715 6.70743ZM12.0004 10C10.8958 10 10.0004 10.8954 10.0004 12C10.0004 13.1046 10.8958 14 12.0004 14C13.105 14 14.0004 13.1046 14.0004 12C14.0004 10.8954 13.105 10 12.0004 10ZM8.0004 12C8.0004 9.79086 9.79126 8 12.0004 8C14.2095 8 16.0004 9.79086 16.0004 12C16.0004 14.2091 14.2095 16 12.0004 16C9.79126 16 8.0004 14.2091 8.0004 12Z"
      fill="currentColor"
    />
    {hidden && (
      <path
        d="M4 20L20 4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    )}
  </svg>
);

export const AiSummaryIcon: React.FC<{ className?: string }> = ({
  className = 'w-[22px] h-[22px] block text-white',
}) => {
  const sparkGradId = useId();
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <style>{`
        @keyframes xm-ai-sparkle-shimmer {
          0%, 100% { transform: scale(0.92); opacity: 0.84; }
          50% { transform: scale(1.08); opacity: 1; }
        }
        .xm-ai-sparkle-star {
          transform-box: fill-box;
          transform-origin: center;
          animation: xm-ai-sparkle-shimmer 2400ms ease-in-out infinite;
        }
      `}</style>
      <defs>
        <linearGradient
          id={sparkGradId}
          x1="14.4502"
          y1="9.64096"
          x2="23.2301"
          y2="1.04284"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0.2" stopColor="#DD33FF" />
          <stop offset="0.8" stopColor="#3399FF" />
        </linearGradient>
      </defs>
      <path
        d="M11.25 9.75H15C15.4142 9.75 15.75 9.41421 15.75 9C15.75 8.58579 15.4142 8.25 15 8.25H11.25C10.8358 8.25 10.5 8.58579 10.5 9C10.5 9.41421 10.8358 9.75 11.25 9.75Z"
        fill="currentColor"
      />
      <path
        d="M11.25 12.75H15.75C16.1642 12.75 16.5 12.4142 16.5 12C16.5 11.5858 16.1642 11.25 15.75 11.25H11.25C10.8358 11.25 10.5 11.5858 10.5 12C10.5 12.4142 10.8358 12.75 11.25 12.75Z"
        fill="currentColor"
      />
      <path
        d="M11.25 15.75H13.5C13.9142 15.75 14.25 15.4142 14.25 15C14.25 14.5858 13.9142 14.25 13.5 14.25H11.25C10.8358 14.25 10.5 14.5858 10.5 15C10.5 15.4142 10.8358 15.75 11.25 15.75Z"
        fill="currentColor"
      />
      <path
        d="M7.50218 16.5V7.50073C7.50223 5.84438 8.84515 4.50017 10.5022 4.5H12.0022C12.4164 4.5 12.7522 4.83579 12.7522 5.25C12.7522 5.66421 12.4164 6 12.0022 6H10.5022C9.67428 6.00017 9.00223 6.67209 9.00218 7.50073V16.5C9.00218 17.5571 8.51175 18.2768 8.03099 18.7141C7.79514 18.9286 7.56088 19.0771 7.385 19.1726C7.29647 19.2206 7.22055 19.2562 7.1638 19.281C7.13534 19.2935 7.11124 19.303 7.09276 19.3103C7.08355 19.314 7.0758 19.3174 7.06932 19.3198C7.06608 19.321 7.06306 19.3218 7.06053 19.3228L7.05687 19.3242L7.05541 19.325C7.0539 19.3218 7.03614 19.2753 6.80052 18.6196L7.05394 19.3257C6.66421 19.4656 6.23452 19.2628 6.09447 18.873C5.95498 18.4845 6.15597 18.0564 6.54344 17.915L6.53978 17.9165L6.54051 17.9158C6.54329 17.9147 6.55063 17.9119 6.56175 17.907C6.58431 17.8971 6.62209 17.8799 6.66942 17.8542C6.76566 17.802 6.89474 17.7199 7.02171 17.6045C7.26694 17.3814 7.50218 17.0407 7.50218 16.5Z"
        fill="currentColor"
      />
      <path
        d="M4.5 16.5V11.25C4.50019 9.59346 5.84311 8.25 7.5 8.25H8.25C8.66421 8.25 9 8.58579 9 9C9 9.41421 8.66421 9.75 8.25 9.75H7.5C6.67184 9.75 6.00019 10.4216 6 11.25V16.5C6.00019 17.3284 6.67184 18 7.5 18H16.5C17.3284 18 18 17.3284 18 16.5V12C18 11.5858 18.3358 11.25 18.75 11.25C19.1642 11.25 19.5 11.5858 19.5 12V16.5C19.5 18.1569 18.1569 19.5 16.5 19.5H7.5C5.84311 19.5 4.50019 18.1565 4.5 16.5Z"
        fill="currentColor"
      />
      <path
        className="xm-ai-sparkle-star"
        d="M18.7466 0.859131C18.7846 0.886981 18.8745 1.19442 18.8955 1.25921C18.9539 1.44454 19.0206 1.62695 19.0957 1.80584C19.6576 3.14795 20.6845 4.22852 21.9776 4.83858C22.3683 5.02283 22.6811 5.09376 23.0502 5.24443C22.7606 5.35621 22.4643 5.44592 22.1786 5.56662C20.8566 6.12601 19.7859 7.17216 19.1765 8.49992C19.0923 8.68502 19.0176 8.87455 18.9528 9.06773C18.8915 9.25062 18.8284 9.46612 18.7575 9.64084C18.7538 9.64159 18.7466 9.63868 18.7421 9.63738C18.6606 9.33062 18.4906 8.84931 18.366 8.56728C17.8054 7.29509 16.8209 6.26999 15.5896 5.67634C15.2017 5.49012 14.8481 5.38788 14.4502 5.23451C14.5754 5.21752 14.692 5.16528 14.8127 5.1252C15.1806 5.00308 15.5204 4.86031 15.8617 4.67268C16.9469 4.07536 17.8158 3.135 18.3394 1.991C18.4923 1.65756 18.6414 1.21606 18.7466 0.859131Z"
        fill={`url(#${sparkGradId})`}
      />
    </svg>
  );
};

export const ReutersWordmarkIcon: React.FC = () => <VerbatimReutersWordmark />;

export const ReutersLogoIcon: React.FC = () => <VerbatimReutersGlobe />;

/* --- Verbatim Circular US Flag (heroIons[0] from live my.xm.com/member) --- */
export const UsFlagCircle: React.FC<{ size?: number }> = ({ size = 24 }) => {
  const clipId = useId();
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      className="rounded-full shrink-0 block"
    >
      <g clipPath={`url(#${clipId})`}>
        <path
          d="M12 24C18.6274 24 24 18.6274 24 12C24 5.37258 18.6274 0 12 0C5.37258 0 0 5.37258 0 12C0 18.6274 5.37258 24 12 24Z"
          fill="#F0F0F0"
        />
        <path
          d="M11.4775 12H23.9993C23.9993 10.9169 23.8549 9.86761 23.5859 8.86951H11.4775V12Z"
          fill="#D80027"
        />
        <path
          d="M11.4775 5.73848H22.238C21.5034 4.5398 20.5642 3.48028 19.4691 2.60803H11.4775V5.73848Z"
          fill="#D80027"
        />
        <path
          d="M12.0001 23.9999C14.8243 23.9999 17.4201 23.0238 19.4699 21.3912H4.53027C6.58012 23.0238 9.17591 23.9999 12.0001 23.9999Z"
          fill="#D80027"
        />
        <path
          d="M1.76098 18.2598H22.2384C22.8281 17.2975 23.2855 16.2457 23.5863 15.1294H0.413086C0.713883 16.2457 1.17124 17.2975 1.76098 18.2598Z"
          fill="#D80027"
        />
        <path
          d="M5.55863 1.87397H6.65217L5.63498 2.61295L6.02353 3.80869L5.00639 3.0697L3.98925 3.80869L4.32487 2.7757C3.42928 3.52172 2.64431 4.39575 1.99744 5.36963H2.34783L1.70034 5.84002C1.59947 6.0083 1.50272 6.17925 1.41 6.35273L1.71919 7.30434L1.14234 6.88523C0.998953 7.18903 0.867797 7.49967 0.749906 7.81678L1.09055 8.86528H2.34783L1.33064 9.60427L1.71919 10.8L0.702047 10.061L0.0927656 10.5037C0.0317812 10.9939 0 11.4932 0 12H12C12 5.37262 12 4.59131 12 0C9.62944 0 7.41961 0.687656 5.55863 1.87397ZM6.02353 10.8L5.00639 10.061L3.98925 10.8L4.3778 9.60427L3.36061 8.86528H4.61789L5.00639 7.66955L5.39489 8.86528H6.65217L5.63498 9.60427L6.02353 10.8ZM5.63498 6.10861L6.02353 7.30434L5.00639 6.56536L3.98925 7.30434L4.3778 6.10861L3.36061 5.36963H4.61789L5.00639 4.17389L5.39489 5.36963H6.65217L5.63498 6.10861ZM10.3279 10.8L9.31073 10.061L8.29359 10.8L8.68214 9.60427L7.66495 8.86528H8.92223L9.31073 7.66955L9.69923 8.86528H10.9565L9.93933 9.60427L10.3279 10.8ZM9.93933 6.10861L10.3279 7.30434L9.31073 6.56536L8.29359 7.30434L8.68214 6.10861L7.66495 5.36963H8.92223L9.31073 4.17389L9.69923 5.36963H10.9565L9.93933 6.10861ZM9.93933 2.61295L10.3279 3.80869L9.31073 3.0697L8.29359 3.80869L8.68214 2.61295L7.66495 1.87397H8.92223L9.31073 0.678234L9.69923 1.87397H10.9565L9.93933 2.61295Z"
          fill="#0052B4"
        />
      </g>
      <defs>
        <clipPath id={clipId}>
          <rect width="24" height="24" fill="#ffffff" />
        </clipPath>
      </defs>
    </svg>
  );
};

const ZaFlagCircle: React.FC<{ size: number }> = ({ size }) => {
  const clipId = useId();
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className="rounded-full shrink-0 block">
      <defs>
        <clipPath id={clipId}>
          <circle cx="12" cy="12" r="12" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="24" height="12" fill="#dc2626" />
        <rect y="12" width="24" height="12" fill="#1d4ed8" />
        <path d="M0 0L11 12L0 24H3.5L13 13.8H24V10.2H13L3.5 0H0Z" fill="#ffffff" />
        <path d="M0 1.8L9.6 12L0 22.2H2.2L11.8 12.9H24V11.1H11.8L2.2 1.8H0Z" fill="#16a34a" />
        <path d="M0 4.2L7.3 12L0 19.8Z" fill="#facc15" />
        <path d="M0 6.1L5.6 12L0 17.9Z" fill="#111827" />
      </g>
    </svg>
  );
};

const MxFlagCircle: React.FC<{ size: number }> = ({ size }) => {
  const clipId = useId();
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className="rounded-full shrink-0 block">
      <defs>
        <clipPath id={clipId}>
          <circle cx="12" cy="12" r="12" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="8" height="24" fill="#006847" />
        <rect x="8" width="8" height="24" fill="#ffffff" />
        <rect x="16" width="8" height="24" fill="#ce1126" />
        {/* Stylized Mexican coat of arms */}
        <circle cx="12" cy="12.2" r="2.3" fill="#92400e" />
        <path d="M10.2 13.5C11 14.5 13 14.5 13.8 13.5" stroke="#15803d" strokeWidth="1" strokeLinecap="round" fill="none" />
        <circle cx="12" cy="11.4" r="0.9" fill="#d97706" />
      </g>
    </svg>
  );
};

const EuFlagCircle: React.FC<{ size: number }> = ({ size }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} className="rounded-full shrink-0 block">
    <circle cx="12" cy="12" r="12" fill="#003399" />
    {Array.from({ length: 12 }, (_, i) => {
      const rad = (i * 30 * Math.PI) / 180;
      return (
        <circle
          key={i}
          cx={12 + Math.cos(rad) * 7}
          cy={12 + Math.sin(rad) * 7}
          r="1"
          fill="#ffcc00"
        />
      );
    })}
  </svg>
);

const UkFlagCircle: React.FC<{ size: number }> = ({ size }) => {
  const clipId = useId();
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className="rounded-full shrink-0 block">
      <defs>
        <clipPath id={clipId}>
          <circle cx="12" cy="12" r="12" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="24" height="24" fill="#012169" />
        <path d="M0 0L24 24M24 0L0 24" stroke="#ffffff" strokeWidth="4.2" />
        <path d="M0 0L24 24M24 0L0 24" stroke="#c8102e" strokeWidth="1.8" />
        <path d="M12 0V24M0 12H24" stroke="#ffffff" strokeWidth="6.4" />
        <path d="M12 0V24M0 12H24" stroke="#c8102e" strokeWidth="3.6" />
      </g>
    </svg>
  );
};

/* --- Crisp Overlapping Pair Wrapper (Left circle intact in front, right circle behind) --- */
const PairBadgeShell: React.FC<{
  left: React.ReactNode;
  right: React.ReactNode;
  size: number;
}> = ({ left, right, size }) => {
  const circleSize = Math.round(size * 0.62);
  const overlap = Math.round(circleSize * 0.34);
  return (
    <div
      className="relative shrink-0 flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <div
        className="relative z-10 rounded-full overflow-hidden shrink-0"
        style={{ width: circleSize, height: circleSize }}
      >
        {left}
      </div>
      <div
        className="relative z-0 rounded-full overflow-hidden shrink-0"
        style={{
          width: circleSize,
          height: circleSize,
          marginLeft: -overlap,
        }}
      >
        {right}
      </div>
    </div>
  );
};

/* --- Official XM CDN Instrument Icon Resolver + Graceful Offline SVG Fallback --- */
const XM_CDN_SLUG_MAP: Record<string, string | null> = {
  gold: 'gold',
  'gold-i': 'gold',
  gold247: 'gold24-7',
  'gold24-7': 'gold24-7',
  'gold24/7': 'gold24-7',
  silver: 'silver',
  'silver-i': 'silver',
  xaueur: 'xaueur',
  gauusd: 'gauusd',
  xaujpy: 'xaujpy',
  xaucnh: 'xaucnh',
  gaucnh: 'gaucnh',
  xptusd: 'xptusd',
  xpdusd: 'xpdusd',
  metals: null,
  btcusd: 'btcusd',
  ethusd: 'ethusd',
  solusd: 'solusd',
  btcjpy: 'btcjpy',
  xrpusd: 'xrpusd',
  btgusd: 'btgusd',
  adausd: 'adausd',
  btceur: 'btceur',
  ethbtc: 'ethbtc',
  avaxusd: 'avaxusd',
  ltcusd: 'ltcusd',
  maticusd: 'maticusd',
  jp225: 'jp225cash',
  jp225cash: 'jp225cash',
  us100: 'us100cash',
  us100cash: 'us100cash',
  us30: 'us30cash',
  us30cash: 'us30cash',
  ger40: 'ger40cash',
  ger40cash: 'ger40cash',
  us500: 'us500cash',
  us500cash: 'us500cash',
  us2000cash: 'us2000cash',
  chn50cash: 'chn50cash',
  hk50cash: 'hk50cash',
  uk100cash: 'uk100cash',
  chinahcash: 'chinahcash',
  aus200cash: 'aus200cash',
  fra40cash: 'fra40cash',
  eu50cash: 'eu50cash',
  taiwancash: 'taiwancash',
  usdjpy: 'usdjpy',
  gbpjpy: 'gbpjpy',
  eurusd: 'eurusd',
  gbpusd: 'gbpusd',
  audcad: 'audcad',
  audusd: 'audusd',
  eurjpy: 'eurjpy',
  usdcad: 'usdcad',
  audjpy: 'audjpy',
  usdchf: 'usdchf',
  euraud: 'euraud',
  nzdusd: 'nzdusd',
  eurgbp: 'eurgbp',
  audnzd: 'audnzd',
  usdzar: 'usdzar',
  usdmxn: 'usdmxn',
  oil: 'oilcash',
  usoil: 'oilcash',
  oilcash: 'oilcash',
  brent: 'brentcash',
  brentcash: 'brentcash',
  ngascash: 'ngascash',
  oilmn: 'oilmn',
  uniusd: 'uniusd',
  batusd: 'batusd',
  ldousd: 'ldousd',
  shibusd: 'shibusd',
  btcgbp: 'btcgbp',
  aaveusd: 'aaveusd',
  dotusd: 'dotusd',
  etheur: 'etheur',
  ethgbp: 'ethgbp',
  icpusd: 'icpusd',
  zecusd: 'zecusd',
  bchusd: 'bchusd',
  aptusd: 'aptusd',
  dogeusd: 'dogeusd',
  manausd: 'manausd',
  arbusd: 'arbusd',
  algousd: 'algousd',
  crvusd: 'crvusd',
  fetusd: 'fetusd',
  lrcusd: 'lrcusd',
  sandusd: 'sandusd',
  atomusd: 'atomusd',
  netflix: 'netflix',
  nvidia: 'nvidia',
  spacex: 'spacex',
  intel: 'intel',
  apple: 'apple',
  tesla: 'tesla',
  micron: 'micron',
  microsoft: 'microsoft',
  google: 'google',
  amazon: 'amazon',
  nasdaq: 'nasdaq',
  facebook: 'facebook',
  oracle: 'oracle',
  advmicrodev: 'advmicrodev',
  'etf-spy': 'us500cash',
  'etf-qqq': 'nasdaq',
  hsbc: 'hsbc',
  bac: null,
  jpm: null,
  vix: 'vix',
};

export function resolveXmCdnSlug(keyOrSymbol?: string | null): string | null {
  if (!keyOrSymbol) return null;
  const cleaned = keyOrSymbol
    .trim()
    .toLowerCase()
    .replace(/\.i#$/, '')
    .replace(/#$/, '');
  if (Object.prototype.hasOwnProperty.call(XM_CDN_SLUG_MAP, cleaned)) {
    return XM_CDN_SLUG_MAP[cleaned];
  }
  return null;
}

export const XmCdnInstrumentImg: React.FC<{
  slug: string | null;
  size: number;
  preferVariant?: 'dark' | 'light';
  fallback: React.ReactNode;
}> = ({ slug, size, preferVariant = 'dark', fallback }) => {
  const altVariant: 'dark' | 'light' = preferVariant === 'light' ? 'dark' : 'light';
  const [phase, setPhase] = useState<'dark' | 'light' | 'fallback'>(
    slug ? preferVariant : 'fallback'
  );

  useEffect(() => {
    setPhase(slug ? preferVariant : 'fallback');
  }, [slug, preferVariant]);

  if (!slug || phase === 'fallback') {
    return <>{fallback}</>;
  }

  const src = `https://cloud.xm-cdn.com/instrument-icons/${slug}_${phase}.svg`;

  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="shrink-0 block object-contain select-none"
      onError={() => {
        setPhase((curr) => (curr === preferVariant ? altVariant : 'fallback'));
      }}
    />
  );
};

/* --- Instrument Icons (Official XM CDN SVG primary + crisp dark-mode vector fallback) --- */
const InlineInstrumentFallback: React.FC<{ iconKey: InstrumentIconKey; size: number }> = ({
  iconKey,
  size,
}) => {
  const uid = useId();
  const circleSize = Math.round(size * 0.62);

  switch (iconKey) {
    case 'uniusd':
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <circle cx="12" cy="12" r="12" fill="#ff007a" />
              <path
                d="M8 15.5C8 12.2 10.2 9.2 14.5 7.5M9.5 9.5L13 6.2M11 16.5C13.8 16.5 16 14.4 16 11.5"
                stroke="#ffffff"
                strokeWidth="1.9"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'batusd':
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <circle cx="12" cy="12" r="12" fill="#ffffff" />
              <polygon points="12,5 19,17 5,17" fill="#ff5000" />
              <polygon points="12,5 19,17 12,13.5" fill="#9e1f63" />
              <polygon points="12,8.8 15.4,14.8 8.6,14.8" fill="#ffffff" />
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'dotusd':
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <circle cx="12" cy="12" r="12" fill="#e6007a" />
              {[0, 60, 120, 180, 240, 300].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                return (
                  <circle
                    key={deg}
                    cx={12 + Math.cos(rad) * 5.6}
                    cy={12 + Math.sin(rad) * 5.6}
                    r="1.7"
                    fill="#ffffff"
                  />
                );
              })}
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'icpusd':
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <circle cx="12" cy="12" r="12" fill="#1e253b" />
              <path
                d="M8.2 14.5C6.5 14.5 5.4 13.4 5.4 12C5.4 10.6 6.5 9.5 8.2 9.5C10.5 9.5 13.5 14.5 15.8 14.5C17.5 14.5 18.6 13.4 18.6 12C18.6 10.6 17.5 9.5 15.8 9.5C13.5 9.5 10.5 14.5 8.2 14.5Z"
                stroke="#38bdf8"
                strokeWidth="2.1"
                fill="none"
              />
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'btcusd':
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <circle cx="12" cy="12" r="12" fill="#f7931a" />
              <g transform="rotate(13 12 12)">
                <path
                  d="M10.1 6.2V7.9H8.3V9.5H9.4V14.5H8.3V16.1H10.1V17.8H11.5V16.1H12.7V17.8H14.1V16C15.9 15.8 16.9 14.8 16.9 13.3C16.9 12.2 16.2 11.4 15.1 11.1C15.9 10.7 16.4 10 16.4 9.1C16.4 7.7 15.3 6.9 13.7 6.8V5.4H12.3V6.8H11.5V5.4H10.1V6.2ZM11.3 8.8H13.2C14.1 8.8 14.6 9.1 14.6 9.8C14.6 10.5 14.1 10.8 13.2 10.8H11.3V8.8ZM11.3 12.2H13.5C14.5 12.2 15 12.6 15 13.35C15 14.1 14.4 14.5 13.5 14.5H11.3V12.2Z"
                  fill="#ffffff"
                />
              </g>
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'fetusd':
      /* Fetch.ai signature dot-matrix constellation logo on dark navy circle */
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <circle cx="12" cy="12" r="12" fill="#1b243b" />
              {/* Row 1 */}
              <circle cx="7.5" cy="7.5" r="1.25" fill="#f8fafc" />
              <circle cx="10.8" cy="7.5" r="1.15" fill="#e2e8f0" />
              <circle cx="14.1" cy="7.5" r="1.0" fill="#cbd5e1" />
              <circle cx="17.2" cy="7.5" r="0.8" fill="#94a3b8" />
              {/* Row 2 */}
              <circle cx="7.5" cy="10.8" r="1.15" fill="#e2e8f0" />
              <circle cx="10.8" cy="10.8" r="1.0" fill="#cbd5e1" />
              <circle cx="14.1" cy="10.8" r="0.8" fill="#94a3b8" />
              {/* Row 3 */}
              <circle cx="7.5" cy="14.1" r="1.0" fill="#cbd5e1" />
              <circle cx="10.8" cy="14.1" r="0.8" fill="#94a3b8" />
              <circle cx="14.1" cy="14.1" r="0.6" fill="#64748b" />
              {/* Row 4 */}
              <circle cx="7.5" cy="17.2" r="0.8" fill="#94a3b8" />
              <circle cx="10.8" cy="17.2" r="0.6" fill="#64748b" />
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'lrcusd':
      /* Loopring white circle with authentic blue origami pyramid chevron */
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <circle cx="12" cy="12" r="12" fill="#ffffff" />
              <polygon points="11.6,5.2 5.4,14.5 11.6,19.1 11.6,15.3 8.8,13.6" fill="#1c60ff" />
              <polygon points="12.5,11.6 19.2,11.6 12.5,19.1 12.5,15.1 15.5,13.3 12.5,13.3" fill="#1c60ff" />
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'sandusd':
      /* The Sandbox vibrant cyan-blue circle with chunky pixel-block white S */
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <defs>
                <linearGradient id={`${uid}-sand`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#00d2ff" />
                  <stop offset="100%" stopColor="#0084ff" />
                </linearGradient>
              </defs>
              <circle cx="12" cy="12" r="12" fill={`url(#${uid}-sand)`} />
              <path
                d="M8.4 6.5H15.8L17 7.7V10.1H14.2V8.9H10.4V10.8H15.6L17 12.2V16.1L15.6 17.5H8.4L7 16.1V13.6H9.8V15H13.8V13H8.4L7 11.6V7.9L8.4 6.5Z"
                fill="#ffffff"
              />
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'zecusd':
      /* Zcash warm yellow-gold circle with bold white Z + top/bottom ticks */
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <circle cx="12" cy="12" r="12" fill="#f4b728" />
              <path
                d="M11 5.4H13V7.4H16.2V9.3L11.1 14.8H16.2V16.8H13V18.8H11V16.8H7.8V14.9L12.9 9.4H7.8V7.4H11V5.4Z"
                fill="#ffffff"
              />
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'atomusd':
      /* Cosmos ATOM dark slate circle with 3 crisp crossing orbital ellipses */
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <circle cx="12" cy="12" r="12" fill="#1e253b" />
              <ellipse cx="12" cy="12" rx="7.6" ry="2.9" stroke="#e2e8f0" strokeWidth="1.05" fill="none" />
              <ellipse
                cx="12"
                cy="12"
                rx="7.6"
                ry="2.9"
                stroke="#cbd5e1"
                strokeWidth="1.05"
                fill="none"
                transform="rotate(60 12 12)"
              />
              <ellipse
                cx="12"
                cy="12"
                rx="7.6"
                ry="2.9"
                stroke="#cbd5e1"
                strokeWidth="1.05"
                fill="none"
                transform="rotate(120 12 12)"
              />
              <circle cx="12" cy="12" r="1.55" fill="#ffffff" />
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'ethusd':
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <circle cx="12" cy="12" r="12" fill="#f8fafc" />
              <polygon points="12,4.4 16.6,12.1 12,14.8 7.4,12.1" fill="#1e293b" />
              <polygon points="12,16.1 16.6,13.4 12,19.7 7.4,13.4" fill="#334155" />
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'solusd':
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <defs>
                <linearGradient id={`${uid}-sol`} x1="0" y1="1" x2="1" y2="0">
                  <stop offset="0%" stopColor="#9945ff" />
                  <stop offset="50%" stopColor="#43b4ca" />
                  <stop offset="100%" stopColor="#14f195" />
                </linearGradient>
              </defs>
              <circle cx="12" cy="12" r="12" fill="#12182b" />
              <path d="M7.4 15.2L9 13.6H17.2L15.6 15.2H7.4Z" fill={`url(#${uid}-sol)`} />
              <path d="M7.4 8.8L9 7.2H17.2L15.6 8.8H7.4Z" fill={`url(#${uid}-sol)`} />
              <path d="M15.6 12L17.2 10.4H9L7.4 12H15.6Z" fill={`url(#${uid}-sol)`} />
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'eurusd':
      return (
        <PairBadgeShell
          size={size}
          left={<EuFlagCircle size={circleSize} />}
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'aptusd':
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <circle cx="12" cy="12" r="12" fill="#0d1321" />
              <path d="M5.5 8.2H18.5M7 12H17M5.5 15.8H18.5" stroke="#ffffff" strokeWidth="1.7" strokeLinecap="round" />
              <path d="M10.5 8.2L12.5 6.4M13.5 12L15.2 10.4M9 15.8L10.8 14.2" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'bchusd':
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <circle cx="12" cy="12" r="12" fill="#0ac18e" />
              <g transform="rotate(-14 12 12)">
                <path
                  d="M10 6.5V8H8.5V9.5H9.6V14.5H8.5V16H10V17.5H11.4V16H12.5V17.5H13.9V15.9C15.6 15.7 16.5 14.7 16.5 13.3C16.5 12.2 15.9 11.4 14.8 11.1C15.6 10.7 16 10 16 9.1C16 7.8 15 7 13.5 6.9V5.6H12.1V6.9H11.4V5.6H10V6.5ZM11.3 8.9H13C13.9 8.9 14.3 9.2 14.3 9.8C14.3 10.4 13.8 10.8 13 10.8H11.3V8.9ZM11.3 12.2H13.3C14.2 12.2 14.7 12.6 14.7 13.3C14.7 14 14.2 14.4 13.3 14.4H11.3V12.2Z"
                  fill="#ffffff"
                />
              </g>
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'dogeusd':
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <circle cx="12" cy="12" r="12" fill="#c2a633" />
              <path d="M8.5 7H12.8C15.8 7 17.5 8.9 17.5 12C17.5 15.1 15.8 17 12.8 17H8.5V7Z" fill="none" stroke="#ffffff" strokeWidth="2.1" />
              <path d="M7 12H13.5" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" />
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'aaveusd':
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <defs>
                <linearGradient id={`${uid}-aave`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#b6509e" />
                  <stop offset="100%" stopColor="#2ebac6" />
                </linearGradient>
              </defs>
              <circle cx="12" cy="12" r="12" fill={`url(#${uid}-aave)`} />
              <path d="M7.5 17L12 6.8L16.5 17M9.6 13.2H14.4" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'manausd':
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <defs>
                <linearGradient id={`${uid}-mana`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#ff2d55" />
                  <stop offset="100%" stopColor="#ffbc5b" />
                </linearGradient>
              </defs>
              <circle cx="12" cy="12" r="12" fill={`url(#${uid}-mana)`} />
              <polygon points="5,18 10.5,10 16,18" fill="#ffe4b5" />
              <polygon points="11,18 15.5,12 20,18" fill="#ffffff" />
              <circle cx="15.5" cy="7.5" r="2.2" fill="#ffe082" />
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'arbusd':
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <circle cx="12" cy="12" r="12" fill="#213147" />
              <polygon points="12,4.5 18.5,8.2 18.5,15.8 12,19.5 5.5,15.8 5.5,8.2" fill="#28a0f0" fillOpacity="0.3" stroke="#96bedc" strokeWidth="1.3" />
              <path d="M9.5 15.8L12.5 8.5L15.5 15.8" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <path d="M12.5 12.2L14.5 16.5" stroke="#28a0f0" strokeWidth="2" strokeLinecap="round" />
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'ethgbp':
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <circle cx="12" cy="12" r="12" fill="#ffffff" />
              <polygon points="12,4.5 12,10.2 16.8,12.3" fill="#334155" fillOpacity="0.7" />
              <polygon points="12,4.5 7.2,12.3 12,10.2" fill="#0f172a" />
              <polygon points="12,15.8 12,19.5 16.8,13.2" fill="#334155" fillOpacity="0.7" />
              <polygon points="12,19.5 12,15.8 7.2,13.2" fill="#0f172a" />
            </svg>
          }
          right={<UkFlagCircle size={circleSize} />}
        />
      );

    case 'etheur':
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <circle cx="12" cy="12" r="12" fill="#ffffff" />
              <polygon points="12,4.5 12,10.2 16.8,12.3" fill="#334155" fillOpacity="0.7" />
              <polygon points="12,4.5 7.2,12.3 12,10.2" fill="#0f172a" />
              <polygon points="12,15.8 12,19.5 16.8,13.2" fill="#334155" fillOpacity="0.7" />
              <polygon points="12,19.5 12,15.8 7.2,13.2" fill="#0f172a" />
            </svg>
          }
          right={<EuFlagCircle size={circleSize} />}
        />
      );

    case 'algousd':
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <circle cx="12" cy="12" r="12" fill="#0f172a" />
              <path d="M7 17L12.2 6.8L14.2 11.2L16.5 17M11 17L14.2 11.2" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'crvusd':
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <circle cx="12" cy="12" r="12" fill="#ffffff" />
              <circle cx="12" cy="12" r="7" fill="none" stroke="#ef4444" strokeWidth="2.4" strokeDasharray="11 33" />
              <circle cx="12" cy="12" r="7" fill="none" stroke="#eab308" strokeWidth="2.4" strokeDasharray="11 33" strokeDashoffset="-11" />
              <circle cx="12" cy="12" r="7" fill="none" stroke="#22c55e" strokeWidth="2.4" strokeDasharray="11 33" strokeDashoffset="-22" />
              <circle cx="12" cy="12" r="7" fill="none" stroke="#3b82f6" strokeWidth="2.4" strokeDasharray="11 33" strokeDashoffset="-33" />
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'gbpusd':
      return (
        <PairBadgeShell
          size={size}
          left={<UkFlagCircle size={circleSize} />}
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'usdzar':
      return (
        <PairBadgeShell
          size={size}
          left={<UsFlagCircle size={circleSize} />}
          right={<ZaFlagCircle size={circleSize} />}
        />
      );

    case 'usdmxn':
      return (
        <PairBadgeShell
          size={size}
          left={<UsFlagCircle size={circleSize} />}
          right={<MxFlagCircle size={circleSize} />}
        />
      );

    case 'vix':
      return (
        <svg viewBox="0 0 40 40" width={size} height={size} className="shrink-0 block">
          <defs>
            <radialGradient id={`${uid}-vix`} cx="35%" cy="30%" r="75%">
              <stop offset="0%" stopColor="#3b1852" />
              <stop offset="100%" stopColor="#220f31" />
            </radialGradient>
          </defs>
          <circle cx="20" cy="20" r="20" fill={`url(#${uid}-vix)`} />
          <text
            x="20"
            y="24.5"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="12.5"
            fontWeight="600"
            fontFamily="Poppins, sans-serif"
            letterSpacing="0.02em"
          >
            VIX
          </text>
        </svg>
      );

    case 'netflix':
      return (
        <svg viewBox="0 0 40 40" width={size} height={size} className="shrink-0 block">
          <circle cx="20" cy="20" r="19.5" fill="#111111" stroke="rgba(255,255,255,0.1)" />
          {/* Authentic two-tone red Netflix ribbon N */}
          <rect x="13" y="10" width="4.4" height="20" fill="#b20710" />
          <rect x="22.6" y="10" width="4.4" height="20" fill="#b20710" />
          <polygon points="13,10 17.4,10 27,30 22.6,30" fill="#e50914" />
        </svg>
      );

    case 'intel':
      return (
        <svg viewBox="0 0 40 40" width={size} height={size} className="shrink-0 block">
          <circle cx="20" cy="20" r="20" fill="#0068b5" />
          <rect x="8.6" y="14.6" width="2.1" height="2.1" rx="0.3" fill="#38bdf8" />
          <text
            x="20.5"
            y="24"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="11.5"
            fontWeight="700"
            fontFamily="Poppins, sans-serif"
            letterSpacing="-0.02em"
          >
            intel
          </text>
        </svg>
      );

    case 'nvidia':
      return (
        <svg viewBox="0 0 40 40" width={size} height={size} className="shrink-0 block">
          <circle cx="20" cy="20" r="20" fill="#76b900" />
          {/* Stylized Nvidia eye spiral */}
          <path
            d="M8.5 20C11 14.5 15.8 12.2 21.2 12.8C25.8 13.3 29.4 16 31.2 19.6C28.8 24.4 24.1 26.8 18.8 26.2C14.5 25.7 11.4 23.1 10.2 20.1C12.2 16.7 16 15.1 20.2 15.6C23.4 16 26 17.8 27.1 20C25.4 22.8 22.2 24.1 18.8 23.6C16.2 23.2 14.4 21.7 14 20C15.5 18.2 17.8 17.5 20.1 18C21.8 18.3 23 19.3 23.4 20.3C22.1 21.4 20.4 21.8 18.8 21.4"
            stroke="#ffffff"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      );

    case 'apple':
      return (
        <svg viewBox="0 0 40 40" width={size} height={size} className="shrink-0 block">
          <circle cx="20" cy="20" r="20" fill="#f1f5f9" />
          <path
            d="M23.5 10.2C24.4 9.1 25 7.6 24.8 6.1C23.4 6.2 21.8 7 20.9 8.1C20.1 9.1 19.4 10.6 19.6 12C21.1 12.1 22.6 11.2 23.5 10.2ZM26.6 20.5C26.6 17.6 28.9 16.2 29 16.1C27.7 14.2 25.6 13.9 24.9 13.8C23.1 13.6 21.4 14.9 20.5 14.9C19.6 14.9 18.2 13.8 16.7 13.8C14.8 13.8 13 14.9 12 16.7C10 20.2 11.5 25.3 13.4 28.1C14.4 29.5 15.5 31 17 30.9C18.4 30.8 19 30 20.7 30C22.4 30 22.9 30.9 24.4 30.9C26 30.9 27 29.5 27.9 28.1C29 26.5 29.4 24.9 29.5 24.8C29.4 24.7 26.6 23.6 26.6 20.5Z"
            fill="#0f172a"
          />
        </svg>
      );

    case 'tesla':
      return (
        <svg viewBox="0 0 40 40" width={size} height={size} className="shrink-0 block">
          <circle cx="20" cy="20" r="20" fill="#cc0000" />
          <path
            d="M10 13.5C13.2 12 16.6 11.4 20 11.4C23.4 11.4 26.8 12 30 13.5L29 15.4C26.2 14.2 23.2 13.7 20 13.7C16.8 13.7 13.8 14.2 11 15.4L10 13.5ZM12.2 16.6C14.8 15.7 17.2 15.4 18.6 15.4L20 17.5L21.4 15.4C22.8 15.4 25.2 15.7 27.8 16.6L26.9 18.2C25 17.5 23.4 17.3 22 17.3L20 29.6L18 17.3C16.6 17.3 15 17.5 13.1 18.2L12.2 16.6Z"
            fill="#ffffff"
          />
        </svg>
      );

    case 'hsbc':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className="shrink-0 block">
          <circle cx="12" cy="12" r="12" fill="#ffffff" />
          <polygon points="3.5,12 8,7.5 8,16.5" fill="#db0011" />
          <polygon points="20.5,12 16,7.5 16,16.5" fill="#db0011" />
          <polygon points="8,7.5 16,7.5 12,11.5" fill="#db0011" />
          <polygon points="8,16.5 16,16.5 12,12.5" fill="#db0011" />
        </svg>
      );

    case 'bac':
      /* Bank of America 24x24 white circular stock badge (red & blue flag stripes) */
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className="shrink-0 block">
          <circle cx="12" cy="12" r="12" fill="#ffffff" />
          {/* Blue left stripes */}
          <path d="M5.2 12.6L8.8 10.6L10.3 11.4L6.7 13.4L5.2 12.6Z" fill="#012169" />
          <path d="M7.1 14.0L10.7 12.0L12.1 12.8L8.5 14.8L7.1 14.0Z" fill="#012169" />
          {/* Red right flag stripes */}
          <path d="M9.6 10.1L14.3 8.1L15.7 8.9L11.0 10.9L9.6 10.1Z" fill="#e31837" />
          <path d="M11.4 11.5L16.4 9.3L17.8 10.1L12.8 12.3L11.4 11.5Z" fill="#e31837" />
          <path d="M9.2 15.3L16.9 11.1L18.4 12.0L10.7 16.2L9.2 15.3Z" fill="#e31837" />
          <path d="M11.3 16.6L18.8 12.6L19.6 13.4L12.4 17.3L11.3 16.6Z" fill="#e31837" />
        </svg>
      );

    case 'jpm':
      /* JPMorgan 24x24 white circular stock badge with classic dark serif JPM wordmark */
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className="shrink-0 block">
          <circle cx="12" cy="12" r="12" fill="#ffffff" />
          <text
            x="12"
            y="14.7"
            textAnchor="middle"
            fill="#1f2937"
            fontSize="7.6"
            fontWeight="700"
            fontFamily="Georgia, 'Times New Roman', serif"
            letterSpacing="0.02em"
          >
            JPM
          </text>
        </svg>
      );

    case 'ldousd':
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <defs>
                <linearGradient id={`${uid}-ldo`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f69988" />
                  <stop offset="100%" stopColor="#54b8ff" />
                </linearGradient>
              </defs>
              <circle cx="12" cy="12" r="12" fill={`url(#${uid}-ldo)`} />
              <polygon points="12,5.2 16.3,11.6 12,13.8 7.7,11.6" fill="#ffffff" fillOpacity="0.92" />
              <path d="M7.3 12.7C7.3 15.6 9.4 18.2 12 18.2C14.6 18.2 16.7 15.6 16.7 12.7L12 15.1L7.3 12.7Z" fill="#ffffff" />
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'shibusd':
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <circle cx="12" cy="12" r="12" fill="#ffa409" stroke="#e11d48" strokeWidth="1.2" />
              <path d="M7.2 7.5L9.5 10.2H14.5L16.8 7.5L16.5 14.5L12 17.8L7.5 14.5L7.2 7.5Z" fill="#f97316" />
              <path d="M8.4 12.5L12 17.2L15.6 12.5H8.4Z" fill="#ffffff" />
              <circle cx="10.2" cy="11.8" r="0.8" fill="#1e293b" />
              <circle cx="13.8" cy="11.8" r="0.8" fill="#1e293b" />
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'btcgbp':
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <circle cx="12" cy="12" r="12" fill="#f7931a" />
              <g transform="rotate(13 12 12)">
                <path
                  d="M10.1 6.2V7.9H8.3V9.5H9.4V14.5H8.3V16.1H10.1V17.8H11.5V16.1H12.7V17.8H14.1V16C15.9 15.8 16.9 14.8 16.9 13.3C16.9 12.2 16.2 11.4 15.1 11.1C15.9 10.7 16.4 10 16.4 9.1C16.4 7.7 15.3 6.9 13.7 6.8V5.4H12.3V6.8H11.5V5.4H10.1V6.2ZM11.3 8.8H13.2C14.1 8.8 14.6 9.1 14.6 9.8C14.6 10.5 14.1 10.8 13.2 10.8H11.3V8.8ZM11.3 12.2H13.5C14.5 12.2 15 12.6 15 13.35C15 14.1 14.4 14.5 13.5 14.5H11.3V12.2Z"
                  fill="#ffffff"
                />
              </g>
            </svg>
          }
          right={<UkFlagCircle size={circleSize} />}
        />
      );

    case 'maticusd':
      return (
        <PairBadgeShell
          size={size}
          left={
            <svg viewBox="0 0 24 24" width={circleSize} height={circleSize} className="block">
              <circle cx="12" cy="12" r="12" fill="#8247e5" />
              <path
                d="M15.6 10.1L13.6 9C13.3 8.8 12.9 8.8 12.6 9L10.8 10.1L9.5 10.8L7.5 9.7C7.2 9.5 6.8 9.5 6.5 9.7L4.9 10.6C4.6 10.8 4.4 11.1 4.4 11.5V13.4C4.4 13.8 4.6 14.1 4.9 14.3L6.5 15.2C6.8 15.4 7.2 15.4 7.5 15.2L9.2 14.2L11.2 13L13 11.9L14.3 11.2L16.3 12.3C16.6 12.5 17 12.5 17.3 12.3L18.9 11.4C19.2 11.2 19.4 10.9 19.4 10.5V8.6"
                stroke="#ffffff"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
          }
          right={<UsFlagCircle size={circleSize} />}
        />
      );

    case 'gold':
    case 'gold247':
      /* Exact XM flat #F2C94C circle + 3 smooth rounded white ingots */
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className="shrink-0 block" fill="none">
          <circle fill="#F2C94C" r="12" cx="12" cy="12" />
          <path
            fill="#ffffff"
            d="M3.9175 12.9504C4.01265 12.3618 4.52088 11.9291 5.11721 11.9291H9.91293C10.5093 11.9291 11.0175 12.3618 11.1126 12.9504L11.4424 14.9908C11.5619 15.7298 10.9913 16.4 10.2427 16.4H4.78743C4.03887 16.4 3.46828 15.7298 3.58772 14.9908L3.9175 12.9504Z"
          />
          <path
            fill="#ffffff"
            d="M13.3673 12.9504C13.4624 12.3618 13.9707 11.9291 14.567 11.9291H19.3627C19.9591 11.9291 20.4673 12.3618 20.5624 12.9504L20.8922 14.9908C21.0117 15.7298 20.4411 16.4 19.6925 16.4H14.2372C13.4887 16.4 12.9181 15.7298 13.0375 14.9908L13.3673 12.9504Z"
          />
          <path
            fill="#ffffff"
            d="M8.82039 7.42139C8.91554 6.8327 9.42377 6.40002 10.0201 6.40002H14.8158C15.4122 6.40002 15.9204 6.8327 16.0155 7.42139L16.3453 9.46173C16.4647 10.2007 15.8942 10.8709 15.1456 10.8709H9.69032C8.94177 10.8709 8.37118 10.2007 8.49061 9.46174L8.82039 7.42139Z"
          />
        </svg>
      );

    case 'silver':
      /* Exact XM flat #BDBDBD circle + 3 smooth rounded white ingots */
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className="shrink-0 block" fill="none">
          <circle fill="#BDBDBD" r="12" cx="12" cy="12" />
          <path
            fill="#ffffff"
            d="M3.9175 12.9504C4.01265 12.3618 4.52088 11.9291 5.11721 11.9291H9.91293C10.5093 11.9291 11.0175 12.3618 11.1126 12.9504L11.4424 14.9908C11.5619 15.7298 10.9913 16.4 10.2427 16.4H4.78743C4.03887 16.4 3.46828 15.7298 3.58772 14.9908L3.9175 12.9504Z"
          />
          <path
            fill="#ffffff"
            d="M13.3673 12.9504C13.4624 12.3618 13.9707 11.9291 14.567 11.9291H19.3627C19.9591 11.9291 20.4673 12.3618 20.5624 12.9504L20.8922 14.9908C21.0117 15.7298 20.4411 16.4 19.6925 16.4H14.2372C13.4887 16.4 12.9181 15.7298 13.0375 14.9908L13.3673 12.9504Z"
          />
          <path
            fill="#ffffff"
            d="M8.82039 7.42139C8.91554 6.8327 9.42377 6.40002 10.0201 6.40002H14.8158C15.4122 6.40002 15.9204 6.8327 16.0155 7.42139L16.3453 9.46173C16.4647 10.2007 15.8942 10.8709 15.1456 10.8709H9.69032C8.94177 10.8709 8.37118 10.2007 8.49061 9.46174L8.82039 7.42139Z"
          />
        </svg>
      );

    case 'metals':
      /* Precious Metals Index vibrant blue circle + matching smooth rounded white ingots */
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className="shrink-0 block" fill="none">
          <circle fill="#2563EB" r="12" cx="12" cy="12" />
          <path
            fill="#ffffff"
            d="M3.9175 12.9504C4.01265 12.3618 4.52088 11.9291 5.11721 11.9291H9.91293C10.5093 11.9291 11.0175 12.3618 11.1126 12.9504L11.4424 14.9908C11.5619 15.7298 10.9913 16.4 10.2427 16.4H4.78743C4.03887 16.4 3.46828 15.7298 3.58772 14.9908L3.9175 12.9504Z"
          />
          <path
            fill="#ffffff"
            d="M13.3673 12.9504C13.4624 12.3618 13.9707 11.9291 14.567 11.9291H19.3627C19.9591 11.9291 20.4673 12.3618 20.5624 12.9504L20.8922 14.9908C21.0117 15.7298 20.4411 16.4 19.6925 16.4H14.2372C13.4887 16.4 12.9181 15.7298 13.0375 14.9908L13.3673 12.9504Z"
          />
          <path
            fill="#ffffff"
            d="M8.82039 7.42139C8.91554 6.8327 9.42377 6.40002 10.0201 6.40002H14.8158C15.4122 6.40002 15.9204 6.8327 16.0155 7.42139L16.3453 9.46173C16.4647 10.2007 15.8942 10.8709 15.1456 10.8709H9.69032C8.94177 10.8709 8.37118 10.2007 8.49061 9.46174L8.82039 7.42139Z"
          />
        </svg>
      );
  }
};

export const InstrumentIcon: React.FC<{
  iconKey: InstrumentIconKey;
  size?: number;
  cdnSlug?: string | null;
  variant?: 'dark' | 'light';
}> = ({ iconKey, size = 40, cdnSlug, variant = 'dark' }) => {
  const resolvedSlug = cdnSlug !== undefined ? cdnSlug : resolveXmCdnSlug(iconKey);
  return (
    <XmCdnInstrumentImg
      slug={resolvedSlug}
      size={size}
      preferVariant={variant}
      fallback={<InlineInstrumentFallback iconKey={iconKey} size={size} />}
    />
  );
};

/* --- High-Craft Glossy 3D Vector Artworks for Promo Cards & XM Traders Club --- */
export const CompetitionsArtwork: React.FC = () => {
  const uid = useId();
  return (
    <svg
      viewBox="0 0 124 100"
      className="w-[108px] h-[88px] shrink-0 select-none pointer-events-none"
      fill="none"
    >
      <defs>
        <radialGradient id={`${uid}-aura`} cx="52%" cy="54%" r="48%">
          <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.45" />
          <stop offset="45%" stopColor="#a855f7" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#3b0764" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-screen-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
          <stop offset="48%" stopColor="#f59e0b" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-phone-body`} x1="18" y1="68" x2="108" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4338ca" />
          <stop offset="45%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#090d1f" />
        </linearGradient>
        <linearGradient id={`${uid}-phone-edge`} x1="18" y1="74" x2="108" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a5b4fc" />
          <stop offset="50%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#312e81" />
        </linearGradient>
        <linearGradient id={`${uid}-cup-gold`} x1="42" y1="18" x2="86" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="22%" stopColor="#fde047" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="78%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
        <linearGradient id={`${uid}-cup-rim`} x1="44" y1="14" x2="86" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="55%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id={`${uid}-ribbon`} x1="26" y1="44" x2="96" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#cbd5e1" stopOpacity="0.3" />
          <stop offset="28%" stopColor="#f8fafc" stopOpacity="0.95" />
          <stop offset="58%" stopColor="#fde68a" stopOpacity="0.92" />
          <stop offset="85%" stopColor="#e2e8f0" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#94a3b8" stopOpacity="0.25" />
        </linearGradient>
        <linearGradient id={`${uid}-coin`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
        <linearGradient id={`${uid}-violet-coin`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c4b5fd" />
          <stop offset="55%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#4c1d95" />
        </linearGradient>
      </defs>

      {/* Ambient radial stage glow */}
      <ellipse cx="64" cy="54" rx="54" ry="40" fill={`url(#${uid}-aura)`} />

      {/* Ground reflection under isometric smartphone */}
      <ellipse cx="62" cy="88" rx="40" ry="9" fill="#1e1b4b" opacity="0.65" />

      {/* Isometric 3D Smartphone Base */}
      <g>
        {/* Lower extruded chassis thickness */}
        <path
          d="M19 72.5L54 55.5C56.2 54.4 58.9 54.4 61.1 55.4L104 74.5C106.4 75.6 106.4 78.9 104 80L68.5 94.5C66 95.5 63.1 95.5 60.6 94.4L19 77.5C16.8 76.6 16.8 73.5 19 72.5Z"
          fill="#0b1026"
          stroke={`url(#${uid}-phone-edge)`}
          strokeWidth="1.2"
        />
        {/* Upper glossy glass face */}
        <path
          d="M20 70.5L54.5 53.8C56.5 52.8 58.9 52.8 60.9 53.7L103 72.4C105 73.3 105 76.1 103 77L68 91.2C65.8 92.1 63.2 92.1 61 91.1L20 74.5C18.1 73.7 18.1 71.4 20 70.5Z"
          fill={`url(#${uid}-phone-body)`}
          stroke="#818cf8"
          strokeOpacity="0.65"
          strokeWidth="1"
        />
        {/* Screen inner bezel highlight */}
        <ellipse cx="62" cy="72" rx="26" ry="11" fill={`url(#${uid}-screen-glow)`} />
      </g>

      {/* Back half of metallic holographic swirl ribbon (behind trophy) */}
      <path
        d="M34 52C36 42 50 38 66 39C82 40 94 46 93 53"
        stroke="#c4b5fd"
        strokeOpacity="0.45"
        strokeWidth="6.5"
        strokeLinecap="round"
        fill="none"
      />

      {/* 3D Golden Trophy Cup (slightly tilted dynamically like live XM) */}
      <g transform="rotate(9 64 46)">
        {/* Pedestal base */}
        <ellipse cx="64" cy="71" rx="16.5" ry="5.5" fill="#78350f" />
        <ellipse cx="64" cy="68.5" rx="15.5" ry="5" fill={`url(#${uid}-cup-gold)`} stroke="#fef08a" strokeWidth="0.6" />
        <ellipse cx="64" cy="66.2" rx="10.5" ry="3.2" fill="#f59e0b" />
        {/* Stem */}
        <path d="M59.5 55.5H68.5L70 66.2H58L59.5 55.5Z" fill={`url(#${uid}-cup-gold)`} />
        <ellipse cx="64" cy="56.5" rx="6.2" ry="2.2" fill="#fde047" />

        {/* Left & Right Sculpted Trophy Handles */}
        <path
          d="M47.5 26C38 26.5 36.5 39 46.5 45C49 46.4 51.5 46.5 52.5 45"
          stroke={`url(#${uid}-cup-gold)`}
          strokeWidth="3.4"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M80.5 26C90 26.5 91.5 39 81.5 45C79 46.4 76.5 46.5 75.5 45"
          stroke={`url(#${uid}-cup-gold)`}
          strokeWidth="3.4"
          strokeLinecap="round"
          fill="none"
        />

        {/* Cup Body */}
        <path
          d="M45 20H83L78.5 46C77.2 52.8 71.4 57 64 57C56.6 57 50.8 52.8 49.5 46L45 20Z"
          fill={`url(#${uid}-cup-gold)`}
        />
        {/* Specular vertical highlight band on cup */}
        <path
          d="M52 22.5L55 48.5C55.8 52 57.5 54 59.5 55L57 22.5H52Z"
          fill="#fef9c3"
          opacity="0.58"
        />
        {/* Cup top opening rim */}
        <ellipse cx="64" cy="20" rx="19" ry="5.2" fill={`url(#${uid}-cup-rim)`} stroke="#fef9c3" strokeWidth="0.8" />
        <ellipse cx="64" cy="20.4" rx="15" ry="3.4" fill="#92400e" />
        <ellipse cx="64" cy="21" rx="13" ry="2.2" fill="#78350f" />
      </g>

      {/* Front holographic ribbon swirl wrapping in front of trophy */}
      <path
        d="M32 51C36 61 52 66 71 64C86 62.5 96 56.5 94 49"
        stroke={`url(#${uid}-ribbon)`}
        strokeWidth="8.5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M36 53C43 60.5 56 63.5 71 62C82 60.8 90 57 92.5 52"
        stroke="#ffffff"
        strokeOpacity="0.55"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
      />
      <text
        x="63"
        y="61.5"
        textAnchor="middle"
        fill="#451a03"
        fontSize="6.5"
        fontWeight="800"
        fontFamily="Poppins, sans-serif"
        transform="rotate(4 63 61.5)"
        opacity="0.72"
      >
        $25,000
      </text>

      {/* Floating 3D coins & celebratory shards */}
      <g transform="rotate(-18 98 63)">
        <ellipse cx="98" cy="63" rx="6.2" ry="7.2" fill={`url(#${uid}-violet-coin)`} stroke="#ddd6fe" strokeWidth="0.8" />
        <text x="98" y="66" textAnchor="middle" fill="#ffffff" fontSize="8.5" fontWeight="700">$</text>
      </g>
      <ellipse cx="32" cy="36" rx="4.2" ry="3.2" fill={`url(#${uid}-coin)`} transform="rotate(-24 32 36)" />
      <ellipse cx="98" cy="32" rx="4.5" ry="3.2" fill={`url(#${uid}-coin)`} transform="rotate(22 98 32)" />
      <ellipse cx="109" cy="18" rx="3.2" ry="4.5" fill="#facc15" transform="rotate(18 109 18)" />

      {/* Confetti flecks & 4-point star sparkles */}
      <rect x="24" y="21" width="5" height="2.4" rx="1.2" fill="#e879f9" transform="rotate(-32 24 21)" />
      <rect x="85" y="13" width="5.2" height="2.4" rx="1.2" fill="#fde047" transform="rotate(28 85 13)" />
      <rect x="104" y="47" width="4.5" height="2.2" rx="1" fill="#818cf8" transform="rotate(-18 104 47)" />
      <circle cx="22" cy="50" r="1.7" fill="#c084fc" />
      <circle cx="107" cy="39" r="1.6" fill="#fde047" />
      <path d="M39 14L40.3 17.5L43.8 18.8L40.3 20.1L39 23.6L37.7 20.1L34.2 18.8L37.7 17.5L39 14Z" fill="#fef08a" />
      <path d="M97 19L98 21.5L100.5 22.5L98 23.5L97 26L96 23.5L93.5 22.5L96 21.5L97 19Z" fill="#ffffff" opacity="0.9" />
    </svg>
  );
};

export const UltraLowArtwork: React.FC = () => {
  const uid = useId();
  return (
    <svg
      viewBox="0 0 112 96"
      className="w-[98px] h-[86px] shrink-0 select-none pointer-events-none"
      fill="none"
    >
      <defs>
        {/* Soft pink ambient glow behind magnet */}
        <radialGradient id={`${uid}-mglow`} cx="54%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ff94e3" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#d81b7e" stopOpacity="0" />
        </radialGradient>
        {/* 3D Liquid Chrome outer rim gradient */}
        <linearGradient id={`${uid}-chrome-side`} x1="26" y1="10" x2="84" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="28%" stopColor="#334155" />
          <stop offset="55%" stopColor="#cbd5e1" />
          <stop offset="82%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
        <linearGradient id={`${uid}-chrome-face`} x1="30" y1="10" x2="80" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="18%" stopColor="#e2e8f0" />
          <stop offset="42%" stopColor="#94a3b8" />
          <stop offset="62%" stopColor="#f8fafc" />
          <stop offset="84%" stopColor="#475569" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        {/* Coin gradients */}
        <linearGradient id={`${uid}-c1`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="55%" stopColor="#0ea5e9" />
          <stop offset="100%" stopColor="#0369a1" />
        </linearGradient>
        <linearGradient id={`${uid}-c2`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f9a8d4" />
          <stop offset="55%" stopColor="#ec4899" />
          <stop offset="100%" stopColor="#9d174d" />
        </linearGradient>
        <linearGradient id={`${uid}-c3`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fdba74" />
          <stop offset="55%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#c2410c" />
        </linearGradient>
        <linearGradient id={`${uid}-c4`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ddd6fe" />
          <stop offset="55%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#5b21b6" />
        </linearGradient>
        {/* Hollow racetrack/capsule cutout mask so real card gradient shows through cleanly */}
        <mask id={`${uid}-ring-mask`}>
          <rect width="112" height="96" fill="#ffffff" />
          <rect x="47" y="24" width="18" height="48" rx="9" fill="#000000" />
        </mask>
      </defs>

      <ellipse cx="58" cy="48" rx="46" ry="38" fill={`url(#${uid}-mglow)`} />
      {/* Soft cast shadow */}
      <ellipse cx="55" cy="87" rx="25" ry="5" fill="#4a042e" opacity="0.45" />

      {/* 3D Extruded Chrome Magnet Loop (hollow via SVG mask — NO flat pink patch!) */}
      <g transform="rotate(11 56 48)">
        {/* Back extruded 3D side depth wall */}
        <g mask={`url(#${uid}-ring-mask)`} transform="translate(4.5, 2.5)">
          <rect x="33" y="10" width="46" height="76" rx="23" fill={`url(#${uid}-chrome-side)`} />
        </g>

        {/* Front polished chrome face */}
        <g mask={`url(#${uid}-ring-mask)`}>
          <rect
            x="33"
            y="10"
            width="46"
            height="76"
            rx="23"
            fill={`url(#${uid}-chrome-face)`}
            stroke="#ffffff"
            strokeWidth="1.2"
          />
          {/* Specular chrome reflection sheen */}
          <path
            d="M36 30C36 18 45 12 56 12C64 12 71 16 74 22"
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity="0.72"
            fill="none"
          />
          {/* Magenta bounce reflection on bottom edge */}
          <path
            d="M38 68C40 78 48 84 58 84C67 84 74 78 76 70"
            stroke="#f472b6"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.55"
            fill="none"
          />
        </g>

        {/* Inner rim bevel highlight */}
        <rect
          x="46.5"
          y="23.5"
          width="19"
          height="49"
          rx="9.5"
          stroke="#e2e8f0"
          strokeOpacity="0.75"
          strokeWidth="1.1"
          fill="none"
        />

        {/* 3D Floating Currency Coins attracted along right side of chrome magnet */}
        {/* $ Cyan Coin */}
        <g transform="translate(68, 22)">
          <ellipse cx="1.2" cy="1.2" rx="7.2" ry="7.2" fill="#075985" />
          <circle cx="0" cy="0" r="7" fill={`url(#${uid}-c1)`} stroke="#e0f2fe" strokeWidth="1" />
          <text x="0" y="3.2" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="700" fontFamily="Poppins, sans-serif">$</text>
        </g>

        {/* € Pink Coin */}
        <g transform="translate(73, 37)">
          <ellipse cx="1.2" cy="1.2" rx="7.2" ry="7.2" fill="#831843" />
          <circle cx="0" cy="0" r="7" fill={`url(#${uid}-c2)`} stroke="#fce7f3" strokeWidth="1" />
          <text x="0" y="3.2" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="700" fontFamily="Poppins, sans-serif">€</text>
        </g>

        {/* £ Violet Coin */}
        <g transform="translate(71, 53)">
          <ellipse cx="1.2" cy="1.2" rx="7.2" ry="7.2" fill="#4c1d95" />
          <circle cx="0" cy="0" r="7" fill={`url(#${uid}-c4)`} stroke="#ede9fe" strokeWidth="1" />
          <text x="0" y="3.2" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="700" fontFamily="Poppins, sans-serif">£</text>
        </g>

        {/* ¥ Warm Coral-Gold Coin */}
        <g transform="translate(64, 67)">
          <ellipse cx="1.2" cy="1.2" rx="6.6" ry="6.6" fill="#7c2d12" />
          <circle cx="0" cy="0" r="6.5" fill={`url(#${uid}-c3)`} stroke="#ffedd5" strokeWidth="1" />
          <text x="0" y="3" textAnchor="middle" fill="#ffffff" fontSize="8.5" fontWeight="700" fontFamily="Poppins, sans-serif">¥</text>
        </g>
      </g>

      {/* Subtle floating sparkle */}
      <path d="M22 24L23 26.5L25.5 27.5L23 28.5L22 31L21 28.5L18.5 27.5L21 26.5L22 24Z" fill="#ffffff" opacity="0.8" />
    </svg>
  );
};

const XmcCoinFallbackSvg: React.FC<{ className?: string }> = ({
  className = 'w-[56px] h-[56px]',
}) => {
  const uid = useId();
  return (
    <svg
      viewBox="0 0 64 64"
      className={`${className} shrink-0 drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]`}
      fill="none"
    >
      <defs>
        {/* Outer beveled chrome-silver rim */}
        <linearGradient id={`${uid}-rim`} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="22%" stopColor="#cbd5e1" />
          <stop offset="48%" stopColor="#64748b" />
          <stop offset="72%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        {/* Brushed silver inner face */}
        <linearGradient id={`${uid}-face`} x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f1f5f9" />
          <stop offset="35%" stopColor="#cbd5e1" />
          <stop offset="70%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
        {/* Inner groove bevel */}
        <linearGradient id={`${uid}-groove`} x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="50%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#ffffff" />
        </linearGradient>
      </defs>

      {/* Subtle 3D bottom coin thickness edge */}
      <circle cx="32" cy="33.2" r="29.5" fill="#1e293b" />
      {/* Outer polished silver rim */}
      <circle cx="32" cy="31.5" r="29.5" fill={`url(#${uid}-rim)`} />
      {/* Subtle top-left rim specular highlight */}
      <circle cx="32" cy="31.5" r="28.6" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="0.9" />
      {/* Recessed groove ring */}
      <circle cx="32" cy="31.5" r="24.2" fill={`url(#${uid}-face)`} stroke={`url(#${uid}-groove)`} strokeWidth="1.6" />
      {/* Fine minted inner detail ring */}
      <circle cx="32" cy="31.5" r="21.5" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="0.65" />

      {/* Embossed Authentic XM Vector Logo centered on coin (matches step_26_shot_1.png!) */}
      <g transform="translate(14.5, 22.2) scale(0.73)">
        {/* Subtle bottom-right light highlight for embossed 3D depth */}
        <g transform="translate(0.7, 0.9)" opacity="0.55">
          <path d="M41.8706 24H47.9975V6.28528L41.8706 14.1588V24Z" fill="#ffffff" />
          <path
            d="M48.0001 4V4.56418L37.2019 18.3962L32.5158 12.4074V24H26.3889V4.00606L32.8406 4L37.1949 9.583L41.5407 4H47.9992H48.0001Z"
            fill="#ffffff"
          />
          <path
            d="M26.389 4.00598H19.4649L15.1476 9.55437H15.1468L11.6856 14.0012L3.90625 23.9991H10.8304L15.1485 18.4507L19.3396 23.8372L19.4657 23.9991H26.3899L18.6106 14.0021L26.389 4.00598Z"
            fill="#ffffff"
          />
          <path d="M0 4.00598V23.9991L7.7793 14.0021L0 4.00598Z" fill="#ffffff" />
          <path d="M10.8289 4.00598H3.90479L11.0311 13.103L14.4992 8.6631L10.8289 4.00598Z" fill="#ffffff" />
        </g>
        {/* Main dark gunmetal embossed XM mark */}
        <path d="M41.8706 24H47.9975V6.28528L41.8706 14.1588V24Z" fill="#293548" />
        <path
          d="M48.0001 4V4.56418L37.2019 18.3962L32.5158 12.4074V24H26.3889V4.00606L32.8406 4L37.1949 9.583L41.5407 4H47.9992H48.0001Z"
          fill="#293548"
        />
        <path
          d="M26.389 4.00598H19.4649L15.1476 9.55437H15.1468L11.6856 14.0012L3.90625 23.9991H10.8304L15.1485 18.4507L19.3396 23.8372L19.4657 23.9991H26.3899L18.6106 14.0021L26.389 4.00598Z"
          fill="#293548"
        />
        <path d="M0 4.00598V23.9991L7.7793 14.0021L0 4.00598Z" fill="#526075" />
        <path d="M10.8289 4.00598H3.90479L11.0311 13.103L14.4992 8.6631L10.8289 4.00598Z" fill="#293548" />
      </g>
    </svg>
  );
};

export const XmcCoinArtwork: React.FC<{ className?: string }> = ({
  className = 'w-[52px] h-[52px] desktop:w-[56px] desktop:h-[56px]',
}) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return <XmcCoinFallbackSvg className={className} />;
  }
  return (
    <img
      src="https://my.xm.com/ng-mfes/assets/host/loyalty-program/icons/xmc-coin.webp"
      srcSet="https://my.xm.com/ng-mfes/assets/host/loyalty-program/icons/xmc-coin.webp 1x, https://my.xm.com/ng-mfes/assets/host/loyalty-program/icons/xmc-coin-2x.webp 2x"
      alt="coin"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} shrink-0 object-contain block select-none`}
    />
  );
};

const TierMedalFallbackSvg: React.FC<{
  tier: 'bronze' | 'silver';
  className?: string;
}> = ({ tier, className = 'w-[68px] h-[86px]' }) => {
  const uid = useId();
  const isBronze = tier === 'bronze';

  /* Smooth 10-lobe sculpted cushion crest path (matches step_26_shot_1.png plush metallic rosette) */
  const rosettePath =
    'M40 5.5C44.5 5.5 47.5 9.2 51.5 10.6C55.5 12 60.4 10.8 63.6 14.1C66.8 17.4 66 22.3 68 26.2C70 30.1 74.2 32.8 74.2 37.5C74.2 42.2 70 44.9 68 48.8C66 52.7 66.8 57.6 63.6 60.9C60.4 64.2 55.5 63 51.5 64.4C47.5 65.8 44.5 69.5 40 69.5C35.5 69.5 32.5 65.8 28.5 64.4C24.5 63 19.6 64.2 16.4 60.9C13.2 57.6 14 52.7 12 48.8C10 44.9 5.8 42.2 5.8 37.5C5.8 32.8 10 30.1 12 26.2C14 22.3 13.2 17.4 16.4 14.1C19.6 10.8 24.5 12 28.5 10.6C32.5 9.2 35.5 5.5 40 5.5Z';

  return (
    <svg
      viewBox="0 0 80 100"
      className={`${className} shrink-0 drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]`}
      fill="none"
    >
      <defs>
        {/* Main sculpted crest metallic sheen */}
        <linearGradient id={`${uid}-crest`} x1="12" y1="8" x2="68" y2="68" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isBronze ? '#ffead6' : '#ffffff'} />
          <stop offset="22%" stopColor={isBronze ? '#e2a37d' : '#e2e8f0'} />
          <stop offset="52%" stopColor={isBronze ? '#a6603b' : '#94a3b8'} />
          <stop offset="78%" stopColor={isBronze ? '#6b3319' : '#475569'} />
          <stop offset="100%" stopColor={isBronze ? '#c57f57' : '#cbd5e1'} />
        </linearGradient>
        {/* Inner dish metallic radial depth */}
        <radialGradient id={`${uid}-dish`} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor={isBronze ? '#f5c7a3' : '#f8fafc'} />
          <stop offset="48%" stopColor={isBronze ? '#a85f3a' : '#94a3b8'} />
          <stop offset="100%" stopColor={isBronze ? '#451d0c' : '#334155'} />
        </radialGradient>
        {/* Twin ribbon gradients */}
        <linearGradient id={`${uid}-rib-l`} x1="20" y1="62" x2="36" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isBronze ? '#6e3419' : '#475569'} />
          <stop offset="45%" stopColor={isBronze ? '#c67d53' : '#cbd5e1'} />
          <stop offset="100%" stopColor={isBronze ? '#5a2812' : '#334155'} />
        </linearGradient>
        <linearGradient id={`${uid}-rib-r`} x1="44" y1="62" x2="60" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isBronze ? '#5a2812' : '#334155'} />
          <stop offset="50%" stopColor={isBronze ? '#b36b43' : '#94a3b8'} />
          <stop offset="100%" stopColor={isBronze ? '#451d0c' : '#1e293b'} />
        </linearGradient>
        {/* Dark 3D faceted obsidian center star */}
        <linearGradient id={`${uid}-star-dark`} x1="24" y1="20" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="40%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#090d16" />
        </linearGradient>
      </defs>

      {/* Twin folded 3D ribbons hanging behind crest */}
      <path d="M25 60L18.5 94.5L30.5 87.5L38 94L39.5 64Z" fill={`url(#${uid}-rib-l)`} stroke={isBronze ? '#e8b08c' : '#e2e8f0'} strokeWidth="0.6" strokeOpacity="0.6" />
      <path d="M55 60L61.5 94.5L49.5 87.5L42 94L40.5 64Z" fill={`url(#${uid}-rib-r)`} stroke={isBronze ? '#e8b08c' : '#e2e8f0'} strokeWidth="0.6" strokeOpacity="0.6" />
      {/* Subtle ribbon fold highlight */}
      <path d="M30.5 87.5L32.5 65" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="1" />
      <path d="M49.5 87.5L47.5 65" stroke="#ffffff" strokeOpacity="0.2" strokeWidth="1" />

      {/* Cast shadow of crest onto ribbons */}
      <ellipse cx="40" cy="65" rx="18" ry="6" fill="#000000" opacity="0.35" />

      {/* Outer plush 3D sculpted rosette crest */}
      <path
        d={rosettePath}
        fill={`url(#${uid}-crest)`}
        stroke={isBronze ? '#ffead6' : '#f8fafc'}
        strokeOpacity="0.75"
        strokeWidth="1.2"
      />

      {/* Raised inner metallic bezel ring */}
      <circle
        cx="40"
        cy="37.5"
        r="22.5"
        fill={`url(#${uid}-dish)`}
        stroke={isBronze ? '#ffd9bc' : '#f1f5f9'}
        strokeOpacity="0.7"
        strokeWidth="1.5"
      />
      <circle
        cx="40"
        cy="37.5"
        r="19.5"
        stroke={isBronze ? '#522410' : '#334155'}
        strokeOpacity="0.55"
        strokeWidth="1"
      />

      {/* Bold 3D Faceted Dark Center 5-Point Star */}
      <g>
        {/* Star outer metallic rim glow */}
        <polygon
          points="40,18.5 45.4,30.2 58.2,31.6 48.6,40.3 51.3,53 40,46.4 28.7,53 31.4,40.3 21.8,31.6 34.6,30.2"
          fill={`url(#${uid}-star-dark)`}
          stroke={isBronze ? '#fcd5b5' : '#f1f5f9'}
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        {/* Upper-left specular facet on dark star for crisp 3D depth */}
        <polygon
          points="40,18.5 40,37.5 34.6,30.2"
          fill="#64748b"
          opacity="0.48"
        />
        <polygon
          points="21.8,31.6 40,37.5 34.6,30.2"
          fill="#94a3b8"
          opacity="0.32"
        />
        <polygon
          points="58.2,31.6 40,37.5 45.4,30.2"
          fill="#334155"
          opacity="0.5"
        />
      </g>
    </svg>
  );
};

export const TierMedalArtwork: React.FC<{
  tier: 'bronze' | 'silver' | 'gold' | 'platinum' | 'elite';
  variant?: 'icon' | 'status';
  className?: string;
}> = ({ tier, variant = 'icon', className = 'h-[86px] w-auto' }) => {
  const [phase, setPhase] = useState<'status' | 'icon' | 'fallback'>(
    variant === 'status' ? 'status' : 'icon'
  );

  useEffect(() => {
    setPhase(variant === 'status' ? 'status' : 'icon');
  }, [tier, variant]);

  if (phase === 'fallback') {
    return (
      <TierMedalFallbackSvg
        tier={tier === 'bronze' ? 'bronze' : 'silver'}
        className={className}
      />
    );
  }

  const base = 'https://my.xm.com/ng-mfes/assets/host/loyalty-program/icons';
  if (phase === 'status') {
    return (
      <img
        src={`${base}/${tier}-status.webp`}
        alt={tier}
        referrerPolicy="no-referrer"
        onError={() => setPhase('icon')}
        className={`${className} shrink-0 object-contain block select-none`}
      />
    );
  }

  return (
    <img
      src={`${base}/${tier}.webp`}
      srcSet={`${base}/${tier}.webp 1x, ${base}/${tier}-2x.webp 2x`}
      alt={tier.charAt(0).toUpperCase() + tier.slice(1)}
      referrerPolicy="no-referrer"
      onError={() => setPhase('fallback')}
      className={`${className} shrink-0 object-contain block select-none`}
    />
  );
};

/* --- Real Account Quick Action & Deposit Verbatim Icons (live my.xm.com/member) --- */
export const ReferFriendIcon: React.FC<{ useGradient?: boolean }> = ({ useGradient = false }) => {
  const gradId = useId();
  return (
    <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block" fill="none">
      {useGradient && (
        <defs>
          <linearGradient
            id={gradId}
            x1="0.999657"
            y1="22.465"
            x2="21.4115"
            y2="0.52232"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#D079EE" />
            <stop offset="1" stopColor="#8A88FB" />
          </linearGradient>
        </defs>
      )}
      <path
        d="M13.3154 3.49844C12.3491 2.53211 11.0643 2 9.69767 2C8.33108 2 7.04628 2.53211 6.07995 3.49844C5.11362 4.46478 4.5815 5.74958 4.5815 7.11616C4.5815 8.48275 5.11362 9.76755 6.07995 10.7339C7.04628 11.7002 8.33108 12.2323 9.69767 12.2323C11.0643 12.2323 12.3491 11.7002 13.3154 10.7339C14.2817 9.76755 14.814 8.48275 14.814 7.11616C14.814 5.74958 14.2819 4.46478 13.3154 3.49844ZM9.69767 10.186C8.00499 10.186 6.628 8.80884 6.628 7.11634C6.628 5.42383 8.00499 4.04667 9.69767 4.04667C11.3903 4.04667 12.7673 5.42383 12.7673 7.11634C12.7673 8.80884 11.3903 10.186 9.69767 10.186ZM12.2558 14.279H8.16284C6.12275 14.279 5.09872 14.279 4.15838 14.6685C3.5346 14.9269 2.97598 15.3001 2.49862 15.7776C2.02108 16.2551 1.64803 16.8136 1.38951 17.4375C1 18.3777 1 19.4017 1 21.4418C1 22.007 1.45813 22.4652 2.02334 22.4652C2.58855 22.4652 3.0465 22.007 3.0465 21.4418C3.0465 19.6727 3.0465 18.7847 3.28024 18.2207C3.59403 17.4632 4.18402 16.8732 4.94173 16.5592C5.5059 16.3255 6.39374 16.3255 8.16284 16.3255H12.2558C12.8209 16.3255 13.2792 15.8674 13.2792 15.3023C13.2792 14.7373 12.821 14.279 12.2558 14.279ZM21.9767 17.3488H19.9302V15.3023C19.9302 14.7371 19.472 14.279 18.907 14.279C18.342 14.279 17.8838 14.7371 17.8838 15.3023V17.3488H15.8373C15.2723 17.3488 14.814 17.807 14.814 18.372C14.814 18.937 15.2721 19.3952 15.8373 19.3952H17.8838V21.4417C17.8838 22.0069 18.342 22.465 18.907 22.465C19.472 22.465 19.9302 22.0069 19.9302 21.4417V19.3952H21.9767C22.5417 19.3952 23 18.937 23 18.372C23 17.807 22.5419 17.3488 21.9767 17.3488ZM15.8375 11.9352C15.9654 11.9352 16.0953 11.9111 16.221 11.8601C17.1545 11.4822 17.9504 10.8423 18.5222 10.0096C19.1085 9.15573 19.4185 8.15527 19.4185 7.11616C19.4185 6.07706 19.1085 5.07659 18.5222 4.22272C17.9504 3.38998 17.1545 2.75009 16.221 2.37219C15.6972 2.1601 15.1006 2.4129 14.8885 2.9367C14.6764 3.4605 14.9292 4.05707 15.453 4.26915C16.0134 4.49596 16.4911 4.88045 16.835 5.3812C17.1863 5.8927 17.3718 6.49256 17.3718 7.11616C17.3718 7.73976 17.1863 8.33963 16.835 8.85112C16.4911 9.35187 16.0134 9.73636 15.453 9.96317C14.9292 10.1753 14.6764 10.7717 14.8883 11.2956C15.0495 11.6936 15.4326 11.9352 15.8372 11.9352H15.8375Z"
        fill={useGradient ? `url(#${gradId})` : 'currentColor'}
      />
    </svg>
  );
};

export const BonusesGiftIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[24px] h-[24px]" fill="none">
    <rect x="4" y="9.5" width="16" height="3.5" rx="1" stroke="currentColor" strokeWidth="1.75" />
    <path d="M5.5 13V19C5.5 19.8 6.2 20.5 7 20.5H17C17.8 20.5 18.5 19.8 18.5 19V13" stroke="currentColor" strokeWidth="1.75" />
    <path d="M12 9.5V20.5" stroke="currentColor" strokeWidth="1.75" />
    <path
      d="M12 9.5H9.2C7.9 9.5 7 8.6 7 7.4C7 6.3 7.9 5.5 9 5.5C10.8 5.5 12 7.5 12 9.5ZM12 9.5H14.8C16.1 9.5 17 8.6 17 7.4C17 6.3 16.1 5.5 15 5.5C13.2 5.5 12 7.5 12 9.5Z"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinejoin="round"
    />
  </svg>
);

export const DepositArrowIcon: React.FC<{ className?: string }> = ({
  className = 'w-[20px] h-[20px] shrink-0 block',
}) => (
  <svg viewBox="0 0 20 20" className={className} fill="none">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M9.41091 3.57742C9.73634 3.25198 10.264 3.25198 10.5894 3.57742L16.4228 9.41075C16.7482 9.73619 16.7482 10.2638 16.4228 10.5893C16.0973 10.9147 15.5697 10.9147 15.2442 10.5893L10.8335 6.17852V15.8333C10.8335 16.2936 10.4604 16.6667 10.0002 16.6667C9.53993 16.6667 9.16683 16.2936 9.16683 15.8333V6.17852L4.75609 10.5893C4.43065 10.9147 3.90301 10.9147 3.57757 10.5893C3.25214 10.2638 3.25214 9.73619 3.57757 9.41075L9.41091 3.57742Z"
      fill="currentColor"
    />
  </svg>
);

/* --- 3D Gift Box Promo Artwork (Get a 100% Deposit Bonus) --- */
export const DepositBonusArtwork: React.FC = () => {
  const uid = useId();
  return (
    <svg viewBox="0 0 110 96" className="w-[104px] h-[90px] shrink-0 select-none pointer-events-none" fill="none">
      <defs>
        <linearGradient id={`${uid}-box-l`} x1="20" y1="40" x2="62" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e3a5f" />
          <stop offset="100%" stopColor="#091326" />
        </linearGradient>
        <linearGradient id={`${uid}-box-r`} x1="62" y1="36" x2="96" y2="82" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#334e73" />
          <stop offset="100%" stopColor="#0f1d36" />
        </linearGradient>
        <linearGradient id={`${uid}-rib`} x1="28" y1="16" x2="88" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="50%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
      </defs>
      <ellipse cx="58" cy="83" rx="34" ry="8" fill="#000000" opacity="0.32" />
      {/* Isometric 3D Gift Box */}
      <polygon points="24,42 58,56 58,86 24,72" fill={`url(#${uid}-box-l)`} stroke="#475569" strokeWidth="0.8" />
      <polygon points="58,56 92,40 92,70 58,86" fill={`url(#${uid}-box-r)`} stroke="#475569" strokeWidth="0.8" />
      {/* Box Lid */}
      <polygon points="20,36 58,20 96,34 58,50" fill="#294366" stroke="#94a3b8" strokeOpacity="0.45" strokeWidth="0.9" />
      <polygon points="20,36 58,50 58,58 20,44" fill="#172c4a" />
      <polygon points="58,50 96,34 96,42 58,58" fill="#233b5c" />
      {/* Metallic Silver Ribbon Straps */}
      <polygon points="36,42 46,46 46,81 36,77" fill={`url(#${uid}-rib)`} />
      <polygon points="71,44 80,40 80,75 71,79" fill={`url(#${uid}-rib)`} />
      <polygon points="36,29 79,43 71,47 28,33" fill={`url(#${uid}-rib)`} />
      <polygon points="37,43 78,27 86,30 45,46" fill={`url(#${uid}-rib)`} />
      {/* Glossy Ribbon Bow */}
      <path d="M58 34C46 28 38 14 48 12C54 11 58 23 58 34Z" fill={`url(#${uid}-rib)`} stroke="#ffffff" strokeWidth="0.8" />
      <path d="M58 34C70 28 78 14 68 12C62 11 58 23 58 34Z" fill={`url(#${uid}-rib)`} stroke="#ffffff" strokeWidth="0.8" />
      <circle cx="58" cy="33" r="4.5" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1" />
    </svg>
  );
};

/* --- 3D Blue Referral Promo Artwork (Refer a Friend) --- */
export const ReferFriendPromoArtwork: React.FC = () => {
  const uid = useId();
  return (
    <svg viewBox="0 0 100 92" className="w-[96px] h-[88px] shrink-0 select-none pointer-events-none" fill="none">
      <defs>
        <linearGradient id={`${uid}-coin`} x1="24" y1="16" x2="82" y2="76" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="45%" stopColor="#60a5fa" />
          <stop offset="100%" stopColor="#1e3a8a" />
        </linearGradient>
      </defs>
      <circle cx="56" cy="48" r="32" fill={`url(#${uid}-coin)`} stroke="#bfdbfe" strokeWidth="1.4" />
      <circle cx="56" cy="48" r="24" fill="#1d4ed8" stroke="#93c5fd" strokeOpacity="0.6" strokeWidth="1.2" />
      <text x="56" y="55" textAnchor="middle" fill="#ffffff" fontSize="20" fontWeight="800" fontFamily="Poppins, sans-serif">
        $80
      </text>
      <circle cx="24" cy="26" r="3" fill="#93c5fd" />
      <circle cx="88" cy="24" r="2.2" fill="#e0f2fe" />
      <circle cx="26" cy="72" r="2.5" fill="#60a5fa" />
    </svg>
  );
};

/* --- Live XM SVGator Radar '+' Empty State (2000ms continuous asymmetrical pulse around (75,75)) --- */
export const XmAnimatedRadarPlusEmptyIcon: React.FC<{
  size?: number;
  className?: string;
}> = ({ size = 148, className = 'text-[#475569]' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 150 150"
    fill="none"
    aria-hidden="true"
    data-xm-animated-icon="radar-plus"
    className={`shrink-0 block ${className}`}
  >
    <style>{`
      @keyframes xm-radar-plus-pulse {
        0% {
          transform: scale(1);
          animation-timing-function: cubic-bezier(0.42, 0, 0.58, 1);
        }
        23% {
          transform: scale(0.7);
          animation-timing-function: cubic-bezier(0.22, 0.61, 0.36, 1);
        }
        100% {
          transform: scale(1);
        }
      }
      @keyframes xm-radar-ring-pulse {
        0% {
          transform: scale(1);
          animation-timing-function: cubic-bezier(0.42, 0, 0.58, 1);
        }
        23% {
          transform: scale(0.75);
          animation-timing-function: cubic-bezier(0.22, 0.61, 0.36, 1);
        }
        100% {
          transform: scale(1);
        }
      }
      .xm-radar-ring {
        transform-box: fill-box;
        transform-origin: center;
        animation: xm-radar-ring-pulse 2000ms infinite;
        will-change: transform;
      }
      .xm-radar-ring--inner {
        animation-delay: -1945ms;
      }
      .xm-radar-ring--mid {
        animation-delay: -1850ms;
      }
      .xm-radar-ring--outer {
        animation-delay: -1755ms;
      }
      .xm-radar-plus-cross {
        transform-box: fill-box;
        transform-origin: center;
        animation: xm-radar-plus-pulse 2000ms infinite;
        animation-delay: 0ms;
        will-change: transform;
      }
    `}</style>
    <g transform="translate(75, 75)">
      <circle
        cx="0"
        cy="0"
        r="35"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        className="xm-radar-ring xm-radar-ring--inner"
      />
      <circle
        cx="0"
        cy="0"
        r="52.5"
        opacity="0.3"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        className="xm-radar-ring xm-radar-ring--mid"
      />
      <circle
        cx="0"
        cy="0"
        r="70"
        opacity="0.1"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        className="xm-radar-ring xm-radar-ring--outer"
      />
      <path
        d="M0 -14V14M-14 0H14"
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="xm-radar-plus-cross"
      />
    </g>
  </svg>
);

/* --- Live XM SVGator Outward Conveyor-Belt Ripple Empty State (1500ms 4-ring continuous outward ripple) --- */
export const XmAnimatedRippleEmptyIcon: React.FC<{
  size?: number;
  className?: string;
}> = ({ size = 148, className = 'text-[#475569]' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 150 150"
    fill="none"
    aria-hidden="true"
    data-xm-animated-icon="conveyor-ripple"
    className={`shrink-0 block ${className}`}
  >
    <style>{`
      @keyframes xm-conveyor-ripple {
        0% {
          transform: scale(0.25);
          opacity: 0;
        }
        20% {
          transform: scale(0.39);
          opacity: 0.45;
        }
        50% {
          transform: scale(0.625);
          opacity: 1;
        }
        81% {
          transform: scale(0.86);
          opacity: 0.45;
        }
        100% {
          transform: scale(1);
          opacity: 0;
        }
      }
      .xm-ripple-ring {
        transform-box: fill-box;
        transform-origin: center;
        animation: xm-conveyor-ripple 1500ms linear infinite;
        will-change: transform, opacity;
      }
      .xm-ripple-ring--1 {
        animation-delay: 0ms;
      }
      .xm-ripple-ring--2 {
        animation-delay: -375ms;
      }
      .xm-ripple-ring--3 {
        animation-delay: -750ms;
      }
      .xm-ripple-ring--4 {
        animation-delay: -1125ms;
      }
    `}</style>
    <g transform="translate(75, 75)">
      <circle
        cx="0"
        cy="0"
        r="67.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="xm-ripple-ring xm-ripple-ring--1"
      />
      <circle
        cx="0"
        cy="0"
        r="67.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="xm-ripple-ring xm-ripple-ring--2"
      />
      <circle
        cx="0"
        cy="0"
        r="67.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="xm-ripple-ring xm-ripple-ring--3"
      />
      <circle
        cx="0"
        cy="0"
        r="67.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="xm-ripple-ring xm-ripple-ring--4"
      />
    </g>
  </svg>
);

/* --- Dark Stylized Animated Stacked-Cards Illustration (Matches live XM 300x163 <xm-rive-animation> composition) --- */
export const PortfolioEmptyArtwork: React.FC = () => {
  const uid = useId();
  const glowId = `${uid}-empty-glow`;
  return (
    <svg
      width="300"
      height="163"
      viewBox="0 0 300 163"
      data-xm-animated-icon="portfolio-rive"
      className="w-[300px] h-[163px] max-w-full shrink-0 select-none block"
      fill="none"
      aria-hidden="true"
    >
      <style>{`
        @keyframes xm-rive-glow-breathe {
          0%, 100% {
            transform: scale(0.95);
            opacity: 0.72;
          }
          50% {
            transform: scale(1.06);
            opacity: 1;
          }
        }
        @keyframes xm-rive-card-back {
          0%, 100% {
            transform: translateY(0px) scale(1);
          }
          50% {
            transform: translateY(-2.5px) scale(0.99);
          }
        }
        @keyframes xm-rive-card-mid {
          0%, 100% {
            transform: translateY(0px) scale(1);
          }
          50% {
            transform: translateY(-4.5px) scale(1.008);
          }
        }
        @keyframes xm-rive-card-top {
          0%, 100% {
            transform: translateY(0px) scale(1);
          }
          50% {
            transform: translateY(-7px) scale(1.02);
          }
        }
        @keyframes xm-rive-pill-pulse {
          0%, 100% {
            opacity: 0.7;
          }
          50% {
            opacity: 1;
          }
        }
        .xm-rive-glow {
          transform-box: fill-box;
          transform-origin: center;
          animation: xm-rive-glow-breathe 3200ms ease-in-out infinite;
          will-change: transform, opacity;
        }
        .xm-rive-back {
          transform-box: fill-box;
          transform-origin: center;
          animation: xm-rive-card-back 3200ms ease-in-out -480ms infinite;
          will-change: transform;
        }
        .xm-rive-mid {
          transform-box: fill-box;
          transform-origin: center;
          animation: xm-rive-card-mid 3200ms ease-in-out -240ms infinite;
          will-change: transform;
        }
        .xm-rive-top {
          transform-box: fill-box;
          transform-origin: center;
          animation: xm-rive-card-top 3200ms ease-in-out infinite;
          will-change: transform;
        }
        .xm-rive-pill {
          animation: xm-rive-pill-pulse 3200ms ease-in-out infinite;
          will-change: opacity;
        }
      `}</style>
      <defs>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#2e90fa" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#1a2134" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform="translate(150, 82)">
        <ellipse cx="0" cy="4" rx="118" ry="58" fill={`url(#${glowId})`} className="xm-rive-glow" />
        {/* Back stacked muted card */}
        <g className="xm-rive-back">
          <rect
            x="-92"
            y="8"
            width="184"
            height="46"
            rx="12"
            fill="#141b2c"
            stroke="#253048"
            strokeWidth="1.1"
          />
        </g>
        {/* Middle stacked card */}
        <g className="xm-rive-mid">
          <rect
            x="-104"
            y="-18"
            width="208"
            height="50"
            rx="13"
            fill="#161f33"
            stroke="#2b3752"
            strokeWidth="1.2"
          />
        </g>
        {/* Top foreground floating trade skeleton card */}
        <g className="xm-rive-top">
          <rect
            x="-118"
            y="-46"
            width="236"
            height="64"
            rx="15"
            fill="#131b2e"
            stroke="#354463"
            strokeWidth="1.35"
          />
          <circle cx="-88" cy="-14" r="13.5" fill="#28354f" />
          <circle cx="-78" cy="-14" r="9.8" fill="#1f2a40" stroke="#354463" strokeWidth="1" />
          <rect x="-56" y="-26" width="68" height="8.5" rx="4.25" fill="#32415f" />
          <rect x="-56" y="-10" width="94" height="6" rx="3" fill="#232f47" />
          <rect
            x="56"
            y="-25"
            width="44"
            height="8"
            rx="4"
            fill="#224e3f"
            className="xm-rive-pill"
          />
          <rect x="68" y="-10" width="32" height="5.5" rx="2.75" fill="#232f47" />
        </g>
      </g>
    </svg>
  );
};
