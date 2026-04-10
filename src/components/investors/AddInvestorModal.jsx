import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Loader2, Edit } from "lucide-react";

export default function AddInvestorModal({ open, onClose, investor, rounds }) {
  const base44 = useBackend();
  const [formData, setFormData] = useState({
    investor_name: "",
    investor_address: "",
    round_id: "",
    round_name: "",
    amount_invested_usd: "",
    amount_invested_sol: "",
    tokens_allocated: "",
    transaction_signature: ""
  });

  const queryClient = useQueryClient();

  useEffect(() => {
    if (investor) {
      setFormData({
        investor_name: investor.investor_name || "",
        investor_address: investor.investor_address || "",
        round_id: investor.round_id || "",
        round_name: investor.round_name || "",
        amount_invested_usd: investor.amount_invested_usd || "",
        amount_invested_sol: investor.amount_invested_sol || "",
        tokens_allocated: investor.tokens_allocated || "",
        transaction_signature: investor.transaction_signature || ""
      });
    } else {
      resetForm();
    }
  }, [investor, open]);

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const selectedRound = rounds.find(r => r.id === data.round_id);
      
      const investmentData = {
        investor_name: data.investor_name,
        investor_address: data.investor_address,
        round_id: data.round_id,
        round_name: selectedRound?.round_name || data.round_name,
        amount_invested_usd: parseFloat(data.amount_invested_usd),
        amount_invested_sol: data.amount_invested_sol ? parseFloat(data.amount_invested_sol) : 0,
        tokens_allocated: parseFloat(data.tokens_allocated),
        tokens_claimed: 0,
        transaction_signature: data.transaction_signature || "",
        tge_amount: parseFloat(data.tokens_allocated) * (selectedRound?.tge_unlock_percentage || 0) / 100,
        vesting_amount: parseFloat(data.tokens_allocated) * (100 - (selectedRound?.tge_unlock_percentage || 0)) / 100,
        vesting_start_date: new Date().toISOString(),
        vesting_duration_months: selectedRound?.vesting_duration_months || 0
      };

      if (investor) {
        return await base44.entities.Investment.update(investor.id, investmentData);
      } else {
        return await base44.entities.Investment.create(investmentData);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['investments']);
      onClose();
      resetForm();
    }
  });

  const resetForm = () => {
    setFormData({
      investor_name: "",
      investor_address: "",
      round_id: "",
      round_name: "",
      amount_invested_usd: "",
      amount_invested_sol: "",
      tokens_allocated: "",
      transaction_signature: ""
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  const handleRoundChange = (roundId) => {
    const selectedRound = rounds.find(r => r.id === roundId);
    if (selectedRound) {
      setFormData({
        ...formData,
        round_id: roundId,
        round_name: selectedRound.round_name
      });
    }
  };

  const calculateTokens = () => {
    const selectedRound = rounds.find(r => r.id === formData.round_id);
    if (selectedRound && formData.amount_invested_usd) {
      const tokens = parseFloat(formData.amount_invested_usd) / selectedRound.token_price;
      setFormData({ ...formData, tokens_allocated: tokens.toString() });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            {investor ? <Edit className="w-6 h-6" /> : <Plus className="w-6 h-6" />}
            {investor ? "Edit Investor" : "Add New Investor"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label>Investor Name *</Label>
              <Input
                value={formData.investor_name}
                onChange={(e) => setFormData({ ...formData, investor_name: e.target.value })}
                placeholder="John Doe"
                required
                className="bg-white/5 border-white/10"
              />
            </div>
            <div>
              <Label>Wallet Address *</Label>
              <Input
                value={formData.investor_address}
                onChange={(e) => setFormData({ ...formData, investor_address: e.target.value })}
                placeholder="0x..."
                required
                className="bg-white/5 border-white/10"
              />
            </div>
          </div>

          <div>
            <Label>Investment Round *</Label>
            <Select 
              value={formData.round_id} 
              onValueChange={handleRoundChange}
              required
            >
              <SelectTrigger className="bg-white/5 border-white/10">
                <SelectValue placeholder="Select investment round" />
              </SelectTrigger>
              <SelectContent>
                {rounds.map(round => (
                  <SelectItem key={round.id} value={round.id}>
                    {round.round_name} - ${round.token_price} per token
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label>Amount Invested (USD) *</Label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  step="0.01"
                  value={formData.amount_invested_usd}
                  onChange={(e) => setFormData({ ...formData, amount_invested_usd: e.target.value })}
                  placeholder="10000"
                  required
                  className="bg-white/5 border-white/10"
                />
                <Button
                  type="button"
                  onClick={calculateTokens}
                  variant="outline"
                  className="border-white/20"
                  disabled={!formData.round_id || !formData.amount_invested_usd}
                >
                  Calculate
                </Button>
              </div>
            </div>
            <div>
              <Label>Amount Invested (SOL)</Label>
              <Input
                type="number"
                step="0.01"
                value={formData.amount_invested_sol}
                onChange={(e) => setFormData({ ...formData, amount_invested_sol: e.target.value })}
                placeholder="100"
                className="bg-white/5 border-white/10"
              />
            </div>
          </div>

          <div>
            <Label>Tokens Allocated *</Label>
            <Input
              type="number"
              step="1"
              value={formData.tokens_allocated}
              onChange={(e) => setFormData({ ...formData, tokens_allocated: e.target.value })}
              placeholder="20000000"
              required
              className="bg-white/5 border-white/10"
            />
            <p className="text-xs theme-text-tertiary mt-1">
              Total $BLOOM tokens allocated to this investor
            </p>
          </div>

          <div>
            <Label>Transaction Signature (Optional)</Label>
            <Input
              value={formData.transaction_signature}
              onChange={(e) => setFormData({ ...formData, transaction_signature: e.target.value })}
              placeholder="Transaction hash..."
              className="bg-white/5 border-white/10"
            />
          </div>

          {/* Vesting Preview */}
          {formData.round_id && formData.tokens_allocated && (
            <div className="bg-purple-500/10 border border-purple-500/20 rounded-lg p-4">
              <p className="text-sm font-semibold text-purple-300 mb-2">Vesting Preview</p>
              {(() => {
                const selectedRound = rounds.find(r => r.id === formData.round_id);
                const tgeAmount = parseFloat(formData.tokens_allocated || 0) * (selectedRound?.tge_unlock_percentage || 0) / 100;
                const vestingAmount = parseFloat(formData.tokens_allocated || 0) - tgeAmount;
                return (
                  <div className="space-y-1 text-sm theme-text-secondary">
                    <p>• TGE Unlock: {(tgeAmount / 1000000).toFixed(2)}M tokens ({selectedRound?.tge_unlock_percentage}%)</p>
                    <p>• Vesting: {(vestingAmount / 1000000).toFixed(2)}M tokens over {selectedRound?.vesting_duration_months} months</p>
                  </div>
                );
              })()}
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 border-white/20"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="flex-1 gradient-primary"
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {investor ? "Updating..." : "Adding..."}
                </>
              ) : (
                <>
                  {investor ? <Edit className="w-4 h-4 mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                  {investor ? "Update Investor" : "Add Investor"}
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}