import React from 'react';

interface VerificationBannerProps {
  variant: 'desktop' | 'mobile';
  onVerify: () => void;
}

/* Verbatim 8-Scallop Verified Seal Checkmark SVG from live https://my.xm.com/member gold banner */
const VerifiedSealCheck24Icon: React.FC<{ className?: string }> = ({
  className = 'w-[22px] h-[22px] shrink-0',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M10.78 2.47C11.45 1.84 12.55 1.84 13.22 2.47L14.37 3.54C14.7 3.84 15.15 3.99 15.6 3.94L17.16 3.76C18.08 3.66 18.89 4.47 18.79 5.39L18.61 6.95C18.56 7.4 18.71 7.85 19.01 8.18L20.08 9.33C20.71 10 20.71 11.1 20.08 11.77L19.01 12.92C18.71 13.25 18.56 13.7 18.61 14.15L18.79 15.71C18.89 16.63 18.08 17.44 17.16 17.34L15.6 17.16C15.15 17.11 14.7 17.26 14.37 17.56L13.22 18.63C12.55 19.26 11.45 19.26 10.78 18.63L9.63 17.56C9.3 17.26 8.85 17.11 8.4 17.16L6.84 17.34C5.92 17.44 5.11 16.63 5.21 15.71L5.39 14.15C5.44 13.7 5.29 13.25 4.99 12.92L3.92 11.77C3.29 11.1 3.29 10 3.92 9.33L4.99 8.18C5.29 7.85 5.44 7.4 5.39 6.95L5.21 5.39C5.11 4.47 5.92 3.66 6.84 3.76L8.4 3.94C8.85 3.99 9.3 3.84 9.63 3.54L10.78 2.47Z"
      transform="translate(0 1.45)"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M9.1 12.15L11.05 14.1L15.1 10.05"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const VerificationBanner: React.FC<VerificationBannerProps> = ({ variant, onVerify }) => {
  if (variant === 'desktop') {
    return (
      <div className="hidden desktop:flex sticky top-0 z-20 w-full h-[56px] bg-[#ffb81c] text-[#0f172a] items-center justify-center gap-[10px] px-[24px] shrink-0">
        <VerifiedSealCheck24Icon className="w-[22px] h-[22px] shrink-0 text-[#0f172a]" />
        <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a] m-0">
          Your account is verified! Make a deposit to start trading now.
        </p>
        <button
          type="button"
          onClick={onVerify}
          className="ml-[4px] h-[34px] px-[14px] rounded-full bg-[#0a0d14] hover:bg-[#1a202c] text-[#ffb81c] text-[13px] font-semibold leading-none inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          Deposit
        </button>
      </div>
    );
  }

  /* Mobile (<1025px): sticky banner directly above 65px tab bar */
  return (
    <button
      type="button"
      onClick={onVerify}
      className="desktop:hidden w-full h-[48px] bg-[#ffb81c] text-[#0f172a] flex items-center justify-between gap-[10px] px-[16px] text-left shrink-0 z-20 cursor-pointer"
    >
      <div className="flex items-center gap-[8px] min-w-0">
        <VerifiedSealCheck24Icon className="w-[20px] h-[20px] shrink-0 text-[#0f172a]" />
        <span className="text-[12px] font-semibold leading-[16px] text-[#0f172a] truncate">
          Your account is verified! Make a deposit to start trading now.
        </span>
      </div>
      <span className="h-[28px] px-[10px] rounded-full bg-[#0a0d14] text-[#ffb81c] text-[11.5px] font-semibold inline-flex items-center justify-center shrink-0">
        Deposit
      </span>
    </button>
  );
};
