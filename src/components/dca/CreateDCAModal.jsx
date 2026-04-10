import React, { useState } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Lock } from "lucide-react";

export default function CreateDCAModal({ open, onClose, onSuccess }) {
  const base44 = useBackend();
  const [name, setName] = useState("");
  const [fromToken, setFromToken] = useState("So11111111111111111111111111111111111111112"); // SOL
  const [toToken, setToToken] = useState("5z3EqYQo9HiCEs3R84RCDMu2n7anpDMxRhdK8PSWmrRC"); // BLOOM
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState("daily");
  const [budget, setBudget] = useState("");
  const [password, setPassword] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(null);
  
  const { publicKey } = useSolanaWallet();

  const tokens = [
    { address: 'So11111111111111111111111111111111111111112', symbol: 'SOL' },
    { address: '5z3EqYQo9HiCEs3R84RCDMu2n7anpDMxRhdK8PSWmrRC', symbol: 'BLOOM' },
    { address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', symbol: 'USDC' },
    { address: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', symbol: 'USDT' },
  ];

  const handleCreate = async () => {
    if (!name || !amount || !budget || !password) {
      setError("Please fill in all fields");
      return;
    }

    if (parseFloat(amount) <= 0 || parseFloat(budget) <= 0) {
      setError("Amount and budget must be greater than 0");
      return;
    }

    if (parseFloat(amount) > parseFloat(budget)) {
      setError("Amount per purchase cannot exceed total budget");
      return;
    }

    setCreating(true);
    setError(null);

    try {
      const fromTokenData = tokens.find(t => t.address === fromToken);
      const toTokenData = tokens.find(t => t.address === toToken);

      // Calculate next purchase date based on frequency
      const now = new Date();
      const nextPurchase = new Date(now);
      switch (frequency) {
        case 'hourly':
          nextPurchase.setHours(now.getHours() + 1);
          break;
        case 'daily':
          nextPurchase.setDate(now.getDate() + 1);
          break;
        case 'weekly':
          nextPurchase.setDate(now.getDate() + 7);
          break;
        case 'biweekly':
          nextPurchase.setDate(now.getDate() + 14);
          break;
        case 'monthly':
          nextPurchase.setMonth(now.getMonth() + 1);
          break;
      }

      // Encrypt password (simple base64 for now - in production use proper encryption)
      const encryptedPassword = btoa(password);

      await base44.entities.DCASchedule.create({
        user_address: publicKey.toString(),
        schedule_name: name,
        from_token_address: fromToken,
        from_token_symbol: fromTokenData.symbol,
        to_token_address: toToken,
        to_token_symbol: toTokenData.symbol,
        amount_per_purchase: parseFloat(amount),
        frequency: frequency,
        total_budget: parseFloat(budget),
        next_purchase_date: nextPurchase.toISOString(),
        encrypted_trading_password: encryptedPassword,
        is_active: true,
        budget_spent: 0,
        purchases_made: 0,
        total_tokens_acquired: 0,
        average_price: 0,
        slippage_tolerance: 100,
      });

      onSuccess();
      onClose();
      
      // Reset form
      setName("");
      setAmount("");
      setBudget("");
      setPassword("");
      setError(null);
    } catch (err) {
      console.error("Error creating DCA schedule:", err);
      setError(err.message || "Failed to create schedule");
    } finally {
      setCreating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="theme-card max-w-md p-0 gap-0 max-h-[85vh] flex flex-col !fixed !top-[50%] !left-[50%] !-translate-x-1/2 !-translate-y-1/2 !transform">
        <DialogHeader className="px-6 pt-4 pb-3 border-b border-white/10 flex-shrink-0">
          <DialogTitle className="theme-text">Create DCA Schedule</DialogTitle>
        </DialogHeader>

        <div className="px-6 py-3 space-y-3 overflow-y-auto flex-1">
          <div>
            <Label className="theme-text-secondary">Schedule Name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Daily SOL Purchase"
              className="bg-white/5 border-white/10 mt-1 theme-text"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="theme-text-secondary">From Token</Label>
              <Select value={fromToken} onValueChange={setFromToken}>
                <SelectTrigger className="bg-white/5 border-white/10 mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="theme-card">
                  {tokens.map(token => (
                    <SelectItem key={token.address} value={token.address}>
                      {token.symbol}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="theme-text-secondary">To Token</Label>
              <Select value={toToken} onValueChange={setToToken}>
                <SelectTrigger className="bg-white/5 border-white/10 mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="theme-card">
                  {tokens.map(token => (
                    <SelectItem key={token.address} value={token.address}>
                      {token.symbol}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label className="theme-text-secondary">Amount Per Purchase</Label>
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.01"
              step="0.01"
              className="bg-white/5 border-white/10 mt-1 theme-text"
            />
          </div>

          <div>
            <Label className="theme-text-secondary">Frequency</Label>
            <Select value={frequency} onValueChange={setFrequency}>
              <SelectTrigger className="bg-white/5 border-white/10 mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="theme-card">
                <SelectItem value="hourly">Every Hour</SelectItem>
                <SelectItem value="daily">Daily</SelectItem>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="biweekly">Every 2 Weeks</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="theme-text-secondary">Total Budget</Label>
            <Input
              type="number"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="1.0"
              step="0.1"
              className="bg-white/5 border-white/10 mt-1 theme-text"
            />
            <p className="text-xs theme-text-tertiary mt-1">
              Approx. {budget && amount ? Math.floor(parseFloat(budget) / parseFloat(amount)) : 0} purchases
            </p>
          </div>

          <div>
            <Label className="theme-text-secondary flex items-center gap-2">
              <Lock className="w-3 h-3" />
              Trading Password (In-App Wallet)
            </Label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your in-app wallet password"
              className="bg-white/5 border-white/10 mt-1 theme-text"
              autoComplete="off"
            />
            <p className="text-xs theme-text-tertiary mt-1">
              Required to authorize automated purchases
            </p>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>

        <div className="px-6 py-3 border-t border-white/10 bg-white/5 flex-shrink-0">
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={creating}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              disabled={creating}
              className="flex-1 gradient-primary"
            >
              {creating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                'Create Schedule'
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}