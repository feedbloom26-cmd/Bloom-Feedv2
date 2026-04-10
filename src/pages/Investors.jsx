import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useBackend } from "@/hooks/useBackend";
import { useQuery } from "@tanstack/react-query";
import {
  Users,
  TrendingUp,
  Clock,
  Lock,
  Unlock,
  ExternalLink,
  Coins,
  Calendar,
  Shield,
  Loader2,
} from "lucide-react";
import { motion } from "framer-motion";

export default function Investors() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    } catch (error) {
      console.error("Error loading user:", error);
    }
  };

  const { data: rounds = [], isLoading } = useQuery({
    queryKey: ['investment-rounds'],
    queryFn: async () => {
      const data = await base44.entities.InvestmentRound.list();
      return data;
    },
  });

  const { data: investments = [] } = useQuery({
    queryKey: ['investments'],
    queryFn: async () => {
      const data = await base44.entities.Investment.list();
      return data;
    },
  });

  const totalRaised = rounds.reduce((sum, round) => sum + (round.amount_raised || 0), 0);
  const totalInvestorAllocation = rounds.reduce((sum, round) => sum + round.token_amount, 0) / 1000000; // Convert to millions

  return (
    <div className="min-h-screen theme-bg p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold theme-text mb-2">Investor Dashboard</h1>
            <p className="theme-text-secondary">Token allocation and vesting schedule</p>
          </div>
          <Badge className="gradient-primary text-white px-4 py-2">
            <Shield className="w-4 h-4 mr-2" />
            15% Total Allocation
          </Badge>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">Total Raised</span>
                <TrendingUp className="w-4 h-4 text-green-500" />
              </div>
              <p className="text-2xl font-bold theme-text">${(totalRaised / 1000000).toFixed(2)}M</p>
              <p className="text-xs theme-text-tertiary">{rounds.filter(r => r.is_enabled).length} rounds active</p>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">Total Allocation</span>
                <Coins className="w-4 h-4 text-purple-500" />
              </div>
              <p className="text-2xl font-bold theme-text">{totalInvestorAllocation}M</p>
              <p className="text-xs theme-text-tertiary">15% of supply</p>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">Vesting Status</span>
                <Clock className="w-4 h-4 text-yellow-500" />
              </div>
              <p className="text-2xl font-bold theme-text">Active</p>
              <p className="text-xs theme-text-tertiary">Monthly unlocks</p>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">Avg. Entry</span>
                <Users className="w-4 h-4 text-blue-500" />
              </div>
              <p className="text-2xl font-bold theme-text">$0.0016</p>
              <p className="text-xs theme-text-tertiary">Blended price</p>
            </CardContent>
          </Card>
        </div>

        {/* Investment Rounds */}
        <Card className="theme-card border-white/10">
          <CardHeader>
            <CardTitle className="theme-text flex items-center gap-2">
              <Users className="w-5 h-5" />
              Investment Rounds
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8">
                <Loader2 className="w-8 h-8 animate-spin mx-auto theme-text-tertiary" />
              </div>
            ) : rounds.length === 0 ? (
              <div className="text-center py-8">
                <p className="theme-text-tertiary">No investment rounds configured yet</p>
              </div>
            ) : (
              <div className="space-y-6">
                {rounds.map((round, index) => {
                  const raisedPercentage = round.total_raise_target > 0 
                    ? (round.amount_raised / round.total_raise_target) * 100 
                    : 0;
                  
                  const getStatusBadge = () => {
                    if (round.is_completed) return { text: "Completed", color: "bg-green-500/20 text-green-300 border-green-500/30" };
                    if (round.is_enabled) return { text: "Open", color: "bg-blue-500/20 text-blue-300 border-blue-500/30" };
                    return { text: "Coming Soon", color: "bg-gray-500/20 text-gray-300 border-gray-500/30" };
                  };
                  
                  const status = getStatusBadge();
                  
                  return (
                <motion.div
                    key={round.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-white/5 rounded-xl p-6 border border-white/10"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center text-2xl">
                          {round.icon || "💰"}
                        </div>
                        <div>
                          <h3 className="text-xl font-bold theme-text">{round.round_name}</h3>
                          <p className="text-sm theme-text-tertiary">
                            {(round.token_amount / 1000000).toFixed(0)}M $BLOOM ({round.supply_percentage}% of total supply)
                          </p>
                        </div>
                      </div>
                      <Badge className={status.color}>
                        {status.text}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                      <div>
                        <p className="text-sm theme-text-tertiary mb-1">Token Price</p>
                        <p className="font-bold theme-text">${round.token_price}</p>
                      </div>
                      <div>
                        <p className="text-sm theme-text-tertiary mb-1">Amount Raised</p>
                        <p className="font-bold theme-text">${(round.amount_raised / 1000).toFixed(0)}K</p>
                      </div>
                      <div>
                        <p className="text-sm theme-text-tertiary mb-1">Vesting Schedule</p>
                        <p className="font-bold theme-text text-sm">
                          {round.tge_unlock_percentage}% at TGE, {100 - round.tge_unlock_percentage}% over {round.vesting_duration_months}mo
                        </p>
                      </div>
                      <div>
                        <p className="text-sm theme-text-tertiary mb-1">Unlocked</p>
                        <p className="font-bold text-green-500">{round.tge_unlock_percentage}%</p>
                      </div>
                    </div>

                    <div className="space-y-2 mb-4">
                      <div className="flex items-center justify-between text-sm">
                        <span className="theme-text-tertiary">Funding Progress</span>
                        <span className="theme-text">{raisedPercentage.toFixed(1)}% raised</span>
                      </div>
                      <Progress value={raisedPercentage} className="h-2" />
                    </div>

                    {round.is_enabled && !round.is_completed && (
                      <Button className="w-full gradient-primary">
                        <Coins className="w-4 h-4 mr-2" />
                        Invest in {round.round_name}
                      </Button>
                    )}
                  </motion.div>
                );
              })}
            </div>
            )}
          </CardContent>
        </Card>

        {/* Investor Benefits */}
        <Card className="theme-card border-white/10">
          <CardHeader>
            <CardTitle className="theme-text">Investor Benefits</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white/5 rounded-lg p-4">
                <h4 className="font-semibold theme-text mb-2">🎯 Strategic Partnership</h4>
                <p className="text-sm theme-text-tertiary">
                  Access to exclusive platform features and early product launches
                </p>
              </div>
              <div className="bg-white/5 rounded-lg p-4">
                <h4 className="font-semibold theme-text mb-2">💎 Governance Rights</h4>
                <p className="text-sm theme-text-tertiary">
                  Vote on key platform decisions and feature proposals
                </p>
              </div>
              <div className="bg-white/5 rounded-lg p-4">
                <h4 className="font-semibold theme-text mb-2">📊 Monthly Reports</h4>
                <p className="text-sm theme-text-tertiary">
                  Detailed analytics on platform growth and token metrics
                </p>
              </div>
              <div className="bg-white/5 rounded-lg p-4">
                <h4 className="font-semibold theme-text mb-2">🔒 Protected Vesting</h4>
                <p className="text-sm theme-text-tertiary">
                  Smart contract locked vesting ensures scheduled releases
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Call to Action */}
        <Card className="gradient-primary border-0">
          <CardContent className="p-6 text-center">
            <h3 className="text-2xl font-bold text-white mb-2">Interested in Investing?</h3>
            <p className="text-white/80 mb-4">
              Our token sale rounds are currently closed, but you can trade on the DEX
            </p>
            <Button
              className="bg-white text-purple-600 hover:bg-gray-100"
              onClick={() => window.location.href = '/dex'}
            >
              <TrendingUp className="w-4 h-4 mr-2" />
              Trade on DEX
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}