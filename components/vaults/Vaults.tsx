// components/Vaults.tsx
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import SearchFilterBar from "./SearchFilterBar";
import VaultCard from "./VaultCard";
import VaultDetailsModal from "./VaultDetailsModal";
import apiClient from "@/lib/apiClient";   

/* Example image imports — replace with your actual paths */
import {
  imgUSDT,
  imgUSDC,
  imgSOL,
  imgCryptocurrencyColorBtc,
  imgImageRemovebgPreview11,
} from "@/constants/images";
import { capitalizeFirst, explorerTxUrl } from "@/lib/helpers";
import { useWalletBalancesRealtime } from "@/hooks/useWalletBalancesRealtime";
import { useSendTransaction } from "@/hooks/useSendTransaction";
import { useTransactions } from "@/context/TransactionsContext";
import ErrorModal from "../ui/ErrorModal";
import Button from "../Button";
import Modal from "../ui/Modal";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

type VaultPlanRaw = {
  id: string;
  name: string;
  description?: string | null;
  risk?: string | null;
  minApy?: number | null; // decimal e.g. 0.12
  maxApy?: number | null; // decimal e.g. 0.12
  token: string;
  lockHours: number;
  minDeposit?: number | null;
  isActive?: boolean;
  createdAt?: string;
  vaults?: any[];
  vaultPubkey: string;
};


type UserVaultDetail = {
  vaultName: string;
  vaultPubkey: string;
  token: string;
  amount: number;
  yieldRateRange?: { 
    minApy?: number | null;
    maxApy?: number | null;
  };
  minApy?: number | null;
  maxApy?: number | null;
  lockedUntil?: string | null;
  isUnlocked: boolean;
  rewardsAccrued: number;
  usdPrice?: number | null;
  usdValue?: number;
  vaultPlanId?: string | null;
  vaultId?: string | null;
  userVaultId?: string | null;
};

 type LastAttempt = {
  token: string;
  amount: number;
  vaultPlanId: string;
  recipient: string;
  txid?: string;         // populated when on-chain send succeeded
  deposited?: boolean;   // true when deposit endpoint succeeded
};


const Vaults: React.FC = () => {
  const router = useRouter();
  const { user } = useAuth();
  const [userVaults, setUserVaults] = useState<UserVaultDetail[] | null>(null);
  const { prices, bySymbol, tokens, refresh: refreshTokens } = useWalletBalancesRealtime("https://api.devnet.solana.com");
  const [vaultPlans, setVaultPlans] = useState<VaultPlanRaw[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedVault, setSelectedVault] = useState<any | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState({
    risk: "all",
    apyRange: "all",
    assetType: "all",
  });

  const { refresh: refreshTransactions } = useTransactions();

  // deposit flow state
  const lastAttemptRef = useRef<LastAttempt | null>(null);
  const { send, loading: sendLoading, error: sendError } = useSendTransaction();

  const [processingOpen, setProcessingOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [errorOpen, setErrorOpen] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [lastTxId, setLastTxId] = useState<string | null>(null);
  const [lastResultDetails, setLastResultDetails] = useState<{ amount: number; token: string; recipient: string } | null>(null);



  // --- fetch all vault ---
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);

    apiClient
      .get("/api/vaultsplan")
      .then((resp) => {
        if (!mounted) return;
        const plans = (resp.data?.vaultPlans ?? []) as VaultPlanRaw[];
        const activePlans = plans.filter((p) => p.isActive);
        setVaultPlans(activePlans);

      })
      .catch((err) => {
        console.error("Failed to fetch vault plans", err);
        if (!mounted) return;
        setError(err?.response?.data?.error ?? err.message ?? "Failed to load plans");
      })
      .finally(() => {
        if (!mounted) return;
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

   const vaults = useMemo(() => {
      if (!vaultPlans) return [];
      return vaultPlans.map((p) => {
        return {
          id: p.id,
          name: capitalizeFirst(p.name),
          description: capitalizeFirst(p.description ?? ""),
          minApy: p.minApy, 
          maxApy: p.maxApy,
          minDepositLabel: p.minDeposit != null ? `$${p.minDeposit}` : "—",
          minDeposit: p.minDeposit ?? 0,
          lockHours: p.lockHours > 0 ? `${p.lockHours}` : "Flexible",
          token: p.token,
          risk: p.risk ?? "Unknown",
          assets: [imgSOL, imgUSDC, imgUSDT],
          date: p.createdAt,
          vaultPubkey: p.vaultPubkey
        };
      });
    }, [vaultPlans]);

    const mountedRef = useRef(true);
    
      // Fetch user vaults
      const getVaultsForCurrentUser = async () => {
        if (!user?.id) {
          setUserVaults([]);
          return;
        }
    
        setLoading(true);
        setError(null);
        try {
          const resp = await apiClient.get(`/api/user/${user.id}/details`);
          const data = resp.data;
          const rawVaults = (data?.vaults ?? []) as UserVaultDetail[];
    
          const normalized: UserVaultDetail[] = rawVaults.map((v) => {
            const token = (v.token ?? "SOL").toString().toUpperCase();
            const amountNum = typeof v.amount === "string" ? Number(v.amount) : (v.amount ?? 0);
    
            const findPrice = () => {
              const p = (prices as any)?.[token];
              if (p && typeof p.price === "number") return p.price;
              const agg = (bySymbol as any)?.[token];
              if (agg && typeof agg.usdPrice === "number") return agg.usdPrice;
              const allValues = Object.values(prices || {}) as any[];
              for (const val of allValues) {
                const raw = val?.raw ?? val?.parsed ?? val;
                if (!raw) continue;
                if ((raw?.symbol && String(raw.symbol).toUpperCase() === token) || (raw?.asset && String(raw.asset).toUpperCase() === token)) {
                  if (typeof val.price === "number") return val.price;
                }
              }
              return null;
            };
    
            const usdPrice = findPrice();
            const usdValue = usdPrice != null ? (amountNum * usdPrice) : 0;
    
            return {
              vaultName: v.vaultName ?? "Vault",
              vaultPubkey: v.vaultPubkey ?? v.vaultPubkey ?? "",
              token,
              amount: Number(amountNum),
              minApy: v.yieldRateRange?.minApy ?? 0,
              maxApy: v.yieldRateRange?.maxApy ?? 0,
              lockedUntil: v.lockedUntil ?? null,
              isUnlocked: !!v.isUnlocked,
              rewardsAccrued: typeof v.rewardsAccrued === "string" ? Number(v.rewardsAccrued) : (v.rewardsAccrued ?? 0),
              vaultPlanId: v.vaultPlanId,
              vaultId: v.vaultId,
              userVaultId: v.userVaultId,
              usdPrice,
              usdValue,
            };
          });
    
          if (!mountedRef.current) return;
          setUserVaults(normalized);
        } catch (err: any) {
          console.error("Failed to fetch user vaults", err);
          if (!mountedRef.current) return;
          setError(err?.response?.data?.error ?? err?.message ?? "Failed to load vaults");
          setUserVaults([]);
        } finally {
          if (!mountedRef.current) return;
          setLoading(false);
        }
      };
    
      useEffect(() => {
        mountedRef.current = true;
        getVaultsForCurrentUser();
        return () => {
          mountedRef.current = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [user?.id]);
    
      const refresh = async () => {
        await getVaultsForCurrentUser();
      };
    
      const formatDate = (iso?: string | null) => {
        if (!iso) return "—";
        try {
          const d = new Date(iso);
          return d.toLocaleString();
        } catch {
          return iso;
        }
      };
    
      const userVaultList = useMemo(() => {
        if (!userVaults) return [];
        return userVaults.map((v) => {
          const usdPrice = (v as any).usdPrice ?? null;
          const usdValue = (v as any).usdValue ?? (usdPrice != null ? v.amount * usdPrice : 0);
          return { 
            ...v, usdPrice, usdValue, 
            userInvested : true,
            id: v.vaultId,
            name: capitalizeFirst(v.vaultName),
            minApy: v.minApy,
            maxApy: v.maxApy,
            assets: [imgSOL, imgUSDC, imgUSDT],
            token: v.token,
            vaultPubkey: v.vaultPubkey
          };
        });
      }, [userVaults, prices, bySymbol]);

  const handleVaultClick = (vault: any) => {
    setSelectedVault(vault);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setSelectedVault(null);
    setIsModalOpen(false);
  };

  useEffect(() => {
    const openHandler = (e: any) => {
      const id = e?.detail?.vaultId;
      if (!id) return;
      const v = vaults.find((x) => x.id === String(id));
      if (v) {
        setSelectedVault(v);
        setIsModalOpen(true);
      }
    };
    window.addEventListener("openVault", openHandler);
    return () => window.removeEventListener("openVault", openHandler);
  }, [vaults]);

  // ---- deposit flow ----
  // lastAttemptRef stores token, amount (token units), vaultId, recipient, txid, deposited
  async function runDepositFlow(params: { token: string; amount: number; vaultId: string; recipient: string }) {
    setProcessingOpen(true);
    setResultMsg(null);
    setLastTxId(null);

    lastAttemptRef.current = {
      token: params.token,
      amount: params.amount,
      vaultPlanId: params.vaultId,
      recipient: params.recipient,
      txid: undefined,
      deposited: false,
    };

    try {
      const sendResult = await send({
        token: params.token as any,
        amount: params.amount,
        recipient: params.recipient,
      });

      if (!sendResult.success) {
        const errMsg = sendResult.error ?? "On-chain transfer failed";
        setResultMsg(errMsg);
        throw new Error(errMsg);
      }

      const txid = sendResult.txid;
      if (lastAttemptRef.current) lastAttemptRef.current.txid = txid;

      // call deposit endpoint
      try {
        await apiClient.post("/api/deposit", {
          token: params.token,
          amount: params.amount,
          vaultPlanId: params.vaultId,
          txHash: txid,
        });

        // deposit recorded
        if (lastAttemptRef.current) lastAttemptRef.current.deposited = true;

        await refresh()
        setProcessingOpen(false);
        setSuccessOpen(true);
        setLastTxId(txid as string);
        setLastResultDetails({ amount: params.amount, token: params.token, recipient: params.recipient });
        refreshTransactions()
        refreshTokens()
        return { success: true, txid };
      } catch (depositErr: any) {
        const depositMsg = depositErr?.response?.data ?? depositErr?.message ?? String(depositErr);
        setResultMsg(String(depositMsg));
        setProcessingOpen(false);
        setErrorOpen(true);
        return { success: false, error: depositMsg, txid };
      }
    } catch (err: any) {
      console.error("runDepositFlow error", err);
      setProcessingOpen(false);
      const message = err?.message ?? String(err) ?? "Transaction failed";
      setResultMsg(message);
      setErrorOpen(true);
      return { success: false, error: message };
    }
  }

  // retry handler (deposit-only retry if tx exists)
  async function handleRetry() {
    const last = lastAttemptRef.current;
    if (!last) {
      setResultMsg("Nothing to retry");
      return;
    }
    setErrorOpen(false);
    setResultMsg(null);

    if (last.txid && !last.deposited) {
      try {
        setProcessingOpen(true);
        await apiClient.post("/api/deposit", {
          token: last.token,
          amount: last.amount,
          vaultId: last.vaultPlanId,
          txHash: last.txid,
        });

        lastAttemptRef.current = { ...last, deposited: true };
        setProcessingOpen(false);
        setSuccessOpen(true);
        setLastTxId(last.txid);
        setLastResultDetails({ amount: last.amount, token: last.token, recipient: last.recipient });
        return;
      } catch (err: any) {
        console.error("deposit-only retry failed", err);
        setProcessingOpen(false);
        const message = err?.response?.data?.error ?? err?.message ?? String(err);
        setResultMsg(String(message));
        setErrorOpen(true);
        return;
      }
    }

    // else re-run full flow
    try {
      setProcessingOpen(true);
      await runDepositFlow({
        token: last.token,
        amount: last.amount,
        vaultId: last.vaultPlanId,
        recipient: last.recipient,
      });
    } finally {
      setProcessingOpen(false);
    }
  }


    async function handleVaultDeposit({ vaultId, recipient, token, amount }: { vaultId: string; recipient: string; token: string; amount: number }) {
      await runDepositFlow({ token, amount, vaultId, recipient });
    }


  return (
    <div className="grid grid-cols-1 gap-6 w-full">
      {/* header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl md:text-3xl font-extrabold">Vaults</h1>
        <p className="text-xs md:text-sm text-gray-400">Discover and invest in high-yield opportunities</p>
      </div>

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <SearchFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          filters={filters}
          onFiltersChange={setFilters}
        />
      </div>

      {userVaultList.some((v) => v.userInvested) && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-lg font-semibold">Your Investments</h2>
              <p className="text-xs text-gray-400">Vaults you currently hold positions in</p>
            </div>
          </div>
          <div className="grid gap-8 md:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {userVaultList.filter((v) => v.userInvested).map((vault) => (
              <VaultCard key={vault.vaultId} vault={vault} onClick={() => handleVaultClick(vault)} />
            ))}
          </div>
        </section>
      )}

      <section className="mt-5">
        <div className="mb-3">
          <h2 className="text-lg font-semibold">Explore Vaults</h2>
        </div>

        <div className="grid gap-8 md:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {vaults.map((vault) => (
            <VaultCard key={vault.id} vault={vault} onClick={() => handleVaultClick(vault)} />
          ))}
        </div>

        { loading && (
             <div className="py-12 text-center text-gray-400">Looking for Vaults...</div>
        )}

        {(vaults.length === 0 && !loading)  && (
          <div className="py-12 text-center text-gray-400">No vaults found.</div>
        )}
      </section>

      {selectedVault && (
        <VaultDetailsModal isOpen={isModalOpen} onClose={handleCloseModal} vault={selectedVault} 
          onDeposit={async (opts: { token: string; amount: number }) => {
            // console.log(selectedVault)
            // determine recipient pubkey
            const recipient = selectedVault.vaultPubkey ?? selectedVault.vaults?.[0]?.vaultPubkey ?? null;
            if (!recipient) {
              setResultMsg("Vault recipient not available");
              setErrorOpen(true);
              return;
            }
            // keep last attempt context
            lastAttemptRef.current = {
              token: opts.token,
              amount: opts.amount,
              vaultPlanId: selectedVault.id,
              recipient,
            };
            await handleVaultDeposit({ vaultId: selectedVault.id, recipient, token: opts.token, amount: opts.amount });
          }}
          onWithdrawSuccess={async () => {
            // refresh both lists after withdrawal
            await refresh();
          }}
        />
      )}

      {/* Processing Modal */}
      <Modal isOpen={processingOpen} onClose={() => {}} centerOnMobile>
        <div className="text-center py-5">
          <div className="mx-auto w-16 h-16 border-8 border-t-transparent border-b-transparent border-l-transparent rounded-full animate-spin border-[#005CE6] mb-6" />
          <h3 className="textlg md:text-xl font-semibold text-white mb-4">Processing your transaction</h3>
          <p className="text-sm text-[#A4A4A4]">Preparing and broadcasting your transaction. This may take a few seconds.</p>
        </div>
      </Modal>

      {/* Success modal */}
      <Modal isOpen={successOpen} onClose={() => setSuccessOpen(false)} centerOnMobile>
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <div className="h-12 w-12 md:w-16 md:h-16 bg-[#005CE6] rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 md:w-10 md:h-10 text-black" fill="currentColor" viewBox="0 0 20 20">
                <path d="M16.707 5.293a1 1 0 00-1.414-1.414L8 11.172 4.707 7.879A1 1 0 003.293 9.293l4 4a1 1 0 001.414 0l8-8z" />
              </svg>
            </div>
          </div>

          <h3 className="text-lg md:text-2xl font-bold text-white mb-2">Deposit Successful!</h3>
          <p className="text-xs md:text-sm text-[#A4A4A4] mb-4">
            {lastResultDetails
              ? `Deposited ${lastResultDetails.amount} ${lastResultDetails.token} to Vault.`
              : "Transaction successful."}
          </p>

          {lastTxId && (
            <div className="mb-4">
              <a href={explorerTxUrl(lastTxId)} target="_blank" rel="noreferrer" className="inline-block px-4 py-2 underline text-[#A4A4A4] text-xs transition">
                View on Explorer
              </a>
            </div>
          )}

          <div className="mt-6 space-y-3 flex flex-col w-full">
            <Button
              text="Deposit again"
              color="blue"
              onClick={() => {
                setSuccessOpen(false);
              }}
              otherstyles="max-sm:text-xs"
            />
            <Button
              text="View my savings"
              color="dark"
              onClick={() => {
                router.push("/vaults");
              }}
               otherstyles="max-sm:text-xs"
            />
          </div>
        </div>
      </Modal>

      {/* Error modal */}
      <ErrorModal
        isOpen={errorOpen}
        onClose={() => setErrorOpen(false)}
        onRetry={handleRetry}
        title="Deposit failed"
        message={resultMsg ?? "An error occurred while sending transaction."}
        hint={sendError ?? undefined}
        
      />
    </div>
  );
};

export default Vaults;
