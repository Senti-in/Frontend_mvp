// app/singup/page.tsx
'use client';

import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Button from '@/components/Button';
import { useWeb3AuthConnect, useWeb3AuthUser } from '@web3auth/modal/react'
import { WALLET_CONNECTORS, AUTH_CONNECTION } from '@web3auth/modal'
import { useWalletContext } from '@/context/WalletContext';
import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import Modal from '@/components/ui/Modal';

const DEFAULT_PASSPHRASE = 'senti-default';

export default function SignInPage() {
  const router = useRouter();
  const { connectTo, loading, isConnected, error } = useWeb3AuthConnect()
  const { importWeb3AuthProvider, disconnectWallet, pubKey } = useWalletContext();
  const { userInfo } = useWeb3AuthUser();

  const { authWithWallet, updateUser, logout, isAuthenticated } = useAuth();

  const [authProviderType, setAuthProviderType] = useState<'google' | 'apple' | null>(null);
  const [provider, setProvider] = useState<any | undefined>(undefined)
  const [googleLoading, setGoogleLoading] = useState(false);
  const [appleLoading, setAppleLoading] = useState(false);
  // prevent double submission
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isError, setIsError] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleNavigate = (route: string) => {
    router.push(route);
  };

  useEffect(() => {
    // When we have a provider and userInfo -> attempt signup
    const trySignup = async () => {

      if (!provider || !userInfo || !authProviderType || hasSubmitted) return;

      try {
        setHasSubmitted(true);
        console.log(pubKey)
        await authWithWallet({
          email: userInfo.email,
          solanaPubkey: pubKey,
        });

        updateUser({
          name: userInfo.name,
          profileImage: userInfo.profileImage
        });

        // go to dashboard on success
        router.push('/dashboard');
      } catch (err : any) {
        setGoogleLoading(false);
        setAppleLoading(false);
        console.error('Signup failed', err);
        setIsError(true)
        setErrorMsg( (err as Error).message || 'Signup failed');
        setHasSubmitted(false);
        await disconnectWallet()
      }
    };

    trySignup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provider, userInfo]);

  useEffect(() => {
    if (error) {
      setAppleLoading(false)
      setGoogleLoading(false);
      console.error('Web3Auth connection error:', error);
      setIsError(true);
      setErrorMsg((error as Error).message || 'Connection failed, Please try again.');
    }
  }, [error])

  useEffect(() => {
    // If already authenticated, redirect to dashboard
    if (isAuthenticated()) {
      router.push('/dashboard');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated()]);

  const handleGoogle = async () => {
    if (isConnected) {
      await disconnectWallet()
    }
    setGoogleLoading(true);
    setAuthProviderType('google');
     try {
      const prov = await connectTo(WALLET_CONNECTORS.AUTH, {
        authConnection: AUTH_CONNECTION.GOOGLE,
        authConnectionId: 'test-google-demo'
      })
      if (prov) {
        // import provider into wallet context and persist encrypted secret
        try {
          await importWeb3AuthProvider(prov, true /* save */, DEFAULT_PASSPHRASE);
          console.log('Imported Web3Auth provider into wallet context');
          setProvider(prov)
        } catch (err) {
          console.error('Failed to import provider into wallet context:', err);
          setIsError(true)
          setErrorMsg((err as Error).message || 'Signup failed, Please try again.');
        }
      }
    } catch (err) {
      console.log('Web3Auth google error:', error?.message);
      console.error('Google sign-in failed', err);
      setIsError(true)
      setErrorMsg((error as Error).message || 'Google sign-in failed');
      setGoogleLoading(false);
      await disconnectWallet()
    }
  };

  const handleApple = async () => {
    await disconnectWallet()
    setAppleLoading(true);
    setAuthProviderType('apple');
    try {
      const prov = await connectTo(WALLET_CONNECTORS.AUTH, {
        authConnection: AUTH_CONNECTION.APPLE,
      })
      if (prov) {
        // import provider into wallet context and persist encrypted secret
        try {
          await importWeb3AuthProvider(prov, true /* save */, DEFAULT_PASSPHRASE);
          console.log('Imported Web3Auth provider into wallet context');
          setProvider(prov)
        } catch (err) {
          console.error('Failed to import provider into wallet context:', err);
        }
      }
      // router.push('/wallet');
    } catch (err) {
      console.log('Web3Auth Apple error:', error?.message);
      console.error('Apple sign-in failed', err);
      setIsError(true)
      setErrorMsg((error as Error).message || 'Apple sign-in failed');
      setAppleLoading(false);
      await disconnectWallet()
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center font-sans">
      <main className="flex min-h-screen w-full max-w-lg flex-col py-5 px-8 text-center">
        <div className="flex justify-center items-center mb-8">
          <Image src="/senti.svg" alt="Senti Wallet Logo" width={150} height={85} />
        </div>

        <div className="flex flex-1 flex-col w-full items-center justify-center">
          <div className="flex flex-col items-center justify-center text-center max-w-sm">
            <Image src="/envelope.svg" alt="envelope icon" width={140} height={140} className="mb-4" />
            <h2 className="text-3xl w-full mb-2 font-bold">Sign in with email</h2>
            <p className="text-[#A4A4A4] text-sm">
              Sign in with your email to set it up as a backup. You will be immediately
              told to sign in again if you ever lose your wallet.
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-4 justify-center items-center w-full">
            <Button
              onClick={handleGoogle}
              color="blue"
              text={googleLoading ? "Loading..." :"Sign in with Google"}
              otherstyles="min-w-[300px] w-full lg:min-w-sm cursor-pointer"
            />
            <Button
              onClick={handleApple}
              color="dark"
              text={appleLoading ? "Loading..." :"Sign in with Apple ID"}
              otherstyles="min-w-[300px] w-full lg:min-w-sm cursor-pointer" 
            />
            {/* <button
              onClick={() => handleNavigate('/wallet')}
              className="text-sm text-gray-500 hover:underline"
            >
              Sign  another way
            </button> */}
            {/* <button
              onClick={() => logout()}
              className="text-sm text-gray-500 hover:underline"
            >
              Disconnect Wallet
            </button> */}
          </div>
        </div>
      </main>

      {isError && (
        <Modal isOpen={isError} onClose={() => {setErrorMsg(null); setIsError(false)}} centerOnMobile>
          <div className="p-4 flex justify-center flex-col items-center">
            <h2 className="text-xl font-bold mb-2">Sign In Error</h2>
            <p className="text-red-600 text-lg">{errorMsg}</p>
          </div>
        </Modal>
      )}
    </div>
  );
}
