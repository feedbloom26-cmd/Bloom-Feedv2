import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Rocket, TrendingUp, Brain, Activity, Zap, DollarSign } from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";

export default function LaunchSignalTokenModal({ open, onClose, bot, signal }) {
  const base44 = useBackend();
  const [tokenName, setTokenName] = useState(`${bot?.bot_name || 'AI Bot'} Signal`);
  const [tokenSymbol, setTokenSymbol] = useState('');
  const [description, setDescription] = useState('');
  const [initialSupply, setInitialSupply] = useState('1000000000');
  const [launching, setLaunching] = useState(false);
  const { connected, publicKey } = useSolanaWallet();

  const handleLaunch = async () => {
    if (!connected) {
      alert("Please connect your wallet first");
      return;
    }

    if (!tokenName || !tokenSymbol || !description) {
      alert("Please fill in all required fields");
      return;
    }

    setLaunching(true);
    try {
      // Launch signal token via Bags.fm API
      const response = await base44.functions.invoke('launchSignalToken', {
        tokenName,
        tokenSymbol: tokenSymbol.toUpperCase(),
        description,
        initialSupply: parseInt(initialSupply),
        creatorAddress: publicKey.toString(),
        botId: bot?.id,
        botName: bot?.bot_name,
        strategyType: bot?.strategy_type,
        signalData: signal,
        performanceMetrics: {
          totalTrades: bot?.total_trades || 0,
          profitLoss: bot?.total_profit_loss || 0,
          winRate: bot?.total_trades > 0 ? ((bot?.total_profit_loss > 0 ? 1 : 0) * 100) : 0,
        }
      });

      if (response?.data?.success) {
        alert(`🚀 Signal Token Launched!\n\n` +
              `Token: ${tokenSymbol}\n` +
              `Mint: ${response.data.mintAddress}\n` +
              `Bags URL: ${response.data.bagsUrl}\n\n` +
              `Your followers can now copy your AI trading signals!`);
        
        // Update bot with signal token info
        if (bot?.id) {
          await base44.entities.TradingBot.update(bot.id, {
            signal_token_mint: response.data.mintAddress,
            signal_token_symbol: tokenSymbol,
          });
        }
        
        onClose();
      } else {
        throw new Error(response?.data?.error || "Failed to launch signal token");
      }
    } catch (error) {
      console.error("Error launching signal token:", error);
      alert(`Failed to launch signal token: ${error.message}`);
    } finally {
      setLaunching(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="theme-card border-white/10 max-w-2xl">
        <DialogHeader>
          <DialogTitle className="theme-text flex items-center gap-2">
            <Brain className="w-5 h-5 text-purple-400" />
            Launch AI Signal Token
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Info Banner */}
          <div className="bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Activity className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-white mb-1">AI-Powered Trading Signal Token</div>
                <div className="text-sm text-gray-300">
                  Launch a token tied to your bot's trading signals. Holders can copy your AI trades automatically!
                </div>
              </div>
            </div>
          </div>

          {/* Bot Performance */}
          {bot && (
            <div className="bg-white/5 rounded-lg p-4">
              <h4 className="font-semibold mb-3 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-green-400" />
                Bot Performance
              </h4>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <div className="text-xs text-gray-500 mb-1">Total Trades</div>
                  <div className="text-lg font-semibold">{bot.total_trades || 0}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 mb-1">P&L</div>
                  <div className={`text-lg font-semibold ${
                    (bot.total_profit_loss || 0) >= 0 ? 'text-green-400' : 'text-red-400'
                  }`}>
                    ${(bot.total_profit_loss || 0).toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 mb-1">Strategy</div>
                  <Badge className="bg-purple-500/20 text-purple-400 border-0">
                    {bot.strategy_type}
                  </Badge>
                </div>
              </div>
            </div>
          )}

          {/* Token Details */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm theme-text-secondary mb-2 block">Token Name *</label>
              <Input
                value={tokenName}
                onChange={(e) => setTokenName(e.target.value)}
                placeholder="e.g., AI Signal Token"
                className="theme-card border-white/10 text-white"
              />
            </div>
            <div>
              <label className="text-sm theme-text-secondary mb-2 block">Symbol *</label>
              <Input
                value={tokenSymbol}
                onChange={(e) => setTokenSymbol(e.target.value.toUpperCase())}
                placeholder="e.g., SIGNAL"
                className="theme-card border-white/10 text-white"
                maxLength={10}
              />
            </div>
          </div>

          <div>
            <label className="text-sm theme-text-secondary mb-2 block">Description *</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your AI trading strategy and signals..."
              className="theme-card border-white/10 h-24 text-white"
            />
          </div>

          <div>
            <label className="text-sm theme-text-secondary mb-2 block">Initial Supply</label>
            <Input
              type="number"
              value={initialSupply}
              onChange={(e) => setInitialSupply(e.target.value)}
              className="theme-card border-white/10 text-white"
            />
          </div>

          {/* Signal Features */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Brain className="w-4 h-4 text-purple-400" />
              <span className="text-gray-300">Token holders get real-time AI trading signals</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Activity className="w-4 h-4 text-blue-400" />
              <span className="text-gray-300">Automatic copy trading for signal followers</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <DollarSign className="w-4 h-4 text-green-400" />
              <span className="text-gray-300">Earn revenue share from successful trades</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Zap className="w-4 h-4 text-yellow-400" />
              <span className="text-gray-300">Powered by Bags.fm + AI Bot Technology</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button variant="outline" onClick={onClose} className="flex-1 border-white/20">
              Cancel
            </Button>
            <Button 
              onClick={handleLaunch}
              disabled={launching || !connected}
              className="flex-1 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600"
            >
              {launching ? (
                <>Launching...</>
              ) : (
                <>
                  <Rocket className="w-4 h-4 mr-2" />
                  Launch Signal Token
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}