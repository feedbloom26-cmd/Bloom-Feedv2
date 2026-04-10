import React, { useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import {
  Droplet,
  Loader2,
  AlertTriangle,
  Check,
  ArrowDown,
  Gift,
  ExternalLink,
} from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { motion } from "framer-motion";

export default function RemoveLiquidityModal({
  isOpen,
  onClose,
  position,
  userAddress,
  onSuccess,
}) {
  const base44 = useBackend();
  const [percentage, setPercentage] = useState(100);
  const [removing, setRemoving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const presetPercentages = [25, 50, 75, 100];

  const calculatedAmounts = useMemo(() => {
    if (!position) return { amountA: 0, amountB: 0, feesA: 0, feesB: 0, bloomRewards: 0 };
    
    const factor = percentage / 100;
    return {
      amountA: (position.amount_a || 0) * factor,
      amountB: (position.amount_b || 0) * factor,
      feesA: (position.fees_earned_a || 0) * factor,
      feesB: (position.fees_earned_b || 0) * factor,
      bloomRewards: percentage === 100 ? (position.bloom_rewards_earned || 0) : 0,
      lpTokens: (position.lp_tokens || 0) * factor,
    };
  }, [position, percentage]);

  const formatAmount = (amount) => {
    if (!amount) return '0';
    if (amount < 0.0001) return amount.toExponential(2);
    if (amount < 1) return amount.toFixed(6);
    return amount.toFixed(4);
  };

  const handleRemoveLiquidity = async () => {
    if (!position) return;
    
    setRemoving(true);
    setError(null);
    
    try {
      const { data } = await base44.functions.invoke('removeLiquidity', {
        position_id: position.id,
        percentage,
        user_address: userAddress,
      });

      if (data.success) {
        setSuccess(true);
        setResult(data);
        setTimeout(() => {
          onSuccess?.();
        }, 2000);
      } else {
        setError(data.error || 'Failed to remove liquidity');
      }
    } catch (err) {
      console.error('Remove liquidity error:', err);
      setError(err.message || 'Failed to remove liquidity');
    } finally {
      setRemoving(false);
    }
  };

  const handleClose = () => {
    setPercentage(100);
    setSuccess(false);
    setResult(null);
    setError(null);
    onClose();
  };

  if (!position) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Droplet className="w-5 h-5 text-red-400" />
            Remove Liquidity
          </DialogTitle>
          <DialogDescription className="text-gray-400">
            Remove your liquidity from the {position.pool_name} pool
          </DialogDescription>
        </DialogHeader>

        {success ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="py-8 text-center"
          >
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-500/20 flex items-center justify-center">
              <Check className="w-8 h-8 text-green-400" />
            </div>
            <h3 className="text-xl font-bold mb-2">Liquidity Removed!</h3>
            <p className="text-gray-400 mb-4">{result?.message}</p>
            {result?.signature && (
              <a
                href={`https://solscan.io/tx/${result.signature}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-blue-400 hover:text-blue-300"
              >
                View Transaction <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </motion.div>
        ) : (
          <div className="space-y-6 mt-4">
            {/* Pool Info */}
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center justify-between mb-3">
                <span className="text-gray-400">Pool</span>
                <span className="font-semibold">{position.pool_name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Your Share</span>
                <span className="font-mono">{position.pool_share_percentage?.toFixed(4)}%</span>
              </div>
            </div>

            {/* Percentage Selector */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-gray-400">Amount to Remove</span>
                <span className="text-2xl font-bold text-purple-400">{percentage}%</span>
              </div>
              
              <Slider
                value={[percentage]}
                onValueChange={(value) => setPercentage(value[0])}
                max={100}
                min={1}
                step={1}
                className="mb-4"
              />
              
              <div className="flex gap-2">
                {presetPercentages.map((preset) => (
                  <Button
                    key={preset}
                    variant={percentage === preset ? "default" : "outline"}
                    size="sm"
                    onClick={() => setPercentage(preset)}
                    className={percentage === preset 
                      ? "flex-1 bg-purple-500" 
                      : "flex-1 border-white/20"
                    }
                  >
                    {preset}%
                  </Button>
                ))}
              </div>
            </div>

            {/* What You'll Receive */}
            <div className="p-4 rounded-xl bg-gradient-to-br from-green-500/10 to-blue-500/10 border border-white/10">
              <p className="text-sm text-gray-400 mb-3">You will receive:</p>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-purple-500/30 flex items-center justify-center text-xs">
                      {position.token_a?.slice(0, 1)}
                    </div>
                    <span>{position.token_a}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-mono">{formatAmount(calculatedAmounts.amountA)}</p>
                    {calculatedAmounts.feesA > 0 && (
                      <p className="text-xs text-green-400">+{formatAmount(calculatedAmounts.feesA)} fees</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-blue-500/30 flex items-center justify-center text-xs">
                      {position.token_b?.slice(0, 1)}
                    </div>
                    <span>{position.token_b}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-mono">{formatAmount(calculatedAmounts.amountB)}</p>
                    {calculatedAmounts.feesB > 0 && (
                      <p className="text-xs text-green-400">+{formatAmount(calculatedAmounts.feesB)} fees</p>
                    )}
                  </div>
                </div>

                {calculatedAmounts.bloomRewards > 0 && (
                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <div className="flex items-center gap-2">
                      <Gift className="w-5 h-5 text-purple-400" />
                      <span className="text-purple-400">$BLOOM Rewards</span>
                    </div>
                    <p className="font-mono text-purple-400">+{formatAmount(calculatedAmounts.bloomRewards)}</p>
                  </div>
                )}
              </div>

              <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between">
                <span className="text-gray-400">LP Tokens Burned</span>
                <span className="font-mono text-red-400">-{formatAmount(calculatedAmounts.lpTokens)}</span>
              </div>
            </div>

            {/* Warning */}
            {percentage === 100 && (
              <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="text-yellow-400 font-semibold">Full Withdrawal</p>
                  <p className="text-yellow-400/70">
                    This will remove your entire position from the pool.
                  </p>
                </div>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30">
                <p className="text-sm text-red-400">{error}</p>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={handleClose}
                className="flex-1 border-white/20"
                disabled={removing}
              >
                Cancel
              </Button>
              <Button
                onClick={handleRemoveLiquidity}
                disabled={removing}
                className="flex-1 bg-red-500 hover:bg-red-600"
              >
                {removing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Removing...
                  </>
                ) : (
                  <>
                    <ArrowDown className="w-4 h-4 mr-2" />
                    Remove {percentage}%
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}