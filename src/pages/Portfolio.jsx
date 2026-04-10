import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { useSolanaWallet } from "../components/wallet/SolanaWalletProvider";
import {
  Wallet,
  TrendingUp,
  Droplet,
  Gift,
  Coins,
  ArrowUpRight,
  ArrowDownRight,
  Loader2,
  RefreshCw,
  ExternalLink,
  PieChart,
  BarChart3,
  DollarSign,
} from "lucide-react";
import { PieChart as RechartsPie, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function Portfolio() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const { connected, solBalance = 0, bloomBalance = 0, publicKey } = useSolanaWallet();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadUser();
  }, [connected]);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    } catch (error) {
      setUser(null);
    }
  };

  // Fetch liquidity positions
  const { data: liquidityPositions = [], isLoading: positionsLoading, refetch: refetchPositions } = useQuery({
    queryKey: ['liquidityPositions', user?.wallet_address],
    queryFn: async () => {
      if (!user?.wallet_address) return [];
      return await base44.entities.LiquidityPosition.filter({
        user_address: user.wallet_address,
        status: 'active'
      }, '-created_date');
    },
    enabled: !!user?.wallet_address && connected,
    initialData: [],
  });

  // Fetch vesting schedules
  const { data: vestingSchedules = [], isLoading: vestingLoading } = useQuery({
    queryKey: ['vesting', user?.wallet_address],
    queryFn: async () => {
      if (!user?.wallet_address) return [];
      return await base44.entities.Vesting.filter({
        wallet_address: user.wallet_address
      }, '-created_date');
    },
    enabled: !!user?.wallet_address && connected,
    initialData: [],
  });

  // Fetch staking positions
  const { data: stakingPositions = [], isLoading: stakingLoading } = useQuery({
    queryKey: ['staking', user?.wallet_address],
    queryFn: async () => {
      if (!user?.wallet_address) return [];
      return await base44.entities.Stake.filter({
        user_address: user.wallet_address,
        status: 'active'
      }, '-created_date');
    },
    enabled: !!user?.wallet_address && connected,
    initialData: [],
  });

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      loadUser(),
      refetchPositions(),
    ]);
    setTimeout(() => setRefreshing(false), 1000);
  };

  // Calculate portfolio values
  const SOL_PRICE = 150; // USD
  const BLOOM_PRICE = 0.001; // USD

  const solValue = solBalance * SOL_PRICE;
  const bloomValue = bloomBalance * BLOOM_PRICE;

  const totalLiquidityValue = liquidityPositions.reduce((sum, pos) => {
    const solAmount = parseFloat(pos.amount_a || 0);
    const bloomAmount = parseFloat(pos.amount_b || 0);
    return sum + (solAmount * SOL_PRICE) + (bloomAmount * BLOOM_PRICE);
  }, 0);

  const totalStakedValue = stakingPositions.reduce((sum, pos) => {
    return sum + (parseFloat(pos.amount || 0) * BLOOM_PRICE);
  }, 0);

  const totalVestingValue = vestingSchedules.reduce((sum, vest) => {
    return sum + ((parseFloat(vest.total_amount || 0) - parseFloat(vest.claimed_amount || 0)) * BLOOM_PRICE);
  }, 0);

  const totalPortfolioValue = solValue + bloomValue + totalLiquidityValue + totalStakedValue + totalVestingValue;

  // Calculate total earned rewards
  const totalLPRewards = liquidityPositions.reduce((sum, pos) => {
    return sum + (parseFloat(pos.bloom_rewards_earned || 0));
  }, 0);

  const totalStakingRewards = stakingPositions.reduce((sum, pos) => {
    return sum + (parseFloat(pos.rewards_earned || 0));
  }, 0);

  const totalEarnedRewards = totalLPRewards + totalStakingRewards;

  // Portfolio allocation data for pie chart
  const allocationData = [
    { name: 'Liquid Assets', value: solValue + bloomValue, color: '#a855f7' },
    { name: 'Liquidity Pools', value: totalLiquidityValue, color: '#3b82f6' },
    { name: 'Staked', value: totalStakedValue, color: '#10b981' },
    { name: 'Vesting', value: totalVestingValue, color: '#f59e0b' },
  ].filter(item => item.value > 0);

  if (!connected) {
    return (
      <div className="min-h-screen theme-bg p-6">
        <div className="max-w-7xl mx-auto">
          <Card className="theme-card border-white/10">
            <CardContent className="p-12 text-center">
              <Wallet className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-2xl font-bold theme-text mb-2">Connect Your Wallet</h3>
              <p className="theme-text-secondary mb-6">
                Connect your Solana wallet to view your portfolio
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-bg p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold theme-text mb-2">Portfolio</h1>
            <p className="theme-text-secondary">Track your assets and earnings</p>
          </div>
          <Button
            onClick={handleRefresh}
            disabled={refreshing}
            variant="outline"
            className="border-white/20"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Total Portfolio Value */}
        <Card className="theme-card border-white/10 bg-gradient-to-br from-purple-500/10 to-pink-500/10">
          <CardContent className="p-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="theme-text-tertiary text-sm mb-2">Total Portfolio Value</p>
                <h2 className="text-5xl font-bold theme-text mb-1">
                  ${totalPortfolioValue.toFixed(2)}
                </h2>
                <div className="flex items-center gap-2 mt-2">
                  <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                    <TrendingUp className="w-3 h-3 mr-1" />
                    +12.5% (24h)
                  </Badge>
                  <span className="text-sm theme-text-tertiary">
                    +${(totalPortfolioValue * 0.125).toFixed(2)}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm theme-text-tertiary mb-1">Wallet</p>
                <p className="text-xs font-mono theme-text-secondary">
                  {publicKey?.toString().slice(0, 8)}...{publicKey?.toString().slice(-8)}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2 text-xs"
                  onClick={() => window.open(`https://solscan.io/account/${publicKey?.toString()}`, '_blank')}
                >
                  <ExternalLink className="w-3 h-3 mr-1" />
                  View on Solscan
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Token Balances */}
          <div className="lg:col-span-2 space-y-6">
            {/* Token Balances */}
            <Card className="theme-card border-white/10">
              <CardHeader>
                <CardTitle className="theme-text flex items-center gap-2">
                  <Coins className="w-5 h-5" />
                  Token Balances
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* SOL Balance */}
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white/5 rounded-xl p-4 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                      <span className="text-white font-bold text-lg">◎</span>
                    </div>
                    <div>
                      <h3 className="font-bold theme-text">Solana</h3>
                      <p className="text-sm theme-text-tertiary">SOL</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold theme-text text-lg">{solBalance.toFixed(4)} SOL</p>
                    <p className="text-sm theme-text-tertiary">${solValue.toFixed(2)}</p>
                  </div>
                </motion.div>

                {/* BLOOM Balance */}
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 }}
                  className="bg-white/5 rounded-xl p-4 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full gradient-primary flex items-center justify-center">
                      <span className="text-white font-bold text-lg">B</span>
                    </div>
                    <div>
                      <h3 className="font-bold theme-text">BloomFeed Token</h3>
                      <p className="text-sm theme-text-tertiary">BLOOM</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold theme-text text-lg">{bloomBalance.toFixed(2)} BLOOM</p>
                    <p className="text-sm theme-text-tertiary">${bloomValue.toFixed(2)}</p>
                  </div>
                </motion.div>

                <div className="pt-4 border-t border-white/10">
                  <div className="flex items-center justify-between text-sm">
                    <span className="theme-text-tertiary">Total Liquid Assets</span>
                    <span className="font-bold theme-text">${(solValue + bloomValue).toFixed(2)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Liquidity Positions */}
            <Card className="theme-card border-white/10">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="theme-text flex items-center gap-2">
                    <Droplet className="w-5 h-5" />
                    Liquidity Positions
                  </CardTitle>
                  {totalLiquidityValue > 0 && (
                    <Badge className="bg-blue-500/20 text-blue-300">
                      ${totalLiquidityValue.toFixed(2)}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {positionsLoading ? (
                  <div className="text-center py-8">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto theme-text-tertiary" />
                  </div>
                ) : liquidityPositions.length === 0 ? (
                  <div className="text-center py-8">
                    <Droplet className="w-12 h-12 mx-auto theme-text-tertiary mb-3" />
                    <p className="theme-text-secondary">No active positions</p>
                    <Link to={createPageUrl("DEX")}>
                      <Button className="mt-4 gradient-primary">
                        <Droplet className="w-4 h-4 mr-2" />
                        Add Liquidity
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {liquidityPositions.map((position) => {
                      const posValue = (parseFloat(position.amount_a || 0) * SOL_PRICE) + 
                                      (parseFloat(position.amount_b || 0) * BLOOM_PRICE);
                      return (
                        <motion.div
                          key={position.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="bg-white/5 rounded-xl p-4 border border-white/10"
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <h4 className="font-bold theme-text">{position.pool_name}</h4>
                              <p className="text-sm theme-text-tertiary">
                                {parseFloat(position.amount_a).toFixed(4)} {position.token_a} + {parseFloat(position.amount_b).toFixed(2)} {position.token_b}
                              </p>
                            </div>
                            <Badge className="bg-green-500/20 text-green-300">
                              ${posValue.toFixed(2)}
                            </Badge>
                          </div>

                          <div className="grid grid-cols-3 gap-3 text-sm">
                            <div>
                              <p className="theme-text-tertiary text-xs">APY</p>
                              <p className="font-bold text-green-500">{parseFloat(position.apy || 0).toFixed(1)}%</p>
                            </div>
                            <div>
                              <p className="theme-text-tertiary text-xs">Pool Share</p>
                              <p className="font-bold theme-text">{parseFloat(position.pool_share_percentage || 0).toFixed(4)}%</p>
                            </div>
                            <div>
                              <p className="theme-text-tertiary text-xs">LP Tokens</p>
                              <p className="font-bold theme-text">{parseFloat(position.lp_tokens || 0).toFixed(4)}</p>
                            </div>
                          </div>

                          <div className="mt-3 pt-3 border-t border-white/10">
                            <div className="flex items-center justify-between text-xs">
                              <span className="theme-text-tertiary">Unclaimed Rewards</span>
                              <Badge className="bg-yellow-500/20 text-yellow-300">
                                +{parseFloat(position.bloom_rewards_earned || 0).toFixed(2)} BLOOM
                              </Badge>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Staking Positions */}
            {stakingPositions.length > 0 && (
              <Card className="theme-card border-white/10">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="theme-text flex items-center gap-2">
                      <Coins className="w-5 h-5" />
                      Staking Positions
                    </CardTitle>
                    <Badge className="bg-purple-500/20 text-purple-300">
                      ${totalStakedValue.toFixed(2)}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {stakingPositions.map((stake) => (
                    <div key={stake.id} className="bg-white/5 rounded-xl p-4 border border-white/10">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h4 className="font-bold theme-text">{parseFloat(stake.amount).toFixed(2)} BLOOM</h4>
                          <p className="text-sm theme-text-tertiary">
                            {stake.lock_duration_days} days lock period
                          </p>
                        </div>
                        <Badge className="bg-green-500/20 text-green-300">
                          {parseFloat(stake.apy).toFixed(0)}% APY
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <p className="theme-text-tertiary text-xs">Rewards Earned</p>
                          <p className="font-bold text-yellow-300">+{parseFloat(stake.rewards_earned || 0).toFixed(2)} BLOOM</p>
                        </div>
                        <div>
                          <p className="theme-text-tertiary text-xs">Unlock Date</p>
                          <p className="font-bold theme-text">
                            {new Date(stake.unlock_date).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Vesting Schedule */}
            {vestingSchedules.length > 0 && (
              <Card className="theme-card border-white/10">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="theme-text flex items-center gap-2">
                      <Gift className="w-5 h-5" />
                      Vesting Schedule
                    </CardTitle>
                    <Badge className="bg-orange-500/20 text-orange-300">
                      ${totalVestingValue.toFixed(2)}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {vestingSchedules.map((vest) => {
                    const totalAmount = parseFloat(vest.total_amount || 0);
                    const claimedAmount = parseFloat(vest.claimed_amount || 0);
                    const remaining = totalAmount - claimedAmount;
                    const progress = (claimedAmount / totalAmount) * 100;
                    
                    return (
                      <div key={vest.id} className="bg-white/5 rounded-xl p-4 border border-white/10">
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <h4 className="font-bold theme-text">{vest.round_name || 'Investment Round'}</h4>
                            <p className="text-sm theme-text-tertiary">
                              {totalAmount.toFixed(2)} BLOOM total
                            </p>
                          </div>
                          <Badge className="bg-orange-500/20 text-orange-300">
                            {progress.toFixed(0)}% claimed
                          </Badge>
                        </div>
                        
                        <div className="w-full bg-white/10 rounded-full h-2 mb-3">
                          <div 
                            className="bg-gradient-to-r from-orange-500 to-yellow-500 h-2 rounded-full transition-all"
                            style={{ width: `${progress}%` }}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div>
                            <p className="theme-text-tertiary text-xs">Claimed</p>
                            <p className="font-bold theme-text">{claimedAmount.toFixed(2)} BLOOM</p>
                          </div>
                          <div>
                            <p className="theme-text-tertiary text-xs">Remaining</p>
                            <p className="font-bold text-orange-300">{remaining.toFixed(2)} BLOOM</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column - Stats & Charts */}
          <div className="space-y-6">
            {/* Portfolio Allocation */}
            <Card className="theme-card border-white/10">
              <CardHeader>
                <CardTitle className="theme-text flex items-center gap-2">
                  <PieChart className="w-5 h-5" />
                  Allocation
                </CardTitle>
              </CardHeader>
              <CardContent>
                {allocationData.length > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height={200}>
                      <RechartsPie>
                        <Pie
                          data={allocationData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {allocationData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#111827",
                            border: "1px solid #374151",
                            borderRadius: "6px",
                          }}
                          formatter={(value) => `$${value.toFixed(2)}`}
                        />
                      </RechartsPie>
                    </ResponsiveContainer>

                    <div className="space-y-2 mt-4">
                      {allocationData.map((item, index) => (
                        <div key={index} className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="theme-text-secondary">{item.name}</span>
                          </div>
                          <span className="font-bold theme-text">
                            {((item.value / totalPortfolioValue) * 100).toFixed(1)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="text-center py-8">
                    <p className="theme-text-secondary">No assets yet</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Total Rewards Earned */}
            <Card className="theme-card border-white/10 bg-gradient-to-br from-yellow-500/10 to-orange-500/10">
              <CardHeader>
                <CardTitle className="theme-text flex items-center gap-2">
                  <Gift className="w-5 h-5" />
                  Total Rewards Earned
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center mb-4">
                  <p className="text-4xl font-bold text-yellow-300 mb-1">
                    {totalEarnedRewards.toFixed(2)}
                  </p>
                  <p className="text-sm theme-text-tertiary">BLOOM tokens</p>
                  <p className="text-xs theme-text-tertiary mt-1">
                    ≈ ${(totalEarnedRewards * BLOOM_PRICE).toFixed(2)} USD
                  </p>
                </div>

                <div className="space-y-2 pt-3 border-t border-white/10">
                  <div className="flex items-center justify-between text-sm">
                    <span className="theme-text-tertiary">LP Rewards</span>
                    <span className="font-bold text-yellow-300">+{totalLPRewards.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="theme-text-tertiary">Staking Rewards</span>
                    <span className="font-bold text-yellow-300">+{totalStakingRewards.toFixed(2)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card className="theme-card border-white/10">
              <CardHeader>
                <CardTitle className="theme-text text-sm">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Link to={createPageUrl("DEX")}>
                  <Button variant="outline" className="w-full justify-start border-white/20">
                    <ArrowUpRight className="w-4 h-4 mr-2" />
                    Trade Tokens
                  </Button>
                </Link>
                <Link to={createPageUrl("Staking")}>
                  <Button variant="outline" className="w-full justify-start border-white/20">
                    <Coins className="w-4 h-4 mr-2" />
                    Stake BLOOM
                  </Button>
                </Link>
                <Link to={createPageUrl("Vesting")}>
                  <Button variant="outline" className="w-full justify-start border-white/20">
                    <Gift className="w-4 h-4 mr-2" />
                    View Vesting
                  </Button>
                </Link>
                <Link to={createPageUrl("Analytics")}>
                  <Button variant="outline" className="w-full justify-start border-white/20">
                    <BarChart3 className="w-4 h-4 mr-2" />
                    View Analytics
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Portfolio Stats */}
            <div className="grid grid-cols-2 gap-3">
              <Card className="theme-card border-white/10">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-8 h-8 rounded-lg bg-green-500/20 flex items-center justify-center">
                      <TrendingUp className="w-4 h-4 text-green-400" />
                    </div>
                  </div>
                  <p className="text-xs theme-text-tertiary mb-1">24h Change</p>
                  <p className="text-lg font-bold text-green-400">+12.5%</p>
                </CardContent>
              </Card>

              <Card className="theme-card border-white/10">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                      <DollarSign className="w-4 h-4 text-blue-400" />
                    </div>
                  </div>
                  <p className="text-xs theme-text-tertiary mb-1">Total Earned</p>
                  <p className="text-lg font-bold text-blue-400">${(totalEarnedRewards * BLOOM_PRICE).toFixed(2)}</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}