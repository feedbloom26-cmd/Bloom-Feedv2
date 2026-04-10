import React, { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, RefreshCw, TrendingUp, TrendingDown, Sparkles, Clock, Filter } from "lucide-react";
import TokenInfoModal from "./TokenInfoModal";
import WatchlistButton from "../token-marketplace/WatchlistButton";
import { useBackend } from "@/hooks/useBackend";

export default function TokenDiscovery({ onTokenSelect, selectedTokenAddress }) {
  const base44 = useBackend();
  const [searchQuery, setSearchQuery] = useState("");
  const [tokens, setTokens] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedToken, setSelectedToken] = useState(null);
  const [activeTab, setActiveTab] = useState("trending");
  const [selectedSector, setSelectedSector] = useState("all");
  const [marketCapFilter, setMarketCapFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchMarketData();
  }, []);

  const fetchMarketData = async () => {
    setLoading(true);
    try {
      console.log('🔄 Fetching token data...');
      const response = await base44.functions.invoke('getDexScreenerTokens', { 
        limit: 100,
        offset: 0,
        search: searchQuery
      });
      
      const data = response?.data;
      
      if (data?.success && Array.isArray(data.tokens)) {
        setTokens(data.tokens);
        console.log(`✅ Loaded ${data.tokens.length} tokens`);
      } else {
        console.log('❌ Invalid response format');
        setTokens([]);
      }
    } catch (error) {
      console.error('❌ Error fetching market data:', error);
      setTokens([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredTokens = React.useMemo(() => {
    let filtered = [...tokens];

    // Filter by search
    if (searchQuery) {
      filtered = filtered.filter(token =>
        token.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        token.symbol?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        token.address?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Filter by sector
    if (selectedSector !== "all") {
      filtered = filtered.filter(token => token.sector === selectedSector);
    }

    // Filter by market cap
    if (marketCapFilter !== "all") {
      filtered = filtered.filter(token => {
        const mcap = token.marketCap || token.fdv || 0;
        if (marketCapFilter === "micro") return mcap < 10000000;
        if (marketCapFilter === "small") return mcap >= 10000000 && mcap < 100000000;
        if (marketCapFilter === "mid") return mcap >= 100000000 && mcap < 1000000000;
        if (marketCapFilter === "large") return mcap >= 1000000000;
        return true;
      });
    }

    // Filter by tab
    if (activeTab === "gainers") {
      filtered = filtered.filter(t => (t.priceChange24h || 0) > 0).sort((a, b) => b.priceChange24h - a.priceChange24h);
    } else if (activeTab === "losers") {
      filtered = filtered.filter(t => (t.priceChange24h || 0) < 0).sort((a, b) => a.priceChange24h - b.priceChange24h);
    } else if (activeTab === "new") {
      filtered = filtered.filter(t => t.isNew).slice(0, 20);
    } else {
      // Trending: sort by volume
      filtered.sort((a, b) => (b.volume24h || 0) - (a.volume24h || 0));
    }

    return filtered.slice(0, 50);
  }, [tokens, activeTab, searchQuery, selectedSector, marketCapFilter]);

  const handleTokenClick = (token) => {
    setSelectedToken(token);
  };

  const handleSelectToken = (token) => {
    onTokenSelect?.(token);
    setSelectedToken(null);
  };

  const tabs = [
    { id: "trending", label: "Trending", icon: Sparkles },
    { id: "gainers", label: "Gainers", icon: TrendingUp },
    { id: "losers", label: "Losers", icon: TrendingDown },
    { id: "new", label: "New", icon: Clock },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-purple-400" />
        <h3 className="text-lg font-semibold theme-text">Token Discovery</h3>
      </div>

      {/* Search */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 theme-text-tertiary" />
          <Input
            placeholder="Search by name, symbol, or paste address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 theme-card border-white/10"
          />
        </div>
        
        {/* Filter Toggle */}
        <Button
          onClick={() => setShowFilters(!showFilters)}
          variant="ghost"
          size="sm"
          className="w-full text-xs theme-text-secondary hover:theme-text"
        >
          <Filter className="w-3 h-3 mr-1" />
          {showFilters ? 'Hide Filters' : 'Show Filters'}
        </Button>

        {/* Filters */}
        {showFilters && (
          <div className="grid grid-cols-2 gap-2">
            <select
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
              className="h-8 px-2 text-xs bg-white/5 border border-white/10 rounded-md theme-text"
            >
              <option value="all">All Sectors</option>
              <option value="DeFi">💰 DeFi</option>
              <option value="NFTs">🎨 NFTs</option>
              <option value="Gaming">🎮 Gaming</option>
              <option value="Social">👥 Social</option>
              <option value="Infrastructure">🏗️ Infrastructure</option>
              <option value="Meme">😂 Meme</option>
            </select>

            <select
              value={marketCapFilter}
              onChange={(e) => setMarketCapFilter(e.target.value)}
              className="h-8 px-2 text-xs bg-white/5 border border-white/10 rounded-md theme-text"
            >
              <option value="all">All Caps</option>
              <option value="micro">Micro</option>
              <option value="small">Small</option>
              <option value="mid">Mid</option>
              <option value="large">Large</option>
            </select>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              variant="ghost"
              size="sm"
              className={`flex-1 ${
                activeTab === tab.id 
                  ? 'bg-purple-500/20 text-purple-400 hover:bg-purple-500/30' 
                  : 'theme-text-secondary hover:theme-text hover:bg-white/5'
              }`}
            >
              <Icon className="w-4 h-4 mr-1.5" />
              {tab.label}
            </Button>
          );
        })}
      </div>

      {/* Token List */}
      <div 
        className="theme-card rounded-lg border border-white/10"
        style={{ maxHeight: '400px', overflowY: 'auto' }}
      >
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <RefreshCw className="w-6 h-6 animate-spin theme-text-secondary" />
          </div>
        ) : filteredTokens.length === 0 ? (
          <div className="text-center p-12 theme-text-secondary">
            No tokens found
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {filteredTokens.map((token, index) => (
              <div
                key={token.address}
                onClick={() => handleTokenClick(token)}
                className={`flex items-center gap-3 p-4 hover:bg-white/5 cursor-pointer transition-colors ${
                  selectedTokenAddress === token.address ? 'bg-purple-500/10' : ''
                }`}
              >
                {/* Rank */}
                <div className="text-sm theme-text-tertiary w-8">
                  #{index + 1}
                </div>

                {/* Logo */}
                {token.logoURI ? (
                  <img 
                    src={token.logoURI} 
                    alt={token.symbol} 
                    className="w-10 h-10 rounded-full"
                    onError={(e) => {
                      e.target.src = `https://ui-avatars.com/api/?name=${token.symbol}&background=random`;
                    }}
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                    <span className="text-white font-bold text-sm">{token.symbol[0]}</span>
                  </div>
                )}

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <div className="font-semibold theme-text">{token.symbol}</div>
                    {selectedTokenAddress === token.address && (
                      <Badge className="bg-purple-500 text-xs">Selected</Badge>
                    )}
                    {token.isNew && (
                      <Badge className="bg-green-500 text-xs">New</Badge>
                    )}
                    {token.sector && (
                      <Badge className="bg-blue-500/20 text-blue-400 text-[9px] border-0">{token.sector}</Badge>
                    )}
                  </div>
                  <div className="text-sm theme-text-tertiary truncate">{token.name}</div>
                </div>

                {/* Watchlist */}
                <WatchlistButton token={token} size="sm" />

                {/* Price & Change */}
                <div className="text-right">
                  <div className="text-sm theme-text font-mono">
                    ${token.priceUsd >= 0.01 ? token.priceUsd.toFixed(4) : token.priceUsd.toFixed(8)}
                  </div>
                  <div className={`text-xs ${token.priceChange24h >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {token.priceChange24h >= 0 ? '+' : ''}{token.priceChange24h.toFixed(2)}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Refresh Button */}
      <Button
        onClick={fetchMarketData}
        disabled={loading}
        variant="ghost"
        className="w-full theme-text-secondary hover:theme-text"
        size="sm"
      >
        <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
        Refresh Market Data
      </Button>

      {/* Token Details Modal */}
      {selectedToken && (
        <TokenInfoModal
          token={selectedToken}
          isOpen={!!selectedToken}
          onClose={() => setSelectedToken(null)}
          onSelect={handleSelectToken}
        />
      )}
    </div>
  );
}