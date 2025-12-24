'use client';
import React, { createContext, useState, useContext, useEffect } from 'react';
import { Keypair } from '@solana/web3.js';
import bs58 from 'bs58';
import { getPublicKeyBase58, mnemonicToKeypair } from '@/lib/solana';
import { decryptMnemonic, encryptMnemonic } from '@/lib/cryptoClient';
import { useWeb3AuthDisconnect } from "@web3auth/modal/react";
import { Console } from 'console';

type WalletState = {
  pubKey: string | null;
  keypair: Keypair | null;
  setInMemoryKeypair: (kp: Keypair | null) => void;
  loadFromStorage: () => Promise<void>;
  unlockFromMnemonic: (mnemonic: string) => Promise<void>;
  importWeb3AuthProvider: (provider: any, save?: boolean, passphrase?: string) => Promise<void>;
  restoreFromStorage: (passphrase?: string) => Promise<void>;
  revealPrivateKey: (passphrase?: string) => Promise<{ type: string; value: string | null } | null>;
  disconnectWallet: () => Promise<void>;
};

const WalletContext = createContext<WalletState | undefined>(undefined);

const DEFAULT_PASSPHRASE = 'senti-default'; // ⚠️ dev-only: not secure for production
const STORAGE_ENCRYPTED = 'wallet:encrypted';
const STORAGE_PUBKEY = 'wallet:pubkey';

/** Helper: convert base64 to ArrayBuffer (kept in case you need it) */
function b64ToArrayBuffer(b64: string) {
  const binary = atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

async function decryptPayload(payloadRaw: string, passphrase = DEFAULT_PASSPHRASE) {
  const payload = JSON.parse(payloadRaw) as Record<string, any>;
  const ciphertextB64 = payload.ciphertext ?? payload.ct;
  const ivB64 = payload.iv;
  const saltB64 = payload.salt;

  if (!ciphertextB64 || !ivB64 || !saltB64) {
    throw new Error('Encrypted payload missing ciphertext/iv/salt');
  }

  const plaintext = await decryptMnemonic(ciphertextB64, ivB64, saltB64, passphrase);
  return plaintext;
}

async function keypairFromProviderSecret(secretPlaintext: string) {
  const trimmed = secretPlaintext.trim();

  // detect mnemonic (simple heuristic: contains spaces & 12/24 words)
  const words = trimmed.split(/\s+/);
  if (words.length >= 12 && words.length <= 24) {
    return await mnemonicToKeypair(trimmed);
  }

  // otherwise try base58 decode
  try {
    const bytes = bs58.decode(trimmed);
    if (bytes.length === 64) return Keypair.fromSecretKey(Uint8Array.from(bytes));
    if (bytes.length === 32) return Keypair.fromSeed(Uint8Array.from(bytes));
  } catch (e) {
    // not base58
  }

  // try hex
  if (/^[0-9a-f]+$/i.test(trimmed) && trimmed.length % 2 === 0) {
    try {
      const buf = Buffer.from(trimmed, 'hex');
      if (buf.length === 64) return Keypair.fromSecretKey(Uint8Array.from(buf));
      if (buf.length === 32) return Keypair.fromSeed(Uint8Array.from(buf));
    } catch (e) {
      // ignore
    }
  }

  throw new Error('Unsupported secret format returned by provider');
}

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [keypair, setKeypair] = useState<Keypair | null>(null);
  const [pubKey, setPubKey] = useState<string | null>(null);
  const { disconnect, loading: disconnectLoading, error: disconnectError } = useWeb3AuthDisconnect();

  useEffect(() => {
    let mounted = true;
    (async function tryRestore() {
      try {
        const storedPub = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_PUBKEY) : null;
        const storedEnc = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_ENCRYPTED) : null;

        if (mounted && storedPub) setPubKey(storedPub);

        if (!mounted) return;
        if (!storedEnc) {
          console.log('No encrypted wallet stored — wallet locked');
          return;
        }

        // diagnostics (safe)
        try {
          const parsed = JSON.parse(storedEnc);
          console.log('Encrypted wallet payload keys:', Object.keys(parsed));
        } catch (e) {
          console.warn('Failed to parse stored encrypted payload for diagnostics', e);
        }

        try {
          const plaintext = await decryptPayload(storedEnc, DEFAULT_PASSPHRASE);
          const kp = await keypairFromProviderSecret(plaintext);
          if (!mounted) return;
          setInMemoryKeypair(kp);
          console.info('Wallet auto-unlocked from storage');
        } catch (err) {
          console.warn('Auto-unlock failed (wallet remains locked). Reason:', (err as Error).message || err);
        }
      } catch (err) {
        console.error('Wallet restore error', err);
      }
    })();

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setInMemoryKeypair(kp: Keypair | null) {
    setKeypair(kp);
    const pk = kp ? getPublicKeyBase58(kp) : null;
    setPubKey(pk);
    if (typeof window !== 'undefined') {
      if (pk) localStorage.setItem(STORAGE_PUBKEY, pk);
      else localStorage.removeItem(STORAGE_PUBKEY);
    }
  }

  async function loadFromStorage() {
    const storedPub = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_PUBKEY) : null;
    if (storedPub) setPubKey(storedPub);
  }

  async function unlockFromMnemonic(mnemonic: string) {
    const kp = await mnemonicToKeypair(mnemonic);
    setInMemoryKeypair(kp);
  }

  /**
   * Primary function to accept a Web3Auth provider instance and import its secret
   * into the wallet context. This version ONLY calls the `private_key` provider method.
   * If save==true, encrypts and stores the plaintext secret.
   */
  async function importWeb3AuthProvider(provider: any, save = true, passphrase = DEFAULT_PASSPHRASE) {
    if (!provider) throw new Error('No provider supplied');

    // Only attempt the single required method
    let plaintextSecret: string | null = null;
    try {
      // some providers expose `provider.request` (EIP-1193 style)
      const res = await provider.request?.({ method: 'private_key' }).catch(() => undefined)
        ?? (typeof provider['private_key'] === 'function' ? await provider['private_key']() : undefined);

      if (res) {
        // if it's an object, try common fields; otherwise accept string
        if (typeof res === 'string') {
          plaintextSecret = res;
        } else if (typeof res === 'object') {
          if (typeof res.private_key === 'string') plaintextSecret = res.private_key;
          else if (typeof res.privateKey === 'string') plaintextSecret = res.privateKey;
          else if (typeof res.privateKeyBase58 === 'string') plaintextSecret = res.privateKeyBase58;
        }
        // console.log('private_key response:', res);
      }
    } catch (e) {
      // fall through to error below
      console.warn('private_key request failed', e);
    }

    if (!plaintextSecret) {
      throw new Error('Provider did not return a usable private key via `private_key` method.');
    }

    // Build keypair from plaintext secret (mnemonic or private key)
    const kp = await keypairFromProviderSecret(plaintextSecret);
    setInMemoryKeypair(kp);

    // Save encrypted payload to localStorage if desired
    if (save && typeof window !== 'undefined') {
      try {
        const encrypted = await encryptMnemonic(plaintextSecret, passphrase);
        const toStore = typeof encrypted === 'string' ? encrypted : JSON.stringify(encrypted);
        localStorage.setItem(STORAGE_ENCRYPTED, toStore);
        localStorage.setItem(STORAGE_PUBKEY, getPublicKeyBase58(kp));
      } catch (e) {
        console.warn('Failed to persist encrypted wallet to localStorage', e);
      }
    }
  }

  async function restoreFromStorage(passphrase = DEFAULT_PASSPHRASE) {
    if (typeof window === 'undefined') return;
    const storedEnc = localStorage.getItem(STORAGE_ENCRYPTED);
    if (!storedEnc) throw new Error('No encrypted wallet in storage');

    const plaintext = await decryptPayload(storedEnc, passphrase);
    const kp = await keypairFromProviderSecret(plaintext);
    setInMemoryKeypair(kp);
  }

  async function disconnectWallet() {
    setInMemoryKeypair(null);
    // call Web3Auth's disconnect helper (if available)
    try {
      disconnect();
      console.log('web3auth disconnected');
    } catch (e) {
      console.warn('web3auth disconnect failed or not available', e);
    }
  }

  async function revealPrivateKey(passphrase?: string) {
  // prefer an explicit passphrase argument, otherwise use default
  const effectivePass = passphrase ?? DEFAULT_PASSPHRASE;

  // if keypair already loaded in memory, return immediately (no passphrase needed)
  if (keypair) {
    try {
      const secretBase58 = bs58.encode(Uint8Array.from(keypair.secretKey));
      return { type: 'base58', value: secretBase58 };
    } catch (e) {
      return { type: 'none', value: null };
    }
  }

  // try to load encrypted payload from localStorage (or wherever you store it)
  const storedEnc = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_ENCRYPTED) : null;
  if (!storedEnc) return { type: 'none', value: null };

  // attempt decryption using the effective passphrase
  try {
    const plaintext = await decryptPayload(storedEnc, effectivePass);
    if (!plaintext) return { type: 'none', value: null };

    // determine format
    const trimmed = plaintext.trim();
    if (/\s+/.test(trimmed)) {
      return { type: 'plaintext', value: trimmed }; // mnemonic phrase
    }
    if (/^[0-9a-fA-F]+$/.test(trimmed) && trimmed.length % 2 === 0) {
      return { type: 'hex', value: trimmed };
    }
    return { type: 'base58', value: trimmed };
  } catch (err) {
    // decryption failed (wrong passphrase or corrupted payload)
    console.error('revealPrivateKey decrypt failed', err);
    return { type: 'none', value: null };
  }
}

  return (
    <WalletContext.Provider
      value={{
        pubKey,
        keypair,
        setInMemoryKeypair,
        loadFromStorage,
        unlockFromMnemonic,
        importWeb3AuthProvider,
        restoreFromStorage,
        disconnectWallet,
        revealPrivateKey
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

export function useWalletContext() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWalletContext must be used within WalletProvider');
  return ctx;
}
