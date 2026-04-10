import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useBackend } from "@/hooks/useBackend";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, Sprout, Coins, DollarSign, Zap, Info, Trophy, Clock, ChevronRight } from "lucide-react";
import { useSolanaWallet } from "@/components/wallet/SolanaWalletProvider";
import FarmCard from "../components/farming/FarmCard";
import StakeModal from "../components/farming/StakeModal";

export default function YieldFarming() {
  const base44 = useBackend();
  const { connected, walletAddress } = useSolanaWallet();
  const [selectedFarm, setSelectedFarm] = useState(null);
  const [showStakeModal, setShowStakeModal] = useState(false);
  const queryClient = useQueryClient();

  // Fetch farming pools
  const { data: farms, isLoading: farmsLoading } = useQuery({
    queryKey: ['farming-pools'],
    queryFn: async () => {
      const { data } = await base44.functions.invoke('getFarmingPools', {});
      return data?.farms || [];
    },
    initialData: [],
  });

  // Fetch user's stakes
  const { data: userStakes, isLoading: stakesLoading } = useQuery({
    queryKey: ['user-stakes', walletAddress],
    queryFn: async () => {
      if (!walletAddress) return [];
      const stakes = await base44.entities.Stake.filter({ user_address: walletAddress });
      return stakes;
    },
    enabled: !!walletAddress,
    initialData: [],
  });

  // Calculate total stats
  const totalStaked = userStakes.reduce((sum, stake) => sum + (stake.amount || 0), 0);
  const totalRewardsEarned = userStakes.reduce((sum, stake) => sum + (stake.rewards_earned || 0), 0);
  const totalPendingRewards = userStakes.reduce((sum, stake) => sum + (stake.pending_rewards || 0), 0);

  // Claim all rewards mutation
  const claimAllMutation = useMutation({
    mutationFn: async () => {
      const { data } = await base44.functions.invoke('claimFarmingRewards', {
        stakeIds: userStakes.filter(s => s.pending_rewards > 0).map(s => s.id),
      });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-stakes'] });
      queryClient.invalidateQueries({ queryKey: ['farming-pools'] });
    },
  });

  const handleStake = (farm) => {
    setSelectedFarm(farm);
    setShowStakeModal(true);
  };

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 gradient-primary rounded-xl flex items-center justify-center">
                <Sprout className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-bold theme-text glow-text">
                  Yield Farming
                </h1>
                <p className="theme-text-secondary">Stake LP tokens to earn $BLOOM rewards</p>
              </div>
            </div>
          </div>
          {connected && totalPendingRewards > 0 && (
            <Button
              onClick={() => claimAllMutation.mutate()}
              disabled={claimAllMutation.isPending}
              className="gradient-primary px-6 glow-border"
            >
              <Coins className="w-5 h-5 mr-2" />
              Claim All Rewards ({totalPendingRewards.toFixed(2)} $BLOOM)
            </Button>
          )}
        </div>

        {/* Stats Overview */}
        {connected && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="theme-card border-white/10 bg-gradient-to-br from-purple-500/10 to-pink-500/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm theme-text-secondary flex items-center gap-2">
                  <DollarSign className="w-4 h-4" />
                  Total Staked
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold theme-text">{totalStaked.toFixed(2)} LP</p>
              </CardContent>
            </Card>

            <Card className="theme-card border-white/10 bg-gradient-to-br from-green-500/10 to-emerald-500/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm theme-text-secondary flex items-center gap-2">
                  <Trophy className="w-4 h-4" />
                  Rewards Earned
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-green-400">{totalRewardsEarned.toFixed(2)} $BLOOM</p>
              </CardContent>
            </Card>

            <Card className="theme-card border-white/10 bg-gradient-to-br from-yellow-500/10 to-orange-500/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm theme-text-secondary flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Pending Rewards
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-yellow-400">{totalPendingRewards.toFixed(2)} $BLOOM</p>
              </CardContent>
            </Card>

            <Card className="theme-card border-white/10 bg-gradient-to-br from-blue-500/10 to-cyan-500/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm theme-text-secondary flex items-center gap-2">
                  <Zap className="w-4 h-4" />
                  Active Farms
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold theme-text">{userStakes.length}</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Info Banner */}
        <Card className="theme-card border-blue-500/30 bg-blue-500/10">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm text-blue-200 font-semibold">How Yield Farming Works</p>
                <p className="text-sm text-blue-200/80">
                  Provide liquidity to earn LP tokens, then stake them here to earn $BLOOM rewards. 
                  APY is calculated based on pool size and reward rate. Rewards accrue every block and can be claimed anytime.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Farming Pools */}
        <div>
          <h2 className="text-2xl font-bold theme-text mb-4 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-purple-400" />
            Active Farms
          </h2>

          {farmsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-64 theme-card rounded-xl" />
              ))}
            </div>
          ) : farms.length === 0 ? (
            <Card className="theme-card border-white/10">
              <CardContent className="p-12 text-center">
                <Sprout className="w-16 h-16 theme-text-tertiary mx-auto mb-4" />
                <h3 className="text-lg font-bold theme-text mb-2">No Active Farms</h3>
                <p className="theme-text-secondary">
                  Farming pools will appear here once they're activated by the platform.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {farms.map((farm) => (
                <FarmCard
                  key={farm.id}
                  farm={farm}
                  userStake={userStakes.find(s => s.pool_id === farm.id)}
                  onStake={() => handleStake(farm)}
                  onClaim={(stakeId) => {
                    claimAllMutation.mutate({ stakeIds: [stakeId] });
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Your Active Stakes */}
        {connected && userStakes.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold theme-text mb-4 flex items-center gap-2">
              <Coins className="w-6 h-6 text-green-400" />
              Your Stakes
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {userStakes.map((stake) => {
                const farm = farms.find(f => f.id === stake.pool_id);
                return (
                  <Card key={stake.id} className="theme-card border-white/10">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg theme-text">
                          {farm?.pool_name || 'Unknown Pool'}
                        </CardTitle>
                        {stake.is_locked && (
                          <Badge className="bg-yellow-500/20 text-yellow-300">
                            🔒 Locked
                          </Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between">
                        <span className="theme-text-secondary">Staked:</span>
                        <span className="theme-text font-semibold">{stake.amount.toFixed(2)} LP</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="theme-text-secondary">Rewards Earned:</span>
                        <span className="text-green-400 font-semibold">{stake.rewards_earned.toFixed(2)} $BLOOM</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="theme-text-secondary">Pending:</span>
                        <span className="text-yellow-400 font-semibold">{stake.pending_rewards.toFixed(2)} $BLOOM</span>
                      </div>
                      {stake.unlock_date && (
                        <div className="flex justify-between text-sm">
                          <span className="theme-text-tertiary">Unlocks:</span>
                          <span className="theme-text-tertiary">
                            {new Date(stake.unlock_date).toLocaleDateString()}
                          </span>
                        </div>
                      )}
                      <Button
                        onClick={() => claimAllMutation.mutate({ stakeIds: [stake.id] })}
                        disabled={stake.pending_rewards <= 0 || claimAllMutation.isPending}
                        className="w-full gradient-primary"
                      >
                        Claim Rewards
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {showStakeModal && (
        <StakeModal
          farm={selectedFarm}
          onClose={() => {
            setShowStakeModal(false);
            setSelectedFarm(null);
          }}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['user-stakes'] });
            queryClient.invalidateQueries({ queryKey: ['farming-pools'] });
          }}
        />
      )}
    </div>
  );
}