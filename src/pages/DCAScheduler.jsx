import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, TrendingUp, Plus, Pause, Play, Trash2, DollarSign, Repeat } from "lucide-react";
import { useSolanaWallet } from "../components/wallet/SolanaWalletProvider";
import CreateDCAModal from "../components/dca/CreateDCAModal";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function DCAScheduler() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const { connected, publicKey } = useSolanaWallet();
  const queryClient = useQueryClient();

  useEffect(() => {
    loadUser();
  }, [connected]);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    } catch (error) {
      console.log("User not authenticated");
    }
  };

  const { data: schedules, isLoading } = useQuery({
    queryKey: ['dca-schedules', user?.wallet_address],
    queryFn: () => base44.entities.DCASchedule.filter({ 
      user_address: user?.wallet_address 
    }),
    enabled: !!user?.wallet_address,
    initialData: [],
  });

  const toggleScheduleMutation = useMutation({
    mutationFn: async ({ id, isActive }) => {
      return base44.entities.DCASchedule.update(id, { is_active: !isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dca-schedules'] });
    },
  });

  const deleteScheduleMutation = useMutation({
    mutationFn: async (id) => {
      return base44.entities.DCASchedule.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dca-schedules'] });
    },
  });

  const getFrequencyLabel = (freq) => {
    const labels = {
      hourly: "Every Hour",
      daily: "Daily",
      weekly: "Weekly",
      biweekly: "Every 2 Weeks",
      monthly: "Monthly"
    };
    return labels[freq] || freq;
  };

  const getNextPurchaseTime = (schedule) => {
    if (!schedule.next_purchase_date) return "Not scheduled";
    const date = new Date(schedule.next_purchase_date);
    const now = new Date();
    const diff = date - now;
    
    if (diff < 0) return "Pending execution";
    if (diff < 3600000) return `In ${Math.floor(diff / 60000)} minutes`;
    if (diff < 86400000) return `In ${Math.floor(diff / 3600000)} hours`;
    return `In ${Math.floor(diff / 86400000)} days`;
  };

  if (!connected) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center p-6">
        <Card className="theme-card max-w-md w-full">
          <CardContent className="p-8 text-center">
            <Calendar className="w-16 h-16 mx-auto mb-4 text-purple-500" />
            <h2 className="text-2xl font-bold theme-text mb-2">Dollar-Cost Averaging</h2>
            <p className="theme-text-secondary mb-6">
              Connect your wallet to set up automatic recurring token purchases
            </p>
            <Button className="gradient-primary">
              Connect Wallet
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold theme-text mb-2">Dollar-Cost Averaging</h1>
            <p className="theme-text-secondary">
              Automate your token purchases with scheduled recurring buys
            </p>
          </div>
          <Button
            onClick={() => setShowCreateModal(true)}
            className="gradient-primary"
          >
            <Plus className="w-4 h-4 mr-2" />
            New DCA Schedule
          </Button>
        </div>

        {/* Info Alert */}
        <Alert className="mb-6 bg-purple-500/10 border-purple-500/30">
          <TrendingUp className="w-4 h-4 text-purple-400" />
          <AlertDescription className="theme-text-secondary">
            DCA helps reduce the impact of volatility by spreading purchases over time. Perfect for long-term investing.
          </AlertDescription>
        </Alert>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Card className="theme-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 gradient-primary rounded-full flex items-center justify-center">
                  <Repeat className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm theme-text-tertiary">Active Schedules</p>
                  <p className="text-2xl font-bold theme-text">
                    {schedules.filter(s => s.is_active).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="theme-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-500/20 rounded-full flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-green-400" />
                </div>
                <div>
                  <p className="text-sm theme-text-tertiary">Total Invested</p>
                  <p className="text-2xl font-bold theme-text">
                    ${schedules.reduce((sum, s) => sum + (s.budget_spent || 0), 0).toFixed(2)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="theme-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-500/20 rounded-full flex items-center justify-center">
                  <Clock className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-sm theme-text-tertiary">Total Purchases</p>
                  <p className="text-2xl font-bold theme-text">
                    {schedules.reduce((sum, s) => sum + (s.purchases_made || 0), 0)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="theme-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-500/20 rounded-full flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <p className="text-sm theme-text-tertiary">Avg. Price</p>
                  <p className="text-2xl font-bold theme-text">
                    ${schedules.length > 0 
                      ? (schedules.reduce((sum, s) => sum + (s.average_price || 0), 0) / schedules.length).toFixed(2)
                      : '0.00'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Schedules List */}
        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full mx-auto"></div>
          </div>
        ) : schedules.length === 0 ? (
          <Card className="theme-card">
            <CardContent className="p-12 text-center">
              <Calendar className="w-16 h-16 mx-auto mb-4 theme-text-tertiary" />
              <h3 className="text-xl font-semibold theme-text mb-2">No DCA Schedules Yet</h3>
              <p className="theme-text-secondary mb-6">
                Create your first automated purchase schedule to start building your portfolio
              </p>
              <Button onClick={() => setShowCreateModal(true)} className="gradient-primary">
                <Plus className="w-4 h-4 mr-2" />
                Create First Schedule
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {schedules.map((schedule) => (
              <Card key={schedule.id} className="theme-card hover:shadow-lg transition-shadow">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        schedule.is_active ? 'gradient-primary' : 'bg-gray-500/20'
                      }`}>
                        <Repeat className="w-6 h-6" />
                      </div>
                      <div>
                        <CardTitle className="theme-text">{schedule.schedule_name}</CardTitle>
                        <p className="text-sm theme-text-secondary mt-1">
                          Buy {schedule.to_token_symbol} with {schedule.from_token_symbol}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={schedule.is_active ? 'bg-green-500' : 'bg-gray-500'}>
                        {schedule.is_active ? 'Active' : 'Paused'}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleScheduleMutation.mutate({ 
                          id: schedule.id, 
                          isActive: schedule.is_active 
                        })}
                      >
                        {schedule.is_active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          if (confirm('Delete this DCA schedule?')) {
                            deleteScheduleMutation.mutate(schedule.id);
                          }
                        }}
                        className="text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-6 gap-4">
                    <div>
                      <p className="text-xs theme-text-tertiary mb-1">Amount</p>
                      <p className="font-semibold theme-text">
                        {schedule.amount_per_purchase} {schedule.from_token_symbol}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs theme-text-tertiary mb-1">Frequency</p>
                      <p className="font-semibold theme-text">
                        {getFrequencyLabel(schedule.frequency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs theme-text-tertiary mb-1">Next Purchase</p>
                      <p className="font-semibold theme-text">
                        {getNextPurchaseTime(schedule)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs theme-text-tertiary mb-1">Budget</p>
                      <p className="font-semibold theme-text">
                        {schedule.budget_spent?.toFixed(2) || 0} / {schedule.total_budget}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs theme-text-tertiary mb-1">Purchases</p>
                      <p className="font-semibold theme-text">{schedule.purchases_made || 0}</p>
                    </div>
                    <div>
                      <p className="text-xs theme-text-tertiary mb-1">Avg Price</p>
                      <p className="font-semibold theme-text">
                        ${schedule.average_price?.toFixed(4) || '0.00'}
                      </p>
                    </div>
                  </div>
                  
                  {/* Progress Bar */}
                  <div className="mt-4">
                    <div className="w-full bg-white/10 rounded-full h-2">
                      <div
                        className="gradient-primary h-2 rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, ((schedule.budget_spent || 0) / schedule.total_budget) * 100)}%`
                        }}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <CreateDCAModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ['dca-schedules'] })}
      />
    </div>
  );
}