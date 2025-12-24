// components/Notifications.tsx
'use client';
import React, { useEffect, useState } from 'react';

export type Notification = {
  id: string;
  type: 'success' | 'warning' | 'error' | 'info';
  title: string;
  message: string;
  time: string;
  read: boolean;
};

type Props = {
  onUnreadCountChange?: (count: number) => void;
  className?: string;
};

export default function Notifications({ onUnreadCountChange, className = '' }: Props) {
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: '1',
      type: 'success',
      title: 'Swap Completed',
      message: 'Your swap of 100 USDT to 100.05 USDC has been completed successfully.',
      time: '2 minutes ago',
      read: false,
    },
    {
      id: '2',
      type: 'info',
      title: 'Deposit Received',
      message: 'Your deposit of $1,000 has been received and added to your balance.',
      time: '1 hour ago',
      read: false,
    },
    {
      id: '3',
      type: 'warning',
      title: 'Withdrawal Processing',
      message: 'Your withdrawal of $500 is being processed. Expected arrival: 1-2 business days.',
      time: '3 hours ago',
      read: true,
    },
    {
      id: '4',
      type: 'success',
      title: 'Vault Investment',
      message: 'You successfully invested 5,000 USDT in Stable Yield Vault.',
      time: '1 day ago',
      read: true,
    },
  ]);

  useEffect(() => {
    const unread = notifications.filter((n) => !n.read).length;
    onUnreadCountChange?.(unread);
  }, [notifications, onUnreadCountChange]);

  const getIcon = (type: Notification['type']) => {
    switch (type) {
      case 'success':
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="shrink-0">
            <circle cx="10" cy="10" r="9" stroke="#00d37b" strokeWidth="2" />
            <path d="M6 10L9 13L14 7" stroke="#00d37b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );
      case 'warning':
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="shrink-0">
            <path d="M10 6V10M10 14H10.01" stroke="#ffa500" strokeWidth="2" strokeLinecap="round" />
            <circle cx="10" cy="10" r="9" stroke="#ffa500" strokeWidth="2" />
          </svg>
        );
      case 'error':
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="shrink-0">
            <circle cx="10" cy="10" r="9" stroke="#ff4444" strokeWidth="2" />
            <path d="M7 7L13 13M13 7L7 13" stroke="#ff4444" strokeWidth="2" strokeLinecap="round" />
          </svg>
        );
      default:
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="shrink-0">
            <circle cx="10" cy="10" r="9" stroke="#5b8fff" strokeWidth="2" />
            <path d="M10 6V10M10 14H10.01" stroke="#5b8fff" strokeWidth="2" strokeLinecap="round" />
          </svg>
        );
    }
  };

  const getColor = (type: Notification['type']) => {
    switch (type) {
      case 'success':
        return '#00d37b';
      case 'warning':
        return '#ffa500';
      case 'error':
        return '#ff4444';
      default:
        return '#5b8fff';
    }
  };

  const markAsRead = (id: string) => {
    setNotifications((s) => s.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllAsRead = () => {
    setNotifications((s) => s.map((n) => ({ ...n, read: true })));
  };

  const deleteNotification = (id: string) => {
    setNotifications((s) => s.filter((n) => n.id !== id));
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div
      className={`bg-[#141414] rounded-2xl p-4 sm:p-6 border border-white/8 shadow-[0_8px_32px_rgba(0,0,0,0.4)] max-h-[600px] w-[360px] flex flex-col gap-5 ${className}`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h3 className="text-[20px] font-semibold text-[#d8e1f2]">Notifications</h3>
          {unreadCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-2 bg-gradient-to-r from-[#4a70e0] to-[#5b8fff] rounded-full text-xs font-bold text-white">
              {unreadCount}
            </span>
          )}
        </div>

        {unreadCount > 0 && (
          <button
            onClick={markAllAsRead}
            className="px-3 py-1 rounded-md bg-[rgba(74,112,224,0.1)] border border-[rgba(74,112,224,0.3)] text-[#5b8fff] text-sm font-medium hover:bg-[rgba(74,112,224,0.15)]"
          >
            Mark all as read
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto flex flex-col gap-3">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 gap-4 text-center text-[#9a9a9a]">
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none" className="opacity-30">
              <circle cx="32" cy="32" r="30" stroke="rgba(255,255,255,0.1)" strokeWidth="2" />
              <path d="M32 20V32L40 40" stroke="rgba(255,255,255,0.3)" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <p className="text-sm">No notifications</p>
          </div>
        ) : (
          notifications.map((notif) => (
            <div
              key={notif.id}
              onClick={() => markAsRead(notif.id)}
              className={`relative flex items-start gap-3 p-4 rounded-xl border transition-all duration-200 cursor-pointer
                ${notif.read ? 'opacity-70 bg-[#1a1a1a] border-white/8' : 'bg-gradient-to-r from-[rgba(74,112,224,0.08)] to-[rgba(74,112,224,0.03)] border-[rgba(74,112,224,0.2)] hover:shadow-[0_6px_18px_rgba(74,112,224,0.06)]'}
                hover:-translate-y-0.5`}
            >
              <div className="flex-shrink-0 mt-1" style={{ color: getColor(notif.type) }}>
                {getIconForMap(notif.type)}
              </div>

              <div className="flex-1 min-w-0 flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-semibold text-[#d8e1f2] truncate">{notif.title}</h4>
                  {!notif.read && <span className="w-2 h-2 rounded-full bg-gradient-to-r from-[#4a70e0] to-[#5b8fff]" />}
                </div>

                <p className="text-sm text-[#9a9a9a] truncate">{notif.message}</p>
                <span className="text-xs text-[#6a6a6a]">{notif.time}</span>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deleteNotification(notif.id);
                }}
                className="w-7 h-7 flex items-center justify-center rounded-md text-[#9a9a9a] hover:bg-white/5 hover:text-[#ff4444] transition-opacity opacity-0 group-hover:opacity-100"
                aria-label="delete notification"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M12 4L4 12M4 4L12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/**
 * Helper to re-create the icon markup (kept separate to avoid TS JSX repetition)
 * We'll return the same SVGs as the original component.
 */
function getIconForMap(type: Notification['type']) {
  switch (type) {
    case 'success':
      return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="shrink-0">
          <circle cx="10" cy="10" r="9" stroke="#00d37b" strokeWidth="2" />
          <path d="M6 10L9 13L14 7" stroke="#00d37b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'warning':
      return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="shrink-0">
          <path d="M10 6V10M10 14H10.01" stroke="#ffa500" strokeWidth="2" strokeLinecap="round" />
          <circle cx="10" cy="10" r="9" stroke="#ffa500" strokeWidth="2" />
        </svg>
      );
    case 'error':
      return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="shrink-0">
          <circle cx="10" cy="10" r="9" stroke="#ff4444" strokeWidth="2" />
          <path d="M7 7L13 13M13 7L7 13" stroke="#ff4444" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="shrink-0">
          <circle cx="10" cy="10" r="9" stroke="#5b8fff" strokeWidth="2" />
          <path d="M10 6V10M10 14H10.01" stroke="#5b8fff" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}
