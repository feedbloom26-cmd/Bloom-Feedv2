import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Clock, Lock, TrendingUp, Calendar, Gift, CheckCircle, Loader2, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";
import { format, formatDistanceToNow } from "date-fns";
import AlphaVaultStatus from "../components/bloom/AlphaVaultStatus";
import { useSolanaWallet } from "../components/wallet/SolanaWalletProvider";

export default function Vesting() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const queryClient = useQueryClient();
  const { connected, publicKey } = useSolanaWallet();
  
  // Placeholder vault address - would be set after launch
  const BLOOM_VAULT_ADDRESS = process.env.BLOOM_ALPHA_VAULT_ADDRESS || null;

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

  const { data: vestingSchedules } = useQuery({
    queryKey: ['vesting', user?.wallet_address],
    queryFn: () => base44.entities.Vesting.filter({ 
      user_address: user.wallet_address || user.email 
    }, "-created_date"),
    enabled: !!user,
    initialData: [],
  });

  const claimVestedMutation = useMutation({
    mutationFn: async (vestingId) => {
      const vesting = vestingSchedules.find(v => v.id === vestingId);
      const claimable = calculateClaimableAmount(vesting);

      if (claimable <= 0) {
        throw new Error("No tokens available to claim");
      }

      // Add to user balance
      await base44.auth.updateMe({
        bloom_balance: (user.bloom_balance || 0) + claimable
      });

      // Update vesting record
      const newClaimedAmount = vesting.claimed_amount + claimable;
      const status = newClaimedAmount >= vesting.total_amount ? "completed" : "active";

      return base44.entities.Vesting.update(vestingId, {
        claimed_amount: newClaimedAmount,
        last_claim_date: new Date().toISOString(),
        status: status
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vesting'] });
      loadUser();
      alert("✅ Vested tokens claimed successfully!");
    },
    onError: (error) => {
      alert(error.message);
    }
  });

  const calculateClaimableAmount = (vesting) => {
    const now = new Date();
    const startDate = new Date(vesting.start_date);
    const cliffDate = new Date(vesting.cliff_date);
    const endDate = new Date(vesting.end_date);

    // Before cliff - nothing claimable
    if (now < cliffDate) {
      return 0;
    }

    // After end date - all remaining tokens
    if (now >= endDate) {
      return vesting.total_amount - vesting.claimed_amount;
    }

    // During vesting period - calculate based on schedule
    const totalDuration = endDate - startDate;
    const elapsedTime = now - startDate;
    const vestedPercentage = elapsedTime / totalDuration;
    const totalVested = vesting.total_amount * vestedPercentage;
    const claimable = Math.max(0, totalVested - vesting.claimed_amount);

    return claimable;
  };

  const calculateProgress = (vesting) => {
    const now = new Date();
    const startDate = new Date(vesting.start_date);
    const endDate = new Date(vesting.end_date);
    const cliffDate = new Date(vesting.cliff_date);

    if (now < cliffDate) {
      return 0;
    }

    if (now >= endDate) {
      return 100;
    }

    const totalDuration = endDate - startDate;
    const elapsedTime = now - startDate;
    return Math.min(100, (elapsedTime / totalDuration) * 100);
  };

  const getVestingTypeColor = (type) => {
    switch (type) {
      case "team": return { bg: "bg-purple-500/20", text: "text-purple-400" };
      case "investor": return { bg: "bg-blue-500/20", text: "text-blue-400" };
      case "advisor": return { bg: "bg-green-500/20", text: "text-green-400" };
      case "community": return { bg: "bg-yellow-500/20", text: "text-yellow-400" };
      default: return { bg: "bg-gray-500/20", text: "text-gray-400" };
    }
  };

  const totalVested = vestingSchedules.reduce((sum, v) => sum + v.total_amount, 0);
  const totalClaimed = vestingSchedules.reduce((sum, v) => sum + v.claimed_amount, 0);
  const totalClaimable = vestingSchedules.reduce((sum, v) => sum + calculateClaimableAmount(v), 0);

  if (!user) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center">
        <p className="theme-text-secondary">Please log in to view vesting</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold theme-text glow-text flex items-center gap-3">
            <Clock className="w-8 h-8 text-purple-400" />
            Token Vesting
          </h1>
          <p className="theme-text-secondary mt-1">Track your vested $BLOOM tokens from Alpha Vault presale</p>
          <div className="mt-3 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
            <p className="text-sm text-blue-300">
              🔐 Vesting is managed by Meteora Alpha Vault on-chain. Tokens unlock automatically based on your presale participation.
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card className="theme-card border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
                  <Lock className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <p className="text-sm theme-text-tertiary">Total Vested</p>
                  <p className="text-2xl font-bold theme-text">{totalVested.toFixed(2)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                </div>
                <div>
                  <p className="text-sm theme-text-tertiary">Claimed</p>
                  <p className="text-2xl font-bold theme-text">{totalClaimed.toFixed(2)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                  <Gift className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-sm theme-text-tertiary">Claimable Now</p>
                  <p className="text-2xl font-bold theme-text">{totalClaimable.toFixed(4)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-yellow-400" />
                </div>
                <div>
                  <p className="text-sm theme-text-tertiary">Remaining</p>
                  <p className="text-2xl font-bold theme-text">{(totalVested - totalClaimed).toFixed(2)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Alpha Vault Status */}
        <div className="mb-8">
          <AlphaVaultStatus vaultAddress={BLOOM_VAULT_ADDRESS} />
        </div>

        {/* Meteora Claim Card */}
        {connected && BLOOM_VAULT_ADDRESS && (
          <Card className="theme-card border-white/10 mb-8">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Gift className="w-5 h-5 text-blue-400" />
                Claim from Meteora Vault
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-gray-300">
                Your vested tokens are managed on-chain by Meteora. Click below to view and claim your unlocked tokens.
              </p>
              <Button
                onClick={() => window.open(`https://app.meteora.ag/vaults/${BLOOM_VAULT_ADDRESS}/claim`, '_blank')}
                className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700"
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                Claim on Meteora
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Vesting Schedules */}
        {vestingSchedules.length === 0 ? (
          <Card className="theme-card border-white/10 p-12 text-center">
            <Clock className="w-16 h-16 theme-text-tertiary mx-auto mb-4" />
            <h3 className="text-xl font-semibold theme-text mb-2">No Vesting Schedules Yet</h3>
            <p className="theme-text-secondary mb-4">
              You don't have any active vesting schedules from Alpha Vault presale
            </p>
            <p className="text-sm theme-text-tertiary">
              Participate in the $BLOOM Alpha Vault launch to receive vested tokens
            </p>
          </Card>
        ) : (
          <div className="space-y-6">
            {vestingSchedules.map((vesting, index) => {
              const claimable = calculateClaimableAmount(vesting);
              const progress = calculateProgress(vesting);
              const colors = getVestingTypeColor(vesting.vesting_type);
              const isCliffPassed = new Date() >= new Date(vesting.cliff_date);
              const isCompleted = vesting.status === "completed";

              return (
                <motion.div
                  key={vesting.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="theme-card border-white/10">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="theme-text flex items-center gap-3">
                            <span className="capitalize">{vesting.vesting_type} Vesting</span>
                            <Badge className={colors.bg + " " + colors.text}>
                              {vesting.release_schedule}
                            </Badge>
                          </CardTitle>
                          <p className="theme-text-secondary text-sm mt-1">
                            {format(new Date(vesting.start_date), 'MMM d, yyyy')} - {format(new Date(vesting.end_date), 'MMM d, yyyy')}
                          </p>
                        </div>
                        {isCompleted && (
                          <Badge className="bg-green-500/20 text-green-400">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Completed
                          </Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Progress Bar */}
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span className="theme-text-secondary">Vesting Progress</span>
                          <span className="theme-text font-semibold">{progress.toFixed(1)}%</span>
                        </div>
                        <Progress value={progress} className="h-2" />
                      </div>

                      {/* Amounts */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                          <p className="text-xs theme-text-tertiary mb-1">Total Amount</p>
                          <p className="text-lg font-bold theme-text">{vesting.total_amount} $BLOOM</p>
                        </div>
                        <div>
                          <p className="text-xs theme-text-tertiary mb-1">Claimed</p>
                          <p className="text-lg font-bold text-green-400">{vesting.claimed_amount.toFixed(2)} $BLOOM</p>
                        </div>
                        <div>
                          <p className="text-xs theme-text-tertiary mb-1">Claimable Now</p>
                          <p className="text-lg font-bold text-blue-400">{claimable.toFixed(4)} $BLOOM</p>
                        </div>
                        <div>
                          <p className="text-xs theme-text-tertiary mb-1">Remaining</p>
                          <p className="text-lg font-bold theme-text">
                            {(vesting.total_amount - vesting.claimed_amount).toFixed(2)} $BLOOM
                          </p>
                        </div>
                      </div>

                      {/* Cliff Info */}
                      {!isCliffPassed && (
                        <div className="flex items-center gap-2 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                          <Lock className="w-5 h-5 text-yellow-400" />
                          <div>
                            <p className="theme-text font-semibold">Cliff Period</p>
                            <p className="text-sm theme-text-secondary">
                              Tokens unlock in {formatDistanceToNow(new Date(vesting.cliff_date))}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Claim Button */}
                      <Button
                        onClick={() => claimVestedMutation.mutate(vesting.id)}
                        disabled={claimable <= 0 || claimVestedMutation.isLoading || isCompleted}
                        className="w-full gradient-primary"
                      >
                        {claimVestedMutation.isLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Claiming...
                          </>
                        ) : claimable > 0 ? (
                          `Claim ${claimable.toFixed(4)} $BLOOM`
                        ) : (
                          "No Tokens Available"
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}