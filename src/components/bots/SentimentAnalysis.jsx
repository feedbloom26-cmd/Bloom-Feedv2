import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  RefreshCw, 
  Loader2,
  Twitter,
  MessageCircle,
  Newspaper,
  Activity
} from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { motion } from "framer-motion";

export default function SentimentAnalysis({ tokenSymbol, tokenAddress }) {
  const base44 = useBackend();
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchSentiment = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const { data } = await base44.functions.invoke('getSentimentAnalysis', {
        tokenSymbol,
        tokenAddress
      });
      
      if (data.success) {
        setAnalysis(data.analysis);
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
    if (tokenSymbol) {
      fetchSentiment();
    }
  }, [tokenSymbol]);

  const getSentimentColor = (label) => {
    switch (label) {
      case 'very_bullish': return 'text-green-400 bg-green-500/20';
      case 'bullish': return 'text-green-300 bg-green-500/10';
      case 'neutral': return 'text-yellow-300 bg-yellow-500/10';
      case 'bearish': return 'text-red-300 bg-red-500/10';
      case 'very_bearish': return 'text-red-400 bg-red-500/20';
      default: return 'text-gray-300 bg-gray-500/10';
    }
  };

  const getSentimentIcon = (label) => {
    if (label?.includes('bullish')) return <TrendingUp className="w-5 h-5" />;
    if (label?.includes('bearish')) return <TrendingDown className="w-5 h-5" />;
    return <Minus className="w-5 h-5" />;
  };

  const getRecommendationColor = (rec) => {
    switch (rec) {
      case 'strong_buy': return 'bg-green-500';
      case 'buy': return 'bg-green-400';
      case 'hold': return 'bg-yellow-500';
      case 'sell': return 'bg-red-400';
      case 'strong_sell': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  if (loading) {
    return (
      <Card className="theme-card border-white/10">
        <CardContent className="p-8 text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-purple-400" />
          <p className="theme-text-secondary">Analyzing market sentiment...</p>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="theme-card border-white/10">
        <CardContent className="p-6">
          <div className="text-center text-red-400 mb-4">{error}</div>
          <Button onClick={fetchSentiment} className="w-full">
            <RefreshCw className="w-4 h-4 mr-2" /> Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!analysis) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card className="theme-card border-white/10">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-white">
            <Activity className="w-5 h-5 text-purple-400" />
            Sentiment Analysis: {tokenSymbol}
          </CardTitle>
          <Button onClick={fetchSentiment} variant="ghost" size="icon">
            <RefreshCw className="w-4 h-4" />
          </Button>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Main Sentiment Score */}
          <div className="text-center">
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${getSentimentColor(analysis.sentiment_label)}`}>
              {getSentimentIcon(analysis.sentiment_label)}
              <span className="font-bold capitalize">{analysis.sentiment_label?.replace('_', ' ')}</span>
            </div>
            <div className="mt-4">
              <div className="text-4xl font-bold text-white">{analysis.sentiment_score}</div>
              <div className="text-sm theme-text-tertiary">Sentiment Score (0-100)</div>
            </div>
            <Progress value={analysis.sentiment_score} className="mt-3 h-2" />
          </div>

          {/* Recommendation */}
          <div className="bg-white/5 rounded-lg p-4 text-center">
            <p className="text-sm theme-text-tertiary mb-2">AI Recommendation</p>
            <Badge className={`${getRecommendationColor(analysis.recommendation)} text-white px-4 py-1 text-lg`}>
              {analysis.recommendation?.replace('_', ' ').toUpperCase()}
            </Badge>
          </div>

          {/* Social Metrics */}
          {analysis.social_metrics && (
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white/5 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Twitter className="w-4 h-4 text-blue-400" />
                  <span className="text-xs theme-text-tertiary">Twitter</span>
                </div>
                <div className="text-lg font-bold text-white">{analysis.social_metrics.twitter_sentiment || 50}</div>
              </div>
              <div className="bg-white/5 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <MessageCircle className="w-4 h-4 text-orange-400" />
                  <span className="text-xs theme-text-tertiary">Reddit</span>
                </div>
                <div className="text-lg font-bold text-white">{analysis.social_metrics.reddit_sentiment || 50}</div>
              </div>
              <div className="bg-white/5 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Newspaper className="w-4 h-4 text-green-400" />
                  <span className="text-xs theme-text-tertiary">News</span>
                </div>
                <div className="text-lg font-bold text-white">{analysis.social_metrics.news_sentiment || 50}</div>
              </div>
              <div className="bg-white/5 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Activity className="w-4 h-4 text-yellow-400" />
                  <span className="text-xs theme-text-tertiary">Fear/Greed</span>
                </div>
                <div className="text-lg font-bold text-white">{analysis.social_metrics.fear_greed_index || 50}</div>
              </div>
            </div>
          )}

          {/* Key Factors */}
          {analysis.key_factors && analysis.key_factors.length > 0 && (
            <div>
              <h4 className="font-semibold text-white mb-3">Key Factors</h4>
              <div className="space-y-2">
                {analysis.key_factors.slice(0, 5).map((factor, i) => (
                  <div key={i} className="flex items-center justify-between bg-white/5 rounded-lg px-3 py-2">
                    <span className="text-sm theme-text">{factor.factor}</span>
                    <Badge className={
                      factor.impact === 'positive' ? 'bg-green-500/20 text-green-300' :
                      factor.impact === 'negative' ? 'bg-red-500/20 text-red-300' :
                      'bg-gray-500/20 text-gray-300'
                    }>
                      {factor.impact}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Summary */}
          {analysis.summary && (
            <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4">
              <p className="text-sm text-purple-200">{analysis.summary}</p>
            </div>
          )}

          <p className="text-xs theme-text-tertiary text-center">
            Confidence: {analysis.confidence} • Updated just now
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
}