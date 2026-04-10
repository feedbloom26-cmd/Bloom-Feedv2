import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Fingerprint, Check, AlertTriangle, Loader2 } from "lucide-react";
import { useBiometricAuth } from "./useBiometricAuth";

export default function BiometricSetup({ isOpen, onClose, walletAddress }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { isAvailable, isEnabled, enableBiometric, disableBiometric } = useBiometricAuth();

  const handleEnable = async () => {
    setLoading(true);
    setError("");
    
    try {
      await enableBiometric(walletAddress);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDisable = () => {
    disableBiometric();
    onClose();
  };

  if (!isAvailable) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Fingerprint className="w-5 h-5 text-purple-400" />
              Biometric Authentication
            </DialogTitle>
          </DialogHeader>

          <Alert className="bg-yellow-500/10 border-yellow-500/30">
            <AlertTriangle className="w-4 h-4 text-yellow-400" />
            <AlertDescription className="text-yellow-200">
              Biometric authentication is not available on this device or browser.
            </AlertDescription>
          </Alert>

          <Button onClick={onClose} className="w-full" variant="outline">
            Close
          </Button>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Fingerprint className="w-5 h-5 text-purple-400" />
            Biometric Authentication
          </DialogTitle>
          <DialogDescription className="text-gray-400">
            {isEnabled 
              ? "Biometric authentication is currently enabled"
              : "Secure your wallet with Face ID or Touch ID"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {!isEnabled ? (
            <>
              <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4">
                <h3 className="font-semibold mb-2 text-white">Benefits</h3>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                    Quick and secure wallet access
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                    No need to remember passwords for daily use
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                    Your biometric data stays on your device
                  </li>
                </ul>
              </div>

              <Alert className="bg-blue-500/10 border-blue-500/30">
                <AlertDescription className="text-blue-200 text-sm">
                  You'll still need your password for sensitive operations like sending large amounts.
                </AlertDescription>
              </Alert>

              {error && (
                <Alert className="bg-red-500/10 border-red-500/30">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  <AlertDescription className="text-red-200">{error}</AlertDescription>
                </Alert>
              )}

              <Button
                onClick={handleEnable}
                disabled={loading}
                className="w-full gradient-primary py-6"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Setting up...
                  </>
                ) : (
                  <>
                    <Fingerprint className="w-5 h-5 mr-2" />
                    Enable Biometric Authentication
                  </>
                )}
              </Button>
            </>
          ) : (
            <>
              <Alert className="bg-green-500/10 border-green-500/30">
                <Check className="w-4 h-4 text-green-400" />
                <AlertDescription className="text-green-200">
                  Biometric authentication is active and protecting your wallet.
                </AlertDescription>
              </Alert>

              <Button
                onClick={handleDisable}
                variant="outline"
                className="w-full border-red-500/30 text-red-400 hover:bg-red-500/10"
              >
                Disable Biometric Authentication
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}