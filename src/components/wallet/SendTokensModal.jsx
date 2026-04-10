import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { 
  Send, 
  Loader2, 
  AlertTriangle,
  Check,
  ExternalLink
} from "lucide-react";
import { useSolanaWallet } from "./SolanaWalletProvider";

export default function SendTokensModal({ isOpen, onClose }) {
  const { publicKey, balance: contextBalance, walletType, updateBalance, refreshInAppBalance } = useSolanaWallet();
  const [displayBalance, setDisplayBalance] = useState(contextBalance || "0.0000");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);

  // Refresh balance when modal opens
  React.useEffect(() => {
    if (isOpen && walletType === 'inapp' && refreshInAppBalance) {
      refreshInAppBalance().then(() => {
        // Update display after refresh
        setTimeout(() => {
          setDisplayBalance(contextBalance || "0.0000");
        }, 500);
      });
    } else {
      setDisplayBalance(contextBalance || "0.0000");
    }
  }, [isOpen, walletType, refreshInAppBalance, contextBalance]);

  const handleSend = async () => {
    if (!recipientAddress || !amount) {
      setError("Please fill in all fields");
      return;
    }

    const sendAmount = parseFloat(amount);
    if (isNaN(sendAmount) || sendAmount <= 0) {
      setError("Please enter a valid amount");
      return;
    }

    if (sendAmount > parseFloat(displayBalance)) {
      setError("Insufficient balance");
      return;
    }

    if (walletType === 'inapp' && !password) {
      setError("Please enter your wallet password");
      return;
    }

    // Validate Solana address format
    if (recipientAddress.length < 32 || recipientAddress.length > 44) {
      setError("Invalid Solana address");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess(null);

    try {
      // Use direct fetch to bypass SDK and avoid User permission issues
      const token = localStorage.getItem('bloomfeed_token');
      const response = await fetch('/api/functions/sendSolTokens', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          toAddress: recipientAddress,
          amount: sendAmount,
          password: walletType === 'inapp' ? password : undefined
        }),
      });
      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || "Transaction failed");
      }

      setSuccess({
        signature: data.signature,
        amount: sendAmount,
        to: recipientAddress
      });

      // Refresh balance
      if (walletType === 'inapp' && refreshInAppBalance) {
        await refreshInAppBalance();
      } else if (updateBalance) {
        updateBalance(publicKey);
      }

      // Reset form
      setRecipientAddress("");
      setAmount("");
      setPassword("");

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setRecipientAddress("");
    setAmount("");
    setPassword("");
    setError("");
    setSuccess(null);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="w-5 h-5 text-purple-400" />
            Send SOL
          </DialogTitle>
        </DialogHeader>

        {success ? (
          <div className="space-y-4 py-4">
            <div className="text-center">
              <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check className="w-8 h-8 text-green-400" />
              </div>
              <h3 className="text-xl font-bold text-green-400 mb-2">Transaction Sent!</h3>
              <p className="theme-text-secondary">
                {success.amount} SOL sent successfully
              </p>
            </div>

            <div className="bg-white/5 rounded-lg p-3 space-y-2">
              <div>
                <p className="text-xs theme-text-tertiary">To</p>
                <p className="text-sm font-mono theme-text break-all">{success.to}</p>
              </div>
              <div>
                <p className="text-xs theme-text-tertiary">Transaction</p>
                <a 
                  href={`https://solscan.io/tx/${success.signature}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-purple-400 hover:underline flex items-center gap-1"
                >
                  View on Solscan <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            <Button onClick={handleClose} className="w-full">
              Done
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-white/5 rounded-lg p-3">
              <p className="text-xs theme-text-tertiary mb-1">Available Balance</p>
              <p className="text-2xl font-bold theme-text">{displayBalance} SOL</p>
            </div>

            <div>
              <label className="text-sm theme-text-secondary mb-2 block">Recipient Address</label>
              <Input
                value={recipientAddress}
                onChange={(e) => setRecipientAddress(e.target.value)}
                placeholder="Enter Solana wallet address"
                className="bg-white/5 border-white/10 font-mono text-sm"
              />
            </div>

            <div>
              <label className="text-sm theme-text-secondary mb-2 block">Amount (SOL)</label>
              <div className="relative">
                <Input
                  type="number"
                  step="0.001"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.0"
                  className="bg-white/5 border-white/10 pr-16"
                />
                <Button variant="ghost"
                  onClick={() => setAmount(displayBalance)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-purple-400 hover:text-purple-300"
                >
                  MAX
                </Button>
              </div>
            </div>

            {walletType === 'inapp' && (
              <div>
                <label className="text-sm theme-text-secondary mb-2 block">Wallet Password</label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your wallet password"
                  className="bg-white/5 border-white/10"
                />
              </div>
            )}

            {walletType === 'phantom' && (
              <Alert className="bg-blue-500/10 border-blue-500/30">
                <AlertDescription className="text-blue-200 text-sm">
                  You'll be prompted to confirm this transaction in Phantom wallet.
                </AlertDescription>
              </Alert>
            )}

            {error && (
              <Alert className="bg-red-500/10 border-red-500/30">
                <AlertTriangle className="w-4 h-4 text-red-400" />
                <AlertDescription className="text-red-200">{error}</AlertDescription>
              </Alert>
            )}

            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                onClick={handleClose}
                className="flex-1 border-white/20"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSend}
                disabled={loading || !recipientAddress || !amount}
                className="flex-1 gradient-primary"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Send SOL
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}