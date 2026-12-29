import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAppState } from '../../context/AppStateContext';
import { ChevronRight24Icon, XClose24Icon } from '../Icons';

type NotificationFilterPill =
  | 'All'
  | 'Unread'
  | 'Account'
  | 'Trading'
  | 'Price Alerts'
  | 'Loyalty'
  | 'Offers & Announcements'
  | 'Funding';

const FILTER_PILLS: readonly NotificationFilterPill[] = [
  'All',
  'Unread',
  'Account',
  'Trading',
  'Price Alerts',
  'Loyalty',
  'Offers & Announcements',
  'Funding',
] as const;

type CustomSettingCategoryId =
  | 'Account'
  | 'Trading'
  | 'Price Alerts'
  | 'Loyalty'
  | 'Offers & Announcements'
  | 'Funding';

const CUSTOM_SETTINGS_CATEGORIES: readonly {
  id: CustomSettingCategoryId;
  desc: string;
}[] = [
  {
    id: 'Account',
    desc: 'Manage notifications regarding your account status and verification',
  },
  {
    id: 'Trading',
    desc: 'Track your orders, trade executions, and position changes',
  },
  {
    id: 'Price Alerts',
    desc: 'Get notified when an asset reaches your desired price or during high volatility events',
  },
  {
    id: 'Loyalty',
    desc: 'Get notified about your rewards, bonuses, and earned credits.',
  },
  {
    id: 'Offers & Announcements',
    desc: 'Stay updated on exclusive promotions, bonuses, and platform announcements',
  },
  {
    id: 'Funding',
    desc: 'Receive updates on your deposits, withdrawals, and internal transfers',
  },
] as const;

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

export const NotificationsDrawer: React.FC = () => {
  const {
    navigate,
    setRightDrawer,
    notifications,
    selectedAccount,
    markRead,
    showToast,
  } = useAppState();

  const [activeFilter, setActiveFilter] = useState<NotificationFilterPill>('All');
  const [view, setView] = useState<'feed' | 'settings' | 'category-detail'>('feed');
  const [selectedSettingCat, setSelectedSettingCat] =
    useState<CustomSettingCategoryId>('Account');
  const [browserNotifsEnabled, setBrowserNotifsEnabled] = useState(false);

  // Local overrides for pinning & deleting feed rows via "..." menu
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [pinnedOverrides, setPinnedOverrides] = useState<Record<string, boolean>>({});
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const [categoryPrefs, setCategoryPrefs] = useState<
    Record<CustomSettingCategoryId, { inApp: boolean; email: boolean }>
  >({
    Account: { inApp: true, email: true },
    Trading: { inApp: true, email: true },
    'Price Alerts': { inApp: true, email: true },
    Loyalty: { inApp: true, email: false },
    'Offers & Announcements': { inApp: true, email: true },
    Funding: { inApp: true, email: true },
  });

  const pillsScrollRef = useRef<HTMLDivElement | null>(null);
  const [pillScrollThumb, setPillScrollThumb] = useState({ leftPct: 0, widthPct: 45 });

  const updatePillScrollThumb = () => {
    const el = pillsScrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    if (scrollWidth <= clientWidth) {
      setPillScrollThumb({ leftPct: 0, widthPct: 100 });
      return;
    }
    const widthPct = Math.max(25, (clientWidth / scrollWidth) * 100);
    const maxScroll = scrollWidth - clientWidth;
    const leftPct = (scrollLeft / maxScroll) * (100 - widthPct);
    setPillScrollThumb({ leftPct, widthPct });
  };

  useEffect(() => {
    updatePillScrollThumb();
  }, [view]);

  useEffect(() => {
    if (!openMenuId) return;
    const onDocClick = () => setOpenMenuId(null);
    window.addEventListener('click', onDocClick);
    return () => window.removeEventListener('click', onDocClick);
  }, [openMenuId]);

  const effectiveNotifications = useMemo(() => {
    return notifications
      .filter((n) => !deletedIds.includes(n.id))
      .map((n) => ({
        ...n,
        pinned: n.id in pinnedOverrides ? pinnedOverrides[n.id] : Boolean(n.pinned),
      }));
  }, [notifications, deletedIds, pinnedOverrides]);

  const filteredNotifications = useMemo(() => {
    if (activeFilter === 'All') return effectiveNotifications;
    if (activeFilter === 'Unread') return effectiveNotifications.filter((n) => !n.read);
    if (activeFilter === 'Account') {
      return effectiveNotifications.filter((n) => n.category === 'Account');
    }
    if (activeFilter === 'Trading') {
      return effectiveNotifications.filter((n) => n.category === 'Trading');
    }
    if (activeFilter === 'Offers & Announcements') {
      return effectiveNotifications.filter((n) => n.category === 'Promotions');
    }
    // Price Alerts, Loyalty, Funding show clean radar empty state when none exist
    return [];
  }, [activeFilter, effectiveNotifications]);

  const pinnedList = useMemo(
    () => filteredNotifications.filter((n) => n.pinned),
    [filteredNotifications]
  );
  const recentList = useMemo(
    () => filteredNotifications.filter((n) => !n.pinned),
    [filteredNotifications]
  );

  const formatCategoryLabel = (cat: string) =>
    cat === 'Promotions' ? 'Offers & Announcements' : cat;

  const isDemoAccount = selectedAccount.accountType === 'Demo';

  const renderCategoryAvatar = (category: string) => {
    if (category === 'Trading') {
      return (
        <div className="relative w-[36px] h-[36px] rounded-full bg-[#1a2235] flex items-center justify-center shrink-0 text-white">
          <svg viewBox="0 0 20 20" className="w-[17px] h-[17px] block" fill="none">
            <rect
              x="2.5"
              y="5.833"
              width="15"
              height="10.833"
              rx="2"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <path
              d="M7.083 5.833V4.583C7.083 3.893 7.643 3.333 8.333 3.333H11.667C12.357 3.333 12.917 3.893 12.917 4.583V5.833"
              stroke="currentColor"
              strokeWidth="1.6"
            />
          </svg>
          <span
            className={`absolute -right-[2px] -bottom-[1px] w-[14px] h-[14px] rounded-full text-[9px] font-bold flex items-center justify-center border border-[#0f172a] ${
              isDemoAccount
                ? 'bg-[#7c4a15] text-[#fdb022]'
                : 'bg-[#065f46] text-[#6ce9a6]'
            }`}
          >
            {isDemoAccount ? 'D' : 'R'}
          </span>
        </div>
      );
    }

    if (category === 'Promotions') {
      return (
        <div className="w-[36px] h-[36px] rounded-full bg-[#1a2235] flex items-center justify-center shrink-0 text-white">
          <svg viewBox="0 0 20 20" className="w-[17px] h-[17px] block" fill="none">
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
        </div>
      );
    }

    return (
      <div className="w-[36px] h-[36px] rounded-full bg-[#1a2235] flex items-center justify-center shrink-0 text-white">
        <svg viewBox="0 0 20 20" className="w-[17px] h-[17px] block" fill="none">
          <circle cx="10" cy="7.083" r="3.333" stroke="currentColor" strokeWidth="1.6" />
          <path
            d="M4.167 16.667C4.167 13.905 6.405 12.083 10 12.083C13.595 12.083 15.833 13.905 15.833 16.667"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  };

  const renderNotificationRow = (item: (typeof effectiveNotifications)[number]) => {
    const menuOpen = openMenuId === item.id;
    const isGoldTrade =
      item.category === 'Trading' &&
      /GOLD/i.test(`${item.title} ${item.body}`);
    const isGoldMicro = isGoldTrade && /GOLD\.i#/i.test(`${item.title} ${item.body}`);

    return (
      <div
        key={item.id}
        onClick={() => markRead(item.id)}
        className="relative px-[23px] py-[16px] border-b border-[#1e293b] hover:bg-white/[0.025] transition-colors cursor-pointer flex items-start gap-[12px]"
      >
        {renderCategoryAvatar(item.category)}

        <div className="flex-1 min-w-0">
          {/* Meta Top Row */}
          <div className="flex items-center justify-between gap-[8px]">
            <div className="flex items-center gap-[6px] min-w-0">
              <span className="text-[12.5px] leading-[18px] font-medium text-[#cbd5e1] truncate">
                {formatCategoryLabel(item.category)}
              </span>

              {isGoldTrade && (
                <span
                  className={`w-[18px] h-[18px] rounded-full text-[10px] font-bold inline-flex items-center justify-center shrink-0 ${
                    isGoldMicro
                      ? 'bg-[#facc15] text-[#422006]'
                      : 'bg-[#334155] text-[#cbd5e1]'
                  }`}
                >
                  {isGoldMicro ? 'Au' : 'G'}
                </span>
              )}

              {!item.read && (
                <span className="w-[6px] h-[6px] rounded-full bg-[#f43f5e] shrink-0" />
              )}
            </div>

            <div className="flex items-center gap-[6px] shrink-0 text-[#94a3b8]">
              {item.pinned && (
                <svg viewBox="0 0 16 16" className="w-[14px] h-[14px] block" fill="none">
                  <path
                    d="M5.5 1.5H10.5L9.8 5.8L12 8.2V9.5H4V8.2L6.2 5.8L5.5 1.5ZM8 9.5V14.5"
                    stroke="currentColor"
                    strokeWidth="1.35"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}

              <button
                type="button"
                aria-label="Notification actions"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenMenuId((curr) => (curr === item.id ? null : item.id));
                }}
                className="w-[24px] h-[24px] rounded-full hover:bg-white/10 text-[#94a3b8] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-[16px] h-[16px] block" fill="none">
                  <circle cx="5" cy="12" r="1.75" fill="currentColor" />
                  <circle cx="12" cy="12" r="1.75" fill="currentColor" />
                  <circle cx="19" cy="12" r="1.75" fill="currentColor" />
                </svg>
              </button>
            </div>
          </div>

          {/* Message Copy */}
          <div className="mt-[6px] text-[13.5px] leading-[20px] font-medium text-white">
            {item.category === 'Trading' && item.body ? item.body : item.title}
          </div>
          {item.category !== 'Trading' && item.body && (
            <p className="mt-[3px] mb-0 text-[12.5px] leading-[18px] text-[#94a3b8]">
              {item.body}
            </p>
          )}

          {/* Relative Timestamp */}
          <div className="mt-[8px] text-[12px] leading-[16px] text-[#94a3b8] tabular-nums">
            {item.time === 'Pinned' ? '1w' : item.time}
          </div>
        </div>

        {/* "..." Floating Action Menu (Pin | Settings | Delete) */}
        {menuOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute right-[20px] top-[42px] w-[148px] rounded-[10px] bg-[#202a3e] border border-[#334155] shadow-2xl py-[4px] z-30"
          >
            <button
              type="button"
              onClick={() => {
                setPinnedOverrides((prev) => ({ ...prev, [item.id]: !item.pinned }));
                setOpenMenuId(null);
                showToast(item.pinned ? 'Notification unpinned' : 'Notification pinned');
              }}
              className="w-full h-[36px] px-[14px] text-left text-[13px] font-medium text-white hover:bg-white/[0.06] flex items-center gap-[8px] cursor-pointer"
            >
              <span>{item.pinned ? 'Unpin' : 'Pin'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpenMenuId(null);
                setView('settings');
              }}
              className="w-full h-[36px] px-[14px] text-left text-[13px] font-medium text-white hover:bg-white/[0.06] flex items-center gap-[8px] cursor-pointer"
            >
              <span>Settings</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDeletedIds((prev) => [...prev, item.id]);
                setOpenMenuId(null);
                showToast('Notification deleted');
              }}
              className="w-full h-[36px] px-[14px] text-left text-[13px] font-medium text-[#f04438] hover:bg-white/[0.06] flex items-center gap-[8px] cursor-pointer"
            >
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <aside
      aria-label="All Notifications drawer"
      onClick={(e) => e.stopPropagation()}
      className="fixed top-0 right-0 bottom-0 w-full max-w-[375px] h-full bg-[#0f172a] border-l border-[#253048] flex flex-col z-50 shadow-[0_0_40px_rgba(0,0,0,0.6)]"
    >
      {/* ===================================================================
          VIEW 1: ROOT ALL NOTIFICATIONS FEED (step_26_shot_1 & step_28_shot_2)
         =================================================================== */}
      {view === 'feed' && (
        <>
          {/* Header (58px) */}
          <div className="h-[58px] pl-[23px] pr-[20px] flex items-center justify-between shrink-0">
            <h2 className="text-[18px] leading-[26px] font-bold text-white tracking-[-0.01em] m-0">
              All Notifications
            </h2>
            <div className="flex items-center gap-[10px]">
              <button
                type="button"
                aria-label="Notifications Settings"
                onClick={() => setView('settings')}
                className="w-[28px] h-[28px] rounded-full flex items-center justify-center text-[#e2e8f0] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] block" fill="none">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M12 3.81818C11.8027 3.81818 11.6135 3.89655 11.4741 4.03604C11.3346 4.17553 11.2562 4.36472 11.2562 4.56198V4.70248C11.2544 5.14934 11.1231 5.58238 10.8784 5.95193C10.6336 6.32147 10.2862 6.61139 9.87878 6.78599C9.80459 6.81779 9.72667 6.83949 9.64711 6.85067C9.27918 6.97797 8.88362 7.00897 8.49848 6.93914C8.05165 6.85812 7.63934 6.6451 7.31472 6.32756L7.25764 6.27057C7.118 6.1309 6.9289 6.05242 6.73141 6.05242C6.5339 6.05242 6.3448 6.1309 6.20445 6.27128C6.0648 6.411 5.9863 6.6001 5.9863 6.79752C5.9863 6.995 6.0648 7.1841 6.20445 7.32376L6.26145 7.38083C6.57899 7.70546 6.792 8.11777 6.87302 8.5646C6.95233 9.00199 6.90159 9.45283 6.72742 9.86136C6.56818 10.278 6.28976 10.6388 5.92663 10.8985C5.5557 11.1638 5.11354 11.3114 4.65762 11.3221H4.56198C4.1512 11.3223 3.81818 11.6553 3.81818 12.0661C3.81818 12.4769 4.1512 12.8099 4.56198 12.8099H4.70611C5.14934 12.8117 5.58238 12.943 5.95193 13.1878C6.32013 13.4316 6.60928 13.7774 6.78409 14.1829C6.96585 14.5972 7.01986 15.0563 6.93914 15.5015C6.85812 15.9483 6.6451 16.3607 6.32756 16.6853L6.27057 16.7424C5.9801 17.0329 5.9801 17.5043 6.27128 17.7956C6.5625 18.0868 7.0333 18.0868 7.32376 17.7956L7.38083 17.7386C7.70546 17.421 8.11777 17.208 8.5646 17.127C9.00199 17.0477 9.45283 17.0984 9.86136 17.2726C10.278 17.4318 10.6388 17.7102 10.8985 18.0734C11.1638 18.4443 11.3114 18.8865 11.3221 19.3424V19.438C11.3223 19.8488 11.6553 20.1818 12.0661 20.1818C12.4769 20.1818 12.8099 19.8488 12.8099 19.438V19.2939C12.8117 18.8507 12.943 18.4176 13.1878 18.0481C13.4316 17.6799 13.7774 17.3907 14.1828 17.2159C14.5971 17.0341 15.0563 16.9801 15.5015 17.0609C15.9483 17.1419 16.3607 17.3549 16.6853 17.6724L16.7424 17.7294C17.0329 18.0199 17.5043 18.0199 17.7956 17.7287C18.0868 17.4375 18.0868 16.9667 17.7956 16.6762L17.7386 16.6192C17.421 16.2945 17.208 15.8822 17.127 15.4354C17.0462 14.9902 17.1003 14.531 17.2821 14.1167C17.4569 13.7113 17.746 13.3655 18.1142 13.1216C18.4837 12.8769 18.9168 12.7456 19.36 12.7438H19.438C19.8488 12.7438 20.1818 12.4108 20.1818 12C20.1818 11.5892 19.8488 11.2562 19.438 11.2562H19.2939C18.8507 11.2544 18.4176 11.1231 18.0481 10.8784C17.6785 10.6336 17.3886 10.2862 17.214 9.87878C17.022 9.27918 16.991 8.88362 17.0609 8.49848C17.1419 8.05165 17.3549 7.63934 17.6724 7.31472L17.7294 7.25764C18.0199 6.9671 18.0199 6.4957 17.7287 6.20445C17.4375 5.9132 16.9667 5.9132 16.6762 6.20445L16.6192 6.26145C16.2945 6.57899 15.8822 6.792 15.4354 6.87302C14.9902 6.95375 14.5311 6.89974 14.1168 6.71797C13.7113 6.54317 13.3655 6.25401 13.1216 5.88581C12.8769 5.51626 12.7456 5.08322 12.7438 4.63999V4.56198C12.7438 4.1512 12.4108 3.81818 12 3.81818ZM10.1884 2.75039C10.6689 2.26992 11.3205 2 12 2C12.6795 2 13.3311 2.26992 13.8116 2.75039C14.2921 3.23085 14.562 3.8825 14.562 4.56198V4.63404C14.5632 4.819 14.6742 4.982 14.8464 5.0526C15.019 5.123 15.213 5.091 15.3451 4.96425L15.3899 4.91952C16.39 3.919 18.015 3.919 19.0148 4.91928C20.015 5.919 20.015 7.544 19.0147 8.54364L18.9697 8.58872C18.838 8.726 18.811 8.922 18.8813 9.08749C18.953 9.288 19.125 9.436 19.2998 9.43802H19.438C20.853 9.43802 22 10.585 22 12C22 13.415 20.853 14.562 19.438 14.562H19.366C19.181 14.563 19.018 14.674 18.9474 14.8464C18.877 15.019 18.909 15.213 19.0357 15.3451L19.0805 15.3899C20.081 16.39 20.081 18.015 19.0808 19.0147C18.081 20.015 16.456 20.015 15.456 19.0144L15.4113 18.9697C15.274 18.838 15.078 18.811 14.9036 18.8852C14.731 18.956 14.629 19.125 14.6281 19.2997V19.438C14.6281 20.853 13.481 22 12.0661 22C10.651 22 9.50413 20.853 9.50413 19.438V19.3771C9.497 19.189 9.379 19.02 9.1536 18.9474C8.981 18.877 8.787 18.909 8.65488 19.0357L8.60977 19.0808C7.61 20.081 5.985 20.081 4.98552 19.0811C3.985 18.081 3.985 16.456 4.98563 15.456L5.03036 15.4113C5.162 15.274 5.189 15.078 5.11483 14.9036C5.044 14.731 4.875 14.629 4.70025 14.6281H4.56198C3.147 14.6281 2 13.481 2 12.0661C2 10.651 3.147 9.50413 4.56198 9.50413H4.62288C4.811 9.497 4.98 9.379 5.0526 9.1536C5.123 8.981 5.091 8.787 4.96425 8.65485L4.91916 8.60977C3.919 7.61 3.919 5.985 4.91904 4.9854C5.919 3.985 7.544 3.985 8.54401 4.98563L8.58874 5.03036C8.726 5.162 8.922 5.189 9.08749 5.11872C9.288 5.047 9.436 4.875 9.43802 4.70015V4.56198C9.43802 3.8825 9.70794 3.23085 10.1884 2.75039ZM12 10.1818C10.9958 10.1818 10.1818 10.9958 10.1818 12C10.1818 13.0042 10.9958 13.8182 12 13.8182C13.0042 13.8182 13.8182 13.0042 13.8182 12C13.8182 10.9958 13.0042 10.1818 12 10.1818ZM8.36364 12C8.36364 9.99169 9.99169 8.36364 12 8.36364C14.0083 8.36364 15.6364 9.99169 15.6364 12C15.6364 14.0083 14.0083 15.6364 12 15.6364C9.99169 15.6364 8.36364 14.0083 8.36364 12Z"
                    fill="currentColor"
                  />
                </svg>
              </button>

              <button
                type="button"
                aria-label="Close Notifications drawer"
                onClick={() => setRightDrawer(null)}
                className="w-[28px] h-[28px] rounded-full flex items-center justify-center text-[#cbd5e1] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <XClose24Icon className="w-[24px] h-[24px]" />
              </button>
            </div>
          </div>

          {/* 8 Horizontal Filter Pills + Subtle Scrollbar Track */}
          <div className="shrink-0">
            <div
              ref={pillsScrollRef}
              onScroll={updatePillScrollThumb}
              className="px-[23px] pb-[8px] flex items-center gap-[8px] overflow-x-auto no-scrollbar"
            >
              {FILTER_PILLS.map((pill) => {
                const active = activeFilter === pill;
                return (
                  <button
                    key={pill}
                    type="button"
                    onClick={() => setActiveFilter(pill)}
                    className={`shrink-0 h-[32px] px-[14px] rounded-full text-[13px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-[#0f172a] font-semibold'
                        : 'bg-[#182135] hover:bg-[#222e47] text-[#94a3b8] font-medium'
                    }`}
                  >
                    {pill}
                  </button>
                );
              })}
            </div>

            {pillScrollThumb.leftPct > 1 && (
              <div className="h-[4px] mx-[4px] bg-transparent relative overflow-hidden">
                <div
                  className="h-full bg-[#475569]/80 rounded-full transition-all duration-100"
                  style={{
                    width: `${pillScrollThumb.widthPct}%`,
                    marginLeft: `${pillScrollThumb.leftPct}%`,
                  }}
                />
              </div>
            )}
          </div>

          {/* Body: Feed Rows OR Concentric Radar Empty State (step_28_shot_2.png) */}
          <div className="flex-1 flex flex-col min-h-0 overflow-y-auto xm-scroll-container">
            {filteredNotifications.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center px-[28px] py-[28px] text-center">
                {/* Exact Live XM Concentric 3-Ring Radar SVG (step_28_shot_2.png) */}
                <svg
                  viewBox="0 0 120 120"
                  className="w-[116px] h-[116px] shrink-0"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle cx="60" cy="60" r="52" stroke="#243046" strokeWidth="2.6" />
                  <circle cx="60" cy="60" r="37" stroke="#475569" strokeWidth="2.1" />
                  <circle cx="60" cy="60" r="23" stroke="#334155" strokeWidth="1.6" />
                </svg>

                <p className="mt-[22px] mb-0 text-[13.5px] leading-[20px] text-[#94a3b8] max-w-[268px]">
                  You&apos;re all caught up! We&apos;ll notify you here when there&apos;s something
                  new.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setRightDrawer(null);
                    navigate('markets');
                  }}
                  className="mt-[18px] h-[40px] px-[18px] rounded-[8px] bg-transparent hover:bg-[#182135] border border-[#334155] text-white text-[13.5px] font-semibold transition-colors cursor-pointer"
                >
                  Explore Instruments
                </button>
              </div>
            ) : (
              <div className="pb-[24px]">
                {pinnedList.length > 0 && (
                  <div>
                    <div className="px-[23px] pt-[12px] pb-[4px] text-[13.5px] leading-[20px] font-semibold text-white">
                      Pinned
                    </div>
                    {pinnedList.map(renderNotificationRow)}
                  </div>
                )}

                {recentList.length > 0 && (
                  <div>
                    <div className="px-[23px] pt-[14px] pb-[4px] text-[13.5px] leading-[20px] font-semibold text-white">
                      Last 30 Days
                    </div>
                    {recentList.map(renderNotificationRow)}
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* ===================================================================
          VIEW 2: NOTIFICATIONS SETTINGS (1:1 Match to step_28_shot_1.png)
         =================================================================== */}
      {view === 'settings' && (
        <>
          <div className="h-[58px] pl-[27px] pr-[24px] py-[13px] flex items-center justify-between shrink-0">
            <button
              type="button"
              aria-label="Back to All Notifications"
              onClick={() => setView('feed')}
              className="w-[24px] h-[24px] rounded-[6px] text-white hover:text-[#cbd5e1] flex items-center justify-center transition-colors cursor-pointer"
            >
              <DrawerBack24Svg />
            </button>
            <button
              type="button"
              aria-label="Close Notifications drawer"
              onClick={() => setRightDrawer(null)}
              className="w-[24px] h-[24px] rounded-[6px] text-[#cbd5e1] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <XClose24Icon className="w-[24px] h-[24px]" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto xm-scroll-container px-[23px] pb-[28px]">
            <h2 className="text-[20px] leading-[28px] font-bold text-white m-0 mb-[18px]">
              Notifications Settings
            </h2>

            {/* Enable Browser Notifications Card */}
            <div className="rounded-[12px] bg-[#182135] p-[16px]">
              <div className="flex items-center justify-between gap-[12px]">
                <span className="text-[14px] leading-[20px] font-semibold text-white">
                  Enable browser notifications
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={browserNotifsEnabled}
                  onClick={() => {
                    const next = !browserNotifsEnabled;
                    setBrowserNotifsEnabled(next);
                    showToast(
                      next ? 'Browser notifications enabled' : 'Browser notifications disabled'
                    );
                  }}
                  className={`w-[42px] h-[24px] rounded-full p-[2px] transition-colors shrink-0 cursor-pointer ${
                    browserNotifsEnabled ? 'bg-[#1570ef]' : 'bg-[#2a3449]'
                  }`}
                >
                  <span
                    className={`block w-[20px] h-[20px] rounded-full bg-[#64758b] transition-transform ${
                      browserNotifsEnabled ? 'translate-x-[18px] !bg-white' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {!browserNotifsEnabled && (
                <div className="mt-[14px] rounded-[10px] bg-[#253046] p-[14px] flex items-center gap-[10px]">
                  <span className="w-[6px] h-[6px] rounded-full border border-[#94a3b8] shrink-0" />
                  <p className="m-0 text-[13px] leading-[19px] text-white">
                    This browser doesn&apos;t currently support notifications. Try a different
                    browser to enable them.
                  </p>
                </div>
              )}
            </div>

            {/* Custom settings */}
            <h3 className="text-[14px] leading-[20px] font-semibold text-white mt-[24px] mb-[12px]">
              Custom settings
            </h3>

            <div className="flex flex-col gap-[10px]">
              {CUSTOM_SETTINGS_CATEGORIES.map((cat) => {
                const pref = categoryPrefs[cat.id];
                const allOn = pref.inApp && pref.email;
                const anyOn = pref.inApp || pref.email;
                const dotColor = allOn
                  ? 'bg-[#22c55e]'
                  : anyOn
                    ? 'bg-[#f59e0b]'
                    : 'bg-[#64758b]';

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedSettingCat(cat.id);
                      setView('category-detail');
                    }}
                    className="group w-full rounded-[12px] bg-[#182135] hover:bg-[#1e2940] p-[16px] text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-[10px]">
                      <span className="flex items-center gap-[8px]">
                        <span className="text-[14px] leading-[20px] font-semibold text-white">
                          {cat.id}
                        </span>
                        <span className={`w-[6px] h-[6px] rounded-full ${dotColor}`} />
                      </span>
                      <ChevronRight24Icon className="w-[18px] h-[18px] text-[#cbd5e1] group-hover:text-white shrink-0 block" />
                    </div>
                    <p className="mt-[6px] mb-0 text-[12.5px] leading-[18px] text-[#94a3b8]">
                      {cat.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* ===================================================================
          VIEW 3: INDIVIDUAL CATEGORY CHANNEL TOGGLES
         =================================================================== */}
      {view === 'category-detail' && (
        <>
          <div className="h-[58px] pl-[27px] pr-[24px] py-[13px] flex items-center justify-between shrink-0">
            <button
              type="button"
              aria-label="Back to Notifications Settings"
              onClick={() => setView('settings')}
              className="w-[24px] h-[24px] rounded-[6px] text-white hover:text-[#cbd5e1] flex items-center justify-center transition-colors cursor-pointer"
            >
              <DrawerBack24Svg />
            </button>
            <button
              type="button"
              aria-label="Close Notifications drawer"
              onClick={() => setRightDrawer(null)}
              className="w-[24px] h-[24px] rounded-[6px] text-[#cbd5e1] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <XClose24Icon className="w-[24px] h-[24px]" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto xm-scroll-container px-[23px] pb-[28px] flex flex-col gap-[12px]">
            <h2 className="text-[20px] leading-[28px] font-bold text-white m-0 mb-[4px]">
              {selectedSettingCat}
            </h2>

            {(
              [
                { key: 'inApp' as const, label: 'In-App Notifications' },
                { key: 'email' as const, label: 'Email Notifications' },
              ] as const
            ).map((ch) => {
              const enabled = categoryPrefs[selectedSettingCat][ch.key];
              return (
                <div
                  key={ch.key}
                  className="rounded-[12px] bg-[#182135] p-[16px] flex items-center justify-between gap-[12px]"
                >
                  <span className="text-[14px] font-medium text-white">{ch.label}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() => {
                      setCategoryPrefs((prev) => ({
                        ...prev,
                        [selectedSettingCat]: {
                          ...prev[selectedSettingCat],
                          [ch.key]: !enabled,
                        },
                      }));
                      showToast(
                        `${selectedSettingCat} ${ch.label.toLowerCase()} ${
                          !enabled ? 'enabled' : 'disabled'
                        }`
                      );
                    }}
                    className={`w-[42px] h-[24px] rounded-full p-[2px] transition-colors shrink-0 cursor-pointer ${
                      enabled ? 'bg-[#1570ef]' : 'bg-[#2a3449]'
                    }`}
                  >
                    <span
                      className={`block w-[20px] h-[20px] rounded-full bg-white transition-transform ${
                        enabled ? 'translate-x-[18px]' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </aside>
  );
};
