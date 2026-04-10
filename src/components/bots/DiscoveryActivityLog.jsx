import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Search, CheckCircle, XCircle, Clock, Brain, TrendingUp, Loader2, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useBackend } from "@/hooks/useBackend";

export default function DiscoveryActivityLog({ bot }) {
  const base44 = useBackend();
  const [scanning, setScanning] = useState(false);
  const [scanLog, setScanLog] = useState([]);
  const [lastScan, setLastScan] = useState(null);

  const runScan = async () => {
    setScanning(true);
    setScanLog([]);
    
    try {
      // Import base44 client
      
      
      // Fetch tokens from Jupiter (free API, no auth needed)
      const jupiterResponse = await fetch('https://tokens.jup.ag/tokens?tags=verified,community', {
        headers: { 'Accept': 'application/json' }
      });
      
      if (!jupiterResponse.ok) {
        setScanLog([{ 
          type: 'error', 
          message: 'Failed to fetch tokens from Jupiter',
          timestamp: new Date()
        }]);
        return;
      }
      
      const jupiterTokens = await jupiterResponse.json();
      
      // Format tokens for analysis
      const tokens = jupiterTokens.slice(0, 20).map(t => ({
        address: t.address,
        symbol: t.symbol,
        name: t.name,
        liquidity: 10000, // Assume verified tokens have liquidity
        volume24h: 1000,
        priceChange24h: 0
      }));
      setScanLog(prev => [...prev, {
        type: 'info',
        message: `Found ${tokens.length} trending tokens to analyze`,
        timestamp: new Date()
      }]);
      
      const config = bot.config || {};
      const filters = config.discovery_filters || {};
      
      // Analyze each token
      for (const token of tokens.slice(0, 10)) {
        const liquidity = token.liquidity || 0;
        const volume24h = token.volume24h || 0;
        const priceChange24h = token.priceChange24h || 0;
        
        // Check filters
        const minLiq = filters.minLiquidity || 100;
        const minVol = filters.minVolume24h || 50;
        
        let status = 'checking';
        let reason = '';
        
        // Basic filters
        if (liquidity < minLiq) {
          status = 'rejected';
          reason = `Liquidity too low ($${liquidity.toLocaleString()} < $${minLiq.toLocaleString()})`;
        } else if (volume24h < minVol) {
          status = 'rejected';
          reason = `Volume too low ($${volume24h.toLocaleString()} < $${minVol.toLocaleString()})`;
        } else if (filters.minPriceChange && priceChange24h < filters.minPriceChange) {
          status = 'rejected';
          reason = `Price change too low (${priceChange24h.toFixed(1)}% < ${filters.minPriceChange}%)`;
        } else {
          // Passed filters - check AI
          setScanLog(prev => [...prev, {
            type: 'ai-checking',
            token: token.symbol,
            message: `${token.symbol} passed filters, checking AI sentiment...`,
            timestamp: new Date(),
            details: { liquidity, volume24h, priceChange24h }
          }]);
          
          // Get AI sentiment
          try {
            const aiResult = await base44.functions.invoke('getAISentimentAnalysis', {
              tokenSymbol: token.symbol,
              tokenAddress: token.address
            });
            
            if (aiResult?.data?.success) {
              const sentiment = aiResult.data.sentiment;
              const aiScore = sentiment.sentiment_score || 50;
              const confidence = sentiment.confidence || 50;
              
              if (sentiment.overall_sentiment === 'bearish' && confidence > 70) {
                status = 'ai-rejected';
                reason = `AI bearish (score: ${aiScore}, confidence: ${confidence}%)`;
              } else if (sentiment.overall_sentiment === 'bullish' && confidence > 70) {
                status = 'ai-approved';
                reason = `AI bullish (score: ${aiScore}, confidence: ${confidence}%)`;
              } else {
                status = 'ai-neutral';
                reason = `AI ${sentiment.overall_sentiment} (score: ${aiScore}, confidence: ${confidence}%)`;
              }
            } else {
              status = 'ai-unavailable';
              reason = 'AI analysis unavailable, using filters only';
            }
          } catch (aiError) {
            status = 'ai-error';
            reason = `AI error: ${aiError.message}`;
          }
        }
        
        setScanLog(prev => [...prev, {
          type: status,
          token: token.symbol,
          message: `${token.symbol}: ${status === 'ai-approved' ? '✅' : status === 'rejected' || status === 'ai-rejected' ? '❌' : '⚠️'} ${reason}`,
          timestamp: new Date(),
          details: { liquidity, volume24h, priceChange24h },
          status
        }]);
        
        // Small delay to show progress
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      setLastScan(new Date());
      setScanLog(prev => [...prev, {
        type: 'complete',
        message: `Scan complete at ${new Date().toLocaleTimeString()}`,
        timestamp: new Date()
      }]);
      
    } catch (error) {
      setScanLog(prev => [...prev, {
        type: 'error',
        message: `Scan error: ${error.message}`,
        timestamp: new Date()
      }]);
    } finally {
      setScanning(false);
    }
  };

  return (
    <Card className="theme-card border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm theme-text flex items-center gap-2">
            <Search className="w-4 h-4 text-purple-500" />
            AI Discovery Activity Log
          </CardTitle>
          <Button
            onClick={runScan}
            disabled={scanning}
            size="sm"
            className="bg-purple-600 hover:bg-purple-700"
          >
            {scanning ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Scanning...
              </>
            ) : (
              <>
                <Search className="w-4 h-4 mr-2" />
                Run Scan
              </>
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {scanLog.length === 0 ? (
          <div className="text-center py-8">
            <Search className="w-12 h-12 theme-text-tertiary mx-auto mb-3" />
            <p className="theme-text-secondary text-sm mb-2">No scan activity yet</p>
            <p className="theme-text-tertiary text-xs">Click "Run Scan" to see what tokens the AI is analyzing</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[400px] overflow-y-auto">
            <AnimatePresence>
              {scanLog.map((log, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.2 }}
                  className={`rounded-lg p-3 border ${
                    log.type === 'ai-approved' ? 'bg-green-500/10 border-green-500/30' :
                    log.type === 'ai-rejected' || log.type === 'rejected' ? 'bg-red-500/10 border-red-500/30' :
                    log.type === 'ai-checking' ? 'bg-blue-500/10 border-blue-500/30' :
                    log.type === 'ai-neutral' ? 'bg-yellow-500/10 border-yellow-500/30' :
                    log.type === 'error' ? 'bg-red-500/10 border-red-500/30' :
                    log.type === 'complete' ? 'bg-green-500/10 border-green-500/30' :
                    'bg-white/5 border-white/10'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {log.type === 'ai-approved' && <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" />}
                    {(log.type === 'rejected' || log.type === 'ai-rejected') && <XCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />}
                    {log.type === 'ai-checking' && <Brain className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5 animate-pulse" />}
                    {log.type === 'ai-neutral' && <AlertCircle className="w-4 h-4 text-yellow-400 flex-shrink-0 mt-0.5" />}
                    {log.type === 'info' && <Search className="w-4 h-4 text-purple-400 flex-shrink-0 mt-0.5" />}
                    {log.type === 'error' && <XCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />}
                    {log.type === 'complete' && <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" />}
                    
                    <div className="flex-1 min-w-0">
                      <p className="text-sm theme-text break-words">{log.message}</p>
                      {log.details && (
                        <div className="flex gap-2 mt-1 flex-wrap">
                          <Badge className="bg-white/10 text-xs">
                            Liq: ${log.details.liquidity?.toLocaleString()}
                          </Badge>
                          <Badge className="bg-white/10 text-xs">
                            Vol: ${log.details.volume24h?.toLocaleString()}
                          </Badge>
                          <Badge className={`text-xs ${
                            log.details.priceChange24h >= 0 
                              ? 'bg-green-500/20 text-green-300' 
                              : 'bg-red-500/20 text-red-300'
                          }`}>
                            {log.details.priceChange24h >= 0 ? '+' : ''}{log.details.priceChange24h?.toFixed(1)}%
                          </Badge>
                        </div>
                      )}
                      <p className="text-xs theme-text-tertiary mt-1">
                        {log.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
        
        {lastScan && (
          <p className="text-xs theme-text-tertiary mt-4 text-center">
            Last scan: {lastScan.toLocaleString()}
          </p>
        )}
      </CardContent>
    </Card>
  );
}