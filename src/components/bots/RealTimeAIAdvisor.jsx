import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { 
  Sparkles, 
  Brain, 
  TrendingUp, 
  AlertTriangle,
  Lightbulb,
  RefreshCw,
  Loader2
} from "lucide-react";
import { motion } from "framer-motion";
import { useWebSocketPrice } from "../dex/WebSocketPriceProvider";

export default function RealTimeAIAdvisor({ bot }) {
  const base44 = useBackend();
  const [advice, setAdvice] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  
  const { prices: wsPrices, connected: wsConnected, getPriceForToken } = useWebSocketPrice();

  // Fetch recent trades for context
  const { data: recentTrades = [] } = useQuery({
    queryKey: ['bot-trades-advisor', bot.id],
    queryFn: async () => {
      return await base44.entities.BotTrade.filter({
        bot_id: bot.id
      }, '-created_date', 20);
    },
    refetchInterval: 10000,
    initialData: [],
  });

  // Fetch live market data
  const { data: marketData } = useQuery({
    queryKey: ['market-advisor', bot.from_token_address, bot.to_token_address],
    queryFn: async () => {
      // Skip for AUTO tokens (auto-discovery bots)
      if (bot.to_token_address === 'AUTO') return { currentPrice: 0, priceChange24h: 0, volume24h: 0 };
      const { data } = await base44.functions.invoke('getJupiterMarketData', {
        inputMint: bot.from_token_address,
        outputMint: bot.to_token_address,
        timeframe: '1h'
      });
      return data?.success ? data.data : { currentPrice: 0, priceChange24h: 0, volume24h: 0 };
    },
    refetchInterval: 5000,
    enabled: bot.to_token_address !== 'AUTO',
  });

  // Fetch order book depth
  const { data: orderBook } = useQuery({
    queryKey: ['orderbook-advisor', bot.from_token_address, bot.to_token_address],
    queryFn: async () => {
      // Skip for AUTO tokens (auto-discovery bots)
      if (bot.to_token_address === 'AUTO') return null;
      const { data } = await base44.functions.invoke('getOrderBook', {
        inputMint: bot.from_token_address,
        outputMint: bot.to_token_address,
        depth: 10
      });
      return data?.success ? data.orderBook : null;
    },
    refetchInterval: 5000,
    enabled: bot.to_token_address !== 'AUTO',
  });

  // Get real-time advice with AI sentiment and predictions
  const getAdvice = async () => {
    setAnalyzing(true);
    
    try {
      const wins = recentTrades.filter(t => t.profit_loss > 0).length;
      const losses = recentTrades.filter(t => t.profit_loss < 0).length;
      const winRate = recentTrades.length > 0 ? (wins / recentTrades.length) * 100 : 0;
      const totalPL = bot.total_profit_loss || 0;
      const recentPL = recentTrades.slice(0, 5).reduce((sum, t) => sum + (t.profit_loss || 0), 0);
      
      // Get WebSocket price if available
      const wsPrice = wsConnected ? getPriceForToken(bot.from_token_symbol) : null;
      const currentPrice = wsPrice?.price || marketData?.currentPrice || 0;
      const priceChange = wsPrice?.priceChange24h || marketData?.priceChange24h || 0;
      const volume = wsPrice?.volume24h || marketData?.volume24h || 0;
      
      // Calculate volatility
      const volatility = marketData?.candlestickData 
        ? Math.sqrt(marketData.candlestickData.reduce((sum, d) => 
            sum + Math.pow(d.close - currentPrice, 2), 0) / marketData.candlestickData.length)
        : 0;
      
      // Order book analysis
      const bidAskSpread = orderBook ? 
        ((orderBook.bestAsk - orderBook.bestBid) / orderBook.bestBid * 100).toFixed(3) : 'N/A';

      // Get AI sentiment analysis
      let sentimentData = null;
      try {
        const sentimentResult = await base44.functions.invoke('getAISentimentAnalysis', {
          tokenSymbol: bot.to_token_symbol,
          tokenAddress: bot.to_token_address
        });
        if (sentimentResult?.data?.success) {
          sentimentData = sentimentResult.data.sentiment;
        }
      } catch (e) {
        console.log('Sentiment unavailable:', e.message);
      }

      // Get AI price prediction
      let predictionData = null;
      if (marketData?.candlestickData?.length >= 14) {
        try {
          const predictionResult = await base44.functions.invoke('getPredictivePriceAnalysis', {
            tokenSymbol: bot.to_token_symbol,
            tokenAddress: bot.to_token_address,
            historicalData: marketData.candlestickData
          });
          if (predictionResult?.data?.success) {
            predictionData = predictionResult.data.prediction;
          }
        } catch (e) {
          console.log('Prediction unavailable:', e.message);
        }
      }

      // Get comprehensive AI recommendation
      const recommendationResult = await base44.functions.invoke('getAITradingRecommendation', {
        bot,
        currentMarketData: {
          current_price: currentPrice,
          price_change_24h: priceChange,
          volume_24h: volume,
          volatility
        },
        sentimentData,
        pricePredict: predictionData
      });

      if (recommendationResult?.data?.success) {
        setAdvice({
          ...recommendationResult.data.recommendation,
          sentiment: sentimentData,
          prediction: predictionData
        });
      }
    } catch (error) {
      console.error("AI advisor error:", error);
    } finally {
      setAnalyzing(false);
    }
  };

  // Auto-refresh advice every 30 seconds or when market data changes significantly
  useEffect(() => {
    getAdvice();
    const interval = setInterval(getAdvice, 30000);
    return () => clearInterval(interval);
  }, [bot.id, recentTrades.length, marketData?.currentPrice]);

  return (
    <Card className="theme-card border-purple-500/30 bg-gradient-to-br from-purple-500/10 to-blue-500/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="theme-text flex items-center gap-2">
            <Brain className="w-5 h-5 text-purple-400 animate-pulse" />
            Real-Time AI Advisor
          </CardTitle>
          <Button
            onClick={getAdvice}
            disabled={analyzing}
            size="sm"
            variant="outline"
            className="border-purple-500/30"
          >
            {analyzing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!advice ? (
          <div className="text-center py-8">
            <Brain className="w-12 h-12 theme-text-tertiary mx-auto mb-3 animate-pulse" />
            <p className="theme-text-secondary text-sm">Analyzing with AI...</p>
          </div>
        ) : (
          <>
            {/* Sentiment Analysis */}
            {advice.sentiment && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`rounded-lg p-3 border ${
                  advice.sentiment.overall_sentiment === 'bullish' 
                    ? 'bg-green-500/10 border-green-500/30' 
                    : advice.sentiment.overall_sentiment === 'bearish'
                    ? 'bg-red-500/10 border-red-500/30'
                    : 'bg-yellow-500/10 border-yellow-500/30'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold theme-text">Market Sentiment</span>
                  <Badge className={
                    advice.sentiment.overall_sentiment === 'bullish' ? 'bg-green-500/20 text-green-300' :
                    advice.sentiment.overall_sentiment === 'bearish' ? 'bg-red-500/20 text-red-300' :
                    'bg-yellow-500/20 text-yellow-300'
                  }>
                    {advice.sentiment.overall_sentiment.toUpperCase()}
                  </Badge>
                </div>
                <p className="text-xs theme-text-secondary mb-2">{advice.sentiment.summary}</p>
                <div className="flex justify-between text-xs theme-text-tertiary">
                  <span>Score: {advice.sentiment.sentiment_score > 0 ? '+' : ''}{advice.sentiment.sentiment_score}</span>
                  <span>Confidence: {advice.sentiment.confidence}%</span>
                </div>
              </motion.div>
            )}

            {/* Price Prediction */}
            {advice.prediction && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-3"
              >
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="w-4 h-4 text-purple-400" />
                  <span className="text-sm font-semibold text-purple-300">AI Price Prediction</span>
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-400">24h Target:</span>
                    <span className="text-purple-200 font-semibold">${advice.prediction.predicted_price_24h?.toFixed(6)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Trend:</span>
                    <Badge className={
                      advice.prediction.trend === 'bullish' ? 'bg-green-500/20 text-green-300' :
                      advice.prediction.trend === 'bearish' ? 'bg-red-500/20 text-red-300' :
                      'bg-gray-500/20 text-gray-300'
                    }>
                      {advice.prediction.trend}
                    </Badge>
                  </div>
                </div>
              </motion.div>
            )}

            {/* AI Recommendation */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-black/30 rounded-lg p-4 border border-white/10"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-yellow-400" />
                  <span className="text-sm font-semibold theme-text">AI Action</span>
                </div>
                <Badge className={`${
                  advice.action === 'buy' 
                    ? 'bg-green-500/20 text-green-300'
                    : advice.action === 'sell'
                    ? 'bg-red-500/20 text-red-300'
                    : advice.action === 'hold'
                    ? 'bg-yellow-500/20 text-yellow-300'
                    : 'bg-blue-500/20 text-blue-300'
                }`}>
                  {advice.action?.toUpperCase()}
                </Badge>
              </div>
              <p className="text-sm theme-text-secondary">{advice.reasoning}</p>
              {advice.confidence && (
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex-1 bg-white/5 rounded-full h-1.5">
                    <div 
                      className="bg-purple-500 h-1.5 rounded-full"
                      style={{ width: `${advice.confidence}%` }}
                    />
                  </div>
                  <span className="text-xs theme-text-tertiary">{advice.confidence}%</span>
                </div>
              )}
            </motion.div>

            {/* Key Risks */}
            {advice.key_risks && advice.key_risks.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-red-500/10 border border-red-500/30 rounded-lg p-3"
              >
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  <span className="text-sm font-semibold text-red-300">Key Risks</span>
                </div>
                <ul className="space-y-1">
                  {advice.key_risks.slice(0, 2).map((risk, i) => (
                    <li key={i} className="text-xs text-red-200">• {risk}</li>
                  ))}
                </ul>
              </motion.div>
            )}

            {/* Next Actions */}
            {advice.next_actions && advice.next_actions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="bg-green-500/10 border border-green-500/30 rounded-lg p-3"
              >
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-4 h-4 text-green-400" />
                  <span className="text-sm font-semibold text-green-300">Recommended Actions</span>
                </div>
                <ul className="space-y-1">
                  {advice.next_actions.slice(0, 3).map((action, i) => (
                    <li key={i} className="text-xs text-green-200">• {action}</li>
                  ))}
                </ul>
              </motion.div>
            )}

            <p className="text-xs theme-text-tertiary text-center">
              Auto-refreshes every 30 seconds with AI analysis
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}