import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { 
  Copy, 
  Users, 
  TrendingUp,
  Star,
  Loader2,
  Play,
  Pause,
  Trash2,
  Plus
} from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";

export default function CopyTradingPanel({ userAddress, userName }) {
  const base44 = useBackend();
  const [showCopyModal, setShowCopyModal] = useState(false);
  const [selectedLeader, setSelectedLeader] = useState(null);
  const [copyPercent, setCopyPercent] = useState(100);
  const [maxTradeAmount, setMaxTradeAmount] = useState("");
  const [totalBudget, setTotalBudget] = useState("");
  const queryClient = useQueryClient();

  // Fetch available bots to copy (top performers)
  const { data: topBots = [], isLoading: loadingBots } = useQuery({
    queryKey: ['top-trading-bots'],
    queryFn: async () => {
      const bots = await base44.entities.TradingBot.filter({
        is_active: true
      }, '-total_profit_loss', 20);
      // Filter out user's own bots
      return bots.filter(b => b.user_address !== userAddress);
    },
    enabled: !!userAddress
  });

  // Fetch user's copy trading bots
  const { data: copyBots = [], isLoading: loadingCopyBots } = useQuery({
    queryKey: ['copy-trading-bots', userAddress],
    queryFn: async () => {
      return await base44.entities.CopyTradingBot.filter({
        follower_address: userAddress
      }, '-created_date');
    },
    enabled: !!userAddress
  });

  // Create copy trading bot
  const createCopyBotMutation = useMutation({
    mutationFn: async (data) => {
      await base44.entities.CopyTradingBot.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['copy-trading-bots']);
      setShowCopyModal(false);
      setSelectedLeader(null);
    }
  });

  // Toggle copy bot
  const toggleCopyBotMutation = useMutation({
    mutationFn: async ({ id, isActive }) => {
      await base44.entities.CopyTradingBot.update(id, { is_active: !isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['copy-trading-bots']);
    }
  });

  // Delete copy bot
  const deleteCopyBotMutation = useMutation({
    mutationFn: async (id) => {
      await base44.entities.CopyTradingBot.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['copy-trading-bots']);
    }
  });

  const handleStartCopy = (bot) => {
    setSelectedLeader(bot);
    setShowCopyModal(true);
  };

  const handleCreateCopyBot = () => {
    if (!selectedLeader || !totalBudget) return;

    createCopyBotMutation.mutate({
      follower_address: userAddress,
      follower_name: userName,
      leader_bot_id: selectedLeader.id,
      leader_address: selectedLeader.user_address,
      leader_name: selectedLeader.user_name,
      leader_bot_name: selectedLeader.bot_name,
      copy_percentage: copyPercent,
      max_trade_amount: maxTradeAmount ? parseFloat(maxTradeAmount) : null,
      total_budget: parseFloat(totalBudget),
      is_active: true
    });
  };

  return (
    <div className="space-y-6">
      {/* Active Copy Bots */}
      <Card className="theme-card border-white/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <Copy className="w-5 h-5 text-blue-400" />
            Your Copy Trading Bots
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loadingCopyBots ? (
            <div className="text-center py-8">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-purple-400" />
            </div>
          ) : copyBots.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 text-gray-500 mx-auto mb-4" />
              <p className="theme-text-secondary">No copy trading bots yet</p>
              <p className="text-sm theme-text-tertiary mt-2">
                Browse top performers below and start copying their trades
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {copyBots.map((copyBot) => (
                <motion.div
                  key={copyBot.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-white/5 rounded-lg p-4 border border-white/10"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
                        <Copy className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <p className="font-semibold text-white">{copyBot.leader_bot_name}</p>
                        <p className="text-xs theme-text-tertiary">by {copyBot.leader_name}</p>
                      </div>
                    </div>
                    <Badge className={copyBot.is_active ? 'bg-green-500/20 text-green-300' : 'bg-gray-500/20 text-gray-300'}>
                      {copyBot.is_active ? 'Active' : 'Paused'}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-4 gap-4 text-sm mb-3">
                    <div>
                      <p className="theme-text-tertiary">Copy %</p>
                      <p className="text-white font-bold">{copyBot.copy_percentage}%</p>
                    </div>
                    <div>
                      <p className="theme-text-tertiary">Budget Used</p>
                      <p className="text-white font-bold">
                        ${copyBot.budget_used?.toFixed(2)} / ${copyBot.total_budget?.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="theme-text-tertiary">Trades Copied</p>
                      <p className="text-white font-bold">{copyBot.trades_copied || 0}</p>
                    </div>
                    <div>
                      <p className="theme-text-tertiary">P&L</p>
                      <p className={`font-bold ${(copyBot.total_profit_loss || 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {(copyBot.total_profit_loss || 0) >= 0 ? '+' : ''}${(copyBot.total_profit_loss || 0).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={() => toggleCopyBotMutation.mutate({ id: copyBot.id, isActive: copyBot.is_active })}
                      variant="outline"
                      size="sm"
                      className={copyBot.is_active ? 'border-yellow-500/30 text-yellow-400' : 'border-green-500/30 text-green-400'}
                    >
                      {copyBot.is_active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </Button>
                    <Button
                      onClick={() => {
                        if (confirm('Delete this copy trading bot?')) {
                          deleteCopyBotMutation.mutate(copyBot.id);
                        }
                      }}
                      variant="outline"
                      size="sm"
                      className="border-red-500/30 text-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Top Performers to Copy */}
      <Card className="theme-card border-white/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <Star className="w-5 h-5 text-yellow-400" />
            Top Performing Bots to Copy
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loadingBots ? (
            <div className="text-center py-8">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-purple-400" />
            </div>
          ) : topBots.length === 0 ? (
            <div className="text-center py-8">
              <TrendingUp className="w-12 h-12 text-gray-500 mx-auto mb-4" />
              <p className="theme-text-secondary">No bots available to copy</p>
            </div>
          ) : (
            <div className="space-y-3">
              {topBots.slice(0, 10).map((bot, i) => (
                <div
                  key={bot.id}
                  className="bg-white/5 rounded-lg p-4 flex items-center justify-between hover:border-purple-500/30 border border-transparent transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-r from-yellow-500 to-orange-500 flex items-center justify-center text-white font-bold">
                      {i + 1}
                    </div>
                    <div>
                      <p className="font-semibold text-white">{bot.bot_name}</p>
                      <p className="text-xs theme-text-tertiary">
                        {bot.strategy_type?.toUpperCase()} • {bot.from_token_symbol}/{bot.to_token_symbol}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className={`font-bold ${(bot.total_profit_loss || 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {(bot.total_profit_loss || 0) >= 0 ? '+' : ''}${(bot.total_profit_loss || 0).toFixed(2)}
                      </p>
                      <p className="text-xs theme-text-tertiary">{bot.total_trades || 0} trades</p>
                    </div>
                    <Button
                      onClick={() => handleStartCopy(bot)}
                      size="sm"
                      className="gradient-primary"
                    >
                      <Copy className="w-4 h-4 mr-1" />
                      Copy
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Copy Modal */}
      <Dialog open={showCopyModal} onOpenChange={setShowCopyModal}>
        <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Copy className="w-5 h-5 text-blue-400" />
              Copy Trading Setup
            </DialogTitle>
          </DialogHeader>

          {selectedLeader && (
            <div className="space-y-4">
              <div className="bg-white/5 rounded-lg p-4">
                <p className="font-semibold text-white">{selectedLeader.bot_name}</p>
                <p className="text-sm theme-text-tertiary">
                  by {selectedLeader.user_name} • {selectedLeader.strategy_type?.toUpperCase()}
                </p>
                <p className={`text-lg font-bold mt-2 ${(selectedLeader.total_profit_loss || 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {(selectedLeader.total_profit_loss || 0) >= 0 ? '+' : ''}${(selectedLeader.total_profit_loss || 0).toFixed(2)} P&L
                </p>
              </div>

              <div>
                <label className="text-sm theme-text-secondary mb-2 block">
                  Copy Percentage: {copyPercent}%
                </label>
                <Slider
                  value={[copyPercent]}
                  onValueChange={([val]) => setCopyPercent(val)}
                  max={100}
                  min={10}
                  step={10}
                  className="py-4"
                />
                <p className="text-xs theme-text-tertiary">
                  Copy {copyPercent}% of each trade size
                </p>
              </div>

              <div>
                <label className="text-sm theme-text-secondary mb-2 block">
                  Total Budget *
                </label>
                <Input
                  type="number"
                  value={totalBudget}
                  onChange={(e) => setTotalBudget(e.target.value)}
                  placeholder="100"
                  className="bg-white/5 border-white/10"
                />
              </div>

              <div>
                <label className="text-sm theme-text-secondary mb-2 block">
                  Max Trade Amount (optional)
                </label>
                <Input
                  type="number"
                  value={maxTradeAmount}
                  onChange={(e) => setMaxTradeAmount(e.target.value)}
                  placeholder="No limit"
                  className="bg-white/5 border-white/10"
                />
              </div>

              <Alert className="bg-yellow-500/10 border-yellow-500/30">
                <AlertDescription className="text-yellow-200 text-sm">
                  ⚠️ Copy trading involves risk. Past performance doesn't guarantee future results.
                </AlertDescription>
              </Alert>

              <div className="flex gap-3">
                <Button onClick={() => setShowCopyModal(false)} variant="outline" className="flex-1">
                  Cancel
                </Button>
                <Button
                  onClick={handleCreateCopyBot}
                  disabled={!totalBudget || createCopyBotMutation.isPending}
                  className="flex-1 gradient-primary"
                >
                  {createCopyBotMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Plus className="w-4 h-4 mr-2" />
                      Start Copying
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}