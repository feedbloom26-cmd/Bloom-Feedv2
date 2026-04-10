import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Search, TrendingUp, X, Loader2, ExternalLink, Flame } from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery } from "@tanstack/react-query";

export default function TokenSelector({ onSelect, onClose }) {
  const base44 = useBackend();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("trending");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Popular tokens to show first
  const popularTokens = [
    { symbol: "SOL", name: "Solana", address: "So11111111111111111111111111111111111111112", logoURI: "https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/So11111111111111111111111111111111111111112/logo.png" },
    { symbol: "USDC", name: "USD Coin", address: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", logoURI: "https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/logo.png" },
    { symbol: "USDT", name: "Tether USD", address: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", logoURI: "https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB/logo.svg" },
    { symbol: "BONK", name: "Bonk", address: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", logoURI: "https://arweave.net/hQiPZOsRZXGXBJd_82PhVdlM_hACsT_q6wqwf5cSY7I" },
    { symbol: "JTO", name: "Jito", address: "jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL", logoURI: "https://metadata.jito.network/token/jto/image" },
    { symbol: "JUP", name: "Jupiter", address: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", logoURI: "https://static.jup.ag/jup/icon.png" },
  ];

  // Fetch trending tokens from DexScreener
  const { data: dexScreenerTokens = [], isLoading: loadingDexScreener } = useQuery({
    queryKey: ['dexscreener-tokens', debouncedSearch],
    queryFn: async () => {
      try {
        const { data } = await base44.functions.invoke('getDexScreenerTokens', {
          search: debouncedSearch || null,
          limit: 50
        });
        return data?.tokens || [];
      } catch (error) {
        console.error('Error fetching DexScreener tokens:', error);
        return popularTokens; // Return fallback on error
      }
    },
    staleTime: 30 * 1000, // 30 seconds
    initialData: popularTokens,
  });

  // Use popular tokens as fallback - no separate fetch needed
  const tokens = popularTokens;
  const isLoading = false;

  // Check if search query looks like a Solana address
  const isAddressQuery = searchQuery.length >= 32 && searchQuery.length <= 44 && 
    /^[1-9A-HJ-NP-Za-km-z]+$/.test(searchQuery);

  // Get display tokens based on tab and search
  const getDisplayTokens = () => {
    if (debouncedSearch) {
      // When searching, use DexScreener results
      return dexScreenerTokens;
    }
    
    if (activeTab === "trending") {
      return dexScreenerTokens.length > 0 ? dexScreenerTokens : popularTokens;
    }
    
    return tokens;
  };

  const displayTokens = getDisplayTokens();
  const showAddCustomToken = isAddressQuery && displayTokens.length === 0;

  const handleSelect = (token) => {
    onSelect({
      address: token.address,
      symbol: token.symbol,
      name: token.name,
      logoURI: token.logoURI,
      decimals: token.decimals || 9,
    });
    onClose();
  };

  const formatPrice = (price) => {
    if (!price) return null;
    if (price < 0.0001) return `$${price.toExponential(2)}`;
    if (price < 1) return `$${price.toFixed(6)}`;
    return `$${price.toFixed(2)}`;
  };

  const formatVolume = (volume) => {
    if (!volume) return null;
    if (volume >= 1e9) return `$${(volume / 1e9).toFixed(1)}B`;
    if (volume >= 1e6) return `$${(volume / 1e6).toFixed(1)}M`;
    if (volume >= 1e3) return `$${(volume / 1e3).toFixed(1)}K`;
    return `$${volume.toFixed(0)}`;
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-lg max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              Select Token
              <Badge className="bg-green-500/20 text-green-300 text-xs">DexScreener</Badge>
            </DialogTitle>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </DialogHeader>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, symbol, or paste address..."
            className="bg-white/5 border-white/10 pl-10"
            autoFocus
          />
        </div>

        {/* Tabs */}
        {!searchQuery && (
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2 bg-white/5">
              <TabsTrigger value="trending" className="flex items-center gap-1">
                <Flame className="w-3 h-3" /> Trending
              </TabsTrigger>
              <TabsTrigger value="all" className="flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> All Tokens
              </TabsTrigger>
            </TabsList>
          </Tabs>
        )}

        {/* Token List */}
        <div className="flex-1 overflow-y-auto space-y-1 -mx-6 px-6">
          {(isLoading || loadingDexScreener) && displayTokens.length === 0 ? (
            <div className="text-center py-8">
              <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-purple-400" />
              <p className="text-sm theme-text-tertiary">Loading tokens...</p>
            </div>
          ) : (
            <>
              {showAddCustomToken && (
                <div className="p-4 bg-purple-500/10 border border-purple-500/30 rounded-lg mb-2">
                  <p className="text-sm theme-text-secondary mb-2">Custom token address detected</p>
                  <Button
                    onClick={() => {
                      handleSelect({
                        address: searchQuery,
                        symbol: 'CUSTOM',
                        name: 'Custom Token',
                        logoURI: ''
                      });
                    }}
                    className="w-full gradient-primary text-sm"
                  >
                    Add {searchQuery.slice(0, 8)}...{searchQuery.slice(-8)}
                  </Button>
                </div>
              )}
              
              {displayTokens.length === 0 && !showAddCustomToken ? (
                <div className="text-center py-8">
                  <p className="text-sm theme-text-tertiary">No tokens found</p>
                  <p className="text-xs theme-text-tertiary mt-2">Try searching by name, symbol, or paste a token address</p>
                </div>
              ) : (
                displayTokens.slice(0, 100).map((token) => (
                  <Button variant="ghost"
                    key={token.address}
                    onClick={() => handleSelect(token)}
                    className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 transition-colors text-left group"
                  >
                    {token.logoURI ? (
                      <img
                        src={token.logoURI}
                        alt={token.symbol}
                        className="w-10 h-10 rounded-full"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div className={`w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 items-center justify-center text-white font-bold ${token.logoURI ? 'hidden' : 'flex'}`}>
                      {token.symbol?.charAt(0) || '?'}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold theme-text truncate">{token.symbol}</p>
                        {token.priceChange24h && (
                          <span className={`text-xs ${token.priceChange24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {token.priceChange24h >= 0 ? '+' : ''}{token.priceChange24h.toFixed(1)}%
                          </span>
                        )}
                      </div>
                      <p className="text-xs theme-text-tertiary truncate">{token.name}</p>
                    </div>
                    
                    <div className="text-right">
                      {token.priceUsd && (
                        <p className="text-sm font-medium text-white">{formatPrice(token.priceUsd)}</p>
                      )}
                      {token.volume24h && (
                        <p className="text-xs theme-text-tertiary">Vol: {formatVolume(token.volume24h)}</p>
                      )}
                    </div>
                    
                    {token.url && (
                      <a
                        href={token.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <ExternalLink className="w-4 h-4 text-blue-400" />
                      </a>
                    )}
                  </Button>
                ))
              )}
            </>
          )}
        </div>
        
        <p className="text-xs theme-text-tertiary text-center pt-2 border-t border-white/10">
          Powered by DexScreener • All Solana tokens supported
        </p>
      </DialogContent>
    </Dialog>
  );
}