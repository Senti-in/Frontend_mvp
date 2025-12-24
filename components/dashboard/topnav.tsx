'use client';
import React, { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Notifications from '../ui/NotificationsPanel';
import { imgAvatarImage40, imgCLockIcon } from '@/constants/images';
import { useWalletContext } from '@/context/WalletContext';
import { shortenAddress } from '@/lib/helpers';
import { useAuth } from '@/context/AuthContext';
import Image from 'next/image';

type Props = {
  onSettingsClick?: () => void;
};

const getSrc = (img: any) => (img && (img.src ?? img)) || '';

export default function Header({ onSettingsClick }: Props) {
  const {user} = useAuth()
  const { pubKey } = useWalletContext();
  const pathname = usePathname() ?? '/dashboard';
  const router = useRouter();

  // show back button when pathname is /settings or /activity (exact)
  // but we will also respect the hash (e.g. /settings#security)
  const [currentHash, setCurrentHash] = useState<string>('');
  useEffect(() => {
    if (typeof window === 'undefined') return;
    setCurrentHash(window.location.hash.replace('#', ''));
    const onHash = () => setCurrentHash(window.location.hash.replace('#', ''));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Determine whether to show back button
  const showBackButton = pathname === '/settings' || pathname === '/activity';

  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // refs for outside click detection
  const notifButtonRef = useRef<HTMLButtonElement | null>(null);
  const notifPanelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        isNotificationsOpen &&
        notifPanelRef.current &&
        notifButtonRef.current &&
        !notifPanelRef.current.contains(target) &&
        !notifButtonRef.current.contains(target)
      ) {
        setIsNotificationsOpen(false);
      }
    }

    if (isNotificationsOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    } else {
      document.removeEventListener('mousedown', handleClickOutside);
    }

    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isNotificationsOpen]);

  const handleSettingsClick = () => {
    if (onSettingsClick) onSettingsClick();
    router.push('/settings');
  };

  // Back button behaviour:
  // - When on /settings and hash exists -> clear hash (go back to settings list)
  // - Otherwise -> go back to dashboard
  const handleBack = () => {
    if (pathname === '/settings' && currentHash) {
      // remove hash without adding history entry
      if (typeof window !== 'undefined') {
        window.history.replaceState(null, '', '/settings');
        // also update our state so UI re-renders quickly
        setCurrentHash('');
        // dispatch an event so components listening to hashchange react
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      }
      return;
    }
    // default: go back to dashboard
    router.push('/dashboard');
  };

  const handleClockClick = () => {
    router.push('/activity');
  };

  // Header title when on /settings: if there is a hash (security/preferences/support) show that,
  // otherwise show "Settings". For activity path show "Recent Activity".
  const headerTitle =
    pathname === '/settings' ? (currentHash ? capitalize(currentHash) : 'Settings') : pathname === '/activity' ? 'Recent Activity' : '';

  function capitalize(s: string) {
    if (!s) return s;
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  return (
    <header className="w-full py-3 px-4 md:px-6 flex items-center justify-between">
      {/* left side */}
      <div className="flex items-center gap-4 w-full max-w-[420px]">
        {showBackButton ? (
          <div className='flex justify-center items-center md:gap-3'>
            <button
              onClick={handleBack}
              className="flex items-center cursor-pointer gap-3 px-3 md:px-4 py-2 md:bg-[rgba(255,255,255,0.06)] backdrop-blur rounded-lg md:border border-[rgba(255,255,255,0.12)] text-[rgba(255,255,255,0.8)] hover:bg-[rgba(255,255,255,0.1)] hover:border-[rgba(255,255,255,0.18)] transition-transform shadow-sm"
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="flex-shrink-0">
                <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {/* On mobile show only the title; on md keep the label for clarity */}
              <span className="font-medium text-sm max-md:hidden">Back to Dashboard</span>
            </button>
            <span className="font-semibold text-xl md:hidden text-[rgba(255,255,255,0.8)] ml-2">{ headerTitle || 'Back'}</span>
          </div>
        ) : (
          <>
            <div className="relative h-10 w-10 md:w-14 md:h-14 flex-shrink-0 transform transition-transform hover:scale-[1.05]">
              <Image
                src={user?.profileImage as string}
                alt="Avatar"
                width={96}
                height={96}
                className="rounded-full border-2 border-[rgba(74,112,224,0.4)] object-cover"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <h2 className="text-white font-semibold lg:text-xl leading-5">{user?.name}</h2>
              <p className="text-slate-300 text-xs font-semibold lg:text-sm leading-5">{shortenAddress(pubKey as string)}</p>
            </div>
          </>
        )}
      </div>

      {/* right side actions */}
      <div className={`items-center gap-2 md:gap-3 flex-shrink-0 relative ml-auto ${showBackButton ? "hidden md:flex" : "flex"}`}>
        {/* Settings - icon only on mobile, icon + label on md+ */}
        <button
          onClick={handleSettingsClick}
          className="flex items-center gap-2 px-3 py-2 md:bg-[rgba(255,255,255,0.05)] md:border border-[rgba(255,255,255,0.08)] rounded-lg text-[rgba(255,255,255,0.85)] hover:bg-[rgba(255,255,255,0.08)] hover:border-[rgba(255,255,255,0.12)] transition"
          aria-label="Settings"
        >
          <svg
            width="22" height="22"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="1.8"
          >
            <path stroke-linecap="round" stroke-linejoin="round"
              d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.893 3.31.873 2.417 2.416a1.724 1.724 0 001.065 2.574c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.893 1.543-.873 3.31-2.416 2.417a1.724 1.724 0 00-2.574 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.893-3.31-.873-2.417-2.416a1.724 1.724 0 00-1.065-2.574c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.893-1.543.873-3.31 2.416-2.417.996.576 2.248.05 2.573-1.065z"
            />
            <circle cx="12" cy="12" r="3" stroke-width="1.8" />
          </svg>

          <span className="hidden md:inline text-sm font-medium">Settings</span>
        </button>

        {/* Clock icon - mobile only */}
        <button
          onClick={handleClockClick}
          aria-label="Activity"
          className="md:hidden flex items-center justify-center py-2 px-3 rounded-lg hover:bg-[rgba(255,255,255,0.08)] transition"
        >
          <img src={getSrc(imgCLockIcon)} alt="Activity" className="w-4.5 h-4.5" />
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            ref={notifButtonRef}
            onClick={() => setIsNotificationsOpen((s) => !s)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg md:border md:bg-[rgba(255,255,255,0.05)] border-[rgba(255,255,255,0.08)] transition
              ${isNotificationsOpen ? 'bg-[rgba(74,112,224,0.15)] border-[rgba(74,112,224,0.4)] text-[#5b8fff]' : 'text-[rgba(255,255,255,0.85)] hover:bg-[rgba(255,255,255,0.08)] hover:border-[rgba(255,255,255,0.12)]'}
            `}
            aria-label="Notifications"
          >
            <div className="relative flex items-center justify-center w-5 h-5">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="flex-shrink-0">
                <path d="M7.5 15.8333H12.5M15 11.6667V7.5C15 5.01472 12.9853 3 10.5 3C8.01472 3 6 5.01472 6 7.5V11.6667L4.16667 13.5V15H16.8333V13.5L15 11.6667Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M10 3.33333V2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>

              {unreadCount > 0 && (
                <span
                  className="absolute -top-1 -right-2 min-w-[18px] h-4 py-1 flex items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ background: 'linear-gradient(135deg,#ff4444,#ff6666)', border: '2px solid #141414', boxShadow: '0 2px 8px rgba(255,68,68,0.4)' }}
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </div>

            {/* label hidden on mobile */}
            <span className="hidden md:inline text-sm">Notifications</span>
          </button>

          {/* Notifications panel */}
          {isNotificationsOpen && (
            <div
              ref={notifPanelRef}
              className="absolute right-0 mt-3 z-50"
              style={{ transformOrigin: 'top right' }}
            >
              <Notifications onUnreadCountChange={(c) => setUnreadCount(c)} className="shadow-xl" />
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
