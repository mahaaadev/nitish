import React, { useState } from 'react';
import { useAppState } from '../../context/AppStateContext';
import {
  ChevronRight24Icon,
  SlidersIcon,
  TierMedalArtwork,
  XClose24Icon,
} from '../Icons';
import { DEFAULT_USER_PROFILE, INITIAL_DEVICES } from '../../data/accountHubData';

type ProfileSubView =
  | 'main'
  | 'settings'
  | 'settings-personal'
  | 'settings-documents'
  | 'settings-security'
  | 'settings-islamic'
  | 'settings-notifications'
  | 'settings-appearance'
  | 'settings-language'
  | 'legal'
  | 'legal-documents'
  | 'legal-complaints'
  | 'support'
  | 'feedback';

/* Verbatim 24x24 Left Back Arrow matching live my.xm.com sub-view toolbars */
const DrawerBack24Svg: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block shrink-0" fill="none">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12.7071 4.29289C13.0976 4.68342 13.0976 5.31658 12.7071 5.70711L7.41421 11H19C19.5523 11 20 11.4477 20 12C20 12.5523 19.5523 13 19 13H7.41421L12.7071 18.2929C13.0976 18.6834 13.0976 19.3166 12.7071 19.7071C12.3166 20.0976 11.6834 20.0976 11.2929 19.7071L4.29289 12.7071C3.90237 12.3166 3.90237 11.6834 4.29289 11.2929L11.2929 4.29289C11.6834 3.90237 12.3166 3.90237 12.7071 4.29289Z"
      fill="currentColor"
    />
  </svg>
);

/* Settings -> Profile & Preferences 20x20 Outline Icons (matching final_step_23.png) */
const PersonalInfo20Svg: React.FC = () => (
  <svg viewBox="0 0 16 16" className="w-[18px] h-[18px] block shrink-0" fill="none">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M4.5058 0.666687H11.4942C12.0308 0.666679 12.4738 0.666672 12.8345 0.69615C13.2093 0.726767 13.5538 0.792476 13.8773 0.957337C14.3791 1.213 14.787 1.62095 15.0427 2.12271C15.2075 2.44627 15.2733 2.79074 15.3039 3.16547C15.3333 3.52626 15.3333 3.96917 15.3333 4.50581V11.4942C15.3333 12.0309 15.3333 12.4738 15.3039 12.8346C15.2733 13.2093 15.2075 13.5538 15.0427 13.8773C14.787 14.3791 14.3791 14.787 13.8773 15.0427C13.7641 15.1004 13.6475 15.1464 13.5266 15.183C13.0286 15.3339 12.3962 15.3337 11.5774 15.3334C11.5409 15.3334 11.504 15.3334 11.4667 15.3334H4.53333C4.49605 15.3334 4.45914 15.3334 4.4226 15.3334C3.60377 15.3337 2.97144 15.3339 2.47338 15.183C2.35248 15.1464 2.23592 15.1004 2.12269 15.0427C1.62093 14.787 1.21298 14.3791 0.957316 13.8773C0.792455 13.5538 0.726746 13.2093 0.696129 12.8346C0.666651 12.4738 0.666658 12.0309 0.666666 11.4942V4.50582C0.666658 3.96917 0.666651 3.52627 0.696129 3.16547C0.726746 2.79074 0.792455 2.44627 0.957316 2.12271C1.21298 1.62095 1.62093 1.213 2.12269 0.957337C2.44625 0.792476 2.79072 0.726767 3.16545 0.69615C3.52625 0.666672 3.96915 0.666679 4.5058 0.666687ZM3.27403 2.02506C2.98175 2.04894 2.83228 2.09222 2.72801 2.14535C2.47713 2.27318 2.27316 2.47715 2.14532 2.72803C2.0922 2.8323 2.04891 2.98177 2.02503 3.27405C2.00052 3.57411 2 3.9623 2 4.53335V11.4667C2 12.0377 2.00052 12.4259 2.02503 12.726C2.04236 12.938 2.06989 13.0749 2.10398 13.1738C2.42023 11.9364 3.41995 10.982 4.68303 10.7307C5.00623 10.6664 5.37776 10.6665 5.92283 10.6667C5.94817 10.6667 5.97389 10.6667 6 10.6667H10C10.0261 10.6667 10.0518 10.6667 10.0772 10.6667C10.6222 10.6665 10.9938 10.6664 11.317 10.7307C12.5801 10.982 13.5798 11.9364 13.896 13.1738C13.9301 13.0749 13.9576 12.938 13.975 12.726C13.9995 12.4259 14 12.0377 14 11.4667V4.53335C14 3.9623 13.9995 3.57411 13.975 3.27405C13.9511 2.98177 13.9078 2.8323 13.8547 2.72803C13.7268 2.47715 13.5229 2.27318 13.272 2.14535C13.1677 2.09222 13.0183 2.04894 12.726 2.02506C12.4259 2.00054 12.0377 2.00002 11.4667 2.00002H4.53333C3.96228 2.00002 3.57408 2.00054 3.27403 2.02506ZM12.6612 13.9801C12.656 13.8059 12.6462 13.7002 12.6282 13.6098C12.4704 12.8165 11.8502 12.1963 11.0568 12.0384C10.8799 12.0032 10.6515 12 10 12H6C5.34851 12 5.12012 12.0032 4.94315 12.0384C4.14977 12.1963 3.52958 12.8165 3.37176 13.6098C3.35379 13.7002 3.34397 13.8059 3.33878 13.9801C3.6101 13.9977 3.98297 14 4.53333 14H11.4667C12.017 14 12.3899 13.9977 12.6612 13.9801ZM8 4.33335C6.89543 4.33335 6 5.22878 6 6.33335C6 7.43792 6.89543 8.33335 8 8.33335C9.10457 8.33335 10 7.43792 10 6.33335C10 5.22878 9.10457 4.33335 8 4.33335ZM4.66667 6.33335C4.66667 4.4924 6.15905 3.00002 8 3.00002C9.84095 3.00002 11.3333 4.4924 11.3333 6.33335C11.3333 8.1743 9.84095 9.66669 8 9.66669C6.15905 9.66669 4.66667 8.1743 4.66667 6.33335Z"
      fill="currentColor"
    />
  </svg>
);

const Documents20Svg: React.FC = () => (
  <svg viewBox="0 0 20 20" className="w-[18px] h-[18px] block shrink-0" fill="none">
    <path
      d="M11.6667 2.5H5.83333C4.91286 2.5 4.16667 3.24619 4.16667 4.16667V15.8333C4.16667 16.7538 4.91286 17.5 5.83333 17.5H14.1667C15.0871 17.5 15.8333 16.7538 15.8333 15.8333V6.66667L11.6667 2.5Z"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M11.6667 2.5V6.66667H15.8333"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const SecurityLock20Svg: React.FC = () => (
  <svg viewBox="0 0 20 20" className="w-[18px] h-[18px] block shrink-0" fill="none">
    <rect
      x="4.16667"
      y="9.16667"
      width="11.6667"
      height="8.33333"
      rx="2"
      stroke="currentColor"
      strokeWidth="1.65"
    />
    <path
      d="M6.66667 9.16667V5.83333C6.66667 3.99238 8.15905 2.5 10 2.5C11.8409 2.5 13.3333 3.99238 13.3333 5.83333V9.16667"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
    />
  </svg>
);

const IslamicArrows20Svg: React.FC = () => (
  <svg viewBox="0 0 20 20" className="w-[18px] h-[18px] block shrink-0" fill="none">
    <path
      d="M3.33333 6.66667H15.8333M15.8333 6.66667L12.9167 3.75M15.8333 6.66667L12.9167 9.58333M16.6667 13.3333H4.16667M4.16667 13.3333L7.08333 10.4167M4.16667 13.3333L7.08333 16.25"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const BellOutline20Svg: React.FC = () => (
  <svg viewBox="0 0 20 20" className="w-[18px] h-[18px] block shrink-0" fill="none">
    <path
      d="M15 6.66667C15 3.90524 12.7614 1.66667 10 1.66667C7.23858 1.66667 5 3.90524 5 6.66667C5 12.5 2.5 14.1667 2.5 14.1667H17.5C17.5 14.1667 15 12.5 15 6.66667Z"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M11.4417 17.5C11.1452 18.0026 10.6015 18.3119 10.0183 18.3119C9.43515 18.3119 8.89149 18.0026 8.595 17.5"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const AppearanceEye20Svg: React.FC = () => (
  <svg viewBox="0 0 20 20" className="w-[18px] h-[18px] block shrink-0" fill="none">
    <path
      d="M2.08333 10C3.48929 6.61905 6.47619 4.58333 10 4.58333C13.5238 4.58333 16.5107 6.61905 17.9167 10C16.5107 13.381 13.5238 15.4167 10 15.4167C6.47619 15.4167 3.48929 13.381 2.08333 10Z"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.65" />
  </svg>
);

const Globe20Svg: React.FC = () => (
  <svg viewBox="0 0 20 20" className="w-[18px] h-[18px] block shrink-0" fill="none">
    <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.65" />
    <path
      d="M2.5 10H17.5M10 2.5C11.9 4.55 12.95 7.21 13 10C12.95 12.79 11.9 15.45 10 17.5C8.1 15.45 7.05 12.79 7 10C7.05 7.21 8.1 4.55 10 2.5Z"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const ProfileDrawer: React.FC = () => {
  const { navigate, setRightDrawer, realTradingVolumeUsd, openSupport, showToast } = useAppState();
  const volumePct = Math.min(100, (realTradingVolumeUsd / 1_000_000) * 100);
  const [subView, setSubView] = useState<ProfileSubView>('main');

  // Settings & profile sub-view interactive states
  const [fullName, setFullName] = useState<string>(DEFAULT_USER_PROFILE.fullName);
  const [phone, setPhone] = useState<string>(DEFAULT_USER_PROFILE.phone);
  const [country, setCountry] = useState<string>(DEFAULT_USER_PROFILE.country);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState<boolean>(true);
  const [emailAlerts, setEmailAlerts] = useState<boolean>(true);
  const [pushAlerts, setPushAlerts] = useState<boolean>(true);
  const [islamicRequested, setIslamicRequested] = useState<boolean>(false);
  const [selectedLang, setSelectedLang] = useState<string>('English');
  const [feedbackText, setFeedbackText] = useState<string>('');

  const derivedInitials =
    fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('') || DEFAULT_USER_PROFILE.initials;

  const handleBack = () => {
    if (subView.startsWith('settings-')) {
      setSubView('settings');
    } else if (subView.startsWith('legal-')) {
      setSubView('legal');
    } else {
      setSubView('main');
    }
  };

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) {
      showToast('Please enter a short note before sending.');
      return;
    }
    setFeedbackText('');
    setSubView('main');
    showToast('Thank you! Your feedback has been shared with the XM product team.');
  };

  return (
    <aside
      aria-label="My Profile drawer"
      onClick={(e) => e.stopPropagation()}
      className="fixed top-0 right-0 bottom-0 w-full max-w-[375px] h-full bg-[#0f172a] border-l border-[#253048] flex flex-col z-50 shadow-[0_0_40px_rgba(0,0,0,0.6)]"
    >
      {/* Top 58px Toolbar (matches live my.xm.com/member step_21_media_0 & final_step_23) */}
      {subView === 'main' ? (
        <div className="h-[58px] pl-[23px] pr-[24px] flex items-center justify-between shrink-0">
          <h2 className="text-[18px] leading-[26px] font-bold text-white tracking-[-0.01em] m-0">
            My Profile
          </h2>
          <button
            type="button"
            aria-label="Close Profile drawer"
            onClick={() => setRightDrawer(null)}
            className="w-[24px] h-[24px] flex items-center justify-center text-[#cbd5e1] hover:text-white transition-colors cursor-pointer"
          >
            <XClose24Icon className="w-[24px] h-[24px]" />
          </button>
        </div>
      ) : (
        <div className="h-[58px] pl-[27px] pr-[24px] py-[13px] flex items-center justify-between shrink-0">
          <button
            type="button"
            aria-label="Back"
            onClick={handleBack}
            className="w-[24px] h-[24px] rounded-[6px] text-white hover:text-[#cbd5e1] flex items-center justify-center transition-colors cursor-pointer"
          >
            <DrawerBack24Svg />
          </button>
          <button
            type="button"
            aria-label="Close Profile drawer"
            onClick={() => setRightDrawer(null)}
            className="w-[24px] h-[24px] rounded-[6px] flex items-center justify-center text-[#cbd5e1] hover:text-white transition-colors cursor-pointer"
          >
            <XClose24Icon className="w-[24px] h-[24px]" />
          </button>
        </div>
      )}

      {/* ===================================================================
          MAIN VIEW (1:1 Pixel Match to live my.xm.com step_21_media_0.png)
         =================================================================== */}
      {subView === 'main' && (
        <>
          <div className="flex-1 overflow-y-auto xm-scroll-container px-[23px] pt-[18px] pb-[16px]">
            {/* User Identity Row: 48x48 sky-blue initials circle + "Hey, FULL NAME" + email (NO Member ID) */}
            <div className="flex items-center gap-[12px]">
              <div className="w-[48px] h-[48px] rounded-full bg-[#7cc4fa] text-white text-[15px] font-bold flex items-center justify-center shrink-0 select-none">
                {derivedInitials}
              </div>
              <div className="min-w-0">
                <div className="text-[16px] leading-[22px] text-white truncate">
                  <span className="font-normal">Hey, </span>
                  <span className="font-bold uppercase">{fullName}</span>
                </div>
                <div className="text-[13.5px] leading-[20px] font-normal text-[#94a3b8] truncate mt-[4px]">
                  {DEFAULT_USER_PROFILE.email}
                </div>
              </div>
            </div>

            {/* XM Traders Club Loyalty Mini-Card (y ~ 157..255) */}
            <button
              type="button"
              onClick={() => {
                setRightDrawer(null);
                navigate('traders-club');
              }}
              className="mt-[22px] w-full text-left rounded-[12px] border border-[#2b364d] bg-[#10182b] hover:border-[#3d4d6e] px-[14px] py-[13px] transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between gap-[10px]">
                <div>
                  <div className="text-[11.5px] text-[#8e9bb0] leading-[16px]">Level</div>
                  <div className="text-[14px] font-bold text-white leading-[20px] mt-[1px]">
                    Bronze
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11.5px] text-[#8e9bb0] leading-[16px]">Trading Volume</div>
                  <div className="text-[13.5px] leading-[20px] mt-[1px] tabular-nums">
                    <span className="font-bold text-white">
                      ${realTradingVolumeUsd.toLocaleString('en-US')}
                    </span>{' '}
                    <span className="text-[#94a3b8]">/$1,000,000</span>
                  </div>
                </div>
              </div>

              <div className="mt-[14px] flex items-center gap-[10px]">
                <TierMedalArtwork tier="bronze" className="h-[22px] w-auto shrink-0" />
                <div className="flex-1 h-[6px] rounded-full bg-[#253048] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#dea485]"
                    style={{ width: `${volumePct}%` }}
                  />
                </div>
                <TierMedalArtwork tier="silver" className="h-[22px] w-auto shrink-0" />
              </div>
            </button>

            <div className="my-[20px] border-t border-[#1e293b]" />

            {/* Verification Card (Standalone disabled-style #182135 card matching step_21_media_0.png) */}
            <button
              type="button"
              disabled
              className="w-full h-[81px] text-left rounded-[12px] bg-[#182135] p-[16px] flex flex-col justify-between cursor-default"
            >
              <div className="text-[#64758b]">
                <svg viewBox="0 0 16 16" className="w-[16px] h-[16px] block" fill="none">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M4.5058 0.666687H11.4942C12.0308 0.666679 12.4738 0.666672 12.8345 0.69615C13.2093 0.726767 13.5538 0.792476 13.8773 0.957337C14.3791 1.213 14.787 1.62095 15.0427 2.12271C15.2075 2.44627 15.2733 2.79074 15.3039 3.16547C15.3333 3.52626 15.3333 3.96917 15.3333 4.50581V11.4942C15.3333 12.0309 15.3333 12.4738 15.3039 12.8346C15.2733 13.2093 15.2075 13.5538 15.0427 13.8773C14.787 14.3791 14.3791 14.787 13.8773 15.0427C13.7641 15.1004 13.6475 15.1464 13.5266 15.183C13.0286 15.3339 12.3962 15.3337 11.5774 15.3334C11.5409 15.3334 11.504 15.3334 11.4667 15.3334H4.53333C4.49605 15.3334 4.45914 15.3334 4.4226 15.3334C3.60377 15.3337 2.97144 15.3339 2.47338 15.183C2.35248 15.1464 2.23592 15.1004 2.12269 15.0427C1.62093 14.787 1.21298 14.3791 0.957316 13.8773C0.792455 13.5538 0.726746 13.2093 0.696129 12.8346C0.666651 12.4738 0.666658 12.0309 0.666666 11.4942V4.50582C0.666658 3.96917 0.666651 3.52627 0.696129 3.16547C0.726746 2.79074 0.792455 2.44627 0.957316 2.12271C1.21298 1.62095 1.62093 1.213 2.12269 0.957337C2.44625 0.792476 2.79072 0.726767 3.16545 0.69615C3.52625 0.666672 3.96915 0.666679 4.5058 0.666687ZM3.27403 2.02506C2.98175 2.04894 2.83228 2.09222 2.72801 2.14535C2.47713 2.27318 2.27316 2.47715 2.14532 2.72803C2.0922 2.8323 2.04891 2.98177 2.02503 3.27405C2.00052 3.57411 2 3.9623 2 4.53335V11.4667C2 12.0377 2.00052 12.4259 2.02503 12.726C2.04236 12.938 2.06989 13.0749 2.10398 13.1738C2.42023 11.9364 3.41995 10.982 4.68303 10.7307C5.00623 10.6664 5.37776 10.6665 5.92283 10.6667C5.94817 10.6667 5.97389 10.6667 6 10.6667H10C10.0261 10.6667 10.0518 10.6667 10.0772 10.6667C10.6222 10.6665 10.9938 10.6664 11.317 10.7307C12.5801 10.982 13.5798 11.9364 13.896 13.1738C13.9301 13.0749 13.9576 12.938 13.975 12.726C13.9995 12.4259 14 12.0377 14 11.4667V4.53335C14 3.9623 13.9995 3.57411 13.975 3.27405C13.9511 2.98177 13.9078 2.8323 13.8547 2.72803C13.7268 2.47715 13.5229 2.27318 13.272 2.14535C13.1677 2.09222 13.0183 2.04894 12.726 2.02506C12.4259 2.00054 12.0377 2.00002 11.4667 2.00002H4.53333C3.96228 2.00002 3.57408 2.00054 3.27403 2.02506ZM12.6612 13.9801C12.656 13.8059 12.6462 13.7002 12.6282 13.6098C12.4704 12.8165 11.8502 12.1963 11.0568 12.0384C10.8799 12.0032 10.6515 12 10 12H6C5.34851 12 5.12012 12.0032 4.94315 12.0384C4.14977 12.1963 3.52958 12.8165 3.37176 13.6098C3.35379 13.7002 3.34397 13.8059 3.33878 13.9801C3.6101 13.9977 3.98297 14 4.53333 14H11.4667C12.017 14 12.3899 13.9977 12.6612 13.9801ZM8 4.33335C6.89543 4.33335 6 5.22878 6 6.33335C6 7.43792 6.89543 8.33335 8 8.33335C9.10457 8.33335 10 7.43792 10 6.33335C10 5.22878 9.10457 4.33335 8 4.33335ZM4.66667 6.33335C4.66667 4.4924 6.15905 3.00002 8 3.00002C9.84095 3.00002 11.3333 4.4924 11.3333 6.33335C11.3333 8.1743 9.84095 9.66669 8 9.66669C6.15905 9.66669 4.66667 8.1743 4.66667 6.33335Z"
                    fill="currentColor"
                  />
                </svg>
              </div>
              <div className="flex items-center justify-between gap-[10px]">
                <span className="text-[14px] leading-[20px] font-medium text-[#64758b]">
                  Verification
                </span>
                <span className="bg-[#053b28] text-[#22c55e] text-[11.5px] leading-[16px] font-semibold px-[8px] py-[2px] rounded-[6px]">
                  Verified
                </span>
              </div>
            </button>

            <div className="my-[24px] border-t border-[#1e293b]" />

            {/* Menu Group Card: 3 x 48px rows with text-aligned inset dividers (Settings | Legal | Support) */}
            <div className="rounded-[12px] bg-[#182135] overflow-hidden">
              {(
                [
                  {
                    id: 'settings',
                    label: 'Settings',
                    icon: <SlidersIcon className="w-[20px] h-[20px] text-white shrink-0 block" />,
                    onClick: () => setSubView('settings'),
                  },
                  {
                    id: 'legal',
                    label: 'Legal',
                    icon: (
                      <svg viewBox="0 0 20 20" className="w-[20px] h-[20px] text-white shrink-0 block" fill="none">
                        <path
                          fillRule="evenodd"
                          clipRule="evenodd"
                          d="M10.0004 2.50004C9.31004 2.50004 8.75039 3.05969 8.75039 3.75004C8.75039 4.4404 9.31004 5.00004 10.0004 5.00004C10.6907 5.00004 11.2504 4.4404 11.2504 3.75004C11.2504 3.05968 10.6908 2.50004 10.0004 2.50004ZM7.20451 2.91671C7.56307 1.71192 8.67913 0.833374 10.0004 0.833374C11.3217 0.833374 12.4377 1.71192 12.7963 2.91671L16.6671 2.91671C17.1273 2.91671 17.5004 3.2898 17.5004 3.75004C17.5004 4.21028 17.1273 4.58337 16.6671 4.58337L12.7963 4.58337C12.5163 5.52412 11.7745 6.26595 10.8337 6.54592V16.6667H16.6671C17.1273 16.6667 17.5004 17.0398 17.5004 17.5C17.5004 17.9603 17.1273 18.3334 16.6671 18.3334L3.33373 18.3334C2.87349 18.3334 2.50039 17.9603 2.50039 17.5C2.50039 17.0398 2.87349 16.6667 3.33373 16.6667H9.16706V6.54592C8.22632 6.26595 7.48449 5.52412 7.20451 4.58338L3.33373 4.58338C2.87349 4.58338 2.50039 4.21029 2.50039 3.75005C2.50039 3.28981 2.87349 2.91671 3.33373 2.91671L7.20451 2.91671ZM4.58373 5.83337C4.86618 5.83337 5.1294 5.97644 5.28302 6.21346L7.77076 10.0517C7.77592 10.0597 7.78106 10.0676 7.78619 10.0755C7.92191 10.2847 8.04425 10.4732 8.14476 10.7707C8.18827 10.8994 8.21901 11.0595 8.23753 11.1744C8.25605 11.2893 8.27717 11.451 8.27632 11.5868C8.27557 11.7049 8.27142 11.8105 8.25759 11.9139C8.24372 12.0176 8.22233 12.0992 8.20906 12.1499C8.20836 12.1525 8.20769 12.1551 8.20705 12.1576C7.78343 13.7796 6.33488 15 4.58373 15C2.83257 15 1.38403 13.7796 0.960407 12.1576L0.958397 12.1499C0.94513 12.0993 0.923736 12.0176 0.909865 11.9139C0.896034 11.8105 0.891883 11.7049 0.891138 11.5868C0.890282 11.451 0.911409 11.2893 0.929928 11.1744C0.948447 11.0595 0.979184 10.8994 1.02269 10.7707C1.12321 10.4732 1.24555 10.2847 1.38127 10.0755C1.38639 10.0676 1.39153 10.0597 1.39669 10.0517L3.88443 6.21346C4.03806 5.97644 4.30128 5.83337 4.58373 5.83337ZM2.55988 11.6667C2.56064 11.6819 2.56138 11.6892 2.56168 11.6918C2.56311 11.6982 2.56541 11.7074 2.57298 11.7364C2.81719 12.6715 3.63804 13.3334 4.58373 13.3334C5.52941 13.3334 6.35027 12.6715 6.59447 11.7364C6.60204 11.7074 6.60421 11.6988 6.60564 11.6924C6.60594 11.6899 6.60681 11.6819 6.60758 11.6667H2.55988ZM5.75116 10H3.4163L4.58373 8.19886L5.75116 10ZM15.4171 5.83337C15.6995 5.83337 15.9627 5.97644 16.1164 6.21346L18.6041 10.0517C18.6093 10.0596 18.6144 10.0676 18.6195 10.0755C18.7552 10.2847 18.8776 10.4732 18.9781 10.7707C19.0216 10.8994 19.0523 11.0595 19.0709 11.1744C19.0894 11.2893 19.1105 11.451 19.1096 11.5868C19.1089 11.7049 19.1048 11.8105 19.0909 11.9139C19.0771 12.0176 19.0557 12.0992 19.0424 12.1499L19.0404 12.1576C18.6168 13.7796 17.1682 15 15.4171 15C13.6659 15 12.2174 13.7796 11.7937 12.1576C11.7931 12.1551 11.7924 12.1525 11.7917 12.1499C11.7785 12.0992 11.7571 12.0176 11.7432 11.9139C11.7294 11.8105 11.7252 11.7049 11.7245 11.5868C11.7236 11.451 11.7447 11.2893 11.7633 11.1744C11.7818 11.0595 11.8125 10.8994 11.856 10.7707C11.9565 10.4732 12.0789 10.2847 12.2146 10.0755C12.2197 10.0676 12.2249 10.0597 12.23 10.0517L14.7178 6.21346C14.8714 5.97644 15.1346 5.83337 15.4171 5.83337ZM14.2496 10H16.5845L15.4171 8.19886L14.2496 10ZM17.4409 11.6667C17.4401 11.6819 17.4394 11.6892 17.4391 11.6918C17.4377 11.6982 17.4354 11.7074 17.4278 11.7364C17.1836 12.6715 16.3627 13.3334 15.4171 13.3334C14.4714 13.3334 13.6505 12.6715 13.4063 11.7364C13.4038 11.7268 13.4019 11.7194 13.4004 11.7136C13.3974 11.7019 13.3961 11.6967 13.3951 11.6924C13.3949 11.6899 13.394 11.6819 13.3932 11.6667H17.4409Z"
                          fill="currentColor"
                        />
                      </svg>
                    ),
                    onClick: () => setSubView('legal'),
                  },
                  {
                    id: 'support',
                    label: 'Support',
                    icon: (
                      <svg viewBox="0 0 24 24" className="w-[20px] h-[20px] text-white shrink-0 block" fill="none">
                        <path
                          fillRule="evenodd"
                          clipRule="evenodd"
                          d="M4.96809 6.38233C3.73647 7.922 3 9.87499 3 12C3 14.125 3.73648 16.078 4.96811 17.6177L7.82841 14.7574C7.30488 13.967 7 13.0191 7 12C7 10.9809 7.30487 10.0331 7.82839 9.24262L4.96809 6.38233ZM6.3823 4.96811L9.2426 7.82841C10.033 7.30488 10.9809 7 12 7C13.0184 7 13.9657 7.30447 14.7558 7.82734L17.6162 4.96692C16.0768 3.736 14.1243 3 12 3C9.87498 3 7.92197 3.73648 6.3823 4.96811ZM19.0307 6.38084L16.1705 9.24102C16.6947 10.0318 17 10.9802 17 12C17 13.0198 16.6947 13.9683 16.1705 14.759L19.0307 17.6192C20.2631 16.0793 21 14.1257 21 12C21 9.87431 20.2631 7.92074 19.0307 6.38084ZM17.6162 19.0331L14.7558 16.1727C13.9657 16.6955 13.0184 17 12 17C10.9809 17 10.0331 16.6951 9.24262 16.1716L6.38233 19.0319C7.922 20.2635 9.87499 21 12 21C14.1243 21 16.0767 20.264 17.6162 19.0331ZM4.22617 19.7825C6.21644 21.7706 8.96464 23 12 23C18.0751 23 23 18.0751 23 12C23 5.92487 18.0751 1 12 1C5.92487 1 1 5.92487 1 12C1 15.0354 2.22944 17.7836 4.21751 19.7739C4.21894 19.7753 4.22038 19.7768 4.22183 19.7782C4.22327 19.7796 4.22472 19.7811 4.22617 19.7825ZM12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15C13.6569 15 15 13.6569 15 12C15 10.3431 13.6569 9 12 9Z"
                          fill="currentColor"
                        />
                      </svg>
                    ),
                    onClick: () => setSubView('support'),
                  },
                ] as const
              ).map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className="group w-full h-[48px] pl-[20px] flex items-center text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
                >
                  <span className="w-[20px] h-[20px] mr-[16px] shrink-0 flex items-center justify-center">
                    {item.icon}
                  </span>
                  <span
                    className={`flex-1 h-full pr-[16px] flex items-center justify-between ${
                      idx < 2 ? 'border-b border-[#253048]' : ''
                    }`}
                  >
                    <span className="text-[14px] leading-[20px] font-medium text-white">
                      {item.label}
                    </span>
                    <ChevronRight24Icon className="w-[18px] h-[18px] text-[#94a3b8] group-hover:text-white transition-colors shrink-0 block" />
                  </span>
                </button>
              ))}
            </div>

            {/* Sign Out Button (48px standalone rounded-12 #182135 card, 24px gap below Menu Group) */}
            <button
              type="button"
              onClick={() => showToast('Demo workspace active — Sign Out disabled in preview.')}
              className="mt-[24px] w-full h-[48px] rounded-[12px] bg-[#182135] hover:bg-white/[0.04] px-[16px] flex items-center gap-[12px] text-[#f04438] text-[14px] leading-[20px] font-medium transition-colors cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-[20px] h-[20px] shrink-0 block" fill="none">
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M1 12C1 6.51306 5.29268 2 10.6667 2C12.4333 2 14.0905 2.49112 15.5149 3.34682C15.9884 3.63122 16.1416 4.24556 15.8572 4.71899C15.5728 5.19242 14.9585 5.34566 14.4851 5.06126C13.36 4.38543 12.0572 4 10.6667 4C6.46772 4 3 7.54581 3 12C3 16.4542 6.46772 20 10.6667 20C12.0572 20 13.36 19.6146 14.4851 18.9387C14.9585 18.6543 15.5728 18.8076 15.8572 19.281C16.1416 19.7544 15.9884 20.3688 15.5149 20.6532C14.0905 21.5089 12.4333 22 10.6667 22C5.29268 22 1 17.4869 1 12ZM17.2929 7.29289C17.6834 6.90237 18.3166 6.90237 18.7071 7.29289L22.7071 11.2929C23.0976 11.6834 23.0976 12.3166 22.7071 12.7071L18.7071 16.7071C18.3166 17.0976 17.6834 17.0976 17.2929 16.7071C16.9024 16.3166 16.9024 15.6834 17.2929 15.2929L19.5858 13H9C8.44772 13 8 12.5523 8 12C8 11.4477 8.44772 11 9 11H19.5858L17.2929 8.70711C16.9024 8.31658 16.9024 7.68342 17.2929 7.29289Z"
                  fill="currentColor"
                />
              </svg>
              <span>Sign Out</span>
            </button>
          </div>

          {/* Pinned Bottom Light-Lavender Feedback Card (y ~ 710..778) */}
          <div className="px-[23px] pb-[22px] pt-[12px] shrink-0">
            <button
              type="button"
              onClick={() => setSubView('feedback')}
              className="w-full min-h-[68px] rounded-[12px] bg-[#e0d7fe] hover:bg-[#d5c8fd] text-[#0f172a] px-[14px] py-[12px] flex items-center justify-between gap-[10px] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-[10px] text-left flex-1">
                <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] shrink-0 block" fill="none">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M12 1C12.5523 1 13 1.44772 13 2V3C13 3.55228 12.5523 4 12 4C11.4477 4 11 3.55228 11 3V2C11 1.44772 11.4477 1 12 1ZM4.1928 4.1928C4.58332 3.80227 5.21648 3.80227 5.60701 4.1928L6.20711 4.79289C6.59763 5.18342 6.59763 5.81658 6.20711 6.20711C5.81658 6.59763 5.18342 6.59763 4.79289 6.20711L4.1928 5.60701C3.80227 5.21648 3.80227 4.58332 4.1928 4.1928ZM19.8074 4.19288C20.1979 4.58346 20.1978 5.21662 19.8073 5.6071L19.207 6.2072C18.8164 6.59767 18.1833 6.59759 17.7928 6.20702C17.4023 5.81644 17.4024 5.18328 17.793 4.7928L18.3932 4.19271C18.7838 3.80223 19.417 3.80231 19.8074 4.19288ZM12 7C9.23858 7 7 9.23858 7 12C7 14.7614 9.23858 17 12 17C14.7614 17 17 14.7614 17 12C17 9.23858 14.7614 7 12 7ZM5 12C5 8.13401 8.13401 5 12 5C15.866 5 19 8.13401 19 12C19 14.7924 17.3649 17.2029 15 18.3264V20C15 21.6569 13.6569 23 12 23C10.3431 23 9 21.6569 9 20V18.3264C6.63505 17.2029 5 14.7924 5 12ZM11 18.9291V20C11 20.5523 11.4477 21 12 21C12.5523 21 13 20.5523 13 20V18.9291C12.6734 18.9758 12.3395 19 12 19C11.6605 19 11.3266 18.9758 11 18.9291ZM1 12C1 11.4477 1.44772 11 2 11H3C3.55228 11 4 11.4477 4 12C4 12.5523 3.55228 13 3 13H2C1.44772 13 1 12.5523 1 12ZM20 12C20 11.4477 20.4477 11 21 11H22C22.5523 11 23 11.4477 23 12C23 12.5523 22.5523 13 22 13H21C20.4477 13 20 12.5523 20 12Z"
                    fill="currentColor"
                  />
                </svg>
                <span className="text-[13.5px] font-semibold leading-[19px]">
                  Suggest new features or share your opinion
                </span>
              </span>
              <ChevronRight24Icon className="w-[16px] h-[16px] shrink-0 block" />
            </button>
          </div>
        </>
      )}

      {/* ===================================================================
          SUB-VIEW: SETTINGS (1:1 Pixel Match to live my.xm.com final_step_23.png)
         =================================================================== */}
      {subView === 'settings' && (
        <div className="flex-1 overflow-y-auto xm-scroll-container px-[23px] pb-[28px]">
          <h2 className="text-[20px] leading-[28px] font-bold text-white m-0 mb-[20px]">
            Settings
          </h2>

          {/* Group 1: Profile */}
          <div>
            <h3 className="text-[14px] leading-[20px] font-semibold text-white m-0 mb-[12px]">
              Profile
            </h3>
            <div className="rounded-[12px] bg-[#182135] overflow-hidden">
              {(
                [
                  {
                    id: 'personal',
                    label: 'Personal Information',
                    icon: <PersonalInfo20Svg />,
                    target: 'settings-personal' as const,
                  },
                  {
                    id: 'documents',
                    label: 'Documents',
                    icon: <Documents20Svg />,
                    target: 'settings-documents' as const,
                  },
                  {
                    id: 'security',
                    label: 'Security',
                    icon: <SecurityLock20Svg />,
                    target: 'settings-security' as const,
                  },
                  {
                    id: 'islamic',
                    label: 'Islamic Account',
                    icon: <IslamicArrows20Svg />,
                    target: 'settings-islamic' as const,
                  },
                ] as const
              ).map((row, idx) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => setSubView(row.target)}
                  className="group w-full h-[48px] pl-[18px] flex items-center text-left hover:bg-white/[0.04] transition-colors cursor-pointer text-white"
                >
                  <span className="w-[20px] h-[20px] mr-[14px] shrink-0 flex items-center justify-center">
                    {row.icon}
                  </span>
                  <span
                    className={`flex-1 h-full pr-[16px] flex items-center justify-between ${
                      idx < 3 ? 'border-b border-[#253048]' : ''
                    }`}
                  >
                    <span className="text-[14px] leading-[20px] font-medium text-white">
                      {row.label}
                    </span>
                    <ChevronRight24Icon className="w-[18px] h-[18px] text-[#94a3b8] group-hover:text-white transition-colors shrink-0 block" />
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Group 2: Preferences */}
          <div className="mt-[30px]">
            <h3 className="text-[14px] leading-[20px] font-semibold text-white m-0 mb-[12px]">
              Preferences
            </h3>
            <div className="rounded-[12px] bg-[#182135] overflow-hidden">
              {(
                [
                  {
                    id: 'notifications',
                    label: 'Notifications',
                    icon: <BellOutline20Svg />,
                    target: 'settings-notifications' as const,
                  },
                  {
                    id: 'appearance',
                    label: 'Appearance',
                    icon: <AppearanceEye20Svg />,
                    target: 'settings-appearance' as const,
                  },
                  {
                    id: 'language',
                    label: 'Language',
                    icon: <Globe20Svg />,
                    target: 'settings-language' as const,
                  },
                ] as const
              ).map((row, idx) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => setSubView(row.target)}
                  className="group w-full h-[48px] pl-[18px] flex items-center text-left hover:bg-white/[0.04] transition-colors cursor-pointer text-white"
                >
                  <span className="w-[20px] h-[20px] mr-[14px] shrink-0 flex items-center justify-center">
                    {row.icon}
                  </span>
                  <span
                    className={`flex-1 h-full pr-[16px] flex items-center justify-between ${
                      idx < 2 ? 'border-b border-[#253048]' : ''
                    }`}
                  >
                    <span className="text-[14px] leading-[20px] font-medium text-white">
                      {row.label}
                    </span>
                    <ChevronRight24Icon className="w-[18px] h-[18px] text-[#94a3b8] group-hover:text-white transition-colors shrink-0 block" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          SETTINGS DETAIL SUB-VIEWS
         =================================================================== */}
      {subView === 'settings-personal' && (
        <div className="flex-1 overflow-y-auto xm-scroll-container px-[23px] pb-[28px] flex flex-col gap-[14px]">
          <h2 className="text-[20px] leading-[28px] font-bold text-white m-0">
            Personal Information
          </h2>
          <div className="rounded-[12px] bg-[#182135] p-[16px] flex flex-col gap-[12px]">
            <div>
              <label className="block text-[11.5px] text-[#94a3b8] mb-[5px]">Full Legal Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full h-[42px] rounded-[10px] bg-[#0f172a] border border-[#2b364d] px-[12px] text-[13.5px] text-white focus:outline-none focus:border-[#2e90fa]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] text-[#94a3b8] mb-[5px]">Email Address</label>
              <div className="w-full h-[42px] rounded-[10px] bg-[#0f172a]/70 border border-[#253048] px-[12px] flex items-center text-[13.5px] text-[#94a3b8]">
                {DEFAULT_USER_PROFILE.email}
              </div>
            </div>
            <div>
              <label className="block text-[11.5px] text-[#94a3b8] mb-[5px]">Phone Number</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-[42px] rounded-[10px] bg-[#0f172a] border border-[#2b364d] px-[12px] text-[13.5px] text-white focus:outline-none focus:border-[#2e90fa]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] text-[#94a3b8] mb-[5px]">
                Country of Residence
              </label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full h-[42px] rounded-[10px] bg-[#0f172a] border border-[#2b364d] px-[12px] text-[13.5px] text-white focus:outline-none focus:border-[#2e90fa]"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                showToast('Personal information saved');
                setSubView('settings');
              }}
              className="mt-[4px] h-[44px] rounded-[10px] bg-[#1570ef] hover:bg-[#2e90fa] text-white text-[14px] font-semibold transition-colors cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </div>
      )}

      {subView === 'settings-documents' && (
        <div className="flex-1 overflow-y-auto xm-scroll-container px-[23px] pb-[28px] flex flex-col gap-[14px]">
          <h2 className="text-[20px] leading-[28px] font-bold text-white m-0">Documents</h2>
          <div className="rounded-[12px] bg-[#182135] divide-y divide-[#253048] overflow-hidden">
            {[
              { name: 'Proof of Identity (Passport / National ID)', status: 'Verified' },
              { name: 'Proof of Residence', status: 'Verified' },
            ].map((doc) => (
              <div
                key={doc.name}
                className="px-[16px] py-[14px] flex items-center justify-between gap-[10px]"
              >
                <span className="text-[13.5px] font-medium text-white">{doc.name}</span>
                <span className="bg-[#053b28] text-[#22c55e] text-[11.5px] font-semibold px-[8px] py-[2px] rounded-[6px] shrink-0">
                  {doc.status}
                </span>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => showToast('All required verification documents are approved')}
            className="h-[44px] rounded-[10px] border border-[#334155] hover:bg-[#182135] text-white text-[13.5px] font-semibold transition-colors cursor-pointer"
          >
            Upload Additional Document
          </button>
        </div>
      )}

      {subView === 'settings-security' && (
        <div className="flex-1 overflow-y-auto xm-scroll-container px-[23px] pb-[28px] flex flex-col gap-[14px]">
          <h2 className="text-[20px] leading-[28px] font-bold text-white m-0">Security</h2>
          <div className="rounded-[12px] bg-[#182135] p-[16px] flex items-center justify-between gap-[12px]">
            <div>
              <div className="text-[14px] font-semibold text-white">2-Factor Authentication</div>
              <div className="text-[12px] text-[#8e9bb0] mt-[2px]">
                Protect withdrawals &amp; logins with OTP
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={twoFactorEnabled}
              onClick={() => {
                setTwoFactorEnabled((v) => !v);
                showToast(`2FA ${!twoFactorEnabled ? 'enabled' : 'disabled'}`);
              }}
              className={`w-[42px] h-[24px] rounded-full p-[2px] transition-colors shrink-0 cursor-pointer ${
                twoFactorEnabled ? 'bg-[#1570ef]' : 'bg-[#2a3449]'
              }`}
            >
              <span
                className={`block w-[20px] h-[20px] rounded-full bg-white transition-transform ${
                  twoFactorEnabled ? 'translate-x-[18px]' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="text-[13px] font-semibold text-white mt-[4px]">Active Sessions</div>
          <div className="rounded-[12px] bg-[#182135] divide-y divide-[#253048] overflow-hidden">
            {INITIAL_DEVICES.map((dev) => (
              <div key={dev.id} className="px-[16px] py-[12px] flex flex-col gap-[2px]">
                <div className="flex items-center justify-between gap-[8px]">
                  <span className="text-[13px] font-semibold text-white">{dev.deviceName}</span>
                  <span
                    className={`text-[11px] font-semibold ${
                      dev.status === 'Logged In' ? 'text-[#22c55e]' : 'text-[#64758b]'
                    }`}
                  >
                    {dev.lastActive}
                  </span>
                </div>
                <span className="text-[11.5px] text-[#94a3b8]">
                  {dev.platform} · {dev.location}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {subView === 'settings-islamic' && (
        <div className="flex-1 overflow-y-auto xm-scroll-container px-[23px] pb-[28px] flex flex-col gap-[14px]">
          <h2 className="text-[20px] leading-[28px] font-bold text-white m-0">Islamic Account</h2>
          <div className="rounded-[12px] bg-[#182135] p-[16px] flex flex-col gap-[12px]">
            <p className="text-[13px] leading-[20px] text-[#94a3b8] m-0">
              Swap-free Islamic status applies zero overnight interest charges on eligible trading
              accounts in accordance with Sharia principles.
            </p>
            <button
              type="button"
              onClick={() => {
                setIslamicRequested(true);
                showToast('Islamic Account eligibility check submitted');
              }}
              className="h-[44px] rounded-[10px] bg-[#1570ef] hover:bg-[#2e90fa] text-white text-[14px] font-semibold transition-colors cursor-pointer"
            >
              {islamicRequested ? 'Request Submitted' : 'Check Eligibility'}
            </button>
          </div>
        </div>
      )}

      {subView === 'settings-notifications' && (
        <div className="flex-1 overflow-y-auto xm-scroll-container px-[23px] pb-[28px] flex flex-col gap-[12px]">
          <h2 className="text-[20px] leading-[28px] font-bold text-white m-0 mb-[4px]">
            Notifications
          </h2>
          <div className="rounded-[12px] bg-[#182135] p-[16px] flex items-center justify-between gap-[12px]">
            <div>
              <div className="text-[14px] font-semibold text-white">Email Notifications</div>
              <div className="text-[12px] text-[#8e9bb0] mt-[2px]">
                Daily statements, deposits &amp; account alerts
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={emailAlerts}
              onClick={() => {
                setEmailAlerts((v) => !v);
                showToast(`Email notifications ${!emailAlerts ? 'enabled' : 'disabled'}`);
              }}
              className={`w-[42px] h-[24px] rounded-full p-[2px] transition-colors shrink-0 cursor-pointer ${
                emailAlerts ? 'bg-[#1570ef]' : 'bg-[#2a3449]'
              }`}
            >
              <span
                className={`block w-[20px] h-[20px] rounded-full bg-white transition-transform ${
                  emailAlerts ? 'translate-x-[18px]' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="rounded-[12px] bg-[#182135] p-[16px] flex items-center justify-between gap-[12px]">
            <div>
              <div className="text-[14px] font-semibold text-white">In-App &amp; Push Alerts</div>
              <div className="text-[12px] text-[#8e9bb0] mt-[2px]">
                Order executions, TP/SL fills &amp; price alerts
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={pushAlerts}
              onClick={() => {
                setPushAlerts((v) => !v);
                showToast(`In-app alerts ${!pushAlerts ? 'enabled' : 'disabled'}`);
              }}
              className={`w-[42px] h-[24px] rounded-full p-[2px] transition-colors shrink-0 cursor-pointer ${
                pushAlerts ? 'bg-[#1570ef]' : 'bg-[#2a3449]'
              }`}
            >
              <span
                className={`block w-[20px] h-[20px] rounded-full bg-white transition-transform ${
                  pushAlerts ? 'translate-x-[18px]' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      )}

      {subView === 'settings-appearance' && (
        <div className="flex-1 overflow-y-auto xm-scroll-container px-[23px] pb-[28px] flex flex-col gap-[12px]">
          <h2 className="text-[20px] leading-[28px] font-bold text-white m-0 mb-[4px]">
            Appearance
          </h2>
          <div className="rounded-[12px] bg-[#182135] border-[1.5px] border-[#3d7eff] px-[16px] h-[52px] flex items-center justify-between">
            <span className="text-[14px] font-medium text-white">Dark</span>
            <span className="text-[12px] font-semibold text-[#53b1fd]">Active</span>
          </div>
        </div>
      )}

      {subView === 'settings-language' && (
        <div className="flex-1 overflow-y-auto xm-scroll-container px-[23px] pb-[28px] flex flex-col gap-[12px]">
          <h2 className="text-[20px] leading-[28px] font-bold text-white m-0 mb-[4px]">
            Language
          </h2>
          <div className="rounded-[12px] bg-[#182135] divide-y divide-[#253048] overflow-hidden">
            {['English', 'Español', 'Français', 'Deutsch', 'العربية', 'हिन्दी'].map((lang) => {
              const active = selectedLang === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => {
                    setSelectedLang(lang);
                    showToast(`Language preference set to ${lang}`);
                  }}
                  className="w-full h-[48px] px-[16px] flex items-center justify-between text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
                >
                  <span className="text-[14px] font-medium text-white">{lang}</span>
                  {active && <span className="text-[#22c55e] font-bold">✓</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================================================================
          SUB-VIEW: LEGAL (1:1 Match to live my.xm.com step_16_shot_2.png)
         =================================================================== */}
      {subView === 'legal' && (
        <div className="flex-1 overflow-y-auto xm-scroll-container px-[23px] pb-[28px]">
          <h2 className="text-[20px] leading-[28px] font-bold text-white m-0 mb-[20px]">Legal</h2>
          <div className="rounded-[12px] bg-[#182135] overflow-hidden">
            {(
              [
                {
                  id: 'documents',
                  label: 'Documents',
                  target: 'legal-documents' as const,
                  icon: (
                    <svg viewBox="0 0 20 20" className="w-[18px] h-[18px] block shrink-0" fill="none">
                      <path
                        d="M10 2.5L4.167 5V9.583C4.167 13.458 6.65 17.075 10 18.125C13.35 17.075 15.833 13.458 15.833 9.583V5L10 2.5Z"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M7.5 10.2L9.2 11.9L12.6 8.5"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ),
                },
                {
                  id: 'complaints',
                  label: 'Complaints',
                  target: 'legal-complaints' as const,
                  icon: (
                    <svg viewBox="0 0 20 20" className="w-[18px] h-[18px] block shrink-0" fill="none">
                      <path
                        d="M14.167 4.167L7.5 7.5H4.167C3.246 7.5 2.5 8.246 2.5 9.167V10.833C2.5 11.754 3.246 12.5 4.167 12.5H7.5L14.167 15.833V4.167Z"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M5.5 12.5L6.5 16.25M16.667 7.917C17.3 8.55 17.3 11.45 16.667 12.083"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    </svg>
                  ),
                },
              ] as const
            ).map((row, idx) => (
              <button
                key={row.id}
                type="button"
                onClick={() => setSubView(row.target)}
                className="group w-full h-[48px] pl-[18px] flex items-center text-left hover:bg-white/[0.04] transition-colors cursor-pointer text-white"
              >
                <span className="w-[20px] h-[20px] mr-[14px] shrink-0 flex items-center justify-center">
                  {row.icon}
                </span>
                <span
                  className={`flex-1 h-full pr-[16px] flex items-center justify-between ${
                    idx < 1 ? 'border-b border-[#253048]' : ''
                  }`}
                >
                  <span className="text-[14px] leading-[20px] font-medium text-white">
                    {row.label}
                  </span>
                  <ChevronRight24Icon className="w-[18px] h-[18px] text-[#94a3b8] group-hover:text-white transition-colors shrink-0 block" />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {subView === 'legal-documents' && (
        <div className="flex-1 overflow-y-auto xm-scroll-container px-[23px] pb-[28px] flex flex-col gap-[12px]">
          <h2 className="text-[20px] leading-[28px] font-bold text-white m-0 mb-[4px]">
            Documents
          </h2>
          <div className="rounded-[12px] bg-[#182135] divide-y divide-[#253048] overflow-hidden">
            {[
              'Client Agreement & Terms of Business',
              'Risk Disclosure for Financial Instruments',
              'Order Execution Policy',
              'Privacy & Cookie Policy',
              'XM Traders Club Loyalty Terms',
            ].map((doc) => (
              <button
                key={doc}
                type="button"
                onClick={() => showToast(`Opened ${doc} (PDF)`)}
                className="group w-full text-left hover:bg-white/[0.04] px-[16px] py-[14px] flex items-center justify-between gap-[10px] transition-colors cursor-pointer"
              >
                <span className="text-[13.5px] font-medium text-white leading-[19px]">{doc}</span>
                <ChevronRight24Icon className="w-[18px] h-[18px] text-[#94a3b8] group-hover:text-white shrink-0 block" />
              </button>
            ))}
          </div>
        </div>
      )}

      {subView === 'legal-complaints' && (
        <div className="flex-1 overflow-y-auto xm-scroll-container px-[23px] pb-[28px] flex flex-col gap-[14px]">
          <h2 className="text-[20px] leading-[28px] font-bold text-white m-0">Complaints</h2>
          <div className="rounded-[12px] bg-[#182135] p-[16px] flex flex-col gap-[12px]">
            <p className="text-[13.5px] leading-[20px] text-[#94a3b8] m-0">
              XM handles formal client inquiries and trade execution disputes in accordance with our
              Complaints Handling Procedure.
            </p>
            <button
              type="button"
              onClick={() => showToast('Opened Complaints Handling Procedure (PDF)')}
              className="h-[44px] rounded-[10px] bg-[#0b7eff] hover:bg-[#1f8bff] text-white text-[14px] font-semibold transition-colors cursor-pointer"
            >
              View Complaints Procedure
            </button>
          </div>
        </div>
      )}

      {/* ===================================================================
          SUB-VIEW: SUPPORT (1:1 Match to live my.xm.com step_18_shot_1.png)
         =================================================================== */}
      {subView === 'support' && (
        <div className="flex-1 overflow-y-auto xm-scroll-container px-[23px] pb-[28px]">
          <h2 className="text-[20px] leading-[28px] font-bold text-white m-0 mb-[20px]">Support</h2>
          <div className="rounded-[12px] bg-[#182135] overflow-hidden">
            {(
              [
                {
                  id: 'help-center',
                  label: 'Help Center',
                  onClick: () => {
                    setRightDrawer(null);
                    openSupport();
                  },
                  icon: (
                    <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] block shrink-0" fill="none">
                      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.8" />
                      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
                      <path
                        d="M5.3 5.3L9.15 9.15M14.85 14.85L18.7 18.7M18.7 5.3L14.85 9.15M9.15 14.85L5.3 18.7"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      />
                    </svg>
                  ),
                },
                {
                  id: 'live-chat',
                  label: 'Live Chat',
                  onClick: () => {
                    setRightDrawer(null);
                    openSupport();
                  },
                  icon: (
                    <svg viewBox="0 0 20 20" className="w-[18px] h-[18px] block shrink-0" fill="none">
                      <path
                        d="M14.167 9.167C14.167 10.087 13.42 10.833 12.5 10.833H6.667L3.333 14.167V5C3.333 4.08 4.08 3.333 5 3.333H12.5C13.42 3.333 14.167 4.08 14.167 5V9.167Z"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M16.667 7.5V15.833L14.167 13.333H9.167"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ),
                },
                {
                  id: 'submit-question',
                  label: 'Submit a Question',
                  onClick: () => {
                    setRightDrawer(null);
                    openSupport();
                  },
                  icon: (
                    <svg viewBox="0 0 20 20" className="w-[18px] h-[18px] block shrink-0" fill="none">
                      <path
                        d="M15.833 3.333H4.167C3.246 3.333 2.5 4.08 2.5 5V12.5C2.5 13.42 3.246 14.167 4.167 14.167H7.5L10 16.667L12.5 14.167H15.833C16.754 14.167 17.5 13.42 17.5 12.5V5C17.5 4.08 16.754 3.333 15.833 3.333Z"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M10 6.8V9.6M10 11.7H10.01"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                      />
                    </svg>
                  ),
                },
              ] as const
            ).map((row, idx) => (
              <button
                key={row.id}
                type="button"
                onClick={row.onClick}
                className="group w-full h-[48px] pl-[18px] flex items-center text-left hover:bg-white/[0.04] transition-colors cursor-pointer text-white"
              >
                <span className="w-[20px] h-[20px] mr-[14px] shrink-0 flex items-center justify-center">
                  {row.icon}
                </span>
                <span
                  className={`flex-1 h-full pr-[16px] flex items-center justify-between ${
                    idx < 2 ? 'border-b border-[#253048]' : ''
                  }`}
                >
                  <span className="text-[14px] leading-[20px] font-medium text-white">
                    {row.label}
                  </span>
                  <ChevronRight24Icon className="w-[18px] h-[18px] text-[#94a3b8] group-hover:text-white transition-colors shrink-0 block" />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================
          SUB-VIEW: SUGGEST NEW FEATURES (1:1 Match to step_18_shot_2.png)
         =================================================================== */}
      {subView === 'feedback' && (
        <form
          onSubmit={handleSubmitFeedback}
          className="flex-1 overflow-y-auto xm-scroll-container px-[23px] pb-[28px] flex flex-col gap-[16px]"
        >
          <h2 className="text-[20px] leading-[28px] font-bold text-white m-0">
            Suggest new features or improvements with us
          </h2>
          <p className="text-[13.5px] leading-[20px] text-[#94a3b8] m-0">
            This space is only for product suggestions and new feature ideas. If you are facing an
            issue with your account please{' '}
            <button
              type="button"
              onClick={() => setSubView('support')}
              className="text-[#2e90fa] hover:underline font-semibold bg-transparent border-0 p-0 inline cursor-pointer"
            >
              contact Customer Experience team
            </button>
            .
          </p>
          <textarea
            rows={6}
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            placeholder="Enter your suggestion here..."
            className="w-full h-[156px] rounded-[10px] bg-[#0f172a] border border-[#334155] p-[14px] text-[14px] text-white placeholder-[#94a3b8] focus:outline-none focus:border-[#2e90fa] resize-none"
          />
          <button
            type="submit"
            disabled={!feedbackText.trim()}
            className={`mt-[4px] h-[48px] rounded-[10px] text-[15px] font-semibold transition-colors ${
              feedbackText.trim()
                ? 'bg-[#0b7eff] hover:bg-[#1f8bff] text-white cursor-pointer'
                : 'bg-[#141c2e] border border-[#2b364d] text-[#64758b] cursor-not-allowed'
            }`}
          >
            Submit
          </button>
        </form>
      )}
    </aside>
  );
};
