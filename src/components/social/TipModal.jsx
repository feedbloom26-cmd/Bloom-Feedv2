import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Coins, Loader2, AlertCircle } from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useSolanaWallet } from "@/components/wallet/SolanaWalletProvider";

export default function TipModal({ open, onClose, post, onSuccess }) {
  const base44 = useBackend();
  const [amount, setAmount] = useState(10);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);
  const { updateBloomBalance, publicKey } = useSolanaWallet();

  const quickAmounts = [5, 10, 25, 50, 100];

  const handleSendTip = async () => {
    if (amount <= 0) return;

    setIsSending(true);
    setError(null);

    try {
      const isAuth = await base44.auth.isAuthenticated();
      if (!isAuth) {
        setError("Please log in to send tips");
        setIsSending(false);
        return;
      }
      let user = null;
      try {
        user = await base44.auth.me();
      } catch (e) {
        setError("Could not load user. Please try again.");
        setIsSending(false);
        return;
      }
      
      // Check wallet connection
      if (!user.wallet_address) {
        setError("Please connect your Solana wallet to send tips");
        setIsSending(false);
        return;
      }

      // Check sufficient balance
      if ((user.bloom_balance || 0) < amount) {
        setError(`Insufficient $BLOOM balance. You have ${user.bloom_balance || 0} $BLOOM`);
        setIsSending(false);
        return;
      }

      // Get recipient wallet address
      const recipientWallet = post.creator;
      
      if (!recipientWallet) {
        setError("Recipient wallet address not found");
        setIsSending(false);
        return;
      }
      
      // Prevent tipping yourself
      if (recipientWallet === user.wallet_address) {
        setError("You cannot tip yourself!");
        setIsSending(false);
        return;
      }

      // Confirm transaction with MAINNET warning
      const confirmed = window.confirm(
        `💸 Send ${amount} $BLOOM Tip?\n\n` +
        `To: ${post.creator_name || "Creator"}\n` +
        `Wallet: ${recipientWallet.slice(0, 8)}...${recipientWallet.slice(-8)}\n\n` +
        `⚠️ MAINNET TRANSACTION\n` +
        `✨ Real blockchain transfer\n` +
        `✨ Platform covers gas fees\n\n` +
        `This will use real $BLOOM tokens.\n` +
        `Transaction is irreversible.\n\n` +
        `Continue?`
      );

      if (!confirmed) {
        setIsSending(false);
        return;
      }

      console.log('Sending tip via Solana mainnet...');

      // STEP 1: Transfer $BLOOM tokens on blockchain using direct fetch
      const token = localStorage.getItem('bloomfeed_token');
      const transferResponse = await fetch('/api/functions/transferBloomTokens', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          to_address: recipientWallet,
          amount: amount,
          is_internal: false,
        }),
      });
      const transferResult = await transferResponse.json();
      console.log('Transfer result:', transferResult);

      if (!transferResult.success) {
        throw new Error(transferResult.error || "Blockchain transfer failed");
      }

      // STEP 2: Deduct from sender's balance
      const currentBalance = user.bloom_balance || 0;
      const newBalance = Math.max(0, currentBalance - amount);
      console.log("Deducting from sender:", currentBalance, "->", newBalance);
      
      await base44.auth.updateMe({
        bloom_balance: newBalance,
      });

      // STEP 3: Update post tips in database via backend using direct fetch
      await fetch('/api/functions/updatePostTips', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          post_id: post.id,
          tip_amount: amount,
        }),
      });
      
      // Refresh the wallet balance in the UI
      if (publicKey) {
        updateBloomBalance(publicKey);
      }

      // Success with mainnet explorer
      const explorerUrl = transferResult.explorer_url || `https://solscan.io/tx/${transferResult.signature}`;
      
      alert(
        `✅ Tip Sent Successfully!\n\n` +
        `Amount: ${amount} $BLOOM\n` +
        `To: ${post.creator_name}\n` +
        `Network: Solana Mainnet\n` +
        `Tx: ${transferResult.signature?.slice(0, 16)}...\n\n` +
        `✨ Confirmed on blockchain\n` +
        `✨ Zero gas fees\n\n` +
        `View on Solscan:\n${explorerUrl}`
      );

      onSuccess?.();
      onClose();
      
    } catch (error) {
      console.error("Error sending tip:", error);
      setError(error.message || "Failed to send tip. Please try again.");
    }
    
    setIsSending(false);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <Coins className="w-6 h-6 text-yellow-400" />
            Send $BLOOM Tip (Mainnet)
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-gray-400">
            Support {post?.creator_name || "this creator"} by sending $BLOOM tokens on Solana mainnet
          </p>

          {/* Error Alert */}
          {error && (
            <Alert variant="destructive" className="bg-red-500/10 border-red-500/50">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Mainnet Warning */}
          <Alert className="bg-orange-500/10 border-orange-500/50">
            <AlertCircle className="h-4 w-4 text-orange-400" />
            <AlertDescription className="text-orange-200 text-sm">
              ⚠️ <strong>MAINNET</strong> - Real blockchain transaction • Irreversible • Platform covers gas fees
            </AlertDescription>
          </Alert>

          {/* Quick Amounts */}
          <div>
            <Label className="mb-2 block">Quick Select</Label>
            <div className="grid grid-cols-5 gap-2">
              {quickAmounts.map((val) => (
                <Button
                  key={val}
                  variant={amount === val ? "default" : "outline"}
                  onClick={() => setAmount(val)}
                  disabled={isSending}
                  className={amount === val ? "gradient-primary" : "border-white/20"}
                >
                  {val}
                </Button>
              ))}
            </div>
          </div>

          {/* Custom Amount */}
          <div>
            <Label htmlFor="amount">Custom Amount</Label>
            <Input
              id="amount"
              type="number"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              min="1"
              disabled={isSending}
              className="bg-white/5 border-white/10 text-white"
            />
            <p className="text-xs text-gray-400 mt-1">
              Minimum: 1 $BLOOM • Gas-free transfer
            </p>
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-3 pt-4">
            <Button 
              variant="outline" 
              onClick={onClose} 
              disabled={isSending}
              className="border-white/20"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSendTip}
              disabled={amount <= 0 || isSending}
              className="gradient-primary"
            >
              {isSending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Sending on blockchain...
                </>
              ) : (
                `Send ${amount} $BLOOM`
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}