import "./globals.css";
import type { Metadata } from "next";
import { Inter, Geist, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import { WalletProvider } from "@/context/WalletContext";
import Web3AuthProviderClient from "@/components/Web3AuthProviderClient";
import { TransactionsProvider } from "@/context/TransactionsContext";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Senti Wallet",
  description: "Senti Wallet",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.svg" />
      </head>
      <body
        className={`${inter.variable} ${geistSans.variable} ${geistMono.variable} ${plusJakartaSans.variable} antialiased`}
      >
        <Web3AuthProviderClient>
          <WalletProvider>
            <AuthProvider>
              <TransactionsProvider>
                <main className="min-h-screen">{children}</main>
              </TransactionsProvider>
            </AuthProvider>
          </WalletProvider>
        </Web3AuthProviderClient>
      </body>
    </html>
  );
}
