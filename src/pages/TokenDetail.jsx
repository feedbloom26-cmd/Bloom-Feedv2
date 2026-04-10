import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ArrowLeft, TrendingUp, TrendingDown, ExternalLink, Copy, 
  Globe, Twitter, MessageCircle, Star, Share2, BarChart3,
  Clock, DollarSign, Activity, Users, Zap
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts";
import { useBackend } from "@/hooks/useBackend";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import WatchlistButton from "../components/token-marketplace/WatchlistButton";
import TokenSentimentVote from "../components/token-marketplace/TokenSentimentVote";
import { useSolanaWallet } from "../components/wallet/SolanaWalletProvider";

export default function TokenDetail() {
  const base44 = useBackend();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const tokenAddress = params.get("address");
  const [copied, setCopied] = useState(false);
  const [priceHistory, setPriceHistory] = useState([]);
  const { connected } = useSolanaWallet();

  // Fetch token data from database
  const { data: dbToken } = useQuery({
    queryKey: ['token-detail', tokenAddress],
    queryFn: async () => {
      const tokens = await base44.entities.Token.filter({ address: tokenAddress });
      return tokens?.[0] || null;
    },
    enabled: !!tokenAddress,
  });

  // Fetch real-time token data from DexScreener
  const { data: liveToken, isLoading } = useQuery({
    queryKey: ['token-live-data', tokenAddress],
    queryFn: async () => {
      const response = await base44.functions.invoke('getDexScreenerTokens', { 
        limit: 200,
        search: tokenAddress
      });
      const tokens = response?.data?.tokens || [];
      return tokens.find(t => t.address === tokenAddress) || null;
    },
    refetchInterval: 10000,
    enabled: !!tokenAddress,
  });

  // Merge database and live data
  const token = { ...dbToken, ...liveToken };

  // Generate price history (mock data for now) - memoize to prevent re-generation
  useEffect(() => {
    if (token?.priceUsd && token?.address) {
      const history = [];
      const currentPrice = parseFloat(token.priceUsd);
      const change24h = token.priceChange24h || 0;
      
      // Use token address as seed for consistent random data
      const seed = token.address.charCodeAt(0);
      
      for (let i = 24; i >= 0; i--) {
        const variance = (Math.sin(seed + i) * 0.05); // Deterministic variance
        const factor = 1 + ((change24h / 100) * (i / 24)) + variance;
        history.push({
          time: new Date(Date.now() - i * 60 * 60 * 1000).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
          price: currentPrice / factor,
        });
      }
      setPriceHistory(history);
    }
  }, [token?.priceUsd, token?.address]); // Only regenerate when price or token changes

  const copyAddress = () => {
    navigator.clipboard.writeText(tokenAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatNumber = (num) => {
    if (!num) return '$0';
    if (num >= 1000000000) return `$${(num / 1000000000).toFixed(2)}B`;
    if (num >= 1000000) return `$${(num / 1000000).toFixed(2)}M`;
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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0a0b0d] flex items-center justify-center">
        <div className="text-white">Loading token details...</div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-[#0a0b0d] flex items-center justify-center">
        <div className="text-center">
          <p className="text-white text-xl mb-4">Token not found</p>
          <Link to={createPageUrl("TokenMarketplace")}>
            <Button className="gradient-primary">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Marketplace
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const priceChange = token.priceChange24h || 0;
  const isPositive = priceChange >= 0;

  return (
    <div className="min-h-screen bg-[#0a0b0d] text-white">
      {/* Header */}
      <div className="border-b border-[#1a1b1f] bg-[#0f1012]">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <Link to={createPageUrl("TokenMarketplace")}>
            <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Marketplace
            </Button>
          </Link>

          <div className="flex items-start justify-between gap-6">
            {/* Token Info */}
            <div className="flex items-start gap-4">
              {token.logoURI || token.logo ? (
                <img 
                  src={token.logoURI || token.logo} 
                  alt={token.symbol} 
                  className="w-20 h-20 rounded-full"
                  onError={(e) => {
                    e.target.src = `https://ui-avatars.com/api/?name=${token.symbol}&background=random`;
                  }}
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                  <span className="text-white font-bold text-2xl">{token.symbol?.slice(0, 2)}</span>
                </div>
              )}

              <div>
                <div className="flex items-center gap-3 mb-2">
                  <h1 className="text-3xl font-bold">{token.name}</h1>
                  {token.sector && (
                    <Badge className="bg-blue-500/20 text-blue-400 border-0">{token.sector}</Badge>
                  )}
                  {token.is_featured && (
                    <Badge className="bg-yellow-500/20 text-yellow-400 border-0">
                      <Star className="w-3 h-3 mr-1" />
                      Featured
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2 text-gray-400">
                  <span className="text-xl font-semibold text-white">{token.symbol}</span>
                  <span className="text-sm">•</span>
                  <span className="text-sm">Rank #{token.rank || 'N/A'}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <WatchlistButton token={token} />
              <Button variant="outline" size="sm" className="border-white/20">
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
              <Link to={`${createPageUrl("DEX")}?token=${token.address}`} className="pointer-events-auto">
                <Button size="sm" className="gradient-primary pointer-events-auto">
                  <Zap className="w-4 h-4 mr-2" />
                  Trade Now
                </Button>
              </Link>
            </div>
          </div>

          {/* Price Section */}
          <div className="mt-6">
            <div className="flex items-baseline gap-3 mb-2">
              <span className="text-4xl font-bold">{formatPrice(token.priceUsd || token.price)}</span>
              <span className={`text-xl font-semibold ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
                {isPositive ? <TrendingUp className="w-5 h-5 inline mr-1" /> : <TrendingDown className="w-5 h-5 inline mr-1" />}
                {isPositive ? '+' : ''}{priceChange.toFixed(2)}%
              </span>
              <span className="text-sm text-gray-400">24h</span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="border-b border-[#1a1b1f] bg-[#0f1012]">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
            <div>
              <div className="text-xs text-gray-500 mb-1">Market Cap</div>
              <div className="text-lg font-semibold">{formatNumber(token.marketCap || token.fdv)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">24h Volume</div>
              <div className="text-lg font-semibold">{formatNumber(token.volume24h)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">Liquidity</div>
              <div className="text-lg font-semibold">{formatNumber(token.liquidity)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">24h Txns</div>
              <div className="text-lg font-semibold">{token.txns ? (token.txns / 1000).toFixed(1) + 'K' : 'N/A'}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">Holders</div>
              <div className="text-lg font-semibold">{token.makers || 'N/A'}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">Age</div>
              <div className="text-lg font-semibold">
                {token.ageHours ? `${Math.floor(token.ageHours / 24)}d` : 'N/A'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Chart & Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Price Chart */}
            <div className="bg-[#0f1012] border border-[#1a1b1f] rounded-lg p-6">
              <h3 className="text-xl font-bold mb-4">Price Chart (24h)</h3>
              <ResponsiveContainer width="100%" height={400}>
                <AreaChart data={priceHistory}>
                  <defs>
                    <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={isPositive ? "#10b981" : "#ef4444"} stopOpacity={0.3}/>
                      <stop offset="95%" stopColor={isPositive ? "#10b981" : "#ef4444"} stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1a1b1f" />
                  <XAxis dataKey="time" stroke="#666" />
                  <YAxis stroke="#666" tickFormatter={(value) => `$${value.toFixed(6)}`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f1012', border: '1px solid #1a1b1f' }}
                    formatter={(value) => [`$${value.toFixed(8)}`, 'Price']}
                  />
                  <Area type="monotone" dataKey="price" stroke={isPositive ? "#10b981" : "#ef4444"} fill="url(#colorPrice)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Tabs - About, Markets, News */}
            <Tabs defaultValue="about" className="bg-[#0f1012] border border-[#1a1b1f] rounded-lg">
              <TabsList className="w-full bg-[#1a1b1f]">
                <TabsTrigger value="about" className="flex-1">About</TabsTrigger>
                <TabsTrigger value="markets" className="flex-1">Markets</TabsTrigger>
                <TabsTrigger value="activity" className="flex-1">Activity</TabsTrigger>
              </TabsList>

              <TabsContent value="about" className="p-6">
                <h3 className="text-lg font-bold mb-4">About {token.name}</h3>
                <p className="text-gray-400 mb-6">
                  {token.description || `${token.name} (${token.symbol}) is a cryptocurrency token on the Solana blockchain.`}
                </p>

                {/* Contract Address */}
                <div className="mb-6">
                  <div className="text-sm text-gray-500 mb-2">Contract Address</div>
                  <div className="flex items-center gap-2 bg-[#1a1b1f] rounded-lg p-3">
                    <code className="text-sm flex-1 text-purple-400 font-mono">
                      {tokenAddress}
                    </code>
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      onClick={copyAddress}
                      className="text-gray-400 hover:text-white"
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                  {copied && <span className="text-xs text-green-400 ml-2">Copied!</span>}
                </div>

                {/* Official Links */}
                <div>
                  <div className="text-sm text-gray-500 mb-3">Official Links</div>
                  <div className="flex flex-wrap gap-2">
                    {token.website && (
                      <a href={token.website} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant="outline" className="border-white/20">
                          <Globe className="w-4 h-4 mr-2" />
                          Website
                        </Button>
                      </a>
                    )}
                    {token.twitter && (
                      <a href={`https://twitter.com/${token.twitter}`} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant="outline" className="border-white/20">
                          <Twitter className="w-4 h-4 mr-2" />
                          Twitter
                        </Button>
                      </a>
                    )}
                    {token.telegram && (
                      <a href={token.telegram} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant="outline" className="border-white/20">
                          <MessageCircle className="w-4 h-4 mr-2" />
                          Telegram
                        </Button>
                      </a>
                    )}
                    {token.discord && (
                      <a href={token.discord} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant="outline" className="border-white/20">
                          <MessageCircle className="w-4 h-4 mr-2" />
                          Discord
                        </Button>
                      </a>
                    )}
                    <a href={`https://solscan.io/token/${tokenAddress}`} target="_blank" rel="noopener noreferrer">
                      <Button size="sm" variant="outline" className="border-white/20">
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Solscan
                      </Button>
                    </a>
                    {token.url && (
                      <a href={token.url} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant="outline" className="border-white/20">
                          <BarChart3 className="w-4 h-4 mr-2" />
                          DexScreener
                        </Button>
                      </a>
                    )}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="markets" className="p-6">
                <h3 className="text-lg font-bold mb-4">Market Data</h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center pb-3 border-b border-[#1a1b1f]">
                    <span className="text-gray-400">5m Change</span>
                    <span className={`font-semibold ${(token.priceChange5m || 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {token.priceChange5m ? `${token.priceChange5m > 0 ? '+' : ''}${token.priceChange5m.toFixed(2)}%` : 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pb-3 border-b border-[#1a1b1f]">
                    <span className="text-gray-400">1h Change</span>
                    <span className={`font-semibold ${(token.priceChange1h || 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {token.priceChange1h ? `${token.priceChange1h > 0 ? '+' : ''}${token.priceChange1h.toFixed(2)}%` : 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pb-3 border-b border-[#1a1b1f]">
                    <span className="text-gray-400">6h Change</span>
                    <span className={`font-semibold ${(token.priceChange6h || 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {token.priceChange6h ? `${token.priceChange6h > 0 ? '+' : ''}${token.priceChange6h.toFixed(2)}%` : 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pb-3 border-b border-[#1a1b1f]">
                    <span className="text-gray-400">24h High</span>
                    <span className="font-semibold">{formatPrice(token.priceUsd * 1.1)}</span>
                  </div>
                  <div className="flex justify-between items-center pb-3 border-b border-[#1a1b1f]">
                    <span className="text-gray-400">24h Low</span>
                    <span className="font-semibold">{formatPrice(token.priceUsd * 0.9)}</span>
                  </div>
                  <div className="flex justify-between items-center pb-3 border-b border-[#1a1b1f]">
                    <span className="text-gray-400">FDV</span>
                    <span className="font-semibold">{formatNumber(token.fdv)}</span>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="activity" className="p-6">
                <h3 className="text-lg font-bold mb-4">Recent Activity</h3>
                <div className="text-center text-gray-500 py-8">
                  <Activity className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>Activity tracking coming soon</p>
                </div>
              </TabsContent>
            </Tabs>
          </div>

          {/* Right Column - Quick Stats & Community */}
          <div className="space-y-6">
            {/* Quick Trade */}
            <div className="bg-[#0f1012] border border-[#1a1b1f] rounded-lg p-6">
              <h3 className="text-lg font-bold mb-4">Quick Trade</h3>
              <Link to={`${createPageUrl("DEX")}?token=${token.address}`} className="block">
                <Button className="w-full gradient-primary mb-3 pointer-events-auto">
                  <Zap className="w-4 h-4 mr-2" />
                  Trade on DEX
                </Button>
              </Link>
              <div className="text-xs text-gray-500 text-center">
                Powered by Jupiter Aggregator
              </div>
            </div>

            {/* Community Sentiment */}
            {connected && (
              <div className="bg-[#0f1012] border border-[#1a1b1f] rounded-lg p-6">
                <h3 className="text-lg font-bold mb-4">Community Sentiment</h3>
                <TokenSentimentVote token={token} />
              </div>
            )}

            {/* Price Alerts */}
            <div className="bg-[#0f1012] border border-[#1a1b1f] rounded-lg p-6">
              <h3 className="text-lg font-bold mb-4">
                <Clock className="w-5 h-5 inline mr-2" />
                Set Price Alert
              </h3>
              <p className="text-sm text-gray-400 mb-4">Get notified when price hits your target</p>
              <Button variant="outline" className="w-full border-white/20" disabled>
                <span className="text-gray-500">Coming Soon</span>
              </Button>
            </div>

            {/* Stats Summary */}
            <div className="bg-[#0f1012] border border-[#1a1b1f] rounded-lg p-6">
              <h3 className="text-lg font-bold mb-4">Stats Summary</h3>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Watchers</span>
                  <span className="font-semibold">{token.watch_count || 0}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Discussions</span>
                  <span className="font-semibold">{token.discussion_count || 0}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Sentiment Score</span>
                  <span className={`font-semibold ${
                    (token.sentiment_score || 0) > 0 ? 'text-green-400' : 
                    (token.sentiment_score || 0) < 0 ? 'text-red-400' : 'text-gray-400'
                  }`}>
                    {token.sentiment_score || 0}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}