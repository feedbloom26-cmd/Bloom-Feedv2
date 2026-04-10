import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createPageUrl } from "@/utils";
import { Search, TrendingUp, Flame, Clock, Filter, Settings, Plus, Rocket, ExternalLink, Share2 } from "lucide-react";
import TokenDetailModal from "../components/token-marketplace/TokenDetailModal";
import SubmitTokenModal from "../components/token-marketplace/SubmitTokenModal";
import LaunchOnBagsModal from "../components/token-marketplace/LaunchOnBagsModal";
import WatchlistButton from "../components/token-marketplace/WatchlistButton";
import CommunityPicks from "../components/token-marketplace/CommunityPicks";
import ShareWatchlistModal from "../components/token-marketplace/ShareWatchlistModal";
import CommunityWatchlists from "../components/token-marketplace/CommunityWatchlists";
import BagsFmTicker from "../components/token-marketplace/BagsFmTicker";
import { useSolanaWallet } from "../components/wallet/SolanaWalletProvider";
import { Badge } from "@/components/ui/badge";
import { useManualTokens, useDexTokens } from "@/hooks/useTokenMarketplace";

export default function TokenMarketplace() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedToken, setSelectedToken] = useState(null);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showBagsModal, setShowBagsModal] = useState(false);
  const [activeTab, setActiveTab] = useState("24h"); // 24h, trending, 5m, 1h, 6h
  const [rankBy, setRankBy] = useState("trending"); // trending, volume, gainers
  const [selectedSector, setSelectedSector] = useState("all");
  const [marketCapFilter, setMarketCapFilter] = useState("all"); // all, micro, small, mid, large
  const [showShareModal, setShowShareModal] = useState(false);

  const { connected } = useSolanaWallet();

  // Fetch manual token submissions via decoupled hook
  const { data: manualTokens } = useManualTokens();

  // Fetch tokens from DexScreener via decoupled hook
  const { data: dexTokens, isLoading, refetch } = useDexTokens({ activeTab, searchQuery });

  // Merge manual and DexScreener tokens
  const allTokens = [...manualTokens, ...(dexTokens || [])];

  // Apply search filter
  let searchFiltered = searchQuery 
    ? allTokens.filter(token => {
        const query = searchQuery.toLowerCase();
        return token.symbol?.toLowerCase().includes(query) ||
               token.name?.toLowerCase().includes(query) ||
               token.address?.toLowerCase().includes(query);
      })
    : allTokens;

  // Apply sector filter
  if (selectedSector !== "all") {
    searchFiltered = searchFiltered.filter(token => token.sector === selectedSector);
  }

  // Apply market cap filter
  if (marketCapFilter !== "all") {
    searchFiltered = searchFiltered.filter(token => {
      const mcap = token.marketCap || token.fdv || 0;
      if (marketCapFilter === "micro") return mcap < 10000000; // < $10M
      if (marketCapFilter === "small") return mcap >= 10000000 && mcap < 100000000; // $10M - $100M
      if (marketCapFilter === "mid") return mcap >= 100000000 && mcap < 1000000000; // $100M - $1B
      if (marketCapFilter === "large") return mcap >= 1000000000; // > $1B
      return true;
    });
  }

  // Sort by ranking method and tab
  const filteredTokens = searchFiltered.sort((a, b) => {
    // Apply ranking first
    if (rankBy === 'sentiment') {
      return (b.sentiment_score || 0) - (a.sentiment_score || 0);
    }
    
    // Then, prioritize based on active tab
    if (activeTab === 'trending') {
      return ((b.priceChange24h || 0) * (b.volume24h || 0)) - ((a.priceChange24h || 0) * (a.volume24h || 0));
    } else if (activeTab === '5m') {
      return Math.abs(b.priceChange5m || 0) - Math.abs(a.priceChange5m || 0);
    } else if (activeTab === '1h') {
      return Math.abs(b.priceChange1h || 0) - Math.abs(a.priceChange1h || 0);
    } else if (activeTab === '6h') {
      return Math.abs(b.priceChange6h || 0) - Math.abs(a.priceChange6h || 0);
    }
    
    // Then apply other rankings
    switch (rankBy) {
      case 'volume':
        return (b.volume24h || 0) - (a.volume24h || 0);
      case 'gainers':
        return (b.priceChange24h || 0) - (a.priceChange24h || 0);
      case 'trending':
      default:
        return (b.priceChange6h || 0) - (a.priceChange6h || 0);
    }
  });

  const formatNumber = (num) => {
    if (!num) return '$0';
    if (num >= 1000000) return `$${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `$${(num / 1000).toFixed(0)}K`;
    return `$${num.toFixed(2)}`;
  };

  const formatPrice = (price) => {
    if (!price) return '$0';
    if (price < 0.000001) return `$${price.toExponential(2)}`;
    if (price < 0.01) return `$${price.toFixed(8)}`;
    if (price < 1) return `$${price.toFixed(6)}`;
    return `$${price.toFixed(4)}`;
  };

  return (
    <div className="min-h-screen bg-[#0a0b0d] text-white">
      {/* Community Sections */}
      <div className="px-6 py-4">
        <CommunityPicks onTokenClick={setSelectedToken} />
        <CommunityWatchlists onTokenClick={setSelectedToken} />
      </div>

      {/* Header Bar */}
      <div className="border-b border-[#1a1b1f] bg-[#0f1012]">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span>Live Prices • Updates every 10s</span>
              </div>
              <span className="text-xs text-gray-600">Showing {filteredTokens.length} tokens</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            {/* Left: Tabs */}
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setActiveTab("24h")}
                className={`h-8 px-3 text-xs ${activeTab === "24h" ? "bg-blue-600 text-white hover:bg-blue-700" : "text-gray-400 hover:text-white hover:bg-white/5"}`}
              >
                🔥 Last 24 hours
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setActiveTab("trending")}
                className={`h-8 px-3 text-xs ${activeTab === "trending" ? "bg-blue-600 text-white hover:bg-blue-700" : "text-gray-400 hover:text-white hover:bg-white/5"}`}
              >
                <TrendingUp className="w-3 h-3 mr-1" />
                Trending
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setActiveTab("5m")}
                className={`h-8 px-3 text-xs ${activeTab === "5m" ? "bg-blue-600 text-white hover:bg-blue-700" : "text-gray-400 hover:text-white hover:bg-white/5"}`}
              >
                5M
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setActiveTab("1h")}
                className={`h-8 px-3 text-xs ${activeTab === "1h" ? "bg-blue-600 text-white hover:bg-blue-700" : "text-gray-400 hover:text-white hover:bg-white/5"}`}
              >
                1H
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setActiveTab("6h")}
                className={`h-8 px-3 text-xs ${activeTab === "6h" ? "bg-blue-600 text-white hover:bg-blue-700" : "text-gray-400 hover:text-white hover:bg-white/5"}`}
              >
                6H
              </Button>
            </div>

            {/* Center: Search & Filters */}
            <div className="flex-1 max-w-3xl mx-6 flex items-center gap-2">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tokens..."
                  className="pl-9 h-9 bg-[#1a1b1f] border-[#2a2b2f] text-sm text-white placeholder:text-gray-500"
                />
              </div>

              {/* Sector Filter */}
              <select
                value={selectedSector}
                onChange={(e) => setSelectedSector(e.target.value)}
                className="h-9 px-3 text-xs bg-[#1a1b1f] border border-[#2a2b2f] rounded-md text-white"
              >
                <option value="all">All Sectors</option>
                <option value="DeFi">💰 DeFi</option>
                <option value="NFTs">🎨 NFTs</option>
                <option value="Gaming">🎮 Gaming</option>
                <option value="Social">👥 Social</option>
                <option value="Infrastructure">🏗️ Infrastructure</option>
                <option value="Meme">😂 Meme</option>
                <option value="Other">📦 Other</option>
              </select>

              {/* Market Cap Filter */}
              <select
                value={marketCapFilter}
                onChange={(e) => setMarketCapFilter(e.target.value)}
                className="h-9 px-3 text-xs bg-[#1a1b1f] border border-[#2a2b2f] rounded-md text-white"
              >
                <option value="all">All Market Caps</option>
                <option value="micro">Micro (&lt; $10M)</option>
                <option value="small">Small ($10M - $100M)</option>
                <option value="mid">Mid ($100M - $1B)</option>
                <option value="large">Large (&gt; $1B)</option>
              </select>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2">
              <select
                value={rankBy}
                onChange={(e) => setRankBy(e.target.value)}
                className="h-8 px-3 text-xs bg-[#1a1b1f] border border-[#2a2b2f] rounded-md text-white"
              >
                <option value="trending">💰 Rank by: Trending 6H</option>
                <option value="volume">📊 Volume</option>
                <option value="gainers">🚀 Top Gainers</option>
                <option value="sentiment">❤️ Community Sentiment</option>
              </select>
              {connected && (
                <Button
                  onClick={() => setShowShareModal(true)}
                  size="sm"
                  className="h-8 px-3 text-xs bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 shadow-lg shadow-blue-500/50 hover:shadow-blue-500/70 transition-all"
                >
                  <Share2 className="w-3 h-3 mr-1" />
                  Share
                </Button>
              )}
              <Button
                onClick={() => setShowBagsModal(true)}
                size="sm"
                className="h-8 px-3 text-xs bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600"
              >
                <Rocket className="w-3 h-3 mr-1" />
                Launch
              </Button>
              <Button
                onClick={() => setShowSubmitModal(true)}
                size="sm"
                className="h-8 px-3 text-xs bg-purple-600 hover:bg-purple-700"
              >
                <Plus className="w-3 h-3 mr-1" />
                Submit
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Token Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="sticky top-0 bg-[#0f1012] border-b border-[#1a1b1f]">
            <tr className="text-[10px] text-gray-500 uppercase">
              <th className="text-left py-3 px-4 font-medium">Token</th>
              <th className="text-right py-3 px-3 font-medium">Sector</th>
              <th className="text-right py-3 px-3 font-medium">Price</th>
              <th className="text-right py-3 px-3 font-medium">Age</th>
              <th className="text-right py-3 px-3 font-medium">Txns</th>
              <th className="text-right py-3 px-3 font-medium">Volume</th>
              <th className="text-right py-3 px-3 font-medium">Makers</th>
              <th className="text-right py-3 px-3 font-medium">5m</th>
              <th className="text-right py-3 px-3 font-medium">1h</th>
              <th className="text-right py-3 px-3 font-medium">6h</th>
              <th className="text-right py-3 px-3 font-medium">24h</th>
              <th className="text-right py-3 px-3 font-medium">Liquidity</th>
              <th className="text-right py-3 px-3 font-medium">MCap</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              [...Array(10)].map((_, i) => (
                <tr key={i} className="border-b border-[#1a1b1f] animate-pulse">
                  <td className="py-3 px-4" colSpan="12">
                    <div className="h-10 bg-white/5 rounded" />
                  </td>
                </tr>
              ))
            ) : filteredTokens.length === 0 ? (
              <tr>
                <td colSpan="12" className="text-center py-12 text-gray-500">
                  No tokens found
                </td>
              </tr>
            ) : (
              filteredTokens.map((token, index) => (
                <tr
                  key={token.address}
                  onClick={() => window.location.href = `${createPageUrl("TokenDetail")}?address=${token.address}`}
                  className="border-b border-[#1a1b1f] hover:bg-[#1a1b1f] cursor-pointer transition-colors"
                >
                  {/* Token Info */}
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] text-gray-600 w-6">{index + 1}</span>
                      {token.logoURI || token.logo ? (
                        <img 
                          src={token.logoURI || token.logo} 
                          alt={token.symbol} 
                          className="w-7 h-7 rounded-full"
                          onError={(e) => {
                            e.target.src = `https://ui-avatars.com/api/?name=${token.symbol}&background=random`;
                          }}
                        />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-purple-500/20 flex items-center justify-center">
                          <span className="text-xs font-bold text-purple-400">{token.symbol?.slice(0, 2)}</span>
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                       <div className="flex items-center gap-2">
                         <span className="text-sm font-medium text-white">{token.symbol}</span>
                         {token.isPumpFun && (
                           <Badge className="h-4 px-1 text-[9px] bg-gradient-to-r from-orange-500 to-pink-500 text-white border-0">PUMP</Badge>
                         )}
                         {token.isNew && (
                           <Badge className="h-4 px-1 text-[9px] bg-green-500/20 text-green-400 border-0">NEW</Badge>
                         )}
                       </div>
                       <span className="text-xs text-gray-500 truncate block max-w-[150px]">{token.name}</span>
                      </div>
                      <WatchlistButton token={token} />
                    </div>
                  </td>

                  {/* Sector */}
                  <td className="text-right py-3 px-3">
                    {token.sector && (
                      <Badge className="text-[9px] bg-blue-500/20 text-blue-400 border-0">
                        {token.sector}
                      </Badge>
                    )}
                  </td>

                  {/* Price */}
                  <td className="text-right py-3 px-3 text-sm font-mono text-white">
                    {formatPrice(token.priceUsd || token.price)}
                  </td>

                  {/* Age */}
                  <td className="text-right py-3 px-3 text-xs text-gray-400">
                    {token.createdAt ? new Date(token.createdAt).toLocaleDateString() : '-'}
                  </td>

                  {/* Transactions */}
                  <td className="text-right py-3 px-3 text-xs text-gray-300 font-mono">
                    {token.txns ? (token.txns / 1000).toFixed(1) + 'K' : '-'}
                  </td>

                  {/* Volume */}
                  <td className="text-right py-3 px-3 text-xs text-gray-300 font-mono">
                    {formatNumber(token.volume24h || token.volume)}
                  </td>

                  {/* Makers */}
                  <td className="text-right py-3 px-3 text-xs text-gray-400">
                    {token.makers || '-'}
                  </td>

                  {/* 5m Change */}
                  <td className={`text-right py-3 px-3 text-xs font-medium ${
                    (token.priceChange5m || 0) > 0 ? 'text-green-400' : 
                    (token.priceChange5m || 0) < 0 ? 'text-red-400' : 'text-gray-500'
                  }`}>
                    {token.priceChange5m ? `${token.priceChange5m > 0 ? '+' : ''}${token.priceChange5m.toFixed(1)}%` : '-'}
                  </td>

                  {/* 1h Change */}
                  <td className={`text-right py-3 px-3 text-xs font-medium ${
                    (token.priceChange1h || 0) > 0 ? 'text-green-400' : 
                    (token.priceChange1h || 0) < 0 ? 'text-red-400' : 'text-gray-500'
                  }`}>
                    {token.priceChange1h ? `${token.priceChange1h > 0 ? '+' : ''}${token.priceChange1h.toFixed(1)}%` : '-'}
                  </td>

                  {/* 6h Change */}
                  <td className={`text-right py-3 px-3 text-xs font-medium ${
                    (token.priceChange6h || 0) > 0 ? 'text-green-400' : 
                    (token.priceChange6h || 0) < 0 ? 'text-red-400' : 'text-gray-500'
                  }`}>
                    {token.priceChange6h ? `${token.priceChange6h > 0 ? '+' : ''}${token.priceChange6h.toFixed(1)}%` : '-'}
                  </td>

                  {/* 24h Change */}
                  <td className={`text-right py-3 px-3 text-xs font-medium ${
                    (token.priceChange24h || 0) > 0 ? 'text-green-400' : 
                    (token.priceChange24h || 0) < 0 ? 'text-red-400' : 'text-gray-500'
                  }`}>
                    {token.priceChange24h ? `${token.priceChange24h > 0 ? '+' : ''}${token.priceChange24h.toFixed(1)}%` : '-'}
                  </td>

                  {/* Liquidity */}
                  <td className="text-right py-3 px-3 text-xs text-gray-300 font-mono">
                    {formatNumber(token.liquidity)}
                  </td>

                  {/* Market Cap */}
                  <td className="text-right py-3 px-3 text-xs text-gray-300 font-mono">
                    {formatNumber(token.marketCap || token.fdv)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Token Detail Modal */}
      {selectedToken && (
        <TokenDetailModal
          token={selectedToken}
          open={!!selectedToken}
          onClose={() => setSelectedToken(null)}
          onTrade={(token) => {
            // Navigate to DEX with pre-selected token
            window.location.href = `/dex?token=${token.address}`;
          }}
        />
      )}

      {/* Submit Token Modal */}
      <SubmitTokenModal
        open={showSubmitModal}
        onClose={() => setShowSubmitModal(false)}
        onSuccess={() => {
          alert("Token submitted for review! We'll notify you once it's approved.");
        }}
      />

      {/* Launch on Bags.fm Modal */}
      <LaunchOnBagsModal
        open={showBagsModal}
        onClose={() => setShowBagsModal(false)}
        onSuccess={() => {
          alert("Token launched on Bags.fm successfully!");
        }}
      />

      {/* Share Watchlist Modal */}
      <ShareWatchlistModal
        open={showShareModal}
        onClose={() => setShowShareModal(false)}
      />
      </div>
      );
      }