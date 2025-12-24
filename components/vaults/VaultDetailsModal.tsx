// VaultDetailsModal.tsx — compacted for very small phones
import React, { useState, useEffect, useMemo } from 'react'
import Swap from '../dashboard/Swap';
import { useWalletBalancesRealtime } from '@/hooks/useWalletBalancesRealtime';
import {
  imgUSDT,
  imgUSDC,
  imgSOL,
  imgCryptocurrencyColorBtc,
} from "@/constants/images";
import { explorerTxUrl, formatDate } from '@/lib/helpers';
import apiClient from '@/lib/apiClient';
import { useWalletContext } from '@/context/WalletContext';
import ErrorModal from '../ui/ErrorModal';
import Modal from '../ui/Modal';
import Button from '../Button';

type LocalToken = {
  id: string;
  name: string;
  symbol: string;
  icon: string;
  balance: string;
  uiAmount: number;
  price?: number;
};

interface VaultDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  vault: any;
  onDeposit?: (opts: { token: string; amount: number }) => Promise<void> | void;
  onWithdrawSuccess?: () => Promise<void> | void;
}

function monthsSince(dateString: string): number {
  const date = new Date(dateString);
  const now = new Date();

  const yearsDiff = now.getFullYear() - date.getFullYear();
  const monthsDiff = now.getMonth() - date.getMonth();

  return yearsDiff * 12 + monthsDiff;
}

export default function VaultDetailsModal({ isOpen, onClose, vault, onDeposit, onWithdrawSuccess }: VaultDetailsModalProps) {
  const [activeTab, setActiveTab] = useState('deposit')
  const [withdrawAmount, setWithdrawAmount] = useState('')
  const [sliderValue, setSliderValue] = useState<number>(0)
  const [expectedReturns, setExpectedReturns] = useState(0)
  const [selectedToken, setSelectedToken] = useState<LocalToken | null>(null);
  const [amount, setAmount] = useState<string>("");
  const { pubKey: wallet } = useWalletContext();

  const [processing, setProcessing] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [resultTx, setResultTx] = useState<string | null>(null);
  const [serverSummary, setServerSummary] = useState<{ total?: number; rewards?: number; fee?: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const {
    solBalance,
    tokens: splTokens,
    bySymbol,
  } = useWalletBalancesRealtime();

  const availableTokens = useMemo<LocalToken[]>(() => {
    const mapped: LocalToken[] = [];
    const getPriceForSymbol = (sym?: string) => {
      if (!sym) return 0;
      const key = sym.toUpperCase();
      const entry = (bySymbol as any)?.[key];
      const p = entry?.usdPrice ?? 0;
      return typeof p === "number" ? p : 0;
    };

    if (typeof solBalance === "number" && solBalance > 0) {
      mapped.push({
        id: "SOL",
        name: "Solana",
        symbol: "SOL",
        icon: imgSOL,
        balance: solBalance.toLocaleString(undefined, { maximumFractionDigits: 6 }),
        uiAmount: solBalance,
        price: getPriceForSymbol("SOL"),
      });
    }

    for (const t of splTokens) {
      const symbol = (t.tokenSymbol ?? t.mint ?? "").toString();
      const ui = typeof t.uiAmount === "number" ? t.uiAmount : 0;
      if (!ui || ui <= 0) continue;

      let icon = imgCryptocurrencyColorBtc;
      if (symbol.toUpperCase() === "USDT") icon = imgUSDT;
      else if (symbol.toUpperCase() === "USDC") icon = imgUSDC;
      else if (symbol.toUpperCase() === "SOL") icon = imgSOL;

      mapped.push({
        id: symbol.toUpperCase(),
        name: t.tokenName ?? symbol,
        symbol,
        icon,
        balance: ui.toLocaleString(undefined, { maximumFractionDigits: 6 }),
        uiAmount: ui,
        price: getPriceForSymbol(symbol),
      });
    }

    if (vault?.token) {
      const targetId = String(vault.token).toUpperCase();
      return mapped.filter((m) => m.id === targetId);
    }

    return mapped;
  }, [solBalance, splTokens, bySymbol]);

  useEffect(() => {
    if (vault) {
      setActiveTab(vault.userInvested ? 'withdraw' : 'deposit')
      if (vault.userInvested && vault.amount) {
        setWithdrawAmount(String(vault.amount))
      }
    }
  }, [vault])

  useEffect(() => {
    if (!selectedToken) {
      if (availableTokens.length > 0) setSelectedToken(availableTokens[0]);
      else setSelectedToken(null);
      return;
    }

    const stillThere = availableTokens.find((t) => t.id === selectedToken.id);
    if (!stillThere) {
      setSelectedToken(availableTokens[0] ?? null);
    } else {
      if (stillThere !== selectedToken && stillThere.id !== selectedToken.id) {
        setSelectedToken(stillThere);
      }
    }
  }, [availableTokens, selectedToken]);

  const balanceUsd = useMemo(() => {
    const p = selectedToken?.price ?? 0;
    const ui = selectedToken?.uiAmount ?? 0;
    if (!ui || !p) return 0;
    return ui * p;
  }, [selectedToken]);

  useEffect(() => {
    setSliderValue(balanceUsd || 0);
  }, [selectedToken, balanceUsd]);

  const onSliderChange = (usdValue: number) => {
    setSliderValue(usdValue);
    const price = selectedToken?.price ?? 0;
    if (price > 0) {
      const tokenUnits = usdValue / price;
      const dec = Math.min(6, Math.max(0, 6));
      setAmount(Number(tokenUnits).toFixed(dec).replace(/\.?0+$/, ''));
    } else {
      setAmount("0");
    }
  };

  const onAmountInputChange = (v: string) => {
    setAmount(v);
    const cleaned = v.replace(/,/g, '').trim();
    const n = Number(cleaned);
    const price = selectedToken?.price ?? 0;
    if (!cleaned || Number.isNaN(n) || price === 0) {
      setSliderValue(0);
    } else {
      const usd = n * price;
      setSliderValue(usd);
    }
  };

  const handleMax = () => {
    if (!selectedToken) return;
    const usd = balanceUsd || 0;
    setSliderValue(usd);
    const price = selectedToken.price ?? 0;
    if (price > 0) {
      const tokenUnits = usd / price;
      setAmount(Number(tokenUnits).toString());
    } else {
      setAmount(String(selectedToken.uiAmount ?? "0"));
    }
  };

  useEffect(() => {
    if (sliderValue && vault) {
      const apyRaw = (vault.maxApy ?? 0);
      let apy = 0;
      if (typeof apyRaw === 'string') {
        const cleaned = apyRaw.replace('%', '').trim();
        apy = parseFloat(cleaned) || 0;
      } else {
        apy = Number(apyRaw) || 0;
        if (apy > 0 && apy <= 1) apy = apy * 100;
      }

      const annualReturn = sliderValue * (apy / 100);
      setExpectedReturns(annualReturn);
    } else {
      setExpectedReturns(0);
    }
  }, [sliderValue, vault]);

  const amountUsd = useMemo(() => {
    const price = selectedToken?.price ?? 0;
    const num = parseFloat(amount || "0");
    if (!num || !price) return 0;
    return num * price;
  }, [selectedToken, amount]);

const getRiskColor = (risk : any) => {
    switch (risk) {
      case 'Low':
      case 'LOW':
        return '#00d37b'
      case 'Medium':
        return '#ffa500'
      case 'High':
      case 'HIGH':
        return '#FF5C5C'
      case 'Very High':
        return '#FF0000'
      default:
        return '#9a9a9a'
    }
  }

  const getRiskDots = (risk : any) => {
    switch (risk) {
      case 'Low':
      case 'LOW':
        return 1
      case 'Medium':
        return 2
      case 'High':
      case 'HIGH':
        return 3
      case 'Very High':
        return 4
      default:
        return 1
    }
  }

  const handleInvest = async () => {
    const tokenSym = selectedToken?.symbol ?? "SOL";
    const amtNum = Number((amount || "0").toString().replace(/,/g, ""));
    if (!amtNum || Number.isNaN(amtNum) || amtNum <= 0) {
      return;
    }

    if (onDeposit) {
      try {
        await onDeposit({ token: tokenSym, amount: amtNum });
      } catch (err) {
        console.error("deposit handler error", err);
      }
    } else {
      alert(`Investing ${amount} ${tokenSym} in ${vault?.name}...`);
    }
  };

  const calculateWithdrawalDetails = () => {
    if (!vault?.userInvested || !withdrawAmount) return null;

    const investedAmount = parseFloat(String(vault.userBalance).replace(/,/g, "")) || 0;
    const withdrawValue = parseFloat(String(withdrawAmount)) || 0;
    const apy = parseFloat(vault.minApy) || 0;

    const monthsInvested = 3;
    const monthlyAPY = apy / 12;
    const totalProfit = investedAmount * (monthlyAPY / 100) * monthsInvested;
    const profitPercentage = investedAmount > 0 ? (withdrawValue / investedAmount) * 100 : 0;
    const withdrawalProfit = vault.rewardsAccrued;

    const now = new Date();
    const lockedUntil = vault?.lockedUntil ? new Date(vault.lockedUntil) : null;
    const isLocked = !!lockedUntil && now < lockedUntil;
    const preFeeTotal = withdrawValue + withdrawalProfit;
    const fee = isLocked ? preFeeTotal * 0.01 : 0;
    const totalWithdrawal = preFeeTotal - fee;

    const perTokenUsd = vault.usdPrice || 0;
    const principalUsd = withdrawValue * perTokenUsd;
    const profitUsd = withdrawalProfit * perTokenUsd;
    const feeUsd = fee * perTokenUsd;
    const totalUsd = totalWithdrawal * perTokenUsd;

    return {
      investedAmount,
      withdrawAmount: withdrawValue,
      profit: withdrawalProfit,
      totalWithdrawal,
      apy,
      monthsInvested,
      isLocked,
      fee,
      principalUsd,
      profitUsd,
      feeUsd,
      totalUsd,
      perTokenUsd,
    };
  };

  const withdrawalDetails = calculateWithdrawalDetails()

  const doWithdraw = async () => {
    setError(null);

    if (!vault) {
      setError("Vault not available.");
      return;
    }
    const amountNum = parseFloat(String(withdrawAmount).replace(/,/g, "")) || 0;
    if (!amountNum || amountNum <= 0) {
      setError("Enter a valid withdrawal amount.");
      return;
    }
    const maxValue = parseFloat(String(vault.amount ?? vault.userBalance ?? 0)) || 0;
    if (amountNum > maxValue) {
      setError("Requested amount exceeds available balance.");
      return;
    }

    setProcessing(true);
    setError(null);

    try {
      const payload = {
        vaultPlanId: vault.vaultPlanId ?? vault.vaultId ?? null,
        token: vault.token ?? null,
        amount: amountNum,
        walletAddress: wallet ?? null,
      };

      const resp = await apiClient.post("/api/withdraw", payload);
      const txHash = resp?.data?.txHash ?? resp?.data?.txhash ?? null;
      const summary = resp?.data?.summary ?? null;

      setResultTx(txHash || null);
      if (summary) setServerSummary(summary);

      if (typeof onWithdrawSuccess === "function") {
        try {
          await onWithdrawSuccess();
        } catch (err) {
          console.warn("onWithdrawSuccess failed", err);
        }
      }

      setSuccessOpen(true);
    } catch (err: any) {
      console.error("Withdraw error", err);
      const backendErr = err?.response?.data?.error ?? err?.message ?? String(err);
      setError(backendErr);
    } finally {
      setProcessing(false);
    }
  };

  const sliderPercent = (sliderValue / 10000) * 100
  const sliderTrackStyle = {
    background: `linear-gradient(to right, rgba(74,112,224,0.6) 0%, rgba(91,143,255,0.6) ${sliderPercent}%, rgba(255,255,255,0.08) ${sliderPercent}%, rgba(255,255,255,0.08) 100%)`,
  }

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[5px]"
      onClick={onClose}
    >
      <div
        className="vault-modal relative w-full max-w-[600px] md:w-[90%] max-h-[90vh] md:h-auto bg-[#141414] rounded-t-2xl md:rounded-[16px] border border-white/8 shadow-sm flex flex-col overflow-hidden p-2"
        onClick={(e) => e.stopPropagation()}
      >
        {/* header */}
        <div className="flex items-start justify-between px-5 md:px-7 py-3 md:py-5 border-b border-white/8 compact-header">
          <div className="flex-1 min-w-0">
            <h2 className="font-plusjakarta font-bold text-lg md:text-xl leading-6 text-[#d8e1f2] truncate">{vault?.name}</h2>
            <div className="flex gap-2 items-center text-[11px] text-[#9a9a9a] mt-1 compact-sub">
              <span className="px-2 py-0.5 rounded-md bg-[rgba(74,112,224,0.12)] border border-[rgba(74,112,224,0.25)] font-semibold text-[#5b8fff] text-xs">{vault?.minApy} - {vault?.maxApy}% APY</span>
              {!(vault?.userInvested) && (
                <span className="px-2 py-0.5 rounded-md font-semibold text-xs" style={{ background: 'rgba(0,0,0,0.12)', color: getRiskColor(vault?.risk), border: `1px solid ${getRiskColor(vault?.risk)}` }}>
                  {vault?.risk}
                </span>
              )}
            </div>
          </div>

          <button onClick={onClose} className="ml-2 p-2 rounded-md text-white/70 hover:text-white">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
        </div>

        {/* action tabs compact */}
        <div className="flex gap-2 px-3 sm:px-5 py-3 border-b border-white/8 compact-tabs">
          <button
            onClick={() => setActiveTab('deposit')}
            disabled={!!(vault?.userInvested)}
            className={`flex-1 rounded-lg px-2 py-3 md:py-4 flex items-center justify-center text-[12px] ${activeTab === 'deposit' ? 'bg-[#5b8fff]/10 border border-[#5b8fff]/30 text-[#5b8fff]' : 'bg-white/5 border border-white/8 text-[#d8e1f2] disabled:opacity-40'}`}
          >
            Deposit
          </button>

          <button
            onClick={() => vault?.userInvested && setActiveTab('withdraw')}
            disabled={!vault?.userInvested}
            className={`flex-1 rounded-lg px-2 py-3 md:py-4 flex items-center justify-center text-[12px] ${activeTab === 'withdraw' ? 'bg-[#5b8fff]/10 border border-[#5b8fff]/30 text-[#5b8fff]' : 'bg-white/5 border border-white/8 text-[#d8e1f2] disabled:opacity-40'}`}
          >
            Withdraw
          </button>

          <button
            onClick={() => setActiveTab('swap')}
            className={`flex-1 rounded-lg px-2py-3 md:py-4 flex items-center justify-center text-[12px] ${activeTab === 'swap' ? 'bg-[#5b8fff]/10 border border-[#5b8fff]/30 text-[#5b8fff]' : 'bg-white/5 border border-white/8 text-[#d8e1f2]'}`}
          >
            Swap
          </button>
        </div>

        {/* body */}
        <div className="px-3 sm:px-4 py-2 flex flex-col flex-1 min-h-0 overflow-hidden">
          {/* deposit */}
          {activeTab === 'deposit' && (
            <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="flex flex-col gap-3 overflow-y-auto pr-1 pb-4 min-h-0">
                <div className="px-3 py-4 md:px-4 md:py-5 bg-[#1a1a1a] border border-white/8 rounded-lg">
                  <p className="text-sm md:text-base text-[#d8e1f2] leading-5 mb-1">You could be making <span className="text-[#00d37b] font-bold">${expectedReturns.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>/year</p>
                  <p className="text-sm text-[#9a9a9a]">by depositing ${sliderValue.toFixed(2) || '0.00'}</p>

                  <div className="mt-2">
                    <div className="relative w-full h-1 rounded-md overflow-hidden" style={sliderTrackStyle}>
                      <input
                        type="range"
                        min="0"
                        max="10000"
                        step="100"
                        value={sliderValue}
                        onChange={(e) => onSliderChange(Number(e.target.value))}
                        className="absolute inset-0 w-full h-2 appearance-none rounded-full bg-transparent cursor-pointer z-10"
                        style={{ top: '-11px', height: '24px' }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-3">
                  <h3 className="text-sm font-semibold text-[#d8e1f2] mb-2">Strategy details</h3>
                  <div className="p-3 bg-[#1a1a1a] border border-white/8 rounded-lg flex flex-col gap-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="text-[10px] text-[#9a9a9a] uppercase">Min Deposit</div>
                        <div className="text-sm text-[#d8e1f2]">{vault?.minDepositLabel}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#9a9a9a] uppercase">Lockup Hours</div>
                        <div className="text-sm text-[#d8e1f2]">{vault?.lockHours} </div>
                      </div>
                    </div>

                    <div className="h-[1px] bg-white/8 my-1" />

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="text-[10px] text-[#9a9a9a] uppercase">Status</div>
                        <div className="text-sm text-[#71f06f]">Active</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#9a9a9a] uppercase">Risk</div>
                        <div className="flex items-center gap-2 mt-2">
                          <div className="flex gap-1 items-center" aria-hidden>
                            {[...Array(4)].map((_, i) => (
                              <span key={i} className={`w-[10px] h-[10px] rounded-full`} style={{ backgroundColor: i < getRiskDots(vault?.risk) ? getRiskColor(vault?.risk) : 'rgba(255,255,255,0.2)' }} />
                            ))}
                          </div>
                          <div className="text-[13px] text-[#d8e1f2]">{vault?.riskLevel}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 px-2 py-2 bg-[#1a1a1a] border border-white/8 rounded-lg">
                  <h3 className="text-xs font-semibold text-[#d8e1f2] mb-1">About</h3>
                  <p className="text-sm text-[#9a9a9a] leading-5 truncate">{vault?.description}</p>
                </div>
              </div>

              {/* sticky compact footer */}
              <div className="mt-auto pt-2 border-t border-white/8 bg-[#141414] sticky bottom-0 z-10">
                <div className="flex flex-col gap-2 px-2 py-2">
                  <label className="text-xs font-medium text-[#9a9a9a]">Amount</label>
                  <div className="flex items-center gap-2 px-2 py-2 bg-[#1a1a1a] border border-[rgba(255,255,255,0.08)] rounded-xl">
                    <input
                      type="number"
                      step="any"
                      placeholder="0.00"
                      value={amount}
                      onChange={(e) => onAmountInputChange(e.target.value)}
                      className="flex-1 bg-transparent outline-none text-lg font-bold text-[#d8e1f2] min-w-0"
                    />

                    <div className="flex items-center gap-2 px-2 py-1 bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.06)] rounded-md">
                      <img src={selectedToken?.icon ?? imgCryptocurrencyColorBtc} alt={selectedToken?.symbol ?? "TOKEN"} className="w-4 h-4 rounded-full" />
                      <select
                        value={selectedToken?.id ?? ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          const t = availableTokens.find((tok) => tok.id === val) ?? null;
                          if (t) setSelectedToken(t);
                        }}
                        className="bg-transparent text-sm font-semibold text-[#d8e1f2] outline-none"
                      >
                        {availableTokens.map((tok) => (
                          <option key={tok.id} value={tok.id}>{tok.symbol}</option>
                        ))}
                      </select>
                    </div>

                  </div>
                  {(amountUsd < ((vault?.minDeposit ?? 0) - 1)) && (amountUsd > 0) && (
                    <p className="text-xs text-red-500">
                      Minimum deposit is ${vault?.minDeposit}
                    </p>
                  )}

                  <div className="flex items-center justify-between text-xs text-[#9a9a9a]">
                    <div>Balance: {selectedToken ? `${selectedToken.balance} ${selectedToken.symbol}` : "-"}</div>
                    <div className="flex items-center gap-2">
                      <button onClick={handleMax} className="px-2 py-1 text-[12px] rounded-md bg-[rgba(74,112,224,0.12)] border border-[rgba(74,112,224,0.18)] text-[#5b8fff]">MAX</button>
                    </div>
                  </div>

                  <div className="flex gap-2 mt-2">
                    <button onClick={onClose} className="flex-1 py-2 rounded-lg bg-[#1a1a1a] border border-white/8 text-[#d8e1f2] text-sm">Cancel</button>
                    <button
                      onClick={handleInvest}
                      disabled={
                        !amount ||
                        parseFloat(amount) <= 0 ||
                        amountUsd < ((vault?.minDeposit ?? 0) -1 )
                      }
                      className="flex-1 py-2 rounded-lg bg-gradient-to-br from-[#4a70e0] to-[#5b8fff] text-white text-sm disabled:opacity-50"
                    >
                      Confirm
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* withdraw */}
          {activeTab === 'withdraw' && (
            <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="flex flex-col gap-2 overflow-y-auto pr-1 pb-4 min-h-0">
                {vault?.userInvested ? (
                  <>
                    <div className="p-3 bg-[#1a1a1a] border border-white/8 rounded-lg">
                      <h3 className="text-[14px] text-center font-semibold text-[#d8e1f2] mb-2">Withdrawal Summary</h3>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div>
                          <div className="text-[10px] text-[#9a9a9a] uppercase">You Invested</div>
                          <div className="text-[13px] font-bold text-[#d8e1f2]">{(vault?.amount ?? 0).toFixed(2)} {vault?.token}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-[#9a9a9a] uppercase">APY</div>
                          <div className="text-[13px] font-bold text-[#d8e1f2]"> {vault.minApy} - {vault.maxApy}% APY</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-[#9a9a9a] uppercase">Locked Until</div>
                          <div className="text-[13px] font-bold text-[#d8e1f2]">{formatDate(vault?.lockedUntil)}</div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="text-[13px] font-medium text-[#9a9a9a] block mb-1">Withdrawal</label>
                      <div className="flex items-center gap-2 p-2 bg-[#1a1a1a] border border-white/8 rounded-lg">
                        <input
                          type="tel"
                          placeholder="0.00"
                          value={withdrawAmount}
                          onChange={(e) => setWithdrawAmount(e.target.value)}
                          className="flex-1 bg-transparent border-0 outline-none text-[16px] font-bold text-[#d8e1f2] placeholder:text-white/40"
                        />
                        <div className="px-2 py-1 rounded-md bg-white/5 border border-white/8 text-[13px] font-semibold text-white/90">{vault?.token}</div>
                        <button onClick={() => setWithdrawAmount(String(vault?.amount ?? vault?.userBalance ?? 0))} className="px-2 py-1 rounded-md bg-[rgba(74,112,224,0.12)] border border-[rgba(74,112,224,0.18)] font-semibold text-[#5b8fff]">MAX</button>
                      </div>
                    </div>

                    {withdrawalDetails && (
                      <div className="mt-2 p-3 bg-[#1a1a1a] border border-white/8 rounded-lg">
                        <div className="flex items-center justify-between text-[13px]">
                          <div>Principal</div>
                          <div className="text-right">
                            <div className="font-semibold text-[#d8e1f2]">{withdrawalDetails.withdrawAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 3 })} {vault?.token}</div>
                            <div className="text-xs text-[#9a9a9a]">≈ ${withdrawalDetails.principalUsd.toFixed(2)}</div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[13px] mt-2">
                          <div>Profit</div>
                          <div className="text-right">
                            <div className="font-semibold text-[#00d37b]">+ {withdrawalDetails.profit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 3 })} {vault?.token}</div>
                            <div className="text-xs text-[#9a9a9a]">≈ ${withdrawalDetails.profitUsd.toFixed(2)}</div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[13px] mt-2">
                          <div>Early Withdrawal fee</div>
                          <div className="text-right">
                            <div className="font-semibold text-[#d32000]">- {withdrawalDetails.fee.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 3 })} {vault?.token}</div>
                            <div className="text-xs text-[#9a9a9a]">≈ ${withdrawalDetails.feeUsd.toFixed(2)}</div>
                          </div>
                        </div>

                        <div className="h-[1px] bg-white/8 my-2" />

                        <div className="flex items-center justify-between text-[13px]">
                          <div className="font-semibold text-[#9a9a9a]">You'll Receive</div>
                          <div className="text-right font-bold text-[#5b8fff]">{withdrawalDetails.totalWithdrawal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 3 })} {vault?.token}</div>
                        </div>
                      </div>
                    )}

                    <div className="mt-2 p-3 rounded-lg bg-[rgba(74,112,224,0.06)] border border-[rgba(74,112,224,0.12)] text-[13px] text-[#9a9a9a]">
                      Withdrawals processed instantly to your wallet.
                    </div>
                  </>
                ) : (
                  <div className="py-6 text-center text-[13px] text-[#9a9a9a]">You haven't invested yet. Deposit first to enable withdrawals.</div>
                )}
              </div>

              {vault?.userInvested && (
                <div className="mt-auto pt-2 border-t border-white/8 sticky bottom-0 z-10 bg-[#141414] p-2">
                  <div className="flex gap-2">
                    <button onClick={onClose} className="flex-1 py-2 rounded-lg bg-[#1a1a1a] border border-white/8 text-[#d8e1f2] text-sm">Cancel</button>
                    <button onClick={() => void doWithdraw()} disabled={!withdrawAmount || parseFloat(withdrawAmount) <= 0 || processing} className="flex-1 py-2 rounded-lg bg-gradient-to-br from-[#4a70e0] to-[#5b8fff] text-white text-sm disabled:opacity-50">{processing ? "Processing..." : "Confirm"}</button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* swap */}
          {activeTab === 'swap' && (
            <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="overflow-y-auto pb-4 min-h-0">
                <Swap/>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* processing, success, error modals remain unchanged but scaled smaller */}
      <Modal isOpen={processing} onClose={() => { }} centerOnMobile>
        <div className="text-center px-4 py-5">
          <div className="mx-auto w-10 h-10 border-6 border-t-transparent rounded-full animate-spin border-[#005CE6] mb-3" />
          <h3 className="text-base font-semibold text-white mb-1">Processing</h3>
          <p className="text-sm text-[#A4A4A4]">Submitting your request</p>
        </div>
      </Modal>

      <Modal isOpen={successOpen} onClose={() => { setSuccessOpen(false); onClose(); }} centerOnMobile>
        <div className="text-center px-4">
          <div className="flex justify-center mb-3">
            <div className="w-12 h-12 bg-[#005CE6] rounded-full flex items-center justify-center">
              <svg className="w-7 h-7 text-black" fill="currentColor" viewBox="0 0 20 20"><path d="M16.707 5.293a1 1 0 00-1.414-1.414L8 11.172 4.707 7.879A1 1 0 003.293 9.293l4 4a1 1 0 001.414 0l8-8z" /></svg>
            </div>
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">Success</h3>
          {resultTx && <div className="mb-2"><a href={explorerTxUrl(resultTx)} target="_blank" rel="noreferrer" className="text-xs text-[#A4A4A4] underline">View on Explorer</a></div>}
          {serverSummary && <div className="mb-2 text-sm text-[#9a9a9a]">You withdrew {serverSummary.total?.toFixed(3) ?? 0} {vault?.token} <br /> Rewards: {serverSummary.rewards?.toFixed(3) ?? 0} {vault?.token} <br /> Fee:  {serverSummary.fee?.toFixed(3) ?? 0} {vault?.token}</div>}
          <div className="flex gap-2 justify-center"><Button text="Return" color="blue" onClick={() => { setSuccessOpen(false); onClose(); }} /></div>
        </div>
      </Modal>

      <ErrorModal
        isOpen={!!error && !processing}
        onClose={() => setError(null)}
        title="Withdrawal failed"
        message={error ?? "An unexpected error occurred"}
        onRetry={() => setError(null)}
        
      />

      {/* compacting CSS for very small phones */}
      <style jsx>{`
        /* compact rules for very small screens (<= 380px) */
        @media (max-width: 380px) {
          .vault-modal { border-radius: 12px 12px 0 0; height: 82vh; }
          .vault-modal .compact-header { padding-left: 8px; padding-right: 8px; padding-top: 8px; padding-bottom: 8px; }
          .vault-modal .compact-tabs { gap: 6px; padding-left: 8px; padding-right: 8px; }
          .vault-modal .compact-sub { display: none; } /* hide secondary header line on tiny screens */
          .vault-modal .compact-header h2 { font-size: 14px; }
          .vault-modal .compact-input { font-size: 15px; }
          .vault-modal .compact-px { padding-left: 8px; padding-right: 8px; }
        }
      `}</style>
    </div>
  )
}
