import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, XCircle, Clock, Activity, AlertTriangle, RefreshCw, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function BotDebugPanel({ bot }) {
  const base44 = useBackend();
  const [debugInfo, setDebugInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchDebugInfo();
    const interval = setInterval(fetchDebugInfo, 10000); // Refresh every 10s
    return () => clearInterval(interval);
  }, [bot.id]);

  const fetchDebugInfo = async () => {
    setRefreshing(true);
    try {
      // Get current market data
      const { data: marketData } = await base44.functions.invoke('getJupiterMarketData', {
        inputMint: bot.from_token_address,
        outputMint: bot.to_token_address,
        timeframe: '24h'
      });

      const info = {
        currentPrice: marketData?.data?.currentPrice || 0,
        candlestickData: marketData?.data?.candlestickData || [],
        checks: []
      };

      // Strategy-specific checks
      if (bot.strategy_type === 'dca') {
        const intervalMs = (bot.config.dca_interval_hours || 24) * 60 * 60 * 1000;
        const lastExecution = bot.last_execution_date ? new Date(bot.last_execution_date).getTime() : 0;
        const now = Date.now();
        const timeSinceLastTrade = now - lastExecution;
        const timeUntilNext = Math.max(0, intervalMs - timeSinceLastTrade);
        const minutesUntil = Math.floor(timeUntilNext / 60000);
        const hoursUntil = Math.floor(minutesUntil / 60);
        
        info.checks.push({
          label: 'DCA Interval',
          status: timeSinceLastTrade >= intervalMs ? 'pass' : 'wait',
          value: lastExecution === 0 
            ? 'Never traded - ready to start' 
            : timeSinceLastTrade >= intervalMs 
              ? `✅ Ready (${Math.floor(timeSinceLastTrade / 3600000)}h since last)` 
              : hoursUntil > 0 
                ? `⏳ Next in ${hoursUntil}h ${minutesUntil % 60}m`
                : `⏳ Next in ${minutesUntil}m`,
          detail: `Interval: ${bot.config.dca_interval_hours || 24}h`
        });
        
        info.checks.push({
          label: 'Budget Available',
          status: bot.budget_spent < bot.total_budget ? 'pass' : 'fail',
          value: `$${(bot.total_budget - bot.budget_spent).toFixed(4)} / $${bot.total_budget}`,
          detail: `Spent: $${bot.budget_spent.toFixed(4)}`
        });
      }

      if (bot.strategy_type === 'rsi_based' && info.candlestickData.length >= 14) {
        const rsi = calculateRSI(info.candlestickData, 14);
        const oversold = bot.config.rsi_oversold || 30;
        const overbought = bot.config.rsi_overbought || 70;
        
        info.checks.push({
          label: 'RSI Level',
          status: rsi < oversold ? 'pass' : rsi > overbought ? 'sell' : 'neutral',
          value: `${rsi.toFixed(1)} (need <${oversold} to buy)`,
          detail: `Oversold: ${oversold}, Overbought: ${overbought}`
        });
      }

      if (bot.strategy_type === 'simple_sol') {
        const state = bot.simple_sol_state || { position: 'holding_sol', entry_price: 0, highest_price: 0 };
        const buyDip = bot.config.buy_dip_percent || 5;
        const sellRise = bot.config.sell_rise_percent || 5;
        
        info.checks.push({
          label: 'Current Position',
          status: 'neutral',
          value: state.position === 'holding_sol' ? '🪙 Holding SOL' : '💵 Holding USDC',
          detail: `Strategy: Buy low, sell high`
        });
        
        if (state.position === 'holding_sol' && state.entry_price > 0) {
          const risePercent = ((info.currentPrice - state.entry_price) / state.entry_price) * 100;
          info.checks.push({
            label: 'Sell Condition',
            status: risePercent >= sellRise ? 'pass' : 'wait',
            value: `${risePercent >= 0 ? '+' : ''}${risePercent.toFixed(2)}% (need +${sellRise}%)`,
            detail: `Entry: $${state.entry_price.toFixed(2)}, Current: $${info.currentPrice.toFixed(2)}`
          });
        } else if (state.position === 'holding_usdc') {
          const highest = state.highest_price || info.currentPrice;
          const dropPercent = ((highest - info.currentPrice) / highest) * 100;
          info.checks.push({
            label: 'Buy Condition',
            status: dropPercent >= buyDip ? 'pass' : 'wait',
            value: `${dropPercent.toFixed(2)}% drop (need ${buyDip}%)`,
            detail: `High: $${highest.toFixed(2)}, Current: $${info.currentPrice.toFixed(2)}`
          });
        }
      }

      if (bot.strategy_type === 'auto_discovery') {
        const activePositions = bot.discovered_tokens?.filter(t => t.status === 'bought') || [];
        const maxTokens = bot.config.max_portfolio_tokens || 5;
        const availableSlots = maxTokens - activePositions.length;
        const availableBudget = bot.total_budget - bot.budget_spent;
        
        info.checks.push({
          label: 'Portfolio Slots',
          status: availableSlots > 0 ? 'pass' : 'full',
          value: `${activePositions.length}/${maxTokens} tokens`,
          detail: `${availableSlots} slots available`
        });
        
        info.checks.push({
          label: 'Discovery Budget',
          status: availableBudget >= 0.01 ? 'pass' : 'fail',
          value: `$${availableBudget.toFixed(4)} available`,
          detail: `Min per trade: $0.01`
        });
        
        if (activePositions.length > 0) {
          info.checks.push({
            label: 'Active Positions',
            status: 'neutral',
            value: activePositions.map(p => `${p.symbol} (${p.pnl_percent?.toFixed(1) || '0'}%)`).join(', '),
            detail: `Monitoring for stop-loss/take-profit`
          });
        }
      }

      // Always check credentials
      info.checks.push({
        label: 'Trading Auth',
        status: (bot.encrypted_trading_password || bot.direct_private_key) ? 'pass' : 'fail',
        value: bot.direct_private_key ? '🔑 Private Key' : bot.encrypted_trading_password ? '🔒 Wallet Password' : '❌ Not Set',
        detail: bot.direct_private_key || bot.encrypted_trading_password ? 'Credentials ready' : 'Set password or private key'
      });

      setDebugInfo(info);
    } catch (error) {
      console.error('Debug info error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const calculateRSI = (data, period) => {
    if (!data || data.length < period + 1) return null;
    const closes = data.map(d => d.close);
    const changes = [];
    for (let i = 1; i < closes.length; i++) {
      changes.push(closes[i] - closes[i - 1]);
    }
    let avgGain = 0;
    let avgLoss = 0;
    for (let i = 0; i < period; i++) {
      if (changes[i] > 0) avgGain += changes[i];
      else avgLoss += Math.abs(changes[i]);
    }
    avgGain /= period;
    avgLoss /= period;
    if (avgLoss === 0) return 100;
    const rs = avgGain / avgLoss;
    return 100 - (100 / (1 + rs));
  };

  if (loading) {
    return (
      <Card className="theme-card border-white/10">
        <CardContent className="p-8 text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto theme-text-tertiary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="theme-card border-yellow-500/30 bg-yellow-500/5">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg theme-text flex items-center gap-2">
            <Activity className="w-5 h-5 text-yellow-400" />
            Bot Status Debug - {bot.bot_name}
          </CardTitle>
          <Button 
            onClick={fetchDebugInfo} 
            disabled={refreshing}
            variant="ghost" 
            size="sm"
            className="text-yellow-400"
          >
            {refreshing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert className={bot.is_active ? "bg-green-500/10 border-green-500/30" : "bg-gray-500/10 border-gray-500/30"}>
          <AlertDescription className={bot.is_active ? "text-green-200" : "text-gray-300"}>
            <strong>Bot Status:</strong> {bot.is_active ? '🟢 ACTIVE - Checking conditions' : '⏸️ PAUSED - Not trading'}
          </AlertDescription>
        </Alert>

        <div className="space-y-2">
          <h4 className="text-sm font-semibold theme-text mb-3">Trading Conditions Check:</h4>
          
          {debugInfo?.checks.map((check, i) => (
            <div key={i} className="bg-white/5 rounded-lg p-3 border border-white/10">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2 flex-1">
                  {check.status === 'pass' ? (
                    <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                  ) : check.status === 'fail' ? (
                    <XCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                  ) : check.status === 'wait' ? (
                    <Clock className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                  ) : (
                    <Activity className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-semibold theme-text">{check.label}</span>
                      <Badge className={
                        check.status === 'pass' ? 'bg-green-500/20 text-green-300' :
                        check.status === 'fail' ? 'bg-red-500/20 text-red-300' :
                        check.status === 'wait' ? 'bg-yellow-500/20 text-yellow-300' :
                        'bg-blue-500/20 text-blue-300'
                      }>
                        {check.status === 'pass' ? 'Ready' : 
                         check.status === 'fail' ? 'Not Ready' :
                         check.status === 'wait' ? 'Waiting' :
                         'Info'}
                      </Badge>
                    </div>
                    <p className="text-sm theme-text font-mono">{check.value}</p>
                    {check.detail && (
                      <p className="text-xs theme-text-tertiary mt-1">{check.detail}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {debugInfo?.currentPrice > 0 && (
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
            <p className="text-sm theme-text-secondary">
              <strong className="text-blue-300">Current Market Price:</strong> ${debugInfo.currentPrice.toFixed(6)}
            </p>
          </div>
        )}

        <Alert className="bg-purple-500/10 border-purple-500/30">
          <AlertTriangle className="w-4 h-4 text-purple-400" />
          <AlertDescription className="text-purple-200 text-xs">
            💡 <strong>Tip:</strong> Bot checks run every 5 minutes. If all conditions show "Ready" but no trade happens, check the backend logs or try "Run Now" button.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}