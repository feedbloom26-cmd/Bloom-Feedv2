import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  TrendingUp,
  TrendingDown,
  Activity,
  DollarSign,
  BarChart3,
  ExternalLink,
  Copy,
  ArrowRightLeft,
  Star,
} from "lucide-react";
import { Line } from "recharts";
import { LineChart, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

export default function TokenDetailModal({ token, open, onClose, onTrade }) {
  const [copied, setCopied] = useState(false);

  const copyAddress = () => {
    navigator.clipboard.writeText(token.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const priceChange = token.priceChange24h || 0;
  const isPositive = priceChange > 0;

  // Mock historical data - in production, fetch from API
  const generateMockHistory = () => {
    const data = [];
    const basePrice = token.price || 1;
    for (let i = 24; i >= 0; i--) {
      data.push({
        time: `${i}h ago`,
        price: basePrice * (1 + (Math.random() - 0.5) * 0.1),
      });
    }
    return data;
  };

  const priceHistory = generateMockHistory();

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="theme-card max-w-4xl max-h-[85vh] overflow-y-auto !fixed !top-[50%] !left-[50%] !-translate-x-1/2 !-translate-y-1/2 !transform">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {token.logo && (
                <img src={token.logo} alt={token.symbol} className="w-12 h-12 rounded-full" />
              )}
              <div>
                <DialogTitle className="text-2xl theme-text">{token.symbol}</DialogTitle>
                <p className="text-sm theme-text-secondary">{token.name}</p>
              </div>
            </div>

            <div className="text-right">
              <p className="text-3xl font-bold theme-text">
                ${token.price?.toFixed(token.price < 0.01 ? 6 : 4) || '0.00'}
              </p>
              <div className="flex items-center gap-2 justify-end">
                {isPositive ? (
                  <TrendingUp className="w-4 h-4 text-green-500" />
                ) : (
                  <TrendingDown className="w-4 h-4 text-red-500" />
                )}
                <span className={`font-bold ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
                  {isPositive ? '+' : ''}{priceChange.toFixed(2)}%
                </span>
              </div>
            </div>
          </div>
        </DialogHeader>

        <Tabs defaultValue="overview" className="mt-6">
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="chart">Chart</TabsTrigger>
            <TabsTrigger value="info">Token Info</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6 mt-6">
            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="theme-card p-4 rounded-lg">
                <p className="text-sm theme-text-tertiary flex items-center gap-1 mb-1">
                  <Activity className="w-3 h-3" />
                  24h Volume
                </p>
                <p className="text-xl font-bold theme-text">
                  ${token.volume24h ? (token.volume24h / 1000000).toFixed(2) : '0'}M
                </p>
              </div>

              <div className="theme-card p-4 rounded-lg">
                <p className="text-sm theme-text-tertiary flex items-center gap-1 mb-1">
                  <DollarSign className="w-3 h-3" />
                  Market Cap
                </p>
                <p className="text-xl font-bold theme-text">
                  ${token.marketCap ? (token.marketCap / 1000000).toFixed(1) : '0'}M
                </p>
              </div>

              <div className="theme-card p-4 rounded-lg">
                <p className="text-sm theme-text-tertiary mb-1">Liquidity</p>
                <p className="text-xl font-bold theme-text">
                  ${token.liquidity ? (token.liquidity / 1000000).toFixed(1) : '0'}M
                </p>
              </div>

              <div className="theme-card p-4 rounded-lg">
                <p className="text-sm theme-text-tertiary mb-1">FDV</p>
                <p className="text-xl font-bold theme-text">
                  ${token.fdv ? (token.fdv / 1000000).toFixed(1) : '0'}M
                </p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex gap-3">
              <Button
                onClick={(e) => {
                  e.stopPropagation();
                  onTrade(token);
                }}
                className="flex-1 gradient-primary pointer-events-auto"
                size="lg"
              >
                <ArrowRightLeft className="w-5 h-5 mr-2" />
                Trade on DEX
              </Button>
              <Button variant="outline" size="lg">
                <Star className="w-5 h-5 mr-2" />
                Add to Watchlist
              </Button>
            </div>

            {/* Price History Mini Chart */}
            <div className="theme-card p-4 rounded-lg">
              <h3 className="font-bold theme-text mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                24h Price Movement
              </h3>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={priceHistory}>
                  <XAxis dataKey="time" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#15161A',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="price"
                    stroke={isPositive ? '#10b981' : '#ef4444'}
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </TabsContent>

          <TabsContent value="chart" className="mt-6">
            <div className="theme-card p-6 rounded-lg">
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={priceHistory}>
                  <XAxis dataKey="time" />
                  <YAxis />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#15161A',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="price"
                    stroke="#A855F7"
                    strokeWidth={3}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </TabsContent>

          <TabsContent value="info" className="space-y-4 mt-6">
            {/* Contract Address */}
            <div className="theme-card p-4 rounded-lg">
              <p className="text-sm theme-text-tertiary mb-2">Contract Address</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-sm theme-text bg-white/5 px-3 py-2 rounded">
                  {token.address}
                </code>
                <Button variant="ghost" size="icon" onClick={copyAddress}>
                  <Copy className="w-4 h-4" />
                </Button>
                {copied && <span className="text-sm text-green-500">Copied!</span>}
              </div>
            </div>

            {/* Links */}
            <div className="grid grid-cols-2 gap-3">
              <a
                href={`https://solscan.io/token/${token.address}`}
                target="_blank"
                rel="noopener noreferrer"
                className="theme-card p-4 rounded-lg hover:bg-white/5 transition-colors flex items-center justify-between"
              >
                <span className="theme-text">View on Solscan</span>
                <ExternalLink className="w-4 h-4 theme-text-tertiary" />
              </a>
              <a
                href={`https://dexscreener.com/solana/${token.address}`}
                target="_blank"
                rel="noopener noreferrer"
                className="theme-card p-4 rounded-lg hover:bg-white/5 transition-colors flex items-center justify-between"
              >
                <span className="theme-text">View on DexScreener</span>
                <ExternalLink className="w-4 h-4 theme-text-tertiary" />
              </a>
            </div>

            {/* Additional Info */}
            <div className="theme-card p-4 rounded-lg space-y-3">
              <div className="flex justify-between">
                <span className="theme-text-tertiary">Price Change 1h</span>
                <span className={`font-semibold ${token.priceChange1h > 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {token.priceChange1h > 0 ? '+' : ''}{token.priceChange1h?.toFixed(2) || 0}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="theme-text-tertiary">Price Change 7d</span>
                <span className={`font-semibold ${token.priceChange7d > 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {token.priceChange7d > 0 ? '+' : ''}{token.priceChange7d?.toFixed(2) || 0}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="theme-text-tertiary">All Time High</span>
                <span className="font-semibold theme-text">
                  ${token.ath?.toFixed(4) || 'N/A'}
                </span>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}