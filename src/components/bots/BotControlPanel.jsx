import React, { useState } from "react";
import { useBackend } from "@/hooks/useBackend";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import LaunchSignalTokenModal from "./LaunchSignalTokenModal";
import { 
  Play, 
  Pause, 
  Square, 
  Settings, 
  Trash2, 
  RefreshCw,
  Zap,
  AlertTriangle,
  CheckCircle,
  Loader2,
  Rocket
} from "lucide-react";

export default function BotControlPanel({ bot, onAlert }) {
  const base44 = useBackend();
  const [executing, setExecuting] = useState(false);
  const [showLaunchTokenModal, setShowLaunchTokenModal] = useState(false);
  const queryClient = useQueryClient();

  const toggleBotMutation = useMutation({
    mutationFn: async (isActive) => {
      await base44.entities.TradingBot.update(bot.id, { is_active: !isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['trading-bots']);
      queryClient.invalidateQueries(['bot-live', bot.id]);
      onAlert?.({
        type: 'success',
        title: bot.is_active ? 'Bot Paused' : 'Bot Activated',
        message: `${bot.bot_name} has been ${bot.is_active ? 'paused' : 'activated'}`
      });
    },
    onError: (error) => {
      onAlert?.({
        type: 'error',
        title: 'Error',
        message: error.message
      });
    }
  });

  const stopBotMutation = useMutation({
    mutationFn: async () => {
      await base44.entities.TradingBot.update(bot.id, { 
        is_active: false,
        ai_insights: `Bot stopped manually at ${new Date().toISOString()}`
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['trading-bots']);
      queryClient.invalidateQueries(['bot-live', bot.id]);
      onAlert?.({
        type: 'warning',
        title: 'Bot Stopped',
        message: `${bot.bot_name} has been stopped completely`
      });
    }
  });

  const resetBotMutation = useMutation({
    mutationFn: async () => {
      await base44.entities.TradingBot.update(bot.id, { 
        budget_spent: 0,
        total_trades: 0,
        total_profit_loss: 0,
        current_step: 0,
        step_state: {},
        discovered_tokens: [],
        highest_price_reached: null,
        last_execution_date: null,
        is_active: false
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['trading-bots']);
      queryClient.invalidateQueries(['bot-live', bot.id]);
      onAlert?.({
        type: 'info',
        title: 'Bot Reset',
        message: `${bot.bot_name} has been reset to initial state`
      });
    }
  });

  const executeNowMutation = useMutation({
    mutationFn: async () => {
      const result = await base44.functions.invoke('executeTradingBots', {});
      return result.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(['trading-bots']);
      queryClient.invalidateQueries(['bot-trades']);
      if (data?.success) {
        onAlert?.({
          type: data.results?.executed > 0 ? 'success' : 'info',
          title: data.results?.executed > 0 ? 'Trade Executed!' : 'No Signal',
          message: data.results?.executed > 0 
            ? `Executed ${data.results.executed} trade(s)` 
            : 'No trading signals triggered'
        });
      }
    },
    onError: (error) => {
      onAlert?.({
        type: 'error',
        title: 'Execution Failed',
        message: error.message
      });
    }
  });

  const handleExecuteNow = async () => {
    if (!bot.is_active) {
      if (!confirm('Bot is paused. Activate and execute?')) return;
      await toggleBotMutation.mutateAsync(false);
    }
    executeNowMutation.mutate();
  };

  const handleStop = () => {
    if (!confirm(`Stop ${bot.bot_name}? This will pause the bot and stop all trading.`)) return;
    stopBotMutation.mutate();
  };

  const handleReset = () => {
    if (!confirm(`Reset ${bot.bot_name}? This will clear all trading history and reset budget.`)) return;
    resetBotMutation.mutate();
  };

  const isLoading = toggleBotMutation.isPending || stopBotMutation.isPending || 
                    resetBotMutation.isPending || executeNowMutation.isPending;

  return (
    <Card className="theme-card border-white/10">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm theme-text flex items-center gap-2">
            <Settings className="w-4 h-4 text-purple-400" />
            Bot Controls
          </CardTitle>
          <Badge className={`${
            bot.is_active 
              ? 'bg-green-500/20 text-green-300 border-green-500/30' 
              : 'bg-gray-500/20 text-gray-300 border-gray-500/30'
          }`}>
            {bot.is_active ? (
              <><CheckCircle className="w-3 h-3 mr-1" /> Active</>
            ) : (
              <><Pause className="w-3 h-3 mr-1" /> Paused</>
            )}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Primary Controls */}
        <div className="grid grid-cols-2 gap-2">
          <Button
            onClick={() => toggleBotMutation.mutate(bot.is_active)}
            disabled={isLoading}
            className={`${
              bot.is_active 
                ? 'bg-yellow-500/20 border-yellow-500/30 hover:bg-yellow-500/30 text-yellow-300'
                : 'bg-green-500/20 border-green-500/30 hover:bg-green-500/30 text-green-300'
            }`}
            variant="outline"
          >
            {toggleBotMutation.isPending ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : bot.is_active ? (
              <Pause className="w-4 h-4 mr-2" />
            ) : (
              <Play className="w-4 h-4 mr-2" />
            )}
            {bot.is_active ? 'Pause' : 'Resume'}
          </Button>
          
          <Button
            onClick={handleExecuteNow}
            disabled={isLoading}
            className="bg-purple-500/20 border-purple-500/30 hover:bg-purple-500/30 text-purple-300"
            variant="outline"
          >
            {executeNowMutation.isPending ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Zap className="w-4 h-4 mr-2" />
            )}
            Execute Now
          </Button>
        </div>

        {/* Secondary Controls */}
        <div className="grid grid-cols-2 gap-2">
          <Button
            onClick={handleStop}
            disabled={isLoading}
            variant="outline"
            className="border-red-500/30 hover:bg-red-500/10 text-red-400"
          >
            {stopBotMutation.isPending ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Square className="w-4 h-4 mr-2" />
            )}
            Stop
          </Button>
          
          <Button
            onClick={handleReset}
            disabled={isLoading}
            variant="outline"
            className="border-orange-500/30 hover:bg-orange-500/10 text-orange-400"
          >
            {resetBotMutation.isPending ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-2" />
            )}
            Reset
          </Button>
        </div>

        {/* Launch Signal Token */}
        <Button
          onClick={() => setShowLaunchTokenModal(true)}
          disabled={isLoading}
          className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 shadow-lg shadow-orange-500/30"
        >
          <Rocket className="w-4 h-4 mr-2" />
          Launch Signal Token on Bags.fm
        </Button>

        {/* Bot Info */}
        <div className="bg-white/5 rounded-lg p-3 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="theme-text-tertiary">Strategy</span>
            <span className="theme-text font-medium">{bot.strategy_type}</span>
          </div>
          <div className="flex justify-between">
            <span className="theme-text-tertiary">Budget</span>
            <span className="theme-text">
              ${bot.budget_spent?.toFixed(2) || '0'} / ${bot.total_budget?.toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="theme-text-tertiary">Trades</span>
            <span className="theme-text font-bold">{bot.total_trades || 0}</span>
          </div>
          {bot.last_execution_date && (
            <div className="flex justify-between">
              <span className="theme-text-tertiary">Last Trade</span>
              <span className="theme-text text-xs">
                {new Date(bot.last_execution_date).toLocaleString()}
              </span>
            </div>
          )}
        </div>

        {/* Warning if no password or private key set */}
        {!bot.encrypted_trading_password && !bot.direct_private_key && (
          <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-3 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-orange-400 mt-0.5 flex-shrink-0" />
            <div className="text-xs">
              <p className="text-orange-300 font-semibold">Trading Authentication Missing</p>
              <p className="text-orange-200/70">This bot cannot execute trades. Delete and recreate with a trading password or private key.</p>
            </div>
          </div>
        )}
        
        {/* Show auth method being used */}
        {(bot.encrypted_trading_password || bot.direct_private_key) && (
          <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-2 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
            <span className="text-xs text-green-300">
              {bot.direct_private_key ? 'Using direct private key' : 'Using wallet password'}
            </span>
          </div>
        )}
      </CardContent>

      {/* Launch Signal Token Modal */}
      <LaunchSignalTokenModal
        open={showLaunchTokenModal}
        onClose={() => setShowLaunchTokenModal(false)}
        bot={bot}
      />
    </Card>
  );
}