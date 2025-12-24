'use client';

import React from 'react';
import { Web3AuthProvider } from '@web3auth/modal/react'
import web3AuthContextConfig from '@/context/web3authContext'

export default function Web3AuthProviderClient({ children }: { children: React.ReactNode }) {
  // Only wrap with Web3AuthProvider if config is available
  if (!web3AuthContextConfig) {
    console.warn('Web3Auth is not configured. NEXT_PUBLIC_WEB3AUTH_CLIENT_ID is missing. Web3Auth features will be disabled.');
    return <>{children}</>;
  }
  
  return <Web3AuthProvider config={web3AuthContextConfig}>{children}</Web3AuthProvider>;
}