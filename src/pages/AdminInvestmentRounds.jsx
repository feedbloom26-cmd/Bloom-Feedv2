import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  Plus, 
  Edit, 
  Power,
  CheckCircle,
  XCircle,
  Coins,
  Shield,
  Trash2 
} from "lucide-react";
import { motion } from "framer-motion";

export default function AdminInvestmentRounds() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingRound, setEditingRound] = useState(null);

  const [formData, setFormData] = useState({
    round_name: "",
    round_type: "seed",
    token_amount: "",
    token_price: "",
    total_raise_target: "",
    tge_unlock_percentage: "",
    vesting_duration_months: "",
    icon: "🌱",
    supply_percentage: "",
  });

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

  const { data: rounds = [] } = useQuery({
    queryKey: ['investment-rounds-admin'],
    queryFn: async () => {
      const data = await base44.entities.InvestmentRound.list();
      return data;
    },
  });

  const createRoundMutation = useMutation({
    mutationFn: async (data) => {
      return await base44.entities.InvestmentRound.create({
        ...data,
        token_amount: parseFloat(data.token_amount),
        token_price: parseFloat(data.token_price),
        total_raise_target: parseFloat(data.total_raise_target),
        tge_unlock_percentage: parseFloat(data.tge_unlock_percentage),
        vesting_duration_months: parseInt(data.vesting_duration_months),
        supply_percentage: parseFloat(data.supply_percentage),
        amount_raised: 0,
        is_enabled: false,
        is_completed: false,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['investment-rounds-admin']);
      queryClient.invalidateQueries(['investment-rounds']);
      setShowCreateModal(false);
      resetForm();
    },
  });

  const updateRoundMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      return await base44.entities.InvestmentRound.update(id, {
        ...data,
        token_amount: parseFloat(data.token_amount),
        token_price: parseFloat(data.token_price),
        total_raise_target: parseFloat(data.total_raise_target),
        tge_unlock_percentage: parseFloat(data.tge_unlock_percentage),
        vesting_duration_months: parseInt(data.vesting_duration_months),
        supply_percentage: parseFloat(data.supply_percentage),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['investment-rounds-admin']);
      queryClient.invalidateQueries(['investment-rounds']);
      setEditingRound(null);
      resetForm();
    },
  });

  const toggleRoundMutation = useMutation({
    mutationFn: async ({ id, is_enabled }) => {
      return await base44.entities.InvestmentRound.update(id, { is_enabled });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['investment-rounds-admin']);
      queryClient.invalidateQueries(['investment-rounds']);
    },
  });

  const deleteRoundMutation = useMutation({
    mutationFn: async (id) => {
      return await base44.entities.InvestmentRound.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['investment-rounds-admin']);
      queryClient.invalidateQueries(['investment-rounds']);
    },
  });

  const resetForm = () => {
    setFormData({
      round_name: "",
      round_type: "seed",
      token_amount: "",
      token_price: "",
      total_raise_target: "",
      tge_unlock_percentage: "",
      vesting_duration_months: "",
      icon: "🌱",
      supply_percentage: "",
    });
  };

  const handleEdit = (round) => {
    setEditingRound(round);
    setFormData({
      round_name: round.round_name,
      round_type: round.round_type,
      token_amount: round.token_amount.toString(),
      token_price: round.token_price.toString(),
      total_raise_target: round.total_raise_target.toString(),
      tge_unlock_percentage: round.tge_unlock_percentage.toString(),
      vesting_duration_months: round.vesting_duration_months.toString(),
      icon: round.icon || "🌱",
      supply_percentage: round.supply_percentage.toString(),
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingRound) {
      updateRoundMutation.mutate({ id: editingRound.id, data: formData });
    } else {
      createRoundMutation.mutate(formData);
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center p-4">
        <Card className="theme-card border-white/10 max-w-md">
          <CardContent className="p-8 text-center">
            <Shield className="w-16 h-16 mx-auto mb-4 text-red-500" />
            <h2 className="text-2xl font-bold theme-text mb-2">Admin Access Required</h2>
            <p className="theme-text-secondary">You need admin privileges to access this page.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold theme-text">Manage Investment Rounds</h1>
            <p className="theme-text-secondary">Create and manage investment rounds</p>
          </div>
          <Button onClick={() => setShowCreateModal(true)} className="gradient-primary">
            <Plus className="w-4 h-4 mr-2" />
            Create Round
          </Button>
        </div>

        {/* Rounds List */}
        <div className="grid gap-6">
          {rounds.map((round, index) => (
            <motion.div
              key={round.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="theme-card border-white/10">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center text-2xl">
                        {round.icon}
                      </div>
                      <div>
                        <h3 className="text-xl font-bold theme-text">{round.round_name}</h3>
                        <p className="text-sm theme-text-tertiary">
                          {(round.token_amount / 1000000).toFixed(0)}M tokens @ ${round.token_price}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {round.is_enabled ? (
                        <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Open
                        </Badge>
                      ) : (
                        <Badge className="bg-gray-500/20 text-gray-300 border-gray-500/30">
                          <XCircle className="w-3 h-3 mr-1" />
                          Closed
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
                    <div>
                      <p className="text-xs theme-text-tertiary">Raised</p>
                      <p className="font-bold theme-text">${(round.amount_raised / 1000).toFixed(0)}K</p>
                    </div>
                    <div>
                      <p className="text-xs theme-text-tertiary">Target</p>
                      <p className="font-bold theme-text">${(round.total_raise_target / 1000).toFixed(0)}K</p>
                    </div>
                    <div>
                      <p className="text-xs theme-text-tertiary">TGE Unlock</p>
                      <p className="font-bold theme-text">{round.tge_unlock_percentage}%</p>
                    </div>
                    <div>
                      <p className="text-xs theme-text-tertiary">Vesting</p>
                      <p className="font-bold theme-text">{round.vesting_duration_months}mo</p>
                    </div>
                    <div>
                      <p className="text-xs theme-text-tertiary">Supply</p>
                      <p className="font-bold theme-text">{round.supply_percentage}%</p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={() => handleEdit(round)}
                      variant="outline"
                      size="sm"
                      className="border-white/20"
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Edit
                    </Button>
                    <Button
                      onClick={() => toggleRoundMutation.mutate({ 
                        id: round.id, 
                        is_enabled: !round.is_enabled 
                      })}
                      variant={round.is_enabled ? "destructive" : "default"}
                      size="sm"
                      className={!round.is_enabled && "gradient-primary"}
                    >
                      <Power className="w-4 h-4 mr-2" />
                      {round.is_enabled ? "Close Round" : "Open Round"}
                    </Button>
                    <Button
                      onClick={() => {
                        if (confirm(`Delete "${round.round_name}"? This cannot be undone.`)) {
                          deleteRoundMutation.mutate(round.id);
                        }
                      }}
                      variant="destructive"
                      size="sm"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}

          {rounds.length === 0 && (
            <Card className="theme-card border-white/10">
              <CardContent className="p-12 text-center">
                <Coins className="w-16 h-16 mx-auto mb-4 theme-text-tertiary" />
                <p className="theme-text-secondary">No investment rounds created yet</p>
                <Button onClick={() => setShowCreateModal(true)} className="mt-4 gradient-primary">
                  <Plus className="w-4 h-4 mr-2" />
                  Create First Round
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Create/Edit Modal */}
        <Dialog open={showCreateModal || !!editingRound} onOpenChange={(open) => {
          if (!open) {
            setShowCreateModal(false);
            setEditingRound(null);
            resetForm();
          }
        }}>
          <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold">
                {editingRound ? "Edit Investment Round" : "Create Investment Round"}
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Round Name</Label>
                  <Input
                    value={formData.round_name}
                    onChange={(e) => setFormData({ ...formData, round_name: e.target.value })}
                    placeholder="e.g., Seed Round"
                    required
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div>
                  <Label>Icon</Label>
                  <Input
                    value={formData.icon}
                    onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                    placeholder="🌱"
                    className="bg-white/5 border-white/10"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Token Amount</Label>
                  <Input
                    type="number"
                    value={formData.token_amount}
                    onChange={(e) => setFormData({ ...formData, token_amount: e.target.value })}
                    placeholder="300000000"
                    required
                    className="bg-white/5 border-white/10"
                  />
                  <p className="text-xs theme-text-tertiary mt-1">Total tokens for this round</p>
                </div>
                <div>
                  <Label>Token Price (USD)</Label>
                  <Input
                    type="number"
                    step="0.0001"
                    value={formData.token_price}
                    onChange={(e) => setFormData({ ...formData, token_price: e.target.value })}
                    placeholder="0.001"
                    required
                    className="bg-white/5 border-white/10"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Raise Target (USD)</Label>
                  <Input
                    type="number"
                    value={formData.total_raise_target}
                    onChange={(e) => setFormData({ ...formData, total_raise_target: e.target.value })}
                    placeholder="300000"
                    required
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div>
                  <Label>Supply %</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={formData.supply_percentage}
                    onChange={(e) => setFormData({ ...formData, supply_percentage: e.target.value })}
                    placeholder="3"
                    required
                    className="bg-white/5 border-white/10"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>TGE Unlock %</Label>
                  <Input
                    type="number"
                    value={formData.tge_unlock_percentage}
                    onChange={(e) => setFormData({ ...formData, tge_unlock_percentage: e.target.value })}
                    placeholder="40"
                    required
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div>
                  <Label>Vesting Duration (months)</Label>
                  <Input
                    type="number"
                    value={formData.vesting_duration_months}
                    onChange={(e) => setFormData({ ...formData, vesting_duration_months: e.target.value })}
                    placeholder="24"
                    required
                    className="bg-white/5 border-white/10"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowCreateModal(false);
                    setEditingRound(null);
                    resetForm();
                  }}
                  className="flex-1 border-white/20"
                >
                  Cancel
                </Button>
                <Button type="submit" className="flex-1 gradient-primary">
                  {editingRound ? "Update Round" : "Create Round"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}