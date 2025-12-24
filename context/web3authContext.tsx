'use client';

import { type Web3AuthContextConfig } from '@web3auth/modal/react'
import { WEB3AUTH_NETWORK, type Web3AuthOptions } from '@web3auth/modal'

const clientId = process.env.NEXT_PUBLIC_WEB3AUTH_CLIENT_ID;

const web3AuthOptions: Web3AuthOptions | undefined = clientId ? {
  clientId: clientId, // Pass your Web3Auth Client ID, ideally using an environment variable // Get your Client ID from Web3Auth Dashboard
  web3AuthNetwork: WEB3AUTH_NETWORK.SAPPHIRE_DEVNET, // or WEB3AUTH_NETWORK.SAPPHIRE_DEVNET
} : undefined;

const web3AuthContextConfig: Web3AuthContextConfig | undefined = web3AuthOptions ? {
  web3AuthOptions,
} : undefined;

export default web3AuthContextConfig