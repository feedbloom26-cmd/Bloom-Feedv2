import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Droplet,
  TrendingUp,
  TrendingDown,
  Loader2,
  ExternalLink,
  Wallet,
  Coins,
  ArrowUpRight,
  Gift,
  Trash2,
  RefreshCw,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useBackend } from "@/hooks/useBackend";
import { motion, AnimatePresence } from "framer-motion";
import RemoveLiquidityModal from "./RemoveLiquidityModal";

export default function LiquidityPositions({ userAddress, onClaimRewards }) {
  const base44 = useBackend();
  const queryClient = useQueryClient();
  const [selectedPosition, setSelectedPosition] = useState(null);
  const [showRemoveModal, setShowRemoveModal] = useState(false);

  const { data: positions = [], isLoading, refetch } = useQuery({
    queryKey: ['liquidity-positions', userAddress],
    queryFn: async () => {
      if (!userAddress) return [];
      const result = await base44.entities.LiquidityPosition.filter({
        user_address: userAddress,
      });
      return result;
    },
    enabled: !!userAddress,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const claimRewardsMutation = useMutation({
    mutationFn: async (positionId) => {
      const { data } = await base44.functions.invoke('claimLPRewards', {
        position_id: positionId,
      });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['liquidity-positions', userAddress]);
      if (onClaimRewards) onClaimRewards();
    },
  });

  const activePositions = positions.filter(p => p.status === 'active');
  const removedPositions = positions.filter(p => p.status === 'removed');

  const formatAmount = (amount) => {
    if (!amount) return '0';
    if (amount < 0.0001) return amount.toExponential(2);
    if (amount < 1) return amount.toFixed(6);
    if (amount < 1000) return amount.toFixed(4);
    return amount.toLocaleString(undefined, { maximumFractionDigits: 2 });
  };

  const formatUSD = (amount) => {
    if (!amount) return '$0.00';
    return `$${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const calculateCurrentValue = (position) => {
    // Simplified: use initial value + estimated fees
    const feeValue = (position.fees_earned_a || 0) * 120 + (position.fees_earned_b || 0) * 0.18;
    return (position.initial_value_usd || 0) + feeValue;
  };

  const calculatePnL = (position) => {
    const currentValue = calculateCurrentValue(position);
    const initialValue = position.initial_value_usd || 0;
    return currentValue - initialValue;
  };

  const handleRemoveLiquidity = (position) => {
    setSelectedPosition(position);
    setShowRemoveModal(true);
  };

  if (isLoading) {
    return (
      <Card className="theme-card border-white/10">
        <CardContent className="py-12 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
        </CardContent>
      </Card>
    );
  }

  if (!userAddress) {
    return (
      <Card className="theme-card border-white/10">
        <CardContent className="py-12 text-center">
          <Wallet className="w-12 h-12 mx-auto mb-4 text-gray-500" />
          <p className="theme-text-tertiary">Connect your wallet to view positions</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="theme-card border-white/10">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-lg theme-text">
              <Droplet className="w-5 h-5 text-blue-400" />
              Your Liquidity Positions
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => refetch()}
              className="text-gray-400 hover:text-white"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {activePositions.length === 0 ? (
            <div className="py-8 text-center">
              <Droplet className="w-12 h-12 mx-auto mb-4 text-gray-600" />
              <p className="theme-text-tertiary mb-2">No active liquidity positions</p>
              <p className="text-sm text-gray-500">Add liquidity to start earning fees and $BLOOM rewards</p>
            </div>
          ) : (
            <AnimatePresence>
              {activePositions.map((position, index) => {
                const pnl = calculatePnL(position);
                const pnlPercent = position.initial_value_usd ? (pnl / position.initial_value_usd) * 100 : 0;
                const isPositive = pnl >= 0;

                return (
                  <motion.div
                    key={position.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ delay: index * 0.1 }}
                    className="p-4 rounded-xl bg-gradient-to-br from-purple-500/10 to-blue-500/10 border border-white/10"
                  >
                    {/* Pool Header */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="flex -space-x-2">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-xs font-bold border-2 border-black">
                            {position.token_a?.slice(0, 2)}
                          </div>
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-xs font-bold border-2 border-black">
                            {position.token_b?.slice(0, 2)}
                          </div>
                        </div>
                        <div>
                          <h4 className="font-semibold theme-text">{position.pool_name}</h4>
                          <p className="text-xs theme-text-tertiary">
                            {position.pool_share_percentage?.toFixed(4)}% pool share
                          </p>
                        </div>
                      </div>
                      <Badge className={`${isPositive ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                        {isPositive ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
                        {isPositive ? '+' : ''}{pnlPercent.toFixed(2)}%
                      </Badge>
                    </div>

                    {/* Position Details */}
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="bg-black/20 rounded-lg p-3">
                        <p className="text-xs theme-text-tertiary mb-1">Deposited</p>
                        <p className="font-mono text-sm theme-text">
                          {formatAmount(position.amount_a)} {position.token_a}
                        </p>
                        <p className="font-mono text-sm theme-text">
                          {formatAmount(position.amount_b)} {position.token_b}
                        </p>
                      </div>
                      <div className="bg-black/20 rounded-lg p-3">
                        <p className="text-xs theme-text-tertiary mb-1">Current Value</p>
                        <p className="font-semibold text-lg theme-text">
                          {formatUSD(calculateCurrentValue(position))}
                        </p>
                        <p className={`text-xs ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
                          {isPositive ? '+' : ''}{formatUSD(pnl)}
                        </p>
                      </div>
                    </div>

                    {/* Earnings */}
                    <div className="grid grid-cols-3 gap-3 mb-4">
                      <div className="bg-black/20 rounded-lg p-2 text-center">
                        <p className="text-xs theme-text-tertiary">Fees Earned</p>
                        <p className="font-mono text-sm text-green-400">
                          +{formatAmount(position.fees_earned_a || 0)} {position.token_a}
                        </p>
                      </div>
                      <div className="bg-black/20 rounded-lg p-2 text-center">
                        <p className="text-xs theme-text-tertiary">Fees Earned</p>
                        <p className="font-mono text-sm text-green-400">
                          +{formatAmount(position.fees_earned_b || 0)} {position.token_b}
                        </p>
                      </div>
                      <div className="bg-black/20 rounded-lg p-2 text-center">
                        <p className="text-xs theme-text-tertiary">$BLOOM Rewards</p>
                        <p className="font-mono text-sm text-purple-400">
                          +{formatAmount(position.bloom_rewards_earned || 0)}
                        </p>
                      </div>
                    </div>

                    {/* APY Badge */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-green-500/20 text-green-400">
                          <ArrowUpRight className="w-3 h-3 mr-1" />
                          {position.apy?.toFixed(1)}% APY
                        </Badge>
                        <Badge variant="outline" className="border-purple-500/50 text-purple-400">
                          <Coins className="w-3 h-3 mr-1" />
                          {formatAmount(position.lp_tokens)} LP
                        </Badge>
                      </div>
                      {position.deposit_signature && (
                        <a
                          href={`https://solscan.io/tx/${position.deposit_signature}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1"
                        >
                          View TX <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 border-purple-500/50 text-purple-400 hover:bg-purple-500/20"
                        onClick={() => claimRewardsMutation.mutate(position.id)}
                        disabled={claimRewardsMutation.isPending || (position.bloom_rewards_earned || 0) === 0}
                      >
                        {claimRewardsMutation.isPending ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Gift className="w-4 h-4 mr-2" />
                        )}
                        Claim Rewards
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 border-red-500/50 text-red-400 hover:bg-red-500/20"
                        onClick={() => handleRemoveLiquidity(position)}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Remove
                      </Button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}

          {/* Removed Positions History */}
          {removedPositions.length > 0 && (
            <div className="mt-6 pt-4 border-t border-white/10">
              <p className="text-sm theme-text-tertiary mb-3">Removed Positions</p>
              <div className="space-y-2">
                {removedPositions.slice(0, 3).map((position) => (
                  <div
                    key={position.id}
                    className="p-3 rounded-lg bg-white/5 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="text-gray-500">Removed</Badge>
                      <span className="text-sm theme-text-tertiary">{position.pool_name}</span>
                    </div>
                    <span className="text-sm theme-text-tertiary">
                      {formatUSD(position.initial_value_usd)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Remove Liquidity Modal */}
      <RemoveLiquidityModal
        isOpen={showRemoveModal}
        onClose={() => {
          setShowRemoveModal(false);
          setSelectedPosition(null);
        }}
        position={selectedPosition}
        userAddress={userAddress}
        onSuccess={() => {
          queryClient.invalidateQueries(['liquidity-positions', userAddress]);
          setShowRemoveModal(false);
          setSelectedPosition(null);
        }}
      />
    </>
  );
}