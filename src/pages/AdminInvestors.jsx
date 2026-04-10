import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Users,
  DollarSign,
  Plus,
  Search,
  TrendingUp,
  Loader2,
  Wallet,
  Coins,
  Calendar,
  Filter,
  Shield
} from "lucide-react";
import { motion } from "framer-motion";
import AddInvestorModal from "../components/investors/AddInvestorModal";
import InvestorCard from "../components/investors/InvestorCard";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function AdminInvestors() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingInvestor, setEditingInvestor] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [roundFilter, setRoundFilter] = useState("all");
  const [claimingAll, setClaimingAll] = useState(false);

  const queryClient = useQueryClient();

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

  const { data: investments = [], isLoading } = useQuery({
    queryKey: ['investments'],
    queryFn: async () => {
      const data = await base44.entities.Investment.list('-created_date');
      return data;
    },
  });

  const { data: rounds = [] } = useQuery({
    queryKey: ['investment-rounds'],
    queryFn: async () => {
      const data = await base44.entities.InvestmentRound.list();
      return data;
    },
  });

  // Calculate totals
  const totalInvestors = investments.length;
  const totalRaised = investments.reduce((sum, inv) => sum + inv.amount_invested_usd, 0);
  const totalTokensAllocated = investments.reduce((sum, inv) => sum + inv.tokens_allocated, 0);
  const totalClaimed = investments.reduce((sum, inv) => sum + (inv.tokens_claimed || 0), 0);

  // Calculate total claimable
  const totalClaimable = investments.reduce((sum, inv) => {
    const monthsElapsed = inv.vesting_start_date
      ? Math.floor((new Date() - new Date(inv.vesting_start_date)) / (30 * 24 * 60 * 60 * 1000))
      : 0;
    const tokensUnlocked = inv.tge_amount + 
      Math.min(
        inv.vesting_amount,
        (inv.vesting_amount / (inv.vesting_duration_months || 1)) * monthsElapsed
      );
    const claimable = tokensUnlocked - (inv.tokens_claimed || 0);
    return sum + Math.max(0, claimable);
  }, 0);

  // Filter investments
  const filteredInvestments = investments.filter(inv => {
    const matchesSearch = inv.investor_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         inv.investor_address?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRound = roundFilter === "all" || inv.round_name === roundFilter;
    return matchesSearch && matchesRound;
  });

  const handleEdit = (investor) => {
    setEditingInvestor(investor);
    setShowAddModal(true);
  };

  const handleCloseModal = () => {
    setShowAddModal(false);
    setEditingInvestor(null);
  };

  const handleClaimAll = async () => {
    if (!confirm(`Claim all available tokens for ${investments.filter(inv => {
      const monthsElapsed = inv.vesting_start_date
        ? Math.floor((new Date() - new Date(inv.vesting_start_date)) / (30 * 24 * 60 * 60 * 1000))
        : 0;
      const tokensUnlocked = inv.tge_amount + 
        Math.min(inv.vesting_amount, (inv.vesting_amount / (inv.vesting_duration_months || 1)) * monthsElapsed);
      return tokensUnlocked > (inv.tokens_claimed || 0);
    }).length} investors?`)) return;

    setClaimingAll(true);
    let successCount = 0;
    let failCount = 0;

    for (const inv of investments) {
      const monthsElapsed = inv.vesting_start_date
        ? Math.floor((new Date() - new Date(inv.vesting_start_date)) / (30 * 24 * 60 * 60 * 1000))
        : 0;
      const tokensUnlocked = inv.tge_amount + 
        Math.min(inv.vesting_amount, (inv.vesting_amount / (inv.vesting_duration_months || 1)) * monthsElapsed);
      const claimable = tokensUnlocked - (inv.tokens_claimed || 0);

      if (claimable > 0) {
        try {
          await base44.functions.invoke('claimVestingTokens', {
            investment_id: inv.id
          });
          successCount++;
          console.log(`✅ Claimed for ${inv.investor_name}`);
        } catch (error) {
          failCount++;
          console.error(`❌ Failed to claim for ${inv.investor_name}:`, error);
        }
      }
    }

    setClaimingAll(false);
    queryClient.invalidateQueries(['investments']);
    alert(`Claim complete!\nSuccessful: ${successCount}\nFailed: ${failCount}`);
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center p-6">
        <Card className="theme-card border-white/10 max-w-md">
          <CardContent className="p-6 text-center">
            <Shield className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold theme-text mb-2">Access Denied</h2>
            <p className="theme-text-secondary">
              You need admin privileges to access investor management.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-bg p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold theme-text mb-2">Investor Management</h1>
            <p className="theme-text-secondary">Track investments, vesting schedules, and token distribution</p>
          </div>
          <div className="flex gap-3">
            {totalClaimable > 0 && (
              <Button 
                onClick={handleClaimAll}
                disabled={claimingAll}
                className="bg-green-600 hover:bg-green-700"
              >
                {claimingAll ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Claiming...
                  </>
                ) : (
                  <>
                    <TrendingUp className="w-5 h-5 mr-2" />
                    Claim All Available
                  </>
                )}
              </Button>
            )}
            <Button onClick={() => setShowAddModal(true)} className="gradient-primary">
              <Plus className="w-5 h-5 mr-2" />
              Add Investor
            </Button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">Total Investors</span>
                <Users className="w-4 h-4 text-purple-500" />
              </div>
              <p className="text-3xl font-bold theme-text">{totalInvestors}</p>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">Total Raised</span>
                <DollarSign className="w-4 h-4 text-green-500" />
              </div>
              <p className="text-3xl font-bold theme-text">${(totalRaised / 1000000).toFixed(2)}M</p>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">Tokens Allocated</span>
                <Coins className="w-4 h-4 text-yellow-500" />
              </div>
              <p className="text-3xl font-bold theme-text">{(totalTokensAllocated / 1000000).toFixed(0)}M</p>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">Tokens Claimed</span>
                <TrendingUp className="w-4 h-4 text-blue-500" />
              </div>
              <p className="text-3xl font-bold theme-text">{(totalClaimed / 1000000).toFixed(0)}M</p>
              <p className="text-xs theme-text-tertiary">
                {totalTokensAllocated > 0 ? ((totalClaimed / totalTokensAllocated) * 100).toFixed(1) : 0}% of total
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Claimable Alert */}
        {totalClaimable > 0 && (
          <Card className="bg-gradient-to-r from-green-900/30 to-emerald-900/30 border-green-500/30">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-green-400" />
                  </div>
                  <div>
                    <p className="font-bold text-green-300 text-lg">
                      {(totalClaimable / 1000000).toFixed(2)}M Tokens Ready to Claim
                    </p>
                    <p className="text-sm text-green-400/80">
                      Vesting tokens are now available for distribution to investors
                    </p>
                  </div>
                </div>
                <Button 
                  onClick={handleClaimAll}
                  disabled={claimingAll}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {claimingAll ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <TrendingUp className="w-5 h-5 mr-2" />
                      Claim All
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Filters */}
        <Card className="theme-card border-white/10">
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 theme-text-tertiary" />
                  <Input
                    placeholder="Search by name or wallet address..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-white/5 border-white/10"
                  />
                </div>
              </div>
              <div className="w-full md:w-64">
                <Select value={roundFilter} onValueChange={setRoundFilter}>
                  <SelectTrigger className="bg-white/5 border-white/10">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Filter by round" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Rounds</SelectItem>
                    {rounds.map(round => (
                      <SelectItem key={round.id} value={round.round_name}>
                        {round.round_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Investors List */}
        {isLoading ? (
          <div className="text-center py-12">
            <Loader2 className="w-12 h-12 animate-spin mx-auto theme-text-tertiary mb-4" />
            <p className="theme-text-tertiary">Loading investors...</p>
          </div>
        ) : filteredInvestments.length === 0 ? (
          <Card className="theme-card border-white/10">
            <CardContent className="p-12 text-center">
              <Users className="w-16 h-16 theme-text-tertiary mx-auto mb-4" />
              <h3 className="text-xl font-bold theme-text mb-2">
                {searchQuery || roundFilter !== "all" ? "No investors found" : "No investors yet"}
              </h3>
              <p className="theme-text-secondary mb-6">
                {searchQuery || roundFilter !== "all" 
                  ? "Try adjusting your filters"
                  : "Start by adding your first investor"}
              </p>
              {!searchQuery && roundFilter === "all" && (
                <Button onClick={() => setShowAddModal(true)} className="gradient-primary">
                  <Plus className="w-5 h-5 mr-2" />
                  Add First Investor
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {filteredInvestments.map((investment, index) => (
              <InvestorCard
                key={investment.id}
                investment={investment}
                onEdit={handleEdit}
                index={index}
              />
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <AddInvestorModal
        open={showAddModal}
        onClose={handleCloseModal}
        investor={editingInvestor}
        rounds={rounds}
      />
    </div>
  );
}