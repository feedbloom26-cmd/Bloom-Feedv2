import React, { useState } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useSolanaWallet } from "@/components/wallet/SolanaWalletProvider";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Droplets, Info, AlertTriangle } from "lucide-react";

export default function StakeModal({ farm, onClose, onSuccess }) {
  const base44 = useBackend();
  const { connected, walletAddress } = useSolanaWallet();
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleStake = async () => {
    if (!connected) {
      setError("Please connect your wallet first");
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      setError("Please enter a valid amount");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data } = await base44.functions.invoke('stakeLPTokens', {
        poolId: farm.id,
        amount: parseFloat(amount),
      });

      if (data.success) {
        onSuccess();
        onClose();
      } else {
        setError(data.error || "Failed to stake tokens");
      }
    } catch (err) {
      console.error("Stake error:", err);
      setError(err.message || "Failed to stake tokens");
    } finally {
      setLoading(false);
    }
  };

  // Calculate estimated rewards
  const estimatedDailyRewards = farm.daily_reward_rate ? 
    (parseFloat(amount) || 0) * farm.daily_reward_rate : 0;
  const estimatedYearlyRewards = estimatedDailyRewards * 365;

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="theme-card border-white/10 text-white max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Droplets className="w-5 h-5 text-purple-400" />
            Stake LP Tokens
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Farm Info */}
          <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="theme-text font-semibold">{farm.pool_name}</span>
              <span className="text-green-400 font-bold">{farm.apy.toFixed(2)}% APY</span>
            </div>
            <p className="text-sm theme-text-tertiary">{farm.token_pair}</p>
          </div>

          {error && (
            <Alert className="bg-red-500/10 border-red-500/30">
              <AlertDescription className="text-red-200">{error}</AlertDescription>
            </Alert>
          )}

          {/* Amount Input */}
          <div>
            <label className="text-sm theme-text-secondary mb-2 block">Amount to Stake</label>
            <Input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="bg-white/5 border-white/10 text-xl font-bold h-12"
            />
            <p className="text-xs theme-text-tertiary mt-1">LP Tokens</p>
          </div>

          {/* Estimated Rewards */}
          {amount && parseFloat(amount) > 0 && (
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 space-y-2">
              <p className="text-sm theme-text-secondary">Estimated Rewards</p>
              <div className="flex justify-between">
                <span className="theme-text">Daily:</span>
                <span className="text-green-400 font-semibold">
                  {estimatedDailyRewards.toFixed(4)} $BLOOM
                </span>
              </div>
              <div className="flex justify-between">
                <span className="theme-text">Yearly:</span>
                <span className="text-green-400 font-semibold">
                  {estimatedYearlyRewards.toFixed(2)} $BLOOM
                </span>
              </div>
            </div>
          )}

          {/* Lock Warning */}
          {farm.lock_duration_days > 0 && (
            <Alert className="bg-yellow-500/10 border-yellow-500/30">
              <AlertTriangle className="w-4 h-4 text-yellow-400" />
              <AlertDescription className="text-yellow-200 text-sm">
                <strong>Lock Period:</strong> Your LP tokens will be locked for {farm.lock_duration_days} days. 
                You can claim rewards anytime, but cannot unstake until the lock period ends.
              </AlertDescription>
            </Alert>
          )}

          {/* Info */}
          <Alert className="bg-blue-500/10 border-blue-500/30">
            <Info className="w-4 h-4 text-blue-400" />
            <AlertDescription className="text-blue-200 text-sm">
              Rewards accrue every block and can be claimed anytime. Staking more tokens compounds your rewards.
            </AlertDescription>
          </Alert>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">
            <Button onClick={onClose} variant="outline" className="flex-1">
              Cancel
            </Button>
            <Button
              onClick={handleStake}
              disabled={loading || !amount || parseFloat(amount) <= 0}
              className="flex-1 gradient-primary"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Staking...
                </>
              ) : (
                "Stake LP Tokens"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}