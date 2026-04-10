import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useBackend } from "@/hooks/useBackend";
import { TrendingUp, Flame } from "lucide-react";
import { createPageUrl } from "@/utils";

export default function BagsFmTicker({ onTokenClick }) {
  const base44 = useBackend();
  const { data: bagsTokens, isLoading, error } = useQuery({
    queryKey: ['bags-tokens'],
    queryFn: async () => {
      try {
        console.log('🔥 Fetching Bags.fm tokens...');
        const response = await base44.functions.invoke('getBagsTokens', { limit: 20 });
        console.log('✅ Bags.fm response:', response);
        const tokens = response?.data?.tokens || [];
        console.log('📊 Bags.fm tokens count:', tokens.length);
        return tokens;
      } catch (err) {
        console.error('❌ Failed to fetch Bags.fm tokens:', err);
        return [];
      }
    },
    refetchInterval: 30000,
    initialData: [],
  });

  console.log('🎯 BagsFmTicker render - tokens:', bagsTokens?.length, 'isLoading:', isLoading);

  if (isLoading) {
    return (
      <div className="bg-gradient-to-r from-orange-500/10 via-pink-500/10 to-purple-500/10 border-b border-orange-500/20 py-4">
        <div className="flex items-center justify-center gap-2">
          <Flame className="w-4 h-4 text-orange-400 animate-pulse" />
          <span className="text-sm text-orange-400">Loading new tokens...</span>
        </div>
      </div>
    );
  }

  if (!bagsTokens || bagsTokens.length === 0) {
    console.log('⚠️ No Bags.fm tokens to display');
    return null;
  }

  // Duplicate tokens for seamless loop
  const displayTokens = [...bagsTokens, ...bagsTokens];

  return (
    <div className="bg-gradient-to-r from-orange-500/10 via-pink-500/10 to-purple-500/10 border-b border-orange-500/20 overflow-hidden py-4">
      <div className="flex items-center gap-3 px-6 mb-3">
        <Flame className="w-5 h-5 text-orange-400" />
        <span className="text-base font-bold text-orange-400 tracking-wide">🔥 NEW ON BAGS.FM</span>
        <div className="flex-1 h-px bg-gradient-to-r from-orange-500/30 to-transparent" />
        <span className="text-xs text-gray-400">{bagsTokens.length} tokens</span>
      </div>
      
      <div className="relative">
        <div className="ticker-wrapper">
          <div className="ticker-content">
            {displayTokens.map((token, index) => (
              <div
                key={`${token.address}-${index}`}
                onClick={() => window.location.href = `${createPageUrl("TokenDetail")}?address=${token.address}`}
                className="ticker-item bg-black/40 backdrop-blur-sm border border-white/10 rounded-lg p-3 hover:border-orange-500/50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-[200px]">
                  {token.logo ? (
                    <img 
                      src={token.logo} 
                      alt={token.symbol} 
                      className="w-8 h-8 rounded-full"
                      onError={(e) => {
                        e.target.src = `https://ui-avatars.com/api/?name=${token.symbol}&background=random`;
                      }}
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-500 to-pink-500 flex items-center justify-center">
                      <span className="text-white font-bold text-xs">{token.symbol?.slice(0, 2)}</span>
                    </div>
                  )}
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white truncate">{token.symbol}</span>
                      {token.priceChange24h !== undefined && (
                        <span className={`text-xs font-semibold ${token.priceChange24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {token.priceChange24h >= 0 ? '+' : ''}{token.priceChange24h.toFixed(1)}%
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-gray-400">
                      ${token.priceUsd ? token.priceUsd.toFixed(8) : '0.00'}
                    </span>
                  </div>

                  {token.marketCap && (
                    <div className="text-right">
                      <div className="text-xs text-gray-500">MCap</div>
                      <div className="text-xs font-semibold text-orange-400">
                        ${(token.marketCap / 1000).toFixed(0)}K
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Gradient fade edges */}
        <div className="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-[#0a0b0d] to-transparent pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-[#0a0b0d] to-transparent pointer-events-none" />
      </div>

      <style>{`
        .ticker-wrapper {
          overflow: hidden;
          width: 100%;
        }

        .ticker-content {
          display: flex;
          gap: 12px;
          animation: scroll-left 60s linear infinite;
          width: fit-content;
        }

        .ticker-item {
          flex-shrink: 0;
        }

        @keyframes scroll-left {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-50%);
          }
        }

        .ticker-content:hover {
          animation-play-state: paused;
        }
      `}</style>
    </div>
  );
}