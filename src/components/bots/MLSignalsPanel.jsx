import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Brain, 
  TrendingUp, 
  TrendingDown,
  Target,
  Shield,
  RefreshCw,
  Loader2,
  Sparkles,
  ArrowUp,
  ArrowDown,
  Minus
} from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { motion } from "framer-motion";

export default function MLSignalsPanel({ tokenSymbol, tokenAddress, historicalData, indicators }) {
  const base44 = useBackend();
  const [signals, setSignals] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchSignals = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const { data } = await base44.functions.invoke('getMLSignals', {
        tokenSymbol,
        tokenAddress,
        historicalData,
        indicators
      });
      
      if (data.success) {
        setSignals(data.signals);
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
    if (tokenSymbol && historicalData?.length > 0) {
      fetchSignals();
    }
  }, [tokenSymbol, historicalData?.length]);

  const getSignalColor = (signal) => {
    switch (signal) {
      case 'strong_buy': return 'bg-green-500 text-white';
      case 'buy': return 'bg-green-400 text-white';
      case 'hold': return 'bg-yellow-500 text-black';
      case 'sell': return 'bg-red-400 text-white';
      case 'strong_sell': return 'bg-red-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getDirectionIcon = (direction) => {
    if (direction === 'up') return <ArrowUp className="w-5 h-5 text-green-400" />;
    if (direction === 'down') return <ArrowDown className="w-5 h-5 text-red-400" />;
    return <Minus className="w-5 h-5 text-yellow-400" />;
  };

  if (loading) {
    return (
      <Card className="theme-card border-white/10">
        <CardContent className="p-8 text-center">
          <Brain className="w-12 h-12 animate-pulse mx-auto mb-4 text-purple-400" />
          <p className="theme-text-secondary">AI analyzing market patterns...</p>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="theme-card border-white/10">
        <CardContent className="p-6">
          <div className="text-center text-red-400 mb-4">{error}</div>
          <Button onClick={fetchSignals} className="w-full">
            <RefreshCw className="w-4 h-4 mr-2" /> Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!signals) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card className="theme-card border-white/10">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-white">
            <Brain className="w-5 h-5 text-purple-400" />
            ML Trading Signals
          </CardTitle>
          <Button onClick={fetchSignals} variant="ghost" size="icon">
            <RefreshCw className="w-4 h-4" />
          </Button>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Main Signal */}
          <div className="text-center">
            <Badge className={`${getSignalColor(signals.signal)} text-xl px-6 py-2`}>
              {signals.signal?.replace('_', ' ').toUpperCase()}
            </Badge>
            <div className="flex items-center justify-center gap-2 mt-4">
              {getDirectionIcon(signals.predicted_direction)}
              <span className="text-2xl font-bold text-white">
                {signals.predicted_change_percent > 0 ? '+' : ''}
                {signals.predicted_change_percent?.toFixed(2)}%
              </span>
            </div>
            <p className="text-sm theme-text-tertiary mt-1">
              Predicted move • {signals.timeframe}
            </p>
          </div>

          {/* Confidence */}
          <div className="bg-white/5 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="theme-text-secondary">AI Confidence</span>
              <span className="text-xl font-bold text-white">{signals.confidence}%</span>
            </div>
            <div className="w-full bg-white/10 rounded-full h-2">
              <div 
                className="h-2 rounded-full bg-gradient-to-r from-purple-500 to-pink-500"
                style={{ width: `${signals.confidence}%` }}
              />
            </div>
          </div>

          {/* Entry/Exit Points */}
          <div className="grid grid-cols-2 gap-4">
            {signals.entry_point && (
              <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Target className="w-4 h-4 text-green-400" />
                  <span className="text-sm text-green-300">Entry Point</span>
                </div>
                <p className="text-lg font-bold text-white">
                  ${signals.entry_point.price?.toFixed(6)}
                </p>
                <p className="text-xs theme-text-tertiary capitalize">
                  {signals.entry_point.type} order
                </p>
              </div>
            )}

            {signals.exit_points && (
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Shield className="w-4 h-4 text-blue-400" />
                  <span className="text-sm text-blue-300">Exit Points</span>
                </div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-green-300">TP1:</span>
                    <span className="text-white">${signals.exit_points.take_profit_1?.toFixed(6)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-300">TP2:</span>
                    <span className="text-white">${signals.exit_points.take_profit_2?.toFixed(6)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-red-300">SL:</span>
                    <span className="text-white">${signals.exit_points.stop_loss?.toFixed(6)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Risk/Reward & Position Size */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/5 rounded-lg p-3 text-center">
              <p className="text-sm theme-text-tertiary">Risk/Reward</p>
              <p className="text-xl font-bold text-white">{signals.risk_reward_ratio?.toFixed(2)}:1</p>
            </div>
            <div className="bg-white/5 rounded-lg p-3 text-center">
              <p className="text-sm theme-text-tertiary">Position Size</p>
              <p className="text-xl font-bold text-white">{signals.position_size_recommendation}%</p>
            </div>
          </div>

          {/* Detected Patterns */}
          {signals.patterns_detected && signals.patterns_detected.length > 0 && (
            <div>
              <h4 className="font-semibold text-white mb-3 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-yellow-400" />
                Patterns Detected
              </h4>
              <div className="space-y-2">
                {signals.patterns_detected.map((pattern, i) => (
                  <div key={i} className="bg-white/5 rounded-lg px-3 py-2 flex items-center justify-between">
                    <span className="text-sm theme-text">{pattern.pattern}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs theme-text-tertiary">{pattern.implication}</span>
                      <Badge className="bg-purple-500/20 text-purple-300">
                        {pattern.reliability}%
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Support/Resistance */}
          <div className="grid grid-cols-2 gap-4">
            {signals.support_levels && (
              <div>
                <p className="text-sm text-green-400 mb-2">Support Levels</p>
                <div className="space-y-1">
                  {signals.support_levels.slice(0, 3).map((level, i) => (
                    <div key={i} className="bg-green-500/10 rounded px-2 py-1 text-sm text-green-200">
                      ${level?.toFixed(6)}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {signals.resistance_levels && (
              <div>
                <p className="text-sm text-red-400 mb-2">Resistance Levels</p>
                <div className="space-y-1">
                  {signals.resistance_levels.slice(0, 3).map((level, i) => (
                    <div key={i} className="bg-red-500/10 rounded px-2 py-1 text-sm text-red-200">
                      ${level?.toFixed(6)}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Trend Info */}
          {signals.trend && (
            <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-purple-400" />
                  <span className="text-purple-300">Trend</span>
                </div>
                <Badge className="bg-purple-500/20 text-purple-200">
                  {signals.trend.direction} • Strength: {signals.trend.strength}/10
                </Badge>
              </div>
            </div>
          )}

          {/* Reasoning */}
          {signals.reasoning && (
            <Alert className="bg-blue-500/10 border-blue-500/30">
              <Brain className="w-4 h-4 text-blue-400" />
              <AlertDescription className="text-blue-200 text-sm">
                {signals.reasoning}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}