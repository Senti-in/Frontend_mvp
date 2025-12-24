import { fmt, formatDate } from '@/lib/helpers'
import React from 'react'

export default function VaultCard({ vault, onClick, isBestPerformer = false }: {vault : any, onClick : () => void, isBestPerformer? : boolean}) {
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

  const getRiskLevel = (risk : any) => {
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

  const riskLevel = getRiskLevel(vault.risk)
  const riskColor = getRiskColor(vault.risk)
  const riskPercent = `${(riskLevel / 4) * 100}%`

  return (
    <div
      onClick={onClick}
      className={`relative flex flex-col gap-4 p-5 rounded-[16px] min-h-[250px] md:min-h-[320px] h-full overflow-hidden cursor-pointer transition-transform duration-200 ease-in-out border border-white/8 bg-[#1a1a1a] shadow-[0px_0px_4.2px_rgba(0,0,0,0.02)]`}
      // pseudo-element effect: left gradient bar expanding on hover
      style={{}}
    >
      {/* left gradient bar */}
      <span
        aria-hidden
        className="absolute left-0 top-0 h-0 w-[3px] rounded-tr-sm rounded-br-sm transition-[height] duration-200"
        style={{
          background: 'linear-gradient(180deg, rgba(74,112,224,0.8) 0%, rgba(91,143,255,0.8) 100%)',
        }}
      />

      {/* Hover styles via wrapper group */}
      <div className="group absolute inset-0 pointer-events-none"></div>

      <div className="flex items-start justify-between gap-3 z-10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 flex items-center justify-center bg-white/5 border border-white/8 shadow-[0_2px_8px_rgba(0,0,0,0.2)]">
            <img src={vault.token == "SOL" ? vault.assets?.[0] : vault.token == "USDC" ? vault.assets[1] :   vault.assets[2] } alt={vault.assetNames?.[0]} className="w-full h-full object-cover" />
          </div>

          <div className="flex flex-col gap-2 min-w-0">
            <h3 className="font-plusjakarta font-bold text-[#d8e1f2] truncate">{vault.name}</h3>
          </div>
        </div>

        <div className="z-10 flex-shrink-0">
          <div className="px-3 py-2 rounded-[20px] font-semibold text-xs" style={{ background: 'linear-gradient(135deg, rgba(0,211,123,0.25) 0%, rgba(0,211,123,0.15) 100%)', border: '1px solid rgba(0,211,123,0.4)', color: '#00d37b', boxShadow: '0 2px 8px rgba(0,211,123,0.2)' }}>
            {vault.minApy} - {vault.maxApy}% APY
          </div>
        </div>
      </div>

        {vault.userInvested == false && ( 
        <div className="p-3 rounded-lg bg-white/3 border border-white/5 z-10">
            <p className="text-[12px] text-[#9a9a9a] leading-[1.5] line-clamp-2">{vault.description}</p>
        </div>
        )}

        {vault.userInvested ? (
            <div className="flex flex-col gap-3 pt-3 border-t border-white/8 z-10">
                <div className="flex items-center justify-between">
                <div className="flex flex-col">
                    <span className="text-[9px] font-semibold text-[#9a9a9a] uppercase tracking-[0.5px]">Rewards</span>
                    <span className="text-sm font-medium text-[#d8e1f2]">{fmt(vault.rewardsAccrued)} {vault.token}</span>
                </div>

                <div className="flex items-center gap-3">
                    <div className="flex flex-col">
                    <span className="text-[9px] font-semibold text-[#9a9a9a] uppercase tracking-[0.5px]">Status</span>
                    <span className="leading-[1.4] text-sm line-clamp-2">{vault.isUnlocked ? "Unlocked" : "Locked"}</span>
                    </div>
                </div>
                </div>

                <div className="flex flex-col">
                <span className="text-[9px] font-semibold text-[#9a9a9a] uppercase tracking-[0.5px]">Locked Until</span>
                <span className="leading-[1.4] text-sm line-clamp-2">{formatDate(vault.lockedUntil)}</span>
                </div>
            </div>
        ) : ( 
            <div className="flex flex-col gap-3 pt-3 border-t border-white/8 z-10">
                <div className="flex items-center justify-between">
                <div className="flex flex-col">
                    <span className="text-[9px] font-semibold text-[#9a9a9a] uppercase tracking-[0.5px]">Min Deposit</span>
                    <span className="text-sm font-medium text-[#d8e1f2]">{vault.minDepositLabel}</span>
                </div>

                <div className="flex items-center gap-3">
                    <div className="flex flex-col">
                    <span className="text-[9px] font-semibold text-[#9a9a9a] uppercase tracking-[0.5px]">Risk Level</span>
                    <div className="flex items-center gap-2 mt-1">
                        <div className="w-[60px] h-1.5 bg-white/10 rounded overflow-hidden relative">
                        <div className="h-full rounded" style={{ width: riskPercent, backgroundColor: riskColor, boxShadow: `0 0 6px ${riskColor}` }} />
                        </div>
                    </div>
                    </div>
                </div>
                </div>

                <div className="flex flex-col">
                <span className="text-[9px] font-semibold text-[#9a9a9a] uppercase tracking-[0.5px]">Lockup Period</span>
                <span className="leading-[1.4] text-sm line-clamp-2">{vault.lockHours > 0 ? `${vault.lockHours} Hours` : vault.lockHours }</span>
                </div>
            </div>
        )}


      {isBestPerformer && (
        <div className="mt-2 p-3 rounded-lg" style={{ background: 'linear-gradient(135deg, rgba(0,211,123,0.15) 0%, rgba(0,211,123,0.08) 100%)', border: '1px solid rgba(0,211,123,0.3)', position: 'relative', overflow: 'hidden' }}>
          <span style={{ content: "", position: 'absolute', top: 0, right: 0, width: 40, height: 40, background: 'linear-gradient(135deg, rgba(0,211,123,0.2) 0%, transparent 100%)', borderRadius: '0 12px 0 50%' }} />
          <div className="flex items-center justify-between mb-1">
            <span className="px-2 py-1 rounded-md text-[10px] font-semibold" style={{ background: 'rgba(0,211,123,0.3)', border: '1px solid rgba(0,211,123,0.4)', color: '#00d37b' }}>Best performer</span>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 12L8 7L13 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
          <p className="text-[12px] text-[#d8e1f2]">You could be making <span className="font-semibold text-[#00d37b]">${(1000 * (vault.apy / 100)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>/year by depositing $1,000</p>
        </div>
      )}

      {vault.userInvested && (
        <div className="mt-3 inline-flex items-center gap-3 px-3 py-2 rounded-md" style={{ background: 'linear-gradient(135deg, rgba(0,211,123,0.15) 0%, rgba(0,211,123,0.08) 100%)', border: '1px solid rgba(0,211,123,0.3)', color: '#00d37b' }}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M11.6667 3.5L5.25 9.91667L2.33333 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span className="text-[12px] font-semibold text-[#00d37b]">Invested: {vault.amount.toFixed(2)} {vault.token}</span>
        </div>
      )}

      <div className="vaultCardCTA mt-auto pt-3 border-t border-white/8 z-10">
        <button
          onClick={(e) => {
            e.stopPropagation()
            onClick()
          }}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-semibold text-[13px] transition-all"
          style={{ background: 'linear-gradient(135deg, rgba(74,112,224,0.2) 0%, rgba(91,143,255,0.2) 100%)', border: '1px solid rgba(74,112,224,0.3)', color: '#5b8fff' }}
        >
          {vault.userInvested ? 'Manage' : 'View Details'}
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6 12L10 8L6 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </div>

      {/* Hover behaviour: increase left bar height and subtle transform */}
      <style jsx>{`
        div[data-hover] {}
      `}</style>
    </div>
  )
}
