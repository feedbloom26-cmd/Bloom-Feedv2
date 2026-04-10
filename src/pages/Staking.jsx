import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Lock, Unlock, TrendingUp, Zap, Clock, Gift, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import { useSolanaWallet } from "../components/wallet/SolanaWalletProvider";

export default function Staking() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [selectedPool, setSelectedPool] = useState(null);
  const [stakeAmount, setStakeAmount] = useState("");
  const [unstakeId, setUnstakeId] = useState(null);
  const { connected, bloomBalance, updateBloomBalance } = useSolanaWallet();
  const queryClient = useQueryClient();

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const isAuth = await base44.auth.isAuthenticated();
      if (isAuth) {
        const currentUser = await base44.auth.me();
        setUser(currentUser);
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error("Error loading user:", error);
      setUser(null);
    }
  };

  const { data: stakes } = useQuery({
    queryKey: ['stakes', user?.wallet_address],
    queryFn: () => base44.entities.Stake.filter({ 
      user_address: user.wallet_address || user.email 
    }, "-created_date"),
    enabled: !!user,
    initialData: [],
  });

  const stakingPools = [
    {
      id: "flexible",
      name: "Flexible",
      apy: 5,
      lockPeriod: 0,
      description: "Unstake anytime, lowest APY",
      icon: Unlock,
      color: "text-blue-400",
      bgColor: "bg-blue-500/20"
    },
    {
      id: "30days",
      name: "30 Days",
      apy: 10,
      lockPeriod: 30,
      description: "Lock for 1 month, moderate APY",
      icon: Lock,
      color: "text-green-400",
      bgColor: "bg-green-500/20"
    },
    {
      id: "90days",
      name: "90 Days",
      apy: 20,
      lockPeriod: 90,
      description: "Lock for 3 months, high APY",
      icon: Lock,
      color: "text-purple-400",
      bgColor: "bg-purple-500/20"
    },
    {
      id: "180days",
      name: "180 Days",
      apy: 35,
      lockPeriod: 180,
      description: "Lock for 6 months, highest APY",
      icon: Lock,
      color: "text-yellow-400",
      bgColor: "bg-yellow-500/20"
    }
  ];

  const stakeMutation = useMutation({
    mutationFn: async ({ pool, amount }) => {
      const poolData = stakingPools.find(p => p.id === pool);
      const endDate = poolData.lockPeriod > 0 
        ? new Date(Date.now() + poolData.lockPeriod * 24 * 60 * 60 * 1000)
        : null;

      // Deduct from user balance
      await base44.auth.updateMe({
        bloom_balance: (user.bloom_balance || 0) - amount
      });

      // Create stake record
      return base44.entities.Stake.create({
        user_address: user.wallet_address || user.email,
        user_name: user.full_name || "Anonymous",
        amount: amount,
        pool: pool,
        apy: poolData.apy,
        start_date: new Date().toISOString(),
        end_date: endDate?.toISOString() || null,
        last_reward_claim: new Date().toISOString(),
        total_rewards_earned: 0,
        status: "active",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stakes'] });
      loadUser();
      updateBloomBalance(user.wallet_address);
      setStakeAmount("");
      setSelectedPool(null);
      alert("✅ Tokens staked successfully!");
    },
  });

  const unstakeMutation = useMutation({
    mutationFn: async (stakeId) => {
      const stake = stakes.find(s => s.id === stakeId);
      
      // Check if locked
      if (stake.end_date && new Date(stake.end_date) > new Date()) {
        throw new Error("Stake is still locked!");
      }

      // Calculate pending rewards
      const rewards = calculatePendingRewards(stake);

      // Return staked amount + rewards
      await base44.auth.updateMe({
        bloom_balance: (user.bloom_balance || 0) + stake.amount + rewards
      });

      // Update stake status
      return base44.entities.Stake.update(stakeId, {
        status: "unstaked",
        total_rewards_earned: stake.total_rewards_earned + rewards
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stakes'] });
      loadUser();
      updateBloomBalance(user.wallet_address);
      setUnstakeId(null);
      alert("✅ Tokens unstaked successfully!");
    },
    onError: (error) => {
      alert(error.message);
    }
  });

  const claimRewardsMutation = useMutation({
    mutationFn: async (stakeId) => {
      const stake = stakes.find(s => s.id === stakeId);
      const rewards = calculatePendingRewards(stake);

      if (rewards <= 0) {
        throw new Error("No rewards to claim");
      }

      // Add rewards to user balance
      await base44.auth.updateMe({
        bloom_balance: (user.bloom_balance || 0) + rewards
      });

      // Update stake
      return base44.entities.Stake.update(stakeId, {
        last_reward_claim: new Date().toISOString(),
        total_rewards_earned: stake.total_rewards_earned + rewards
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stakes'] });
      loadUser();
      updateBloomBalance(user.wallet_address);
      alert("✅ Rewards claimed successfully!");
    },
    onError: (error) => {
      alert(error.message);
    }
  });

  const calculatePendingRewards = (stake) => {
    if (stake.status !== "active") return 0;
    
    const now = new Date();
    const lastClaim = new Date(stake.last_reward_claim);
    const daysSinceLastClaim = (now - lastClaim) / (1000 * 60 * 60 * 24);
    
    // APY calculation: (amount * APY * days) / 365
    const rewards = (stake.amount * (stake.apy / 100) * daysSinceLastClaim) / 365;
    return Math.max(0, rewards);
  };

  const handleStake = () => {
    if (!selectedPool || !stakeAmount || parseFloat(stakeAmount) <= 0) {
      alert("Please select a pool and enter amount");
      return;
    }

    if (parseFloat(stakeAmount) > (user?.bloom_balance || 0)) {
      alert("Insufficient $BLOOM balance");
      return;
    }

    stakeMutation.mutate({
      pool: selectedPool,
      amount: parseFloat(stakeAmount)
    });
  };

  const totalStaked = stakes
    .filter(s => s.status === "active")
    .reduce((sum, s) => sum + s.amount, 0);

  const totalRewardsEarned = stakes.reduce((sum, s) => sum + s.total_rewards_earned, 0);

  const totalPendingRewards = stakes
    .filter(s => s.status === "active")
    .reduce((sum, s) => sum + calculatePendingRewards(s), 0);

  if (!user) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center">
        <p className="theme-text-secondary">Please log in to access staking</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold theme-text glow-text flex items-center gap-3">
            <Lock className="w-8 h-8 text-yellow-400" />
            $BLOOM Staking
          </h1>
          <p className="theme-text-secondary mt-1">Stake your tokens and earn rewards</p>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card className="theme-card border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                  <Zap className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-sm theme-text-tertiary">Available</p>
                  <p className="text-2xl font-bold theme-text">{(user.bloom_balance || 0).toFixed(2)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
                  <Lock className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <p className="text-sm theme-text-tertiary">Staked</p>
                  <p className="text-2xl font-bold theme-text">{totalStaked.toFixed(2)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-green-400" />
                </div>
                <div>
                  <p className="text-sm theme-text-tertiary">Pending Rewards</p>
                  <p className="text-2xl font-bold theme-text">{totalPendingRewards.toFixed(4)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                  <Gift className="w-5 h-5 text-yellow-400" />
                </div>
                <div>
                  <p className="text-sm theme-text-tertiary">Total Earned</p>
                  <p className="text-2xl font-bold theme-text">{totalRewardsEarned.toFixed(4)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="stake">
          <TabsList className="bg-white/5 border border-white/10 mb-8">
            <TabsTrigger value="stake" className="data-[state=active]:bg-purple-500">
              Stake Tokens
            </TabsTrigger>
            <TabsTrigger value="mystakes" className="data-[state=active]:bg-purple-500">
              My Stakes ({stakes.filter(s => s.status === "active").length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="stake">
            {/* Staking Pools */}
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              {stakingPools.map((pool) => (
                <motion.div
                  key={pool.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <Card
                    onClick={() => setSelectedPool(pool.id)}
                    className={`theme-card cursor-pointer transition-all ${
                      selectedPool === pool.id
                        ? "border-purple-500 ring-2 ring-purple-500/50"
                        : "border-white/10 hover:border-purple-500/50"
                    }`}
                  >
                    <CardContent className="p-6">
                      <div className={`w-12 h-12 ${pool.bgColor} rounded-lg flex items-center justify-center mb-4`}>
                        <pool.icon className={`w-6 h-6 ${pool.color}`} />
                      </div>
                      <h3 className="text-xl font-bold theme-text mb-2">{pool.name}</h3>
                      <div className="flex items-baseline gap-2 mb-3">
                        <span className="text-3xl font-bold text-green-400">{pool.apy}%</span>
                        <span className="text-sm theme-text-tertiary">APY</span>
                      </div>
                      <p className="text-sm theme-text-secondary mb-2">{pool.description}</p>
                      <div className="flex items-center gap-2 text-sm theme-text-tertiary">
                        <Clock className="w-4 h-4" />
                        {pool.lockPeriod === 0 ? "No lock-up" : `${pool.lockPeriod} days lock`}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* Stake Form */}
            {selectedPool && (
              <Card className="theme-card border-white/10 max-w-2xl mx-auto">
                <CardHeader>
                  <CardTitle className="theme-text">Stake Tokens</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-sm theme-text-secondary mb-2 block">Amount to Stake</label>
                    <Input
                      type="number"
                      value={stakeAmount}
                      onChange={(e) => setStakeAmount(e.target.value)}
                      placeholder="0.00"
                      className="bg-white/5 border-white/10 theme-text"
                    />
                    <p className="text-xs theme-text-tertiary mt-1">
                      Available: {(user.bloom_balance || 0).toFixed(2)} $BLOOM
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setStakeAmount(((user.bloom_balance || 0) * 0.25).toFixed(2))}
                      className="border-white/20 theme-text"
                    >
                      25%
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setStakeAmount(((user.bloom_balance || 0) * 0.50).toFixed(2))}
                      className="border-white/20 theme-text"
                    >
                      50%
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setStakeAmount(((user.bloom_balance || 0) * 0.75).toFixed(2))}
                      className="border-white/20 theme-text"
                    >
                      75%
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setStakeAmount((user.bloom_balance || 0).toFixed(2))}
                      className="border-white/20 theme-text"
                    >
                      MAX
                    </Button>
                  </div>

                  <Button
                    onClick={handleStake}
                    disabled={stakeMutation.isLoading || !connected}
                    className="w-full gradient-primary"
                  >
                    {stakeMutation.isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Staking...
                      </>
                    ) : (
                      "Stake Tokens"
                    )}
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="mystakes">
            {stakes.filter(s => s.status === "active").length === 0 ? (
              <div className="text-center py-20">
                <Lock className="w-16 h-16 theme-text-tertiary mx-auto mb-4" />
                <p className="theme-text-secondary">No active stakes</p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-6">
                {stakes.filter(s => s.status === "active").map((stake) => {
                  const pool = stakingPools.find(p => p.id === stake.pool);
                  const pendingRewards = calculatePendingRewards(stake);
                  const isLocked = stake.end_date && new Date(stake.end_date) > new Date();

                  return (
                    <Card key={stake.id} className="theme-card border-white/10">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div>
                            <h3 className="text-xl font-bold theme-text mb-1">{pool?.name}</h3>
                            <Badge className={pool?.bgColor}>{stake.apy}% APY</Badge>
                          </div>
                          {isLocked && (
                            <Badge variant="outline" className="border-red-500/50 text-red-400">
                              <Lock className="w-3 h-3 mr-1" />
                              Locked
                            </Badge>
                          )}
                        </div>

                        <div className="space-y-3 mb-4">
                          <div className="flex justify-between">
                            <span className="theme-text-secondary">Staked Amount</span>
                            <span className="theme-text font-semibold">{stake.amount} $BLOOM</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="theme-text-secondary">Pending Rewards</span>
                            <span className="text-green-400 font-semibold">{pendingRewards.toFixed(4)} $BLOOM</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="theme-text-secondary">Total Earned</span>
                            <span className="theme-text font-semibold">{stake.total_rewards_earned.toFixed(4)} $BLOOM</span>
                          </div>
                          {stake.end_date && (
                            <div className="flex justify-between">
                              <span className="theme-text-secondary">
                                {isLocked ? "Unlocks In" : "Unlocked"}
                              </span>
                              <span className="theme-text">
                                {isLocked ? formatDistanceToNow(new Date(stake.end_date)) : "Now"}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex gap-3">
                          <Button
                            onClick={() => claimRewardsMutation.mutate(stake.id)}
                            disabled={pendingRewards <= 0 || claimRewardsMutation.isLoading}
                            variant="outline"
                            className="flex-1 border-white/20 theme-text"
                          >
                            {claimRewardsMutation.isLoading ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              "Claim Rewards"
                            )}
                          </Button>
                          <Button
                            onClick={() => unstakeMutation.mutate(stake.id)}
                            disabled={isLocked || unstakeMutation.isLoading}
                            className="flex-1 gradient-primary"
                          >
                            {unstakeMutation.isLoading ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              "Unstake"
                            )}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}