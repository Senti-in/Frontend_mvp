// components/Settings.tsx
"use client"
import React, { useEffect, useState } from 'react';
import { imgAvatarImage40 } from '@/constants/images';
import { useWalletContext } from '@/context/WalletContext';
import { shortenAddress } from '@/lib/helpers';
import { useAuth } from '@/context/AuthContext';
import Image from 'next/image';

export default function Settings() {
  const { user, logout } = useAuth();
  const { revealPrivateKey } = useWalletContext();
  const [activeTab, setActiveTab] = useState<'security' | 'preferences' | 'support'>('security');
  const [showSeedPhrase, setShowSeedPhrase] = useState(false);

  const [privateKeyValue, setPrivateKeyValue] = useState<string | null>(null);
  const [privateKeyType, setPrivateKeyType] = useState<string | null>(null);
  const [showPrivateKey, setShowPrivateKey] = useState(false);
  const [autoHideTimer, setAutoHideTimer] = useState<number | null>(null);

  // mobile "page" state: null = show main list, otherwise show that section as full screen
  const [mobilePage, setMobilePage] = useState<null | 'security' | 'preferences' | 'support'>(null);

  // simple local toggles (these mimic the original unchecked/checked toggles)
  const [biometricEnabled, setBiometricEnabled] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);

  // inside Recent Settings component (near other useEffect hooks / state)
// 1) on mount: read hash and listen for future hash changes
useEffect(() => {
  if (typeof window === 'undefined') return;

  const initial = window.location.hash.replace('#', '');
  if (initial === 'security' || initial === 'preferences' || initial === 'support') {
    setMobilePage(initial as 'security' | 'preferences' | 'support');
    setActiveTab(initial as 'security' | 'preferences' | 'support');
  }

  const onHash = () => {
    const h = window.location.hash.replace('#', '');
    if (h === '') {
      setMobilePage(null);
    } else if (h === 'security' || h === 'preferences' || h === 'support') {
      setMobilePage(h as 'security' | 'preferences' | 'support');
      setActiveTab(h as 'security' | 'preferences' | 'support');
    }
  };

  window.addEventListener('hashchange', onHash);
  return () => window.removeEventListener('hashchange', onHash);
}, []);

// 2) whenever mobilePage changes, update URL hash without creating history entries
useEffect(() => {
  if (typeof window === 'undefined') return;
  if (mobilePage) {
    // set hash (replaceState avoids flooding history)
    window.history.replaceState(null, '', `/settings#${mobilePage}`);
    // optionally fire a hashchange so header/listeners react immediately
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    // clear hash
    window.history.replaceState(null, '', '/settings');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }
}, [mobilePage]);

async function handleTogglePrivateKey() {
  if (showPrivateKey) {
    // hide
    setShowPrivateKey(false);
    setPrivateKeyValue(null);
    setPrivateKeyType(null);
    if (autoHideTimer) {
      window.clearTimeout(autoHideTimer);
      setAutoHideTimer(null);
    }
    return;
  }

  // reveal using default passphrase (no prompt)
  try {
    const result = await revealPrivateKey(); // no arg -> uses DEFAULT_PASSPHRASE inside context
    if (!result || result.type === 'none' || !result.value) {
      alert('Could not reveal private key.');
      return;
    }

    setPrivateKeyType(result.type);
    setPrivateKeyValue(result.value);
    setShowPrivateKey(true);

    // auto-hide in 30s
    const tid = window.setTimeout(() => {
      setShowPrivateKey(false);
      setPrivateKeyValue(null);
      setPrivateKeyType(null);
      setAutoHideTimer(null);
    }, 30_000);
    setAutoHideTimer(tid);
  } catch (err) {
    console.error('reveal error', err);
    alert('Failed to reveal private key.');
  }
} 


  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      // Could show toast here
    } catch (e) {
      console.error('Copy failed', e);
    }
  };

  const SettingsHeader = () => {
    return (
      <div className='px-3 flex items-center gap-3 pb-5 w-fit'>
        <div className=''>
          <Image
            src={user?.profileImage as string}
            alt="Avatar"
            width={56}
            height={56}
            className="rounded-full border-2 border-[rgba(74,112,224,0.4)] object-cover"
          />
        </div>
        <div>
          <p className='text-lg'>{user?.name}</p>
          <p className='text-sm text-slate-300 truncate max-w-[200px] md:max-w-[190px]'>{user?.email}</p>
        </div>
      </div>
    )
  }

  const LogOutButton = () => {
    return (
      <div className='w-full'>
        <button onClick={()=>logout()} className='px-4 py-3 text-sm text-red-500 bg-red-900/5 border border-red-500/20 rounded-xl w-full'>
          Logout
        </button>
      </div>
    )
  }


  const TabButton: React.FC<{ id: typeof activeTab; label: string }> = ({ id, label }) => {
    const active = activeTab === id;
    return (
      <button
        onClick={() => setActiveTab(id)}
        className={`relative w-full text-left px-4 py-3 rounded-lg transition-all duration-200 flex items-center
          ${active ? 'bg-[#1a1a1a] border border-white/8 text-white font-semibold' : 'text-white/70 hover:bg-white/3'}
        `}
      >
        {/* left indicator */}
        {active && (
          <span
            aria-hidden
            className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-tr rounded-br"
            style={{ background: 'linear-gradient(180deg,#4a70e0,#5b8fff)' }}
          />
        )}
        <span className="ml-3">{label}</span>
      </button>
    );
  };

  const OptionRow: React.FC<{
    icon?: React.ReactNode;
    title: string;
    subtitle?: string;
    action?: React.ReactNode;
    onClick?: () => void;
  }> = ({ icon, title, subtitle, action, onClick }) => {
    return (
      <div
        onClick={onClick}
        className="relative flex items-center gap-4 p-4 rounded-xl bg-[#1a1a1a] hover:bg-[#202020] transition-transform transform-gpu hover:-translate-y-0.5 cursor-pointer"
      >
        <div className="w-10 h-10 flex items-center justify-center rounded-full bg-white/5 text-white/90">
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-[#d8e1f2] truncate">{title}</div>
          {subtitle && <div className="text-xs text-white/60">{subtitle}</div>}
        </div>
        <div className="flex-shrink-0 text-white/70">
          {action}
        </div>
      </div>
    );
  };

  /* ---------- Mobile helpers ---------- */
  const MobileHeader: React.FC<{ title: string; onBack?: () => void }> = ({ title, onBack }) => (
    <div className="w-full bg-[#0f0f0f] border-b border-white/6 p-3 flex items-center gap-3">
      <button
        onClick={onBack}
        className="w-9 h-9 rounded-md flex items-center justify-center bg-[#141414] text-white/80"
        aria-label="Back"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <path d="M15 18L9 12L15 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
      <h2 className="text-base font-semibold text-[#d8e1f2]">{title}</h2>
    </div>
  );

  /* ---------- Desktop layout: original but wrapped in hidden on mobile ---------- */
  const DesktopLayout = (
    <div className='w-full'>  
      <div>
        
      </div>
      <div className="hidden lg:flex gap-6 w-full items-start mt-5">
        {/* Tabs */}
        <div className='w-[300px] flex-shrink-0'>
          <div>
            <SettingsHeader/>
          </div>
          <div className="w-full bg-[#141414] rounded-2xl p-2 border border-white/8">
            <div className="flex flex-col gap-2">
              <TabButton id="security" label="Security" />
              <TabButton id="preferences" label="Preferences" />
              <TabButton id="support" label="Support" />
            </div>
          </div>

          <div className='mt-10'>
            <LogOutButton/>
          </div>
        </div>

        {/* Panel */}
        <div className="flex-1 bg-[#141414] rounded-2xl p-7 border border-white/8 min-h-[320px]">
          {/* Security Panel */}
          {activeTab === 'security' && (
            <div className="flex flex-col gap-6 animate-fadeIn">
              <h2 className="text-lg font-bold text-[#d8e1f2]">Security</h2>

              <div className="flex flex-col gap-3">
                <OptionRow
                  icon={
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <path d="M17 7L16 8L18 10L16 12L17 13L19 11L21 13L22 12L20 10L22 8L21 7L19 9L17 7Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M10 9V7C10 6.46957 10.2107 5.96086 10.5858 5.58579C10.9609 5.21071 11.4696 5 12 5C12.5304 5 13.0391 5.21071 13.4142 5.58579C13.7893 5.96086 14 6.46957 14 7V9H15C15.5304 9 16.0391 9.21071 16.4142 9.58579C16.7893 9.96086 17 10.4696 17 11V19C17 19.5304 16.7893 20.0391 16.4142 20.4142C16.0391 20.7893 15.5304 21 15 21H9C8.46957 21 7.96086 20.7893 7.58579 20.4142C7.21071 20.0391 7 19.5304 7 19V11C7 10.4696 7.21071 9.96086 7.58579 9.58579C7.96086 9.21071 8.46957 9 9 9H10Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  }
                  title="Backup Wallet"
                  subtitle="Secure your recovery phrase"
                  action={
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M6 12L10 8L6 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  }
                />

                <OptionRow
                  icon={
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <path d="M18 11H6C4.9 11 4 11.9 4 13V20C4 21.1 4.9 22 6 22H18C19.1 22 20 21.1 20 20V13C20 11.9 19.1 11 18 11ZM18 20H6V13H18V20ZM18 7V4C18 2.9 17.1 2 16 2H8C6.9 2 6 2.9 6 4V7H8V4H16V7H18Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  }
                  title="Change PIN"
                  subtitle="Update your security PIN"
                  action={
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M6 12L10 8L6 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  }
                />

                <OptionRow
                  icon={
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <path d="M12 2C10.5 2 9 2.5 8 3.5C7 4.5 6.5 6 6.5 7.5V10C6.5 11 7 12 7.5 12.5C8 13 8.5 13 9 12.5C9.5 12 10 11.5 10.5 11.5C11 11.5 11.5 12 12 12.5C12.5 13 13 13 13.5 12.5C14 12 14.5 11 14.5 10V7.5C14.5 6 14 4.5 13 3.5C12 2.5 10.5 2 12 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M12 12.5C12.5 13 13 13.5 13.5 14C14 14.5 14.5 15 14.5 15.5V18C14.5 19 14 20 13 20.5C12 21 10.5 21 9.5 20.5C8.5 20 8 19 8 18V15.5C8 15 8.5 14.5 9 14C9.5 13.5 10 13 10.5 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M10 7.5C10 7.5 10.5 7 11 7C11.5 7 12 7.5 12 7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M10 15.5C10 15.5 10.5 15 11 15C11.5 15 12 15.5 12 15.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  }
                  title="Biometric Login"
                  subtitle="Use fingerprint or face ID"
                  action={
                    <label className="relative inline-block w-12 h-7">
                      <input
                        type="checkbox"
                        checked={biometricEnabled}
                        onChange={() => setBiometricEnabled((s) => !s)}
                        className="sr-only"
                      />
                      <span
                        className={`block w-full h-full rounded-full transition-colors duration-200 ${biometricEnabled ? 'bg-gradient-to-r from-[#4a70e0] to-[#5b8fff]' : 'bg-white/10'}`}
                      />
                      <span
                        className={`absolute left-1 top-1 w-5 h-5 bg-white rounded-full shadow transform transition-transform duration-200 ${biometricEnabled ? 'translate-x-5' : 'translate-x-0'}`}
                      />
                    </label>
                  }
                />
              </div>

              {/* Seed Phrase */}
              <div className="border-t border-white/8 pt-6" />

              {/* <div className="bg-[#1a1a1a] p-4 rounded-xl border border-white/8">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 flex items-center justify-center rounded-full bg-white/5">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                        <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM12 20C7.59 20 4 16.41 4 12C4 7.59 7.59 4 12 4C16.41 4 20 7.59 20 12C20 16.41 16.41 20 12 20Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M12 6V12L16 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#d8e1f2]">Seed Phrase</div>
                      <div className="text-xs text-white/60">Your recovery phrase (12 words)</div>
                    </div>
                  </div>

                  <button
                    onClick={() => setShowSeedPhrase((s) => !s)}
                    className="px-3 py-1.5 rounded-md bg-[rgba(74,112,224,0.1)] border border-[rgba(74,112,224,0.3)] text-[#5b8fff] font-semibold"
                  >
                    {showSeedPhrase ? 'Hide' : 'Show'}
                  </button>
                </div>


                {showSeedPhrase && (
                  <div className="mt-4 space-y-3">
                    <div className="grid grid-cols-3 gap-3">
                      {seedWords.map((w, i) => (
                        <div key={i} className="flex items-center gap-3 p-3 rounded-md bg-white/5 border border-white/8">
                          <span className="text-xs font-semibold text-white/60 min-w-[20px]">{i + 1}</span>
                          <span className="text-sm text-[#d8e1f2] truncate">{w}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center gap-3 p-3 rounded-md bg-[rgba(255,165,0,0.08)] border border-[rgba(255,165,0,0.2)] text-sm text-[#ffa500]">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M8 1L15 13H1L8 1Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M8 6V9M8 11H8.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span>Never share your seed phrase with anyone</span>
                    </div>
                  </div>
                )}
              </div> */}

              {/* Private Key */}
              <div className="bg-[#1a1a1a] p-4 rounded-xl border border-white/8">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 flex items-center justify-center rounded-full bg-white/5">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                        <path d="M17 7L16 8L18 10L16 12L17 13L19 11L21 13L22 12L20 10L22 8L21 7L19 9L17 7Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M10 9V7C10 6.46957 10.2107 5.96086 10.5858 5.58579C10.9609 5.21071 11.4696 5 12 5C12.5304 5 13.0391 5.21071 13.4142 5.58579C13.7893 5.96086 14 6.46957 14 7V9H15C15.5304 9 16.0391 9.21071 16.4142 9.58579C16.7893 9.96086 17 10.4696 17 11V19C17 19.5304 16.7893 20.0391 16.4142 20.4142C16.0391 20.7893 15.5304 21 15 21H9C8.46957 21 7.96086 20.7893 7.58579 20.4142C7.21071 20.0391 7 19.5304 7 19V11C7 10.4696 7.21071 9.96086 7.58579 9.58579C7.96086 9.21071 8.46957 9 9 9H10Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#d8e1f2]">Private Key</div>
                      <div className="text-xs text-white/60">Your wallet private key</div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleTogglePrivateKey()}
                    className="px-3 py-1.5 rounded-md bg-[rgba(74,112,224,0.1)] border border-[rgba(74,112,224,0.3)] text-[#5b8fff] font-semibold"
                  >
                    {showPrivateKey ? 'Hide' : 'Show'}
                  </button>
                </div>

                {showPrivateKey && (
                  <div className="mt-4 space-y-3">
                    <div className="flex items-center gap-3 p-3 rounded-md bg-white/5 border border-white/8">
                      <code className="flex-1 text-sm font-mono text-[#d8e1f2] break-all">{privateKeyValue}</code>
                      <button
                        onClick={() => copyToClipboard(privateKeyValue ?? "")}
                        className="px-3 py-1 rounded-md bg-[rgba(74,112,224,0.1)] border border-[rgba(74,112,224,0.3)] text-[#5b8fff] text-sm font-semibold"
                      >
                        Copy
                      </button>
                    </div>

                    <div className="flex items-center gap-3 p-3 rounded-md bg-[rgba(255,165,0,0.08)] border border-[rgba(255,165,0,0.2)] text-sm text-[#ffa500]">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M8 1L15 13H1L8 1Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M8 6V9M8 11H8.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span>Never share your private key with anyone</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Preferences */}
          {activeTab === 'preferences' && (
            <div className="flex flex-col gap-6 animate-fadeIn">
              <h2 className="text-lg font-bold text-[#d8e1f2]">Preferences</h2>

              <div className="flex flex-col gap-3">
                <OptionRow
                  icon={
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <path d="M18 8H6C4.9 8 4 8.9 4 10V18C4 19.1 4.9 20 6 20H18C19.1 20 20 19.1 20 18V10C20 8.9 19.1 8 18 8Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M12 4V8M8 4H16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  }
                  title="Push Notifications"
                  subtitle="Transaction and AI tips"
                  action={
                    <label className="relative inline-block w-12 h-7">
                      <input
                        type="checkbox"
                        checked={pushNotifications}
                        onChange={() => setPushNotifications((s) => !s)}
                        className="sr-only"
                      />
                      <span className={`block w-full h-full rounded-full transition-colors duration-200 ${pushNotifications ? 'bg-gradient-to-r from-[#4a70e0] to-[#5b8fff]' : 'bg-white/10'}`} />
                      <span className={`absolute left-1 top-1 w-5 h-5 bg-white rounded-full shadow transform transition-transform duration-200 ${pushNotifications ? 'translate-x-5' : 'translate-x-0'}`} />
                    </label>
                  }
                />

                <OptionRow
                  icon={
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
                      <path d="M12 6V18M9 9H12C13.1046 9 14 9.89543 14 11C14 12.1046 13.1046 13 12 13H10C8.89543 13 8 13.8954 8 15C8 16.1046 8.89543 17 10 17H15" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                  }
                  title="Default Currency"
                  subtitle="Nigerian Naira (₦)"
                  action={
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M6 12L10 8L6 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  }
                />

                <OptionRow
                  icon={
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
                      <path d="M8 12C8 14.2091 9.79086 16 12 16C14.2091 16 16 14.2091 16 12C16 9.79086 14.2091 8 12 8C9.79086 8 8 9.79086 8 12Z" stroke="currentColor" strokeWidth="1.5" />
                      <path d="M2.59 9.5C3.79 6.5 6.5 4.5 9.5 4.5M14.5 4.5C17.5 4.5 20.21 6.5 21.41 9.5M21.41 14.5C20.21 17.5 17.5 19.5 14.5 19.5M9.5 19.5C6.5 19.5 3.79 17.5 2.59 14.5" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                  }
                  title="Language"
                  subtitle="English"
                  action={
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M6 12L10 8L6 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  }
                />
              </div>
            </div>
          )}

          {/* Support */}
          {activeTab === 'support' && (
            <div className="flex flex-col gap-6 animate-fadeIn">
              <h2 className="text-lg font-bold text-[#d8e1f2]">Support</h2>

              <div className="flex flex-col gap-3">
                <OptionRow
                  icon={
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
                      <path d="M9 9C9 8.5 9.5 8 10 8C10.5 8 11 8.5 11 9C11 9.5 10.5 10 10 10C9.5 10 9 9.5 9 9Z" stroke="currentColor" strokeWidth="1.5" />
                      <path d="M12 13V16" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                  }
                  title="Help Center"
                  action={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6 12L10 8L6 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                />

                <OptionRow
                  icon={
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <path d="M12 2C10.5 2 9 3.5 9 5V7C9 7.5 9.5 8 10 8H14C14.5 8 15 7.5 15 7V5C15 3.5 13.5 2 12 2Z" stroke="currentColor" strokeWidth="1.5" />
                      <path d="M18 10V14C18 15.5 17.5 17 16 18H8C6.5 17 6 15.5 6 14V10" stroke="currentColor" strokeWidth="1.5" />
                      <path d="M10 20H14M12 18V20" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                  }
                  title="Contact Support"
                  action={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6 12L10 8L6 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                />

                <OptionRow
                  icon={
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <path d="M20.84 4.61C20.3292 4.099 19.7228 3.69364 19.0554 3.41708C18.3879 3.14052 17.6725 2.99817 16.95 2.99817C16.2275 2.99817 15.5121 3.14052 14.8446 3.41708C14.1772 3.69364 13.5708 4.099 13.06 4.61L12 5.67L10.94 4.61C9.9083 3.57831 8.50903 2.99871 7.05 2.99871C5.59096 2.99871 4.19169 3.57831 3.16 4.61C2.1283 5.64169 1.54871 7.04097 1.54871 8.5C1.54871 9.95903 2.1283 11.3583 3.16 12.39L4.22 13.45L12 21.23L19.78 13.45L20.84 12.39C21.351 11.8792 21.7564 11.2728 22.0329 10.6054C22.3095 9.93789 22.4518 9.22248 22.4518 8.5C22.4518 7.77752 22.3095 7.0621 22.0329 6.39464C21.7564 5.72718 21.351 5.12075 20.84 4.61Z" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                  }
                  title="Rate App"
                  action={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6 12L10 8L6 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  /* ---------- Mobile main list and mobile pages (md:hidden) ---------- */

  const MobileMain = (
    <div className="lg:hidden flex flex-col gap-4 h-full relative">
      <div className='pt-2 px-3 flex items-center gap-3 pb-5'>
        <div className=''>
          <Image
            src={user?.profileImage as string}
            alt="Avatar"
            width={56}
            height={56}
            className="rounded-full border-2 border-[rgba(74,112,224,0.4)] object-cover"
          />
        </div>
        <div>
          <p className='text-lg'>{user?.name}</p>
          <p className='text-xs text-slate-300 truncate max-w-[200px]'>{user?.email}</p>
        </div>
      </div>
      <div className="px-3 pb-8">
        <div className="flex flex-col gap-3">
          <div
            role="button"
            tabIndex={0}
            onClick={() => { setMobilePage('security'); setActiveTab('security'); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { setMobilePage('security'); setActiveTab('security'); } }}
            className="w-full p-4 rounded-2xl bg-[#141414] border border-white/8 shadow-sm cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-[#d8e1f2]">Security</div>
                <div className="text-xs text-white/60">Backup, PIN, biometrics</div>
              </div>
              <div className="text-white/60">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M9 18L15 12L9 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
            </div>
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => { setMobilePage('preferences'); setActiveTab('preferences'); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { setMobilePage('preferences'); setActiveTab('preferences'); } }}
            className="w-full p-4 rounded-2xl bg-[#141414] border border-white/8 shadow-sm cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-[#d8e1f2]">Preferences</div>
                <div className="text-xs text-white/60">Notifications, currency, language</div>
              </div>
              <div className="text-white/60">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M9 18L15 12L9 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
            </div>
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => { setMobilePage('support'); setActiveTab('support'); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { setMobilePage('support'); setActiveTab('support'); } }}
            className="w-full p-4 rounded-2xl bg-[#141414] border border-white/8 shadow-sm cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-[#d8e1f2]">Support</div>
                <div className="text-xs text-white/60">Help center, contact & feedback</div>
              </div>
              <div className="text-white/60">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M9 18L15 12L9 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div className='w-full px-5 absolute bottom-0'>
        <LogOutButton/>
      </div>
    </div>
  );

  const MobileSecurity = (
    <div className="md:hidden flex flex-col min-h-screen bg-[#0b0b0b]">
      {/* <MobileHeader title="Security" onBack={() => setMobilePage(null)} /> */}
      <div className="flex-1 overflow-y-auto space-y-4">
        <div className="flex flex-col gap-3">
          <OptionRow
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M17 7L16 8L18 10L16 12L17 13L19 11L21 13L22 12L20 10L22 8L21 7L19 9L17 7Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M10 9V7C10 6.46957 10.2107 5.96086 10.5858 5.58579C10.9609 5.21071 11.4696 5 12 5C12.5304 5 13.0391 5.21071 13.4142 5.58579C13.7893 5.96086 14 6.46957 14 7V9H15C15.5304 9 16.0391 9.21071 16.4142 9.58579C16.7893 9.96086 17 10.4696 17 11V19C17 19.5304 16.7893 20.0391 16.4142 20.4142C16.0391 20.7893 15.5304 21 15 21H9C8.46957 21 7.96086 20.7893 7.58579 20.4142C7.21071 20.0391 7 19.5304 7 19V11C7 10.4696 7.21071 9.96086 7.58579 9.58579C7.96086 9.21071 8.46957 9 9 9H10Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            }
            title="Backup Wallet"
            subtitle="Secure your recovery phrase"
            onClick={() => { /* optionally navigate deeper */ }}
            action={<></>}
          />

          <OptionRow
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M18 11H6C4.9 11 4 11.9 4 13V20C4 21.1 4.9 22 6 22H18C19.1 22 20 21.1 20 20V13C20 11.9 19.1 11 18 11ZM18 20H6V13H18V20ZM18 7V4C18 2.9 17.1 2 16 2H8C6.9 2 6 2.9 6 4V7H8V4H16V7H18Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            }
            title="Change PIN"
            subtitle="Update your security PIN"
            onClick={() => {}}
            action={<></>}
          />

          <OptionRow
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M12 2C10.5 2 9 2.5 8 3.5C7 4.5 6.5 6 6.5 7.5V10C6.5 11 7 12 7.5 12.5C8 13 8.5 13 9 12.5C9.5 12 10 11.5 10.5 11.5C11 11.5 11.5 12 12 12.5C12.5 13 13 13 13.5 12.5C14 12 14.5 11 14.5 10V7.5C14.5 6 14 4.5 13 3.5C12 2.5 10.5 2 12 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M12 12.5C12.5 13 13 13.5 13.5 14C14 14.5 14.5 15 14.5 15.5V18C14.5 19 14 20 13 20.5C12 21 10.5 21 9.5 20.5C8.5 20 8 19 8 18V15.5C8 15 8.5 14.5 9 14C9.5 13.5 10 13 10.5 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M10 7.5C10 7.5 10.5 7 11 7C11.5 7 12 7.5 12 7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M10 15.5C10 15.5 10.5 15 11 15C11.5 15 12 15.5 12 15.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            }
            title="Biometric Login"
            subtitle="Use fingerprint or face ID"
            action={
              <label className="relative inline-block w-12 h-7">
                <input
                  type="checkbox"
                  checked={biometricEnabled}
                  onChange={() => setBiometricEnabled((s) => !s)}
                  className="sr-only"
                />
                <span className={`block w-full h-full rounded-full transition-colors duration-200 ${biometricEnabled ? 'bg-gradient-to-r from-[#4a70e0] to-[#5b8fff]' : 'bg-white/10'}`} />
                <span className={`absolute left-1 top-1 w-5 h-5 bg-white rounded-full shadow transform transition-transform duration-200 ${biometricEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
              </label>
            }
          />
        </div>

        <div className='h-px w-full bg-[#ffffff2a] my-6'></div>

        {/* Seed phrase & Private key sections (mobile) */}
        <div className="space-y-4 mt-4">
          {/* <div className="bg-[#1a1a1a] p-4 rounded-xl border border-white/8">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-[#d8e1f2]">Seed Phrase</div>
                <div className="text-xs text-white/60">Your recovery phrase (12 words)</div>
              </div>

              <button
                onClick={() => setShowSeedPhrase((s) => !s)}
                className="px-3 py-1.5 rounded-md bg-[rgba(74,112,224,0.1)] border border-[rgba(74,112,224,0.3)] text-[#5b8fff] font-semibold"
              >
                {showSeedPhrase ? 'Hide' : 'Show'}
              </button>
            </div>

            {showSeedPhrase && (
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  {seedWords.map((w, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 rounded-md bg-white/5 border border-white/8">
                      <span className="text-xs font-semibold text-white/60 min-w-[20px]">{i + 1}</span>
                      <span className="text-sm text-[#d8e1f2] truncate">{w}</span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-3 p-3 rounded-md bg-[rgba(255,165,0,0.08)] border border-[rgba(255,165,0,0.2)] text-sm text-[#ffa500]">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M8 1L15 13H1L8 1Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M8 6V9M8 11H8.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <span>Never share your seed phrase with anyone</span>
                </div>
              </div>
            )}
          </div> */}

          <div className="bg-[#1a1a1a] p-4 rounded-xl border border-white/8">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-[#d8e1f2]">Private Key</div>
                <div className="text-xs text-white/60">Your wallet private key</div>
              </div>

              <button
                onClick={() => handleTogglePrivateKey()}
                className="px-3 py-1.5 rounded-md bg-[rgba(74,112,224,0.1)] border border-[rgba(74,112,224,0.3)] text-[#5b8fff] font-semibold"
              >
                {showPrivateKey ? 'Hide' : 'Show'}
              </button>
            </div>

            {showPrivateKey && (
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-3 p-3 rounded-md bg-white/5 border border-white/8">
                  <code className="flex-1 text-sm font-mono text-[#d8e1f2] break-all">{privateKeyValue}</code>
                  <button
                    onClick={() => copyToClipboard(privateKeyValue ?? "")}
                    className="px-3 py-1 rounded-md bg-[rgba(74,112,224,0.1)] border border-[rgba(74,112,224,0.3)] text-[#5b8fff] text-sm font-semibold"
                  >
                    Copy
                  </button>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-md bg-[rgba(255,165,0,0.08)] border border-[rgba(255,165,0,0.2)] text-sm text-[#ffa500]">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M8 1L15 13H1L8 1Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M8 6V9M8 11H8.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <span>Never share your private key with anyone</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const MobilePreferences = (
    <div className="md:hidden flex flex-col min-h-screen bg-[#0b0b0b]">
      {/* <MobileHeader title="Preferences" onBack={() => setMobilePage(null)} /> */}
      <div className="flex-1 overflow-y-auto space-y-4">
        <div className="flex flex-col gap-3">
          <OptionRow
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M18 8H6C4.9 8 4 8.9 4 10V18C4 19.1 4.9 20 6 20H18C19.1 20 20 19.1 20 18V10C20 8.9 19.1 8 18 8Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M12 4V8M8 4H16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            }
            title="Push Notifications"
            subtitle="Transaction and AI tips"
            action={
              <label className="relative inline-block w-12 h-7">
                <input
                  type="checkbox"
                  checked={pushNotifications}
                  onChange={() => setPushNotifications((s) => !s)}
                  className="sr-only"
                />
                <span className={`block w-full h-full rounded-full transition-colors duration-200 ${pushNotifications ? 'bg-gradient-to-r from-[#4a70e0] to-[#5b8fff]' : 'bg-white/10'}`} />
                <span className={`absolute left-1 top-1 w-5 h-5 bg-white rounded-full shadow transform transition-transform duration-200 ${pushNotifications ? 'translate-x-5' : 'translate-x-0'}`} />
              </label>
            }
          />

          <OptionRow
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
                <path d="M12 6V18M9 9H12C13.1046 9 14 9.89543 14 11C14 12.1046 13.1046 13 12 13H10C8.89543 13 8 13.8954 8 15C8 16.1046 8.89543 17 10 17H15" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            }
            title="Default Currency"
            subtitle="Nigerian Naira (₦)"
            action={<></>}
          />

          <OptionRow
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
                <path d="M8 12C8 14.2091 9.79086 16 12 16C14.2091 16 16 14.2091 16 12C16 9.79086 14.2091 8 12 8C9.79086 8 8 9.79086 8 12Z" stroke="currentColor" strokeWidth="1.5" />
                <path d="M2.59 9.5C3.79 6.5 6.5 4.5 9.5 4.5M14.5 4.5C17.5 4.5 20.21 6.5 21.41 9.5M21.41 14.5C20.21 17.5 17.5 19.5 14.5 19.5M9.5 19.5C6.5 19.5 3.79 17.5 2.59 14.5" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            }
            title="Language"
            subtitle="English"
            action={<></>}
          />
        </div>
      </div>
    </div>
  );

  const MobileSupport = (
    <div className="md:hidden flex flex-col min-h-screen bg-[#0b0b0b]">
      {/* <MobileHeader title="Support" onBack={() => setMobilePage(null)} /> */}
      <div className="flex-1 overflow-y-auto space-y-4">
        <div className="flex flex-col gap-3">
          <OptionRow
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
                <path d="M9 9C9 8.5 9.5 8 10 8C10.5 8 11 8.5 11 9C11 9.5 10.5 10 10 10C9.5 10 9 9.5 9 9Z" stroke="currentColor" strokeWidth="1.5" />
                <path d="M12 13V16" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            }
            title="Help Center"
            onClick={() => {}}
            action={<></>}
          />

          <OptionRow
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M12 2C10.5 2 9 3.5 9 5V7C9 7.5 9.5 8 10 8H14C14.5 8 15 7.5 15 7V5C15 3.5 13.5 2 12 2Z" stroke="currentColor" strokeWidth="1.5" />
                <path d="M18 10V14C18 15.5 17.5 17 16 18H8C6.5 17 6 15.5 6 14V10" stroke="currentColor" strokeWidth="1.5" />
                <path d="M10 20H14M12 18V20" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            }
            title="Contact Support"
            onClick={() => {}}
            action={<></>}
          />

          <OptionRow
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M20.84 4.61C20.3292 4.099 19.7228 3.69364 19.0554 3.41708C18.3879 3.14052 17.6725 2.99817 16.95 2.99817C16.2275 2.99817 15.5121 3.14052 14.8446 3.41708C14.1772 3.69364 13.5708 4.099 13.06 4.61L12 5.67L10.94 4.61C9.9083 3.57831 8.50903 2.99871 7.05 2.99871C5.59096 2.99871 4.19169 3.57831 3.16 4.61C2.1283 5.64169 1.54871 7.04097 1.54871 8.5C1.54871 9.95903 2.1283 11.3583 3.16 12.39L4.22 13.45L12 21.23L19.78 13.45L20.84 12.39C21.351 11.8792 21.7564 11.2728 22.0329 10.6054C22.3095 9.93789 22.4518 9.22248 22.4518 8.5C22.4518 7.77752 22.3095 7.0621 22.0329 6.39464C21.7564 5.72718 21.351 5.12075 20.84 4.61Z" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            }
            title="Rate App"
            onClick={() => {}}
            action={<></>}
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="w-full flex flex-1 h-full overflow-y-auto flex-col gap-5 px-4 md:px-8 pt-2 pb-8">
      {/* Desktop heading */}
      <div className="hidden lg:block">
        <h1 className="text-2xl font-bold text-[#d8e1f2]">Settings</h1>
      </div>

      {/* Desktop layout */}
      {DesktopLayout}

      {/* Mobile: either main list or a page */}
      <div className="lg:hidden h-full">
        {mobilePage === null && MobileMain}
        {mobilePage === 'security' && MobileSecurity}
        {mobilePage === 'preferences' && MobilePreferences}
        {mobilePage === 'support' && MobileSupport}
      </div>

      {/* small animation keyframes using Tailwind's arbitrary animate class */}
      <style jsx>{`
        .animate-fadeIn { animation: fadeIn 0.28s ease both; }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .bg-white\\/3 { background-color: rgba(255,255,255,0.03); }
      `}</style>
    </div>
  );
}
