import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { 
  PieChart, 
  RefreshCw, 
  Plus,
  Trash2,
  Loader2,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Play
} from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";

const COMMON_TOKENS = [
  { address: 'So11111111111111111111111111111111111111112', symbol: 'SOL' },
  { address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', symbol: 'USDC' },
  { address: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', symbol: 'USDT' },
];

export default function PortfolioRebalancer({ userAddress, userName }) {
  const base44 = useBackend();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [strategyName, setStrategyName] = useState("");
  const [allocations, setAllocations] = useState([
    { token_address: COMMON_TOKENS[0].address, token_symbol: 'SOL', target_percent: 50 },
    { token_address: COMMON_TOKENS[1].address, token_symbol: 'USDC', target_percent: 50 }
  ]);
  const [threshold, setThreshold] = useState(5);
  const [frequency, setFrequency] = useState("weekly");
  const [rebalancePreview, setRebalancePreview] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const queryClient = useQueryClient();

  // Fetch user's rebalance strategies
  const { data: strategies = [], isLoading } = useQuery({
    queryKey: ['portfolio-rebalance', userAddress],
    queryFn: async () => {
      return await base44.entities.PortfolioRebalance.filter({
        user_address: userAddress
      }, '-created_date');
    },
    enabled: !!userAddress
  });

  // Create strategy
  const createStrategyMutation = useMutation({
    mutationFn: async (data) => {
      await base44.entities.PortfolioRebalance.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['portfolio-rebalance']);
      setShowCreateModal(false);
      resetForm();
    }
  });

  // Delete strategy
  const deleteStrategyMutation = useMutation({
    mutationFn: async (id) => {
      await base44.entities.PortfolioRebalance.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['portfolio-rebalance']);
    }
  });

  const resetForm = () => {
    setStrategyName("");
    setAllocations([
      { token_address: COMMON_TOKENS[0].address, token_symbol: 'SOL', target_percent: 50 },
      { token_address: COMMON_TOKENS[1].address, token_symbol: 'USDC', target_percent: 50 }
    ]);
    setThreshold(5);
    setFrequency("weekly");
  };

  const addAllocation = () => {
    setAllocations([...allocations, { 
      token_address: '', 
      token_symbol: '', 
      target_percent: 0 
    }]);
  };

  const removeAllocation = (index) => {
    setAllocations(allocations.filter((_, i) => i !== index));
  };

  const updateAllocation = (index, field, value) => {
    const updated = [...allocations];
    updated[index][field] = value;
    
    // Auto-fill symbol for common tokens
    if (field === 'token_address') {
      const token = COMMON_TOKENS.find(t => t.address === value);
      if (token) {
        updated[index].token_symbol = token.symbol;
      }
    }
    
    setAllocations(updated);
  };

  const totalAllocation = allocations.reduce((sum, a) => sum + (a.target_percent || 0), 0);

  const handleCreateStrategy = () => {
    if (!strategyName || totalAllocation !== 100) return;

    createStrategyMutation.mutate({
      user_address: userAddress,
      user_name: userName,
      name: strategyName,
      target_allocations: allocations,
      rebalance_threshold: threshold,
      rebalance_frequency: frequency,
      is_active: true
    });
  };

  const handlePreviewRebalance = async (strategyId) => {
    setLoadingPreview(true);
    try {
      const { data } = await base44.functions.invoke('rebalancePortfolio', {
        rebalanceId: strategyId,
        dryRun: true
      });
      setRebalancePreview(data);
    } catch (err) {
      console.error('Preview error:', err);
    } finally {
      setLoadingPreview(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="theme-card border-white/10">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-white">
            <PieChart className="w-5 h-5 text-purple-400" />
            Portfolio Rebalancing
          </CardTitle>
          <Button onClick={() => setShowCreateModal(true)} className="gradient-primary">
            <Plus className="w-4 h-4 mr-2" />
            New Strategy
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-purple-400" />
            </div>
          ) : strategies.length === 0 ? (
            <div className="text-center py-8">
              <PieChart className="w-12 h-12 text-gray-500 mx-auto mb-4" />
              <p className="theme-text-secondary">No rebalancing strategies</p>
              <p className="text-sm theme-text-tertiary mt-2">
                Create a strategy to automatically rebalance your portfolio
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {strategies.map((strategy) => (
                <motion.div
                  key={strategy.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-white/5 rounded-lg p-4 border border-white/10"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="font-semibold text-white">{strategy.name}</p>
                      <p className="text-xs theme-text-tertiary">
                        Threshold: {strategy.rebalance_threshold}% • {strategy.rebalance_frequency}
                      </p>
                    </div>
                    <Badge className={strategy.is_active ? 'bg-green-500/20 text-green-300' : 'bg-gray-500/20 text-gray-300'}>
                      {strategy.is_active ? 'Active' : 'Paused'}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-3">
                    {strategy.target_allocations?.map((alloc, i) => (
                      <Badge key={i} className="bg-purple-500/20 text-purple-300">
                        {alloc.token_symbol}: {alloc.target_percent}%
                      </Badge>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={() => handlePreviewRebalance(strategy.id)}
                      variant="outline"
                      size="sm"
                      className="border-blue-500/30 text-blue-400"
                      disabled={loadingPreview}
                    >
                      {loadingPreview ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-1" />}
                      Preview
                    </Button>
                    <Button
                      onClick={() => {
                        if (confirm('Delete this strategy?')) {
                          deleteStrategyMutation.mutate(strategy.id);
                        }
                      }}
                      variant="outline"
                      size="sm"
                      className="border-red-500/30 text-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Rebalance Preview */}
      {rebalancePreview && (
        <Card className="theme-card border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <TrendingUp className="w-5 h-5 text-green-400" />
              Rebalance Preview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-white/5 rounded-lg p-4">
              <p className="text-lg font-bold text-white">
                Portfolio Value: ${rebalancePreview.portfolioValue}
              </p>
            </div>

            {rebalancePreview.currentAllocations && (
              <div>
                <p className="text-sm font-semibold text-white mb-2">Current Allocations</p>
                <div className="space-y-2">
                  {rebalancePreview.currentAllocations.map((alloc, i) => (
                    <div key={i} className="flex justify-between text-sm">
                      <span className="theme-text">{alloc.token}</span>
                      <span className="theme-text-secondary">
                        {alloc.percent}% (${alloc.usdValue})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {rebalancePreview.requiredTrades && rebalancePreview.requiredTrades.length > 0 ? (
              <div>
                <p className="text-sm font-semibold text-white mb-2">Required Trades</p>
                {rebalancePreview.requiredTrades.map((trade, i) => (
                  <div key={i} className={`flex justify-between text-sm p-2 rounded ${
                    trade.action === 'buy' ? 'bg-green-500/10' : 'bg-red-500/10'
                  }`}>
                    <span className={trade.action === 'buy' ? 'text-green-300' : 'text-red-300'}>
                      {trade.action.toUpperCase()} {trade.token_symbol}
                    </span>
                    <span className="theme-text">${trade.tradeValueUSD}</span>
                  </div>
                ))}
              </div>
            ) : (
              <Alert className="bg-green-500/10 border-green-500/30">
                <CheckCircle className="w-4 h-4 text-green-400" />
                <AlertDescription className="text-green-200">
                  Portfolio is balanced! No trades needed.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {/* Create Strategy Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PieChart className="w-5 h-5 text-purple-400" />
              Create Rebalancing Strategy
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="text-sm theme-text-secondary mb-2 block">Strategy Name *</label>
              <Input
                value={strategyName}
                onChange={(e) => setStrategyName(e.target.value)}
                placeholder="My Balanced Portfolio"
                className="bg-white/5 border-white/10"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm theme-text-secondary">Target Allocations</label>
                <Button onClick={addAllocation} variant="ghost" size="sm">
                  <Plus className="w-4 h-4 mr-1" /> Add Token
                </Button>
              </div>

              <div className="space-y-3">
                {allocations.map((alloc, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <select
                      value={alloc.token_address}
                      onChange={(e) => updateAllocation(i, 'token_address', e.target.value)}
                      className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white"
                    >
                      <option value="">Select token</option>
                      {COMMON_TOKENS.map((token) => (
                        <option key={token.address} value={token.address}>
                          {token.symbol}
                        </option>
                      ))}
                    </select>
                    <Input
                      type="number"
                      value={alloc.target_percent}
                      onChange={(e) => updateAllocation(i, 'target_percent', parseFloat(e.target.value) || 0)}
                      className="w-20 bg-white/5 border-white/10"
                      placeholder="%"
                    />
                    {allocations.length > 2 && (
                      <Button
                        onClick={() => removeAllocation(i)}
                        variant="ghost"
                        size="icon"
                        className="text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>

              <div className={`mt-2 text-sm ${totalAllocation === 100 ? 'text-green-400' : 'text-red-400'}`}>
                Total: {totalAllocation}% {totalAllocation !== 100 && '(must equal 100%)'}
              </div>
            </div>

            <div>
              <label className="text-sm theme-text-secondary mb-2 block">
                Rebalance Threshold: {threshold}%
              </label>
              <Slider
                value={[threshold]}
                onValueChange={([val]) => setThreshold(val)}
                max={20}
                min={1}
                step={1}
                className="py-4"
              />
              <p className="text-xs theme-text-tertiary">
                Rebalance when allocation drifts by more than {threshold}%
              </p>
            </div>

            <div>
              <label className="text-sm theme-text-secondary mb-2 block">Frequency</label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white"
              >
                <option value="manual">Manual Only</option>
                <option value="daily">Daily Check</option>
                <option value="weekly">Weekly Check</option>
                <option value="monthly">Monthly Check</option>
              </select>
            </div>

            <div className="flex gap-3 pt-4">
              <Button onClick={() => setShowCreateModal(false)} variant="outline" className="flex-1">
                Cancel
              </Button>
              <Button
                onClick={handleCreateStrategy}
                disabled={!strategyName || totalAllocation !== 100 || createStrategyMutation.isPending}
                className="flex-1 gradient-primary"
              >
                {createStrategyMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  'Create Strategy'
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}