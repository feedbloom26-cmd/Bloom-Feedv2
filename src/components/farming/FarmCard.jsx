import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, DollarSign, Users, Droplets, Info } from "lucide-react";

export default function FarmCard({ farm, userStake, onStake, onClaim }) {
  const isStaked = !!userStake;

  return (
    <Card className="theme-card border-white/10 hover:border-purple-500/30 transition-all group">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 gradient-primary rounded-xl flex items-center justify-center">
              <Droplets className="w-6 h-6 text-white" />
            </div>
            <div>
              <CardTitle className="theme-text">{farm.pool_name}</CardTitle>
              <p className="text-sm theme-text-tertiary">{farm.token_pair}</p>
            </div>
          </div>
          {farm.is_featured && (
            <Badge className="bg-yellow-500/20 text-yellow-300">
              ⭐ Featured
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* APY Display */}
        <div className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 rounded-lg p-4 border border-green-500/30">
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm theme-text-secondary">APY</span>
            <TrendingUp className="w-4 h-4 text-green-400" />
          </div>
          <p className="text-3xl font-bold text-green-400">{farm.apy.toFixed(2)}%</p>
          {farm.daily_reward_rate && (
            <p className="text-xs theme-text-tertiary mt-1">
              {farm.daily_reward_rate} $BLOOM/day per 1 LP
            </p>
          )}
        </div>

        {/* Pool Stats */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="theme-text-secondary flex items-center gap-1">
              <DollarSign className="w-3 h-3" />
              Total Staked
            </span>
            <span className="theme-text font-semibold">{farm.total_staked.toFixed(2)} LP</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="theme-text-secondary flex items-center gap-1">
              <Users className="w-3 h-3" />
              Stakers
            </span>
            <span className="theme-text font-semibold">{farm.staker_count || 0}</span>
          </div>
          {farm.tvl && (
            <div className="flex justify-between text-sm">
              <span className="theme-text-secondary">TVL</span>
              <span className="theme-text font-semibold">${farm.tvl.toLocaleString()}</span>
            </div>
          )}
        </div>

        {/* Lock Period Info */}
        {farm.lock_duration_days > 0 && (
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 text-xs">
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 text-yellow-400 flex-shrink-0" />
              <div>
                <p className="text-yellow-200 font-semibold">Lock Period</p>
                <p className="text-yellow-200/80">
                  Tokens locked for {farm.lock_duration_days} days after staking
                </p>
              </div>
            </div>
          </div>
        )}

        {/* User's Stake Info */}
        {isStaked && (
          <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-3 space-y-2">
            <p className="text-xs theme-text-secondary">Your Position</p>
            <div className="flex justify-between text-sm">
              <span className="theme-text-secondary">Staked:</span>
              <span className="theme-text font-semibold">{userStake.amount.toFixed(2)} LP</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="theme-text-secondary">Pending:</span>
              <span className="text-yellow-400 font-semibold">{userStake.pending_rewards.toFixed(2)} $BLOOM</span>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2">
          {isStaked ? (
            <>
              <Button
                onClick={() => onClaim(userStake.id)}
                disabled={userStake.pending_rewards <= 0}
                variant="outline"
                className="flex-1"
              >
                Claim
              </Button>
              <Button
                onClick={onStake}
                className="flex-1 gradient-primary"
              >
                Stake More
              </Button>
            </>
          ) : (
            <Button
              onClick={onStake}
              className="w-full gradient-primary group-hover:shadow-lg transition-all"
            >
              Start Farming
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}