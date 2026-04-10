import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  TrendingUp,
  TrendingDown,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  ArrowUpRight,
  ArrowDownRight,
  Droplet,
  BarChart3,
  Clock,
  DollarSign,
  Activity,
  Globe,
  Twitter,
  MessageCircle,
} from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Area, AreaChart } from "recharts";

export default function TokenInfoModal({ token, isOpen, onClose, onSelectToken }) {
  const base44 = useBackend();
  const [loading, setLoading] = useState(false);
  const [tokenData, setTokenData] = useState(null);
  const [priceHistory, setPriceHistory] = useState([]);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [timeframe, setTimeframe] = useState("24h");

  useEffect(() => {
    console.log('TokenInfoModal opened with token:', token);
    if (isOpen && token?.address) {
      fetchTokenDetails();
    }
  }, [isOpen, token?.address]);

  const fetchTokenDetails = async () => {
    setLoading(true);
    try {
      const { data } = await base44.functions.invoke('getDexScreenerTokens', {
        tokenAddress: token.address
      });

      if (data?.success && data.tokens?.length > 0) {
        const fetchedToken = data.tokens[0];
        setTokenData(fetchedToken);
        
        // Generate price history based on price change data
        generatePriceHistory(fetchedToken);
      } else {
        setTokenData(token);
        generatePriceHistory(token);
      }
    } catch (error) {
      console.error('Error fetching token details:', error);
      setTokenData(token);
      generatePriceHistory(token);
    } finally {
      setLoading(false);
    }
  };

  const generatePriceHistory = (t) => {
    const currentPrice = t.priceUsd || t.price || 0;
    const change24h = t.priceChange24h || 0;
    const change1h = t.priceChange1h || change24h / 24;
    
    // Generate simulated historical data points
    const points = [];
    const numPoints = timeframe === "1h" ? 12 : timeframe === "24h" ? 24 : timeframe === "7d" ? 7 : 30;
    
    for (let i = numPoints; i >= 0; i--) {
      const factor = 1 - (change24h / 100) * (i / numPoints);
      const variance = (Math.random() - 0.5) * 0.02;
      const price = currentPrice / (factor + variance);
      
      let label;
      if (timeframe === "1h") {
        label = `${i * 5}m ago`;
      } else if (timeframe === "24h") {
        label = `${i}h ago`;
      } else if (timeframe === "7d") {
        label = `${i}d ago`;
      } else {
        label = `${i}d`;
      }
      
      points.push({
        time: label,
        price: price > 0 ? price : currentPrice,
      });
    }
    
    setPriceHistory(points);
  };

  useEffect(() => {
    if (tokenData) {
      generatePriceHistory(tokenData);
    }
  }, [timeframe]);

  const copyAddress = async () => {
    await navigator.clipboard.writeText(token.address);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  const formatPrice = (price) => {
    if (!price || price === 0) return '$0.00';
    if (price < 0.00001) return `$${price.toExponential(2)}`;
    if (price < 0.01) return `$${price.toFixed(6)}`;
    if (price < 1) return `$${price.toFixed(4)}`;
    return `$${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatNumber = (num) => {
    if (!num) return '$0';
    if (num >= 1000000000) return `$${(num / 1000000000).toFixed(2)}B`;
    if (num >= 1000000) return `$${(num / 1000000).toFixed(2)}M`;
    if (num >= 1000) return `$${(num / 1000).toFixed(2)}K`;
    return `$${num.toFixed(2)}`;
  };

  const data = tokenData || token;
  const priceChange = data?.priceChange24h || 0;
  const isPositive = priceChange >= 0;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            {data?.logoURI ? (
              <img src={data.logoURI} alt={data.symbol} className="w-10 h-10 rounded-full" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                <span className="font-bold">{data?.symbol?.slice(0, 2)}</span>
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold">{data?.symbol}</span>
                <Badge variant="outline" className="text-xs">{data?.name}</Badge>
              </div>
            </div>
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
          </div>
        ) : (
          <div className="space-y-6 mt-4">
            {/* Price Section */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-3xl font-bold">{formatPrice(data?.priceUsd || data?.price)}</p>
                <div className={`flex items-center gap-1 text-sm ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
                  {isPositive ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                  <span className="font-semibold">{Math.abs(priceChange).toFixed(2)}%</span>
                  <span className="text-gray-500">24h</span>
                </div>
              </div>
              <Button
                onClick={() => {
                  // CRITICAL: Use the ORIGINAL token prop address, not the fetched data
                  // The fetched data might contain different token info from pair data
                  const tokenToPass = {
                    address: token?.address, // Always use original token address
                    symbol: token?.symbol || data?.symbol || 'UNKNOWN',
                    name: token?.name || data?.name || 'Custom Token',
                    decimals: token?.decimals || data?.decimals || 9,
                    logoURI: token?.logoURI || data?.logoURI || ''
                  };
                  console.log('TokenInfoModal Trade button - passing token:', tokenToPass);
                  onSelectToken(tokenToPass);
                }}
                className="gradient-primary"
              >
                Trade {token?.symbol || data?.symbol}
              </Button>
            </div>

            {/* Price Chart */}
            <div className="bg-white/5 rounded-xl p-4">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-gray-400">Price Chart</span>
                <div className="flex gap-1">
                  {["1h", "24h", "7d", "30d"].map((tf) => (
                    <Button
                      key={tf}
                      variant="ghost"
                      size="sm"
                      onClick={() => setTimeframe(tf)}
                      className={`h-7 px-2 text-xs ${
                        timeframe === tf ? "bg-purple-500/20 text-purple-300" : "text-gray-500"
                      }`}
                    >
                      {tf}
                    </Button>
                  ))}
                </div>
              </div>
              
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={priceHistory}>
                    <defs>
                      <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={isPositive ? "#10b981" : "#ef4444"} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={isPositive ? "#10b981" : "#ef4444"} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis 
                      dataKey="time" 
                      stroke="#4b5563" 
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis 
                      stroke="#4b5563"
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => formatPrice(v)}
                      domain={['auto', 'auto']}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1f2937",
                        border: "1px solid #374151",
                        borderRadius: "8px",
                      }}
                      formatter={(value) => [formatPrice(value), "Price"]}
                    />
                    <Area
                      type="monotone"
                      dataKey="price"
                      stroke={isPositive ? "#10b981" : "#ef4444"}
                      strokeWidth={2}
                      fill="url(#priceGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-white/5 rounded-lg p-3">
                <div className="flex items-center gap-2 text-gray-400 text-xs mb-1">
                  <BarChart3 className="w-3 h-3" />
                  24h Volume
                </div>
                <p className="font-semibold">{formatNumber(data?.volume24h)}</p>
              </div>
              
              <div className="bg-white/5 rounded-lg p-3">
                <div className="flex items-center gap-2 text-gray-400 text-xs mb-1">
                  <Droplet className="w-3 h-3" />
                  Liquidity
                </div>
                <p className="font-semibold">{formatNumber(data?.liquidity)}</p>
              </div>
              
              <div className="bg-white/5 rounded-lg p-3">
                <div className="flex items-center gap-2 text-gray-400 text-xs mb-1">
                  <DollarSign className="w-3 h-3" />
                  Market Cap
                </div>
                <p className="font-semibold">{formatNumber(data?.marketCap || data?.fdv)}</p>
              </div>
              
              <div className="bg-white/5 rounded-lg p-3">
                <div className="flex items-center gap-2 text-gray-400 text-xs mb-1">
                  <Activity className="w-3 h-3" />
                  FDV
                </div>
                <p className="font-semibold">{formatNumber(data?.fdv)}</p>
              </div>
            </div>

            {/* Price Changes */}
            <div className="bg-white/5 rounded-xl p-4">
              <p className="text-sm text-gray-400 mb-3">Price Changes</p>
              <div className="grid grid-cols-4 gap-3">
                {[
                  { label: "5m", value: data?.priceChange5m },
                  { label: "1h", value: data?.priceChange1h },
                  { label: "6h", value: data?.priceChange6h },
                  { label: "24h", value: data?.priceChange24h },
                ].map((item) => (
                  <div key={item.label} className="text-center">
                    <p className="text-xs text-gray-500 mb-1">{item.label}</p>
                    <p className={`font-semibold text-sm ${
                      (item.value || 0) >= 0 ? 'text-green-400' : 'text-red-400'
                    }`}>
                      {(item.value || 0) >= 0 ? '+' : ''}{(item.value || 0).toFixed(2)}%
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Contract Address */}
            <div className="bg-white/5 rounded-xl p-4">
              <p className="text-sm text-gray-400 mb-2">Contract Address</p>
              <div className="flex items-center justify-between gap-2">
                <code className="text-xs bg-black/30 px-3 py-2 rounded-lg flex-1 truncate font-mono">
                  {token?.address}
                </code>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={copyAddress}
                  className="shrink-0"
                >
                  {copiedAddress ? (
                    <Check className="w-4 h-4 text-green-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>

            {/* External Links */}
            <div className="flex flex-wrap gap-2">
              <a
                href={`https://solscan.io/token/${token?.address}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="outline" size="sm" className="border-white/20 hover:bg-white/10">
                  <ExternalLink className="w-3 h-3 mr-2" />
                  Solscan
                </Button>
              </a>
              <a
                href={`https://dexscreener.com/solana/${token?.address}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="outline" size="sm" className="border-white/20 hover:bg-white/10">
                  <BarChart3 className="w-3 h-3 mr-2" />
                  DexScreener
                </Button>
              </a>
              <a
                href={`https://birdeye.so/token/${token?.address}?chain=solana`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="outline" size="sm" className="border-white/20 hover:bg-white/10">
                  <Globe className="w-3 h-3 mr-2" />
                  Birdeye
                </Button>
              </a>
              {data?.url && (
                <a href={data.url} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm" className="border-white/20 hover:bg-white/10">
                    <ExternalLink className="w-3 h-3 mr-2" />
                    View Pair
                  </Button>
                </a>
              )}
            </div>

            {/* Trading Info */}
            {data?.txns24h && (
              <div className="bg-white/5 rounded-xl p-4">
                <p className="text-sm text-gray-400 mb-3">24h Trading Activity</p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-green-400" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Buys</p>
                      <p className="font-semibold text-green-400">{data.txns24h.buys || 0}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center">
                      <TrendingDown className="w-5 h-5 text-red-400" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Sells</p>
                      <p className="font-semibold text-red-400">{data.txns24h.sells || 0}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}