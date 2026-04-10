import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useBackend } from "@/hooks/useBackend";
import {
  Wallet,
  DollarSign,
  Coins,
  Calendar,
  Unlock,
  Lock,
  Edit,
  ExternalLink,
  TrendingUp,
  Download,
  Loader2,
  CheckCircle
} from "lucide-react";
import { motion } from "framer-motion";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export default function InvestorCard({ investment, onEdit, index }) {
  const base44 = useBackend();
  const [claimResult, setClaimResult] = useState(null);
  const queryClient = useQueryClient();

  const vestingProgress = investment.tokens_allocated > 0 
    ? ((investment.tokens_claimed || 0) / investment.tokens_allocated) * 100 
    : 0;

  const monthsElapsed = investment.vesting_start_date
    ? Math.floor((new Date() - new Date(investment.vesting_start_date)) / (30 * 24 * 60 * 60 * 1000))
    : 0;

  const tokensUnlocked = investment.tge_amount + 
    Math.min(
      investment.vesting_amount,
      (investment.vesting_amount / (investment.vesting_duration_months || 1)) * monthsElapsed
    );

  const tokensLocked = investment.tokens_allocated - tokensUnlocked;
  const claimableTokens = tokensUnlocked - (investment.tokens_claimed || 0);

  const claimMutation = useMutation({
    mutationFn: async () => {
      const { data } = await base44.functions.invoke('claimVestingTokens', {
        investment_id: investment.id
      });
      return data;
    },
    onSuccess: (data) => {
      setClaimResult(data);
      queryClient.invalidateQueries(['investments']);
      setTimeout(() => setClaimResult(null), 5000);
    },
    onError: (error) => {
      alert(`Claim failed: ${error.message}`);
    }
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <Card className="theme-card border-white/10 hover:border-purple-500/30 transition-all">
        <CardContent className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-start gap-4 flex-1">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                <Wallet className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold theme-text mb-1">{investment.investor_name}</h3>
                <p className="text-sm theme-text-tertiary font-mono truncate">
                  {investment.investor_address}
                </p>
                <div className="flex gap-2 mt-2">
                  <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30">
                    {investment.round_name}
                  </Badge>
                </div>
              </div>
            </div>
            <Button
              onClick={() => onEdit(investment)}
              variant="outline"
              size="sm"
              className="border-white/20"
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </Button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div>
              <p className="text-xs theme-text-tertiary mb-1">Invested</p>
              <p className="font-bold theme-text">
                ${(investment.amount_invested_usd / 1000).toFixed(1)}K
              </p>
              {investment.amount_invested_sol > 0 && (
                <p className="text-xs theme-text-tertiary">{investment.amount_invested_sol} SOL</p>
              )}
            </div>
            <div>
              <p className="text-xs theme-text-tertiary mb-1">Tokens Allocated</p>
              <p className="font-bold theme-text">
                {(investment.tokens_allocated / 1000000).toFixed(2)}M
              </p>
            </div>
            <div>
              <p className="text-xs theme-text-tertiary mb-1 flex items-center gap-1">
                <Unlock className="w-3 h-3" />
                Unlocked
              </p>
              <p className="font-bold text-green-400">
                {(tokensUnlocked / 1000000).toFixed(2)}M
              </p>
            </div>
            <div>
              <p className="text-xs theme-text-tertiary mb-1 flex items-center gap-1">
                <Lock className="w-3 h-3" />
                Locked
              </p>
              <p className="font-bold text-yellow-400">
                {(tokensLocked / 1000000).toFixed(2)}M
              </p>
            </div>
          </div>

          {/* Vesting Progress */}
          <div className="space-y-2 mb-4">
            <div className="flex items-center justify-between text-sm">
              <span className="theme-text-tertiary">Vesting Progress</span>
              <span className="theme-text">
                {monthsElapsed}/{investment.vesting_duration_months} months
              </span>
            </div>
            <Progress 
              value={Math.min(100, (monthsElapsed / (investment.vesting_duration_months || 1)) * 100)} 
              className="h-2" 
            />
          </div>

          {/* Claimed Status */}
          <div className="bg-white/5 rounded-lg p-3 mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm theme-text-secondary">Tokens Claimed</span>
              <span className="font-bold theme-text">
                {((investment.tokens_claimed || 0) / 1000000).toFixed(2)}M
              </span>
            </div>
            <Progress value={vestingProgress} className="h-1" />
            <p className="text-xs theme-text-tertiary mt-1">
              {vestingProgress.toFixed(1)}% of allocation claimed
            </p>
          </div>

          {/* Vesting Details */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="bg-purple-500/10 rounded-lg p-3">
              <p className="theme-text-tertiary mb-1">TGE Unlock</p>
              <p className="font-bold theme-text">
                {(investment.tge_amount / 1000000).toFixed(2)}M
              </p>
            </div>
            <div className="bg-blue-500/10 rounded-lg p-3">
              <p className="theme-text-tertiary mb-1">Vesting</p>
              <p className="font-bold theme-text">
                {(investment.vesting_amount / 1000000).toFixed(2)}M
              </p>
            </div>
          </div>

          {/* Claim Button */}
          {claimableTokens > 0 && (
            <div className="mt-4 pt-4 border-t border-white/10">
              {claimResult?.success ? (
                <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3">
                  <div className="flex items-center gap-2 text-green-300 mb-2">
                    <CheckCircle className="w-5 h-5" />
                    <span className="font-semibold">Claimed {(claimResult.claimed_tokens / 1000000).toFixed(2)}M tokens!</span>
                  </div>
                  <a
                    href={claimResult.explorer_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-green-400 hover:text-green-300 flex items-center gap-1"
                  >
                    <ExternalLink className="w-3 h-3" />
                    View on Solscan
                  </a>
                </div>
              ) : (
                <Button
                  onClick={() => claimMutation.mutate()}
                  disabled={claimMutation.isPending}
                  className="w-full gradient-primary"
                >
                  {claimMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Claiming...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 mr-2" />
                      Claim {(claimableTokens / 1000000).toFixed(2)}M Tokens
                    </>
                  )}
                </Button>
              )}
            </div>
          )}

          {/* Transaction Link */}
          {investment.transaction_signature && (
            <div className="mt-4 pt-4 border-t border-white/10">
              <a
                href={`https://solscan.io/tx/${investment.transaction_signature}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-purple-400 hover:text-purple-300 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                View Investment Transaction
              </a>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}