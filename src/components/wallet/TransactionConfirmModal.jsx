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
  AlertTriangle, 
  Check, 
  Loader2,
  ArrowRight,
  Info
} from "lucide-react";

export default function TransactionConfirmModal({ 
  isOpen, 
  onClose, 
  onConfirm,
  transactionDetails 
}) {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const {
    type = "transfer", // transfer, swap, mint, etc.
    from,
    to,
    amount,
    token = "SOL",
    networkFee = 0.000005,
    description,
    requiresPassword = true
  } = transactionDetails || {};

  const handleConfirm = async () => {
    if (requiresPassword && !password) {
      setError("Password required");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await onConfirm(password);
      setPassword("");
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setPassword("");
    setError("");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-400" />
            Confirm Transaction
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Transaction Type */}
          <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-3">
            <p className="text-xs text-purple-300 uppercase font-semibold mb-1">
              {type} Transaction
            </p>
            {description && (
              <p className="text-sm theme-text-secondary">{description}</p>
            )}
          </div>

          {/* Transaction Details */}
          <div className="bg-white/5 rounded-lg p-4 space-y-3">
            {/* From */}
            {from && (
              <div>
                <p className="text-xs theme-text-tertiary mb-1">From</p>
                <p className="text-sm font-mono theme-text break-all">{from}</p>
              </div>
            )}

            {/* Arrow */}
            {from && to && (
              <div className="flex justify-center">
                <ArrowRight className="w-5 h-5 text-purple-400" />
              </div>
            )}

            {/* To */}
            {to && (
              <div>
                <p className="text-xs theme-text-tertiary mb-1">To</p>
                <p className="text-sm font-mono theme-text break-all">{to}</p>
              </div>
            )}

            {/* Amount */}
            <div className="pt-2 border-t border-white/10">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm theme-text-secondary">Amount</span>
                <span className="text-lg font-bold theme-text">
                  {amount} {token}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs theme-text-tertiary">Network Fee</span>
                <span className="text-xs theme-text-secondary">
                  ~{networkFee} SOL
                </span>
              </div>
            </div>

            {/* Total */}
            <div className="pt-2 border-t border-white/10">
              <div className="flex justify-between items-center">
                <span className="font-semibold theme-text">Total Cost</span>
                <span className="font-bold text-lg theme-text">
                  {token === 'SOL' ? (parseFloat(amount) + networkFee).toFixed(6) : amount} {token}
                  {token !== 'SOL' && (
                    <span className="text-xs theme-text-tertiary ml-1">
                      + {networkFee} SOL
                    </span>
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Network Info */}
          <Alert className="bg-blue-500/10 border-blue-500/30">
            <Info className="w-4 h-4 text-blue-400" />
            <AlertDescription className="text-blue-200 text-sm">
              This transaction will be executed on Solana Mainnet.
            </AlertDescription>
          </Alert>

          {/* Password Input */}
          {requiresPassword && (
            <div>
              <label className="text-sm theme-text-secondary mb-2 block">
                Wallet Password
              </label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your wallet password"
                className="bg-white/5 border-white/10"
                autoFocus
                onKeyPress={(e) => e.key === 'Enter' && handleConfirm()}
              />
            </div>
          )}

          {/* Error */}
          {error && (
            <Alert className="bg-red-500/10 border-red-500/30">
              <AlertTriangle className="w-4 h-4 text-red-400" />
              <AlertDescription className="text-red-200">{error}</AlertDescription>
            </Alert>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={loading}
              className="flex-1 border-white/20"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirm}
              disabled={loading || (requiresPassword && !password)}
              className="flex-1 gradient-primary"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Confirming...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 mr-2" />
                  Confirm
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}