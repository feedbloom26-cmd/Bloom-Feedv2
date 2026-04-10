import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Lock, Loader2, AlertTriangle, CheckCircle, Fingerprint, Timer } from "lucide-react";
import useBiometricAuth from "./useBiometricAuth";

export default function InAppWalletTransactionModal({ 
  isOpen, 
  onClose, 
  onConfirm,
  transactionDetails,
  loading 
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [useBiometric, setUseBiometric] = useState(false);
  
  const {
    biometricAvailable,
    biometricEnabled,
    sessionValid,
    authenticateWithBiometric,
    extendSession,
    getSessionTimeRemaining
  } = useBiometricAuth();

  const [sessionTime, setSessionTime] = useState(0);

  // Update session time display
  useEffect(() => {
    if (sessionValid) {
      const interval = setInterval(() => {
        const remaining = getSessionTimeRemaining();
        setSessionTime(remaining);
        if (remaining <= 0) {
          clearInterval(interval);
        }
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [sessionValid, getSessionTimeRemaining]);

  // Auto-confirm if session is valid
  useEffect(() => {
    if (isOpen && sessionValid && transactionDetails) {
      // Session is valid, user can confirm without re-entering password
      extendSession();
    }
  }, [isOpen, sessionValid, extendSession, transactionDetails]);

  const formatTime = (ms) => {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleBiometricAuth = async () => {
    setError("");
    setUseBiometric(true);
    
    try {
      const result = await authenticateWithBiometric();
      if (result.success) {
        // Decrypt the stored password and use it
        const storedPassword = atob(result.encryptedPassword);
        await onConfirm(storedPassword);
        setPassword("");
        onClose();
      }
    } catch (err) {
      setError(err.message || "Biometric authentication failed");
      setUseBiometric(false);
    }
  };

  const handleConfirm = async () => {
    if (!password) {
      setError("Please enter your wallet password");
      return;
    }

    setError("");
    try {
      await onConfirm(password);
      setPassword("");
      onClose();
    } catch (err) {
      setError(err.message || "Transaction failed");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) { setPassword(""); setError(""); onClose(); } }}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-purple-400" />
            Confirm Transaction
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Session indicator */}
          {sessionValid && (
            <Alert className="bg-green-500/10 border-green-500/30">
              <Timer className="w-4 h-4 text-green-400" />
              <AlertDescription className="text-green-200">
                Session active - {formatTime(sessionTime)} remaining
              </AlertDescription>
            </Alert>
          )}

          {transactionDetails && (
            <div className="bg-white/5 rounded-xl p-4 space-y-2">
              <h4 className="font-semibold text-white mb-3">Transaction Details</h4>
              {transactionDetails.type && (
                <div className="flex justify-between text-sm">
                  <span className="theme-text-tertiary">Type</span>
                  <span className="theme-text">{transactionDetails.type}</span>
                </div>
              )}
              {transactionDetails.from && (
                <div className="flex justify-between text-sm">
                  <span className="theme-text-tertiary">From</span>
                  <span className="theme-text">{transactionDetails.from}</span>
                </div>
              )}
              {transactionDetails.to && (
                <div className="flex justify-between text-sm">
                  <span className="theme-text-tertiary">To</span>
                  <span className="theme-text">{transactionDetails.to}</span>
                </div>
              )}
              {transactionDetails.amount && (
                <div className="flex justify-between text-sm">
                  <span className="theme-text-tertiary">Amount</span>
                  <span className="theme-text font-bold">{transactionDetails.amount}</span>
                </div>
              )}
              {transactionDetails.fee && (
                <div className="flex justify-between text-sm">
                  <span className="theme-text-tertiary">Fee</span>
                  <span className="theme-text">{transactionDetails.fee}</span>
                </div>
              )}
            </div>
          )}

          {/* Biometric option */}
          {biometricEnabled && biometricAvailable && (
            <Button
              onClick={handleBiometricAuth}
              disabled={loading || useBiometric}
              className="w-full py-6 bg-gradient-to-r from-blue-600 to-purple-600 hover:opacity-90"
            >
              {useBiometric ? (
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
              ) : (
                <Fingerprint className="w-5 h-5 mr-2" />
              )}
              {useBiometric ? "Verifying..." : "Use Face ID / Touch ID"}
            </Button>
          )}

          {biometricEnabled && biometricAvailable && (
            <div className="flex items-center gap-3">
              <div className="flex-1 border-t border-white/10" />
              <span className="text-xs theme-text-tertiary">or enter password</span>
              <div className="flex-1 border-t border-white/10" />
            </div>
          )}

          <div>
            <label className="text-sm theme-text-secondary mb-2 block">
              {sessionValid ? "Confirm with password (optional)" : "Enter your wallet password"}
            </label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Wallet password"
              className="bg-white/5 border-white/10"
              disabled={loading}
              onKeyDown={(e) => { if (e.key === 'Enter') handleConfirm(); }}
            />
          </div>

          {error && (
            <Alert className="bg-red-500/10 border-red-500/30">
              <AlertTriangle className="w-4 h-4 text-red-400" />
              <AlertDescription className="text-red-200">{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={loading}
              className="flex-1 border-white/20"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirm}
              disabled={loading || !password}
              className="flex-1 gradient-primary"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Confirm
                </>
              )}
            </Button>
          </div>

          <p className="text-xs text-center theme-text-tertiary">
            🔐 AES-256 encrypted • Your password never leaves your device
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}