import React, { useState } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2 } from "lucide-react";

export default function AddWalletModal({ open, onClose, onSuccess }) {
  const base44 = useBackend();
  const [address, setAddress] = useState("");
  const [label, setLabel] = useState("");
  const [walletType, setWalletType] = useState("personal");
  const [color, setColor] = useState("#A855F7");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState(null);
  
  const { publicKey } = useSolanaWallet();

  const colors = [
    "#A855F7", "#EC4899", "#F59E0B", "#10B981", "#3B82F6", 
    "#8B5CF6", "#EF4444", "#14B8A6", "#F97316", "#06B6D4"
  ];

  const handleAdd = async () => {
    if (!address || !label) {
      setError("Please enter wallet address and label");
      return;
    }

    // Basic Solana address validation
    if (address.length < 32 || address.length > 44) {
      setError("Invalid Solana wallet address");
      return;
    }

    setAdding(true);
    setError(null);

    try {
      await base44.entities.WatchedWallet.create({
        user_address: publicKey.toString(),
        watched_wallet_address: address,
        wallet_label: label,
        wallet_type: walletType,
        color: color,
        is_primary: false,
        cached_sol_balance: 0,
        cached_total_value_usd: 0,
      });

      onSuccess();
      
      // Reset form
      setAddress("");
      setLabel("");
      setWalletType("personal");
      setColor("#A855F7");
      setError(null);
    } catch (err) {
      console.error("Error adding wallet:", err);
      setError(err.message || "Failed to add wallet");
    } finally {
      setAdding(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="theme-card max-w-md">
        <DialogHeader>
          <DialogTitle className="theme-text">Add Wallet to Track</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          <div>
            <Label className="theme-text-secondary">Wallet Address</Label>
            <Input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Enter Solana wallet address"
              className="bg-white/5 border-white/10 mt-1 font-mono text-sm"
            />
          </div>

          <div>
            <Label className="theme-text-secondary">Label</Label>
            <Input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g., Trading Wallet, Cold Storage"
              className="bg-white/5 border-white/10 mt-1"
            />
          </div>

          <div>
            <Label className="theme-text-secondary">Wallet Type</Label>
            <Select value={walletType} onValueChange={setWalletType}>
              <SelectTrigger className="bg-white/5 border-white/10 mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="theme-card">
                <SelectItem value="personal">Personal</SelectItem>
                <SelectItem value="trading">Trading</SelectItem>
                <SelectItem value="cold_storage">Cold Storage</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="theme-text-secondary">Color</Label>
            <div className="flex gap-2 mt-2">
              {colors.map(c => (
                <Button variant="ghost"
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full transition-all ${
                    color === c ? 'ring-2 ring-white scale-110' : 'hover:scale-110'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={adding}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAdd}
              disabled={adding}
              className="flex-1 gradient-primary"
            >
              {adding ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Adding...
                </>
              ) : (
                'Add Wallet'
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}