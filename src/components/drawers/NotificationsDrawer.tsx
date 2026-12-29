import React, { useMemo, useState } from 'react';
import { useAppState } from '../../context/AppStateContext';
import { XClose24Icon } from '../Icons';

type NotificationFilterPill =
  | 'All'
  | 'Unread'
  | 'Account'
  | 'Trading'
  | 'Price Alerts'
  | 'Offers & Announcements';

const FILTER_PILLS: readonly NotificationFilterPill[] = [
  'All',
  'Unread',
  'Account',
  'Trading',
  'Price Alerts',
  'Offers & Announcements',
] as const;

export const NotificationsDrawer: React.FC = () => {
  const {
    navigate,
    setRightDrawer,
    notifications,
    markAllRead,
    markRead,
    unreadCount,
    showToast,
  } = useAppState();

  const [activeFilter, setActiveFilter] = useState<NotificationFilterPill>('All');
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [caughtUpDismissed, setCaughtUpDismissed] = useState<boolean>(false);
  const [prefs, setPrefs] = useState({
    tradeExecutions: true,
    priceAlerts: true,
    accountSecurity: true,
    offersAndPromos: false,
  });

  const filteredNotifications = useMemo(() => {
    if (caughtUpDismissed) return [];
    if (activeFilter === 'All') return notifications;
    if (activeFilter === 'Unread') return notifications.filter((n) => !n.read);
    if (activeFilter === 'Account') return notifications.filter((n) => n.category === 'Account');
    if (activeFilter === 'Trading') return notifications.filter((n) => n.category === 'Trading');
    if (activeFilter === 'Offers & Announcements') {
      return notifications.filter((n) => n.category === 'Promotions');
    }
    // Price Alerts has no active alerts by default
    return [];
  }, [activeFilter, caughtUpDismissed, notifications]);

  const pinnedNotifications = useMemo(
    () => filteredNotifications.filter((n) => Boolean(n.pinned)),
    [filteredNotifications]
  );

  const regularNotifications = useMemo(
    () => filteredNotifications.filter((n) => !n.pinned),
    [filteredNotifications]
  );

  const formatCategoryLabel = (cat: string) =>
    cat === 'Promotions' ? 'Offers & Announcements' : cat;

  const handleMarkAllCaughtUp = () => {
    markAllRead();
    setCaughtUpDismissed(true);
    showToast('All notifications marked as read');
  };

  return (
    <aside
      aria-label="All Notifications drawer"
      onClick={(e) => e.stopPropagation()}
      className="fixed top-0 right-0 bottom-0 w-full max-w-[375px] h-full bg-[#101729] border-l border-[#1d263a] flex flex-col z-50 shadow-[0_0_40px_rgba(0,0,0,0.6)]"
    >
      {/* Header (h-[64px] px-5) */}
      <div className="h-[64px] px-[20px] flex items-center justify-between shrink-0">
        <h2 className="text-[18px] font-bold text-white tracking-[-0.01em] m-0">
          {showSettings ? 'Notification Settings' : 'All Notifications'}
        </h2>
        <div className="flex items-center gap-[8px]">
          <button
            type="button"
            aria-label="Notification preferences"
            onClick={() => setShowSettings((prev) => !prev)}
            className={`w-[32px] h-[32px] rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              showSettings
                ? 'bg-[#253048] text-white'
                : 'text-[#cbd5e1] hover:text-white hover:bg-white/10'
            }`}
          >
            <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block" fill="none">
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M12 3.81818C11.8027 3.81818 11.6135 3.89655 11.4741 4.03604C11.3346 4.17553 11.2562 4.36472 11.2562 4.56198V4.70248C11.2562 4.70369 11.2562 4.7049 11.2562 4.70611C11.2544 5.14934 11.1231 5.58238 10.8784 5.95193C10.6336 6.32147 10.2862 6.61139 9.87878 6.78599C9.80459 6.81779 9.72667 6.83949 9.64711 6.85067C9.27918 6.97797 8.88362 7.00897 8.49848 6.93914C8.05165 6.85812 7.63934 6.6451 7.31472 6.32756C7.31233 6.32522 7.30995 6.32287 7.30759 6.32051L7.25764 6.27057C7.18857 6.20141 7.10653 6.14655 7.01624 6.10912C6.92594 6.07168 6.82915 6.05242 6.73141 6.05242C6.63366 6.05242 6.53687 6.07168 6.44657 6.10912C6.35628 6.14655 6.27424 6.20141 6.20516 6.27057L6.20445 6.27128C6.13529 6.34036 6.08043 6.42239 6.043 6.51269C6.00557 6.60298 5.9863 6.69977 5.9863 6.79752C5.9863 6.89527 6.00557 6.99206 6.043 7.08235C6.08043 7.17265 6.13529 7.25468 6.20445 7.32376L6.25439 7.3737C6.25636 7.37567 6.25832 7.37765 6.26027 7.37964L6.26145 7.38083C6.57899 7.70546 6.792 8.11777 6.87302 8.5646C6.95233 9.00199 6.90159 9.45283 6.72742 9.86136C6.56818 10.278 6.28976 10.6388 5.92663 10.8985C5.5557 11.1638 5.11354 11.3114 4.65762 11.3221C4.65054 11.3222 4.64345 11.3223 4.63636 11.3223H4.56198C4.36472 11.3223 4.17553 11.4007 4.03604 11.5402C3.89655 11.6797 3.81818 11.8688 3.81818 12.0661C3.81818 12.2634 3.89655 12.4526 4.03604 12.5921C4.17553 12.7316 4.36472 12.8099 4.56198 12.8099H4.70248C4.70369 12.8099 4.7049 12.8099 4.70611 12.8099C5.14934 12.8117 5.58238 12.943 5.95193 13.1878C6.32013 13.4316 6.60928 13.7774 6.78409 14.1829C6.96585 14.5972 7.01986 15.0563 6.93914 15.5015C6.85812 15.9483 6.6451 16.3607 6.32756 16.6853C6.32522 16.6877 6.32287 16.6901 6.3205 16.6924L6.27057 16.7424C6.20141 16.8114 6.14655 16.8935 6.10912 16.9838C6.07168 17.0741 6.05242 17.1708 6.05242 17.2686C6.05242 17.3663 6.07168 17.4631 6.10912 17.5534C6.14655 17.6437 6.20141 17.7258 6.27057 17.7948L6.27128 17.7956C6.34036 17.8647 6.42239 17.9196 6.51269 17.957C6.60298 17.9944 6.69977 18.0137 6.79752 18.0137C6.89527 18.0137 6.99206 17.9944 7.08235 17.957C7.17265 17.9196 7.25468 17.8647 7.32376 17.7956L7.3737 17.7456C7.37606 17.7432 7.37844 17.7409 7.38083 17.7386C7.70546 17.421 8.11777 17.208 8.5646 17.127C9.00199 17.0477 9.45283 17.0984 9.86136 17.2726C10.278 17.4318 10.6388 17.7102 10.8985 18.0734C11.1638 18.4443 11.3114 18.8865 11.3221 19.3424C11.3222 19.3495 11.3223 19.3566 11.3223 19.3636V19.438C11.3223 19.6353 11.4007 19.8245 11.5402 19.964C11.6797 20.1035 11.8688 20.1818 12.0661 20.1818C12.2634 20.1818 12.4526 20.1035 12.5921 19.964C12.7316 19.8245 12.8099 19.6353 12.8099 19.438L12.8099 19.296L12.8099 19.2939C12.8117 18.8507 12.943 18.4176 13.1878 18.0481C13.4316 17.6799 13.7774 17.3907 14.1828 17.2159C14.5971 17.0341 15.0563 16.9801 15.5015 17.0609C15.9483 17.1419 16.3607 17.3549 16.6853 17.6724C16.6867 17.6739 16.6882 17.6753 16.6896 17.6767C16.6906 17.6776 16.6915 17.6786 16.6924 17.6795L16.7424 17.7294C16.8114 17.7986 16.8935 17.8535 16.9838 17.8909C17.0741 17.9283 17.1708 17.9476 17.2686 17.9476C17.3663 17.9476 17.4631 17.9283 17.5534 17.8909C17.6437 17.8535 17.7258 17.7986 17.7948 17.7294L17.7956 17.7287C17.8647 17.6596 17.9196 17.5776 17.957 17.4873C17.9944 17.397 18.0137 17.3002 18.0137 17.2025C18.0137 17.1047 17.9944 17.0079 17.957 16.9176C17.9196 16.8273 17.8647 16.7453 17.7956 16.6762L17.7456 16.6263C17.7441 16.6248 17.7427 16.6234 17.7412 16.6219C17.7403 16.621 17.7394 16.6201 17.7386 16.6192C17.421 16.2945 17.208 15.8822 17.127 15.4354C17.0462 14.9902 17.1003 14.531 17.2821 14.1167C17.4569 13.7113 17.746 13.3655 18.1142 13.1216C18.4837 12.8769 18.9168 12.7456 19.36 12.7438C19.3612 12.7438 19.3624 12.7438 19.3636 12.7438H19.438C19.6353 12.7438 19.8245 12.6654 19.964 12.5259C20.1035 12.3865 20.1818 12.1973 20.1818 12C20.1818 11.8027 20.1035 11.6135 19.964 11.4741C19.8245 11.3346 19.6353 11.2562 19.438 11.2562H19.2975C19.2963 11.2562 19.2951 11.2562 19.2939 11.2562C18.8507 11.2544 18.4176 11.1231 18.0481 10.8784C17.6785 10.6336 17.3886 10.2862 17.214 9.87878C17.1822 9.80459 17.1605 9.72667 17.1493 9.64711C17.022 9.27918 16.991 8.88362 17.0609 8.49848C17.1419 8.05165 17.3549 7.63934 17.6724 7.31472C17.6748 7.31233 17.6771 7.30996 17.6795 7.30759L17.7294 7.25764C17.7986 7.18856 17.8535 7.10653 17.8909 7.01624C17.9283 6.92594 17.9476 6.82915 17.9476 6.73141C17.9476 6.63366 17.9283 6.53687 17.8909 6.44657C17.8535 6.35628 17.7986 6.27425 17.7294 6.20516L17.7287 6.20445C17.6596 6.13529 17.5776 6.08043 17.4873 6.043C17.397 6.00557 17.3002 5.9863 17.2025 5.9863C17.1047 5.9863 17.0079 6.00557 16.9176 6.043C16.8274 6.08043 16.7453 6.1353 16.6762 6.20445L16.6759 6.2048L16.6263 6.25439C16.6239 6.25675 16.6216 6.25911 16.6192 6.26145C16.2945 6.57899 15.8822 6.792 15.4354 6.87302C14.9902 6.95375 14.5311 6.89974 14.1168 6.71797C13.7113 6.54317 13.3655 6.25401 13.1216 5.88581C12.8769 5.51626 12.7456 5.08322 12.7438 4.63999C12.7438 4.63878 12.7438 4.63757 12.7438 4.63636V4.56198C12.7438 4.36472 12.6654 4.17553 12.5259 4.03604C12.3865 3.89655 12.1973 3.81818 12 3.81818ZM10.1884 2.75039C10.6689 2.26992 11.3205 2 12 2C12.6795 2 13.3311 2.26992 13.8116 2.75039C14.2921 3.23085 14.562 3.8825 14.562 4.56198V4.63404C14.5626 4.72223 14.5888 4.80835 14.6375 4.8819C14.6865 4.95581 14.756 5.01379 14.8375 5.04872C14.8404 5.05 14.8434 5.05129 14.8464 5.0526C14.9295 5.08927 15.0217 5.10021 15.111 5.08401C15.1992 5.06802 15.2806 5.02635 15.3451 4.96425L15.3899 4.91952C15.6278 4.68131 15.9104 4.49234 16.2214 4.36341C16.5324 4.23448 16.8658 4.16812 17.2025 4.16812C17.5392 4.16812 17.8725 4.23448 18.1836 4.36341C18.4945 4.4923 18.777 4.68119 19.0148 4.91928C19.2528 5.15712 19.4416 5.4395 19.5705 5.75032C19.6994 6.06134 19.7658 6.39472 19.7658 6.73141C19.7658 7.06809 19.6994 7.40147 19.5705 7.71249C19.4416 8.02336 19.2528 8.30578 19.0147 8.54364L18.9697 8.58872C18.9075 8.65324 18.8659 8.73469 18.8499 8.82286C18.8337 8.91223 18.8446 9.0044 18.8813 9.08749C18.9046 9.14037 18.9228 9.19521 18.9357 9.25125C18.9674 9.29472 19.0067 9.33245 19.052 9.36246C19.1255 9.41116 19.2117 9.43741 19.2998 9.43802H19.438C20.1175 9.43802 20.7691 9.70794 21.2496 10.1884C21.7301 10.6689 22 11.3205 22 12C22 12.6795 21.7301 13.3311 21.2496 13.8116C20.7691 14.2921 20.1175 14.562 19.438 14.562H19.366C19.2778 14.5626 19.1916 14.5888 19.1181 14.6375C19.0442 14.6865 18.9862 14.756 18.9513 14.8375L18.9474 14.8464C18.9107 14.9295 18.8998 15.0217 18.916 15.111C18.932 15.1992 18.9736 15.2806 19.0357 15.3451L19.0805 15.3899C19.3187 15.6278 19.5077 15.9104 19.6366 16.2214C19.7655 16.5324 19.8319 16.8658 19.8319 17.2025C19.8319 17.5392 19.7655 17.8725 19.6366 18.1836C19.5077 18.4944 19.3189 18.7769 19.0808 19.0147C18.843 19.2528 18.5605 19.4416 18.2497 19.5705C17.9387 19.6994 17.6053 19.7658 17.2686 19.7658C16.9319 19.7658 16.5985 19.6994 16.2875 19.5705C15.9765 19.4415 15.6939 19.2526 15.456 19.0144L15.4113 18.9697C15.3468 18.9075 15.2653 18.8659 15.1771 18.8499C15.0878 18.8337 14.9956 18.8446 14.9125 18.8813L14.9036 18.8852C14.8221 18.9201 14.7526 18.9781 14.7037 19.052C14.655 19.1255 14.6287 19.2116 14.6281 19.2997V19.438C14.6281 20.1175 14.3582 20.7691 13.8777 21.2496C13.3972 21.7301 12.7456 22 12.0661 22C11.3866 22 10.735 21.7301 10.2545 21.2496C9.77406 20.7691 9.50413 20.1175 9.50413 19.438V19.3771C9.50055 19.2887 9.47122 19.2032 9.41967 19.1311C9.36661 19.0569 9.29246 19.0004 9.20686 18.9689C9.18888 18.9623 9.17112 18.9551 9.1536 18.9474C9.07051 18.9107 8.97834 18.8998 8.88898 18.916C8.80082 18.932 8.71939 18.9736 8.65488 19.0357L8.60977 19.0808C8.3719 19.3189 8.08947 19.5077 7.77861 19.6366C7.46759 19.7655 7.1342 19.8319 6.79752 19.8319C6.46084 19.8319 6.12746 19.7655 5.81643 19.6366C5.50573 19.5078 5.22342 19.3191 4.98552 19.0811C4.74737 18.8432 4.55844 18.5607 4.42953 18.2497C4.3006 17.9387 4.23424 17.6053 4.23424 17.2686C4.23424 16.9319 4.3006 16.5985 4.42953 16.2875C4.55846 15.9765 4.74743 15.6939 4.98563 15.456L5.03036 15.4113C5.09246 15.3467 5.13414 15.2653 5.15013 15.1771C5.16633 15.0878 5.15539 14.9956 5.11872 14.9125L5.11483 14.9036C5.07991 14.8221 5.02193 14.7526 4.94802 14.7037C4.8745 14.655 4.78841 14.6287 4.70025 14.6281H4.56198C3.8825 14.6281 3.23085 14.3582 2.75039 13.8777C2.26992 13.3972 2 12.7456 2 12.0661C2 11.3866 2.26992 10.735 2.75039 10.2545C3.23085 9.77406 3.8825 9.50413 4.56198 9.50413H4.62288C4.71131 9.50055 4.79683 9.47122 4.86891 9.41967C4.94309 9.36661 4.9996 9.29246 5.03108 9.20686C5.03769 9.18888 5.04487 9.17112 5.0526 9.1536C5.08927 9.07051 5.10021 8.97834 5.08401 8.88898C5.06802 8.80081 5.02634 8.71937 4.96425 8.65485L4.91916 8.60977C4.68112 8.3719 4.49228 8.08947 4.36341 7.77861C4.23448 7.46759 4.16812 7.1342 4.16812 6.79752C4.16812 6.46084 4.23448 6.12745 4.36341 5.81643C4.49226 5.50562 4.68106 5.22324 4.91904 4.9854C5.15693 4.7473 5.4394 4.55842 5.75032 4.42953C6.06134 4.3006 6.39472 4.23424 6.73141 4.23424C7.06809 4.23424 7.40147 4.3006 7.71249 4.42953C8.02351 4.55846 8.30607 4.74743 8.54401 4.98563L8.58874 5.03036C8.65325 5.09246 8.7347 5.13414 8.82286 5.15013C8.91223 5.16633 9.0044 5.15539 9.08749 5.11872C9.14037 5.09538 9.19521 5.0772 9.25125 5.06434C9.29472 5.03265 9.33245 4.99333 9.36246 4.94802C9.41116 4.87447 9.43741 4.78835 9.43802 4.70015V4.56198C9.43802 3.8825 9.70794 3.23085 10.1884 2.75039ZM12 10.1818C10.9958 10.1818 10.1818 10.9958 10.1818 12C10.1818 13.0042 10.9958 13.8182 12 13.8182C13.0042 13.8182 13.8182 13.0042 13.8182 12C13.8182 10.9958 13.0042 10.1818 12 10.1818ZM8.36364 12C8.36364 9.99169 9.99169 8.36364 12 8.36364C14.0083 8.36364 15.6364 9.99169 15.6364 12C15.6364 14.0083 14.0083 15.6364 12 15.6364C9.99169 15.6364 8.36364 14.0083 8.36364 12Z"
                fill="currentColor"
              />
            </svg>
          </button>

          <button
            type="button"
            aria-label="Close Notifications drawer"
            onClick={() => setRightDrawer(null)}
            className="w-[32px] h-[32px] rounded-full flex items-center justify-center text-[#cbd5e1] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <XClose24Icon className="w-[24px] h-[24px]" />
          </button>
        </div>
      </div>

      {/* Inline Preferences Panel */}
      {showSettings ? (
        <div className="flex-1 overflow-y-auto xm-scroll-container px-[20px] pb-[24px] flex flex-col gap-[12px]">
          <p className="text-[12.5px] text-[#94a3b8] m-0">
            Choose which real-time alerts appear in your XM Notification Center.
          </p>
          {(
            [
              {
                key: 'tradeExecutions',
                label: 'Order Executions & TP/SL',
                desc: 'Instant alerts when trades open, modify, or close',
              },
              {
                key: 'priceAlerts',
                label: 'Custom Price Alerts',
                desc: 'Notify when watched instruments hit target levels',
              },
              {
                key: 'accountSecurity',
                label: 'Account & Funding',
                desc: 'Deposits, withdrawals, KYC, and security logins',
              },
              {
                key: 'offersAndPromos',
                label: 'Offers & Announcements',
                desc: 'Competitions, Traders Club boosts, and news',
              },
            ] as const
          ).map((item) => {
            const enabled = prefs[item.key];
            return (
              <div
                key={item.key}
                className="rounded-[14px] bg-[#171f33] border border-[#232d45] p-[14px] flex items-center justify-between gap-[12px]"
              >
                <div>
                  <div className="text-[13.5px] font-semibold text-white">{item.label}</div>
                  <div className="text-[11.5px] text-[#8e9bb0] mt-[2px]">{item.desc}</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => {
                    setPrefs((p) => ({ ...p, [item.key]: !p[item.key] }));
                    showToast(`${item.label} ${!enabled ? 'enabled' : 'muted'}`);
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
          <button
            type="button"
            onClick={() => setShowSettings(false)}
            className="mt-[8px] h-[40px] rounded-[10px] bg-[#1a2236] hover:bg-[#242f48] text-white text-[13px] font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>
      ) : (
        <>
          {/* Horizontal Filter Pills (px-5 pb-4) */}
          <div className="px-[20px] pb-[16px] flex items-center gap-[8px] overflow-x-auto no-scrollbar shrink-0">
            {FILTER_PILLS.map((pill) => {
              const active = activeFilter === pill;
              return (
                <button
                  key={pill}
                  type="button"
                  onClick={() => setActiveFilter(pill)}
                  className={`shrink-0 h-[32px] px-[14px] rounded-full text-[12.5px] transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-black font-semibold'
                      : 'bg-[#1a2236] hover:bg-[#232d45] text-[#cbd5e1] font-medium'
                  }`}
                >
                  {pill}
                </button>
              );
            })}
          </div>

          {/* Body: Optional Pinned Section + Empty Radar State OR Notification Feed (matches live my.xm.com/member) */}
          <div className="flex-1 flex flex-col min-h-0 overflow-y-auto xm-scroll-container">
            {pinnedNotifications.length > 0 && (
              <div className="px-[20px] pb-[14px] shrink-0">
                <div className="flex items-center justify-between mb-[8px]">
                  <span className="text-[12.5px] font-semibold text-[#94a3b8]">Pinned</span>
                  {unreadCount > 0 && regularNotifications.length === 0 && (
                    <button
                      type="button"
                      onClick={() => markAllRead()}
                      className="text-[12px] text-[#2e90fa] hover:text-[#53b1fd] font-medium cursor-pointer"
                    >
                      Mark as read
                    </button>
                  )}
                </div>
                <div className="space-y-[8px]">
                  {pinnedNotifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => markRead(item.id)}
                      className={`w-full text-left rounded-[14px] p-[14px] border transition-colors cursor-pointer ${
                        item.read
                          ? 'bg-[#161e31] border-[#1f2940] hover:bg-[#1c263e]'
                          : 'bg-[#1a243b] border-[#2e90fa]/40 hover:bg-[#202d49]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-[8px]">
                        <div className="flex items-center gap-[6px]">
                          <svg
                            viewBox="0 0 16 16"
                            className="w-[16px] h-[16px] text-[#94a3b8] shrink-0 block"
                            fill="none"
                            aria-hidden="true"
                          >
                            <path
                              fillRule="evenodd"
                              clipRule="evenodd"
                              d="M11.5931 2.64238C11.4329 2.71465 11.2161 2.83233 10.882 3.01442C9.90037 3.54955 8.56662 4.16322 7.33342 4.30334V9.02901C8.56662 9.16912 9.90037 9.78279 10.882 10.3179C11.2161 10.5 11.4329 10.6177 11.5931 10.69C11.6143 10.6995 11.6329 10.7075 11.6489 10.7141C11.6504 10.7004 11.6519 10.6849 11.6533 10.6675C11.6662 10.5044 11.6667 10.2751 11.6667 9.91531V3.41703C11.6667 3.05723 11.6662 2.8279 11.6533 2.66487C11.6519 2.64741 11.6504 2.63192 11.6489 2.61825C11.6329 2.62484 11.6143 2.63279 11.5931 2.64238ZM13.0001 3.74051V3.39026C13.0001 3.06509 13.0001 2.78174 12.9824 2.55926C12.9657 2.34877 12.9272 2.05689 12.7512 1.81088C12.5272 1.49774 12.211 1.31001 11.8288 1.2632C11.5235 1.2258 11.2396 1.33908 11.0447 1.42703C10.8329 1.52258 10.5714 1.66517 10.2669 1.83116L10.2439 1.84373C9.13727 2.44696 7.82749 2.9995 6.83341 2.9995H4.33341C2.30837 2.9995 0.666747 4.64113 0.666748 6.66617C0.666749 7.81645 1.19642 8.84301 2.02517 9.51527L3.06975 13.6936C3.07151 13.7006 3.07324 13.7076 3.07496 13.7144C3.09927 13.8118 3.12038 13.8964 3.14683 13.9745C3.40273 14.73 4.08308 15.2612 4.87809 15.3262C4.96028 15.3329 5.04742 15.3329 5.14779 15.3328C5.15489 15.3328 5.16205 15.3328 5.16928 15.3328C5.17855 15.3328 5.18772 15.3328 5.19681 15.3328C5.32176 15.3329 5.42916 15.3329 5.52648 15.3235C6.4784 15.2312 7.23175 14.4778 7.32408 13.5259C7.33352 13.4286 7.33347 13.3212 7.33342 13.1962C7.33342 13.1872 7.33342 13.178 7.33342 13.1687V10.3733C8.24199 10.5112 9.31457 10.982 10.2439 11.4886L10.2669 11.5012C10.5714 11.6672 10.8329 11.8098 11.0447 11.9053C11.2396 11.9933 11.5235 12.1065 11.8288 12.0691C12.211 12.0223 12.5272 11.8346 12.7512 11.5215C12.9272 11.2755 12.9657 10.9836 12.9824 10.7731C13.0001 10.5506 13.0001 10.2673 13.0001 9.94208V9.59183C14.3361 9.28868 15.3334 8.0939 15.3334 6.66617C15.3334 5.23845 14.3361 4.04366 13.0001 3.74051ZM13.0001 5.13819V8.19416C13.5887 7.93697 14.0001 7.34961 14.0001 6.66617C14.0001 5.98273 13.5887 5.39537 13.0001 5.13819ZM6.00008 8.9995V4.33284H4.33341C3.04475 4.33284 2.00008 5.37751 2.00008 6.66617C2.00008 7.95484 3.04475 8.9995 4.33341 8.9995H6.00008ZM6.00008 10.3328V13.1687C6.00008 13.3368 5.9993 13.3732 5.99697 13.3972C5.96619 13.7145 5.71508 13.9656 5.39777 13.9964C5.37377 13.9987 5.33733 13.9995 5.16928 13.9995C5.03534 13.9995 5.00727 13.999 4.98677 13.9973C4.72177 13.9756 4.49499 13.7985 4.40969 13.5467C4.40309 13.5272 4.39576 13.5001 4.36327 13.3702L3.58481 10.2564C3.82649 10.3065 4.07688 10.3328 4.33341 10.3328H6.00008Z"
                              fill="currentColor"
                            />
                          </svg>
                          <span className="text-[11px] font-semibold text-[#94a3b8]">
                            {formatCategoryLabel(item.category)}
                          </span>
                          {!item.read && (
                            <span className="w-[7px] h-[7px] rounded-full bg-[#2e90fa] shrink-0" />
                          )}
                        </div>
                        <div className="flex items-center gap-[8px] text-[#94a3b8] shrink-0">
                          <svg
                            viewBox="0 0 16 16"
                            className="w-[16px] h-[16px] block"
                            fill="none"
                            aria-label="Pinned"
                          >
                            <path
                              fillRule="evenodd"
                              clipRule="evenodd"
                              d="M5.54937 0.66675C5.55816 0.66675 5.56696 0.666751 5.57579 0.666751L10.4512 0.66675C10.6923 0.666728 10.9163 0.666707 11.0998 0.683355C11.2917 0.700774 11.5312 0.742189 11.7523 0.888756C12.0452 1.0829 12.2496 1.38479 12.321 1.72881C12.375 1.98853 12.3245 2.22629 12.2694 2.41096C12.2167 2.58746 12.1335 2.79545 12.044 3.0193L11.3622 4.72362C11.3469 4.76188 11.3395 4.78056 11.3344 4.79428C11.3342 4.79461 11.3341 4.79492 11.334 4.79522C11.334 4.79554 11.334 4.79587 11.334 4.79621C11.3337 4.81086 11.3336 4.83096 11.3336 4.87217V6.29258C11.3336 6.36693 11.3337 6.40374 11.3348 6.43051C11.3348 6.43118 11.3349 6.43183 11.3349 6.43246C11.3352 6.43296 11.3356 6.43348 11.336 6.43403C11.3519 6.45559 11.3748 6.48441 11.4213 6.54246L12.4863 7.87378C12.6924 8.13128 12.8748 8.35931 13.0027 8.55272C13.1275 8.74161 13.2795 9.00896 13.2799 9.33198C13.2803 9.73803 13.0957 10.1222 12.7783 10.3755C12.5259 10.577 12.2222 10.6253 11.9967 10.6458C11.7658 10.6668 11.4737 10.6668 11.1439 10.6668L8.66695 10.6668L8.66695 14.6668C8.66695 15.0349 8.36848 15.3334 8.00029 15.3334C7.6321 15.3334 7.33362 15.0349 7.33362 14.6668V10.6668L4.85664 10.6668C4.52685 10.6668 4.23481 10.6668 4.0039 10.6458C3.77839 10.6253 3.47469 10.577 3.22223 10.3755C2.90489 10.1222 2.72027 9.73803 2.7207 9.33198C2.72105 9.00896 2.87303 8.74161 2.99791 8.55272C3.12578 8.35931 3.30822 8.13128 3.51425 7.87377L4.5793 6.54246C4.62574 6.48441 4.64864 6.45559 4.66454 6.43403C4.66494 6.43348 4.66532 6.43296 4.66569 6.43246C4.66572 6.43183 4.66575 6.43118 4.66577 6.43051C4.66683 6.40374 4.66695 6.36693 4.66695 6.29258V4.87217C4.66695 4.83096 4.66691 4.81086 4.66658 4.79621C4.66657 4.79587 4.66657 4.79554 4.66656 4.79522C4.66645 4.79492 4.66633 4.79461 4.66621 4.79428C4.66108 4.78056 4.65365 4.76188 4.63834 4.72362L3.96643 3.04383C3.96315 3.03563 3.95988 3.02746 3.95662 3.01931C3.86705 2.79545 3.78384 2.58746 3.73117 2.41096C3.67606 2.22629 3.62556 1.98853 3.67953 1.72881C3.75102 1.38479 3.95541 1.0829 4.24828 0.888756C4.46938 0.742189 4.70888 0.700774 4.90081 0.683355C5.08425 0.666707 5.30827 0.666728 5.54937 0.66675ZM11.1143 9.33342C11.4828 9.33342 11.713 9.33276 11.8761 9.31795C11.8875 9.31691 11.898 9.31583 11.9077 9.31475C11.9025 9.30651 11.8968 9.29762 11.8904 9.28805C11.8001 9.15149 11.6569 8.97131 11.4266 8.68354L10.3801 7.37539C10.3743 7.36807 10.3682 7.36057 10.3621 7.35288C10.2944 7.26874 10.2092 7.16276 10.1463 7.0395C10.0916 6.93252 10.0517 6.81864 10.0275 6.70095C9.99968 6.56537 10 6.4294 10.0002 6.32145C10.0003 6.31158 10.0003 6.30196 10.0003 6.29258V4.87217C10.0003 4.86701 10.0003 4.8617 10.0003 4.85627C10.0002 4.79623 10.0001 4.72059 10.009 4.64327C10.0167 4.57603 10.0295 4.50947 10.0473 4.44418C10.0678 4.36909 10.096 4.2989 10.1183 4.24318C10.1204 4.23814 10.1223 4.23322 10.1243 4.22843L10.7962 2.54864C10.8989 2.29177 10.9585 2.14097 10.9917 2.0297C10.9935 2.02374 10.9951 2.01816 10.9966 2.01294C10.9912 2.01237 10.9854 2.01179 10.9792 2.01123C10.8636 2.00074 10.7014 2.00008 10.4248 2.00008H5.57579C5.29913 2.00008 5.13698 2.00074 5.02133 2.01123C5.01514 2.01179 5.00936 2.01237 5.00396 2.01294C5.00543 2.01816 5.00705 2.02374 5.00883 2.0297C5.04203 2.14097 5.10165 2.29177 5.2044 2.54864L5.87631 4.22843C5.87823 4.23322 5.88021 4.23814 5.88223 4.24318C5.9046 4.2989 5.93278 4.3691 5.95327 4.44418C5.97108 4.50948 5.9839 4.57603 5.99161 4.64327C6.00047 4.72059 6.00038 4.79623 6.0003 4.85628C6.00029 4.86171 6.00029 4.86701 6.00029 4.87217V6.29258C6.00029 6.30196 6.00031 6.31158 6.00033 6.32145C6.00058 6.4294 6.00089 6.56537 5.97306 6.70095C5.94891 6.81864 5.90896 6.93252 5.85431 7.0395C5.79134 7.16276 5.70616 7.26873 5.63852 7.35288C5.63235 7.36057 5.62631 7.36807 5.62046 7.37539L4.57394 8.68354C4.34372 8.97131 4.20043 9.15149 4.11014 9.28805C4.10382 9.29762 4.09808 9.30651 4.09288 9.31475C4.10256 9.31583 4.11309 9.31691 4.12451 9.31795C4.28755 9.33276 4.51776 9.33342 4.88629 9.33342H11.1143Z"
                              fill="currentColor"
                            />
                          </svg>
                          <svg
                            viewBox="0 0 24 24"
                            className="w-[18px] h-[18px] block"
                            fill="none"
                            aria-hidden="true"
                          >
                            <path
                              fillRule="evenodd"
                              clipRule="evenodd"
                              d="M3 12C3 10.8954 3.89543 10 5 10C6.10457 10 7 10.8954 7 12C7 13.1046 6.10457 14 5 14C3.89543 14 3 13.1046 3 12ZM10 12C10 10.8954 10.8954 10 12 10C13.1046 10 14 10.8954 14 12C14 13.1046 13.1046 14 12 14C10.8954 14 10 13.1046 10 12ZM17 12C17 10.8954 17.8954 10 19 10C20.1046 10 21 10.8954 21 12C21 13.1046 20.1046 14 19 14C17.8954 14 17 13.1046 17 12Z"
                              fill="currentColor"
                            />
                          </svg>
                        </div>
                      </div>
                      <div className="mt-[6px] text-[13.5px] font-semibold text-white leading-[19px]">
                        {item.title}
                      </div>
                      <p className="mt-[4px] mb-0 text-[12px] leading-[17px] text-[#94a3b8]">
                        {item.body}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {regularNotifications.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center px-[28px] py-[28px] text-center">
                {/* Exact XM Concentric Radar Rings Empty State */}
                <svg
                  viewBox="0 0 132 132"
                  className="w-[126px] h-[126px] shrink-0"
                  fill="none"
                  aria-hidden="true"
                >
                  <defs>
                    <radialGradient id="xm-notif-radar-glow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#1e2942" stopOpacity="0.45" />
                      <stop offset="68%" stopColor="#172036" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#101729" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  <circle cx="66" cy="66" r="62" fill="url(#xm-notif-radar-glow)" />
                  <circle cx="66" cy="66" r="54" stroke="#1f2940" strokeWidth="1.4" />
                  <circle
                    cx="66"
                    cy="66"
                    r="41"
                    stroke="#475569"
                    strokeOpacity="0.85"
                    strokeWidth="1.35"
                  />
                  <circle
                    cx="66"
                    cy="66"
                    r="27"
                    stroke="#334155"
                    strokeOpacity="0.95"
                    strokeWidth="1.25"
                  />
                </svg>

                <p className="mt-[22px] mb-0 text-[13px] leading-[20px] text-[#8e9bb0] max-w-[260px]">
                  You&apos;re all caught up! We&apos;ll notify you here when there&apos;s something
                  new.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setRightDrawer(null);
                    navigate('markets');
                  }}
                  className="mt-[20px] h-[42px] px-[20px] rounded-[10px] bg-transparent hover:bg-[#1a2236] border border-[#303c56] text-white text-[13px] font-semibold transition-colors cursor-pointer"
                >
                  Explore Instruments
                </button>

                {caughtUpDismissed && notifications.some((n) => !n.pinned) && (
                  <button
                    type="button"
                    onClick={() => setCaughtUpDismissed(false)}
                    className="mt-[14px] text-[12px] text-[#2e90fa] hover:text-[#53b1fd] cursor-pointer"
                  >
                    Show recent history
                  </button>
                )}
              </div>
            ) : (
              <div className="flex-1 flex flex-col">
                <div className="px-[20px] pb-[10px] flex items-center justify-between text-[12px] shrink-0">
                  <span className="text-[#8e9bb0] tabular-nums">
                    {regularNotifications.length}{' '}
                    {regularNotifications.length === 1 ? 'notification' : 'notifications'}
                  </span>
                  <button
                    type="button"
                    onClick={handleMarkAllCaughtUp}
                    className="text-[#2e90fa] hover:text-[#53b1fd] font-medium cursor-pointer"
                  >
                    Mark all as read
                  </button>
                </div>

                <div className="px-[20px] pb-[24px] space-y-[8px]">
                  {regularNotifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => markRead(item.id)}
                      className={`w-full text-left rounded-[14px] p-[14px] border transition-colors cursor-pointer ${
                        item.read
                          ? 'bg-[#161e31] border-[#1f2940] hover:bg-[#1c263e]'
                          : 'bg-[#1a243b] border-[#2e90fa]/40 hover:bg-[#202d49]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-[8px]">
                        <div className="flex items-center gap-[6px]">
                          {!item.read && (
                            <span className="w-[7px] h-[7px] rounded-full bg-[#2e90fa] shrink-0" />
                          )}
                          <span className="text-[10.5px] font-semibold uppercase tracking-wide text-[#8e9bb0]">
                            {formatCategoryLabel(item.category)}
                          </span>
                        </div>
                        <span className="text-[11px] text-[#64758b] tabular-nums shrink-0">
                          {item.time}
                        </span>
                      </div>
                      <div className="mt-[6px] text-[13.5px] font-semibold text-white leading-[19px]">
                        {item.title}
                      </div>
                      <p className="mt-[4px] mb-0 text-[12px] leading-[17px] text-[#94a3b8]">
                        {item.body}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </aside>
  );
};
