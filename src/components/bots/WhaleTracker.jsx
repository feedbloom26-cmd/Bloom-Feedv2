import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Waves, 
  TrendingUp, 
  TrendingDown,
  ExternalLink,
  RefreshCw,
  Loader2,
  ArrowUpRight,
  ArrowDownRight
} from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { motion } from "framer-motion";

export default function WhaleTracker({ tokenAddress, tokenSymbol }) {
  const base44 = useBackend();
  const [whaleData, setWhaleData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchWhaleActivity = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const { data } = await base44.functions.invoke('getWhaleActivity', {
        tokenAddress,
        minAmountUSD: 10000
      });
      
      if (data.success) {
        setWhaleData(data.whaleActivity);
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tokenAddress) {
      fetchWhaleActivity();
    }
  }, [tokenAddress]);

  const getSentimentColor = (sentiment) => {
    switch (sentiment) {
      case 'bullish': return 'text-green-400 bg-green-500/20';
      case 'bearish': return 'text-red-400 bg-red-500/20';
      default: return 'text-yellow-400 bg-yellow-500/20';
    }
  };

  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  if (loading) {
    return (
      <Card className="theme-card border-white/10">
        <CardContent className="p-8 text-center">
          <Waves className="w-12 h-12 animate-bounce mx-auto mb-4 text-blue-400" />
          <p className="theme-text-secondary">Tracking whale movements...</p>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="theme-card border-white/10">
        <CardContent className="p-6">
          <div className="text-center text-red-400 mb-4">{error}</div>
          <Button onClick={fetchWhaleActivity} className="w-full">
            <RefreshCw className="w-4 h-4 mr-2" /> Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!whaleData) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card className="theme-card border-white/10">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-white">
            <Waves className="w-5 h-5 text-blue-400" />
            Whale Tracker: {tokenSymbol}
          </CardTitle>
          <Button onClick={fetchWhaleActivity} variant="ghost" size="icon">
            <RefreshCw className="w-4 h-4" />
          </Button>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Overall Sentiment */}
          <div className="text-center">
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${getSentimentColor(whaleData.sentiment)}`}>
              {whaleData.sentiment === 'bullish' ? 
                <TrendingUp className="w-5 h-5" /> : 
                whaleData.sentiment === 'bearish' ?
                <TrendingDown className="w-5 h-5" /> :
                <Waves className="w-5 h-5" />
              }
              <span className="font-bold capitalize">Whales are {whaleData.sentiment}</span>
            </div>
          </div>

          {/* Buy/Sell Pressure */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 text-center">
              <ArrowUpRight className="w-6 h-6 text-green-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-green-400">{whaleData.totalBuyPressure}</p>
              <p className="text-xs theme-text-tertiary">Buy Orders</p>
            </div>
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-center">
              <ArrowDownRight className="w-6 h-6 text-red-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-red-400">{whaleData.totalSellPressure}</p>
              <p className="text-xs theme-text-tertiary">Sell Orders</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-lg p-4 text-center">
              <Waves className="w-6 h-6 text-blue-400 mx-auto mb-2" />
              <p className={`text-2xl font-bold ${whaleData.netFlow >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {whaleData.netFlow >= 0 ? '+' : ''}{whaleData.netFlow}
              </p>
              <p className="text-xs theme-text-tertiary">Net Flow</p>
            </div>
          </div>

          {/* Top Whales */}
          {whaleData.topWhales && whaleData.topWhales.length > 0 && (
            <div>
              <h4 className="font-semibold text-white mb-3">Top Whales</h4>
              <div className="space-y-2">
                {whaleData.topWhales.slice(0, 5).map((whale, i) => (
                  <div key={i} className="bg-white/5 rounded-lg p-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">
                        {i + 1}
                      </div>
                      <div>
                        <a
                          href={`https://solscan.io/account/${whale.wallet}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-mono text-blue-400 hover:underline flex items-center gap-1"
                        >
                          {formatAddress(whale.wallet)}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <p className="text-xs theme-text-tertiary">
                          Volume: {whale.volume?.toFixed(2)} SOL
                        </p>
                      </div>
                    </div>
                    <Badge className={
                      whale.netAction === 'accumulating' ? 'bg-green-500/20 text-green-300' :
                      whale.netAction === 'distributing' ? 'bg-red-500/20 text-red-300' :
                      'bg-gray-500/20 text-gray-300'
                    }>
                      {whale.netAction}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Transactions */}
          {whaleData.recentTransactions && whaleData.recentTransactions.length > 0 && (
            <div>
              <h4 className="font-semibold text-white mb-3">Recent Large Transactions</h4>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {whaleData.recentTransactions.slice(0, 10).map((tx, i) => (
                  <div key={i} className="bg-white/5 rounded-lg p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {tx.type === 'buy' ? (
                        <ArrowUpRight className="w-4 h-4 text-green-400" />
                      ) : (
                        <ArrowDownRight className="w-4 h-4 text-red-400" />
                      )}
                      <div>
                        <p className="text-sm font-mono theme-text">{formatAddress(tx.wallet)}</p>
                        <p className="text-xs theme-text-tertiary">
                          {tx.timestamp ? new Date(tx.timestamp).toLocaleString() : 'Recent'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-bold ${tx.type === 'buy' ? 'text-green-400' : 'text-red-400'}`}>
                        {tx.amount?.toFixed(4)} SOL
                      </p>
                      <a
                        href={`https://solscan.io/tx/${tx.signature}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-400 hover:underline"
                      >
                        View TX
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}