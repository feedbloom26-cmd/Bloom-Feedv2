import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Coins, Loader2, CheckCircle, AlertCircle, RefreshCw } from "lucide-react";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";
import { motion, AnimatePresence } from "framer-motion";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useBackend } from "@/hooks/useBackend";

export default function ClaimRewardsButton() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [claiming, setClaiming] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [claimResult, setClaimResult] = useState(null);
  const { connected } = useSolanaWallet();

  useEffect(() => {
    if (connected) {
      loadUser();
      const interval = setInterval(loadUser, 10000);
      return () => clearInterval(interval);
    }
  }, [connected]);

  const loadUser = async () => {
    try {
      
      const isAuth = await base44.auth.isAuthenticated();
      if (!isAuth) return;
      
      const currentUser = await base44.auth.me();
      if (currentUser) {
        setUser(currentUser);
      }
    } catch (error) {
      console.error("Error loading user:", error);
    }
  };

  const handleClaim = async () => {
    const pendingAmount = user?.pending_bloom || 0;
    
    if (pendingAmount < 1) {
      alert("No rewards to claim. Minimum 1 $BLOOM required.");
      return;
    }

    if (!user?.wallet_address) {
      alert("Please connect your Solana wallet first to claim rewards.");
      return;
    }

    setClaiming(true);
    setClaimResult(null);

    try {
      console.log(`💰 Claiming ${pendingAmount} $BLOOM...`);
      console.log(`📍 User wallet address:`, user.wallet_address);
      console.log(`📍 User email:`, user.email);

      // Use base44 SDK to call the function (handles auth automatically)
      

      const response = await base44.functions.invoke('transferBloomTokens', {
        to_address: user.wallet_address,
        amount: pendingAmount,
      });

      console.log('📦 Full Response:', response);
      const result = response.data;
      console.log('📦 Result Data:', result);

      if (!result.success) {
        throw new Error(result.error || "Claim failed");
      }

      console.log('✅ Claim successful:', result.signature);

      setClaimResult({
        success: true,
        amount: pendingAmount,
        signature: result.signature,
        explorer_url: result.explorer_url,
      });

      // Refresh user data after 2 seconds
      setTimeout(() => {
        loadUser();
      }, 2000);

    } catch (error) {
    console.error("❌ Claim error:", error);
    console.error("❌ Error response data:", error.response?.data);

    setClaimResult({
    success: false,
    error: error.response?.data?.error || error.message || "Failed to claim rewards",
    });

      // Reload user to get correct state from database
      setTimeout(() => {
        loadUser();
      }, 1000);
    } finally {
      setClaiming(false);
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setClaimResult(null);
    loadUser(); // Refresh on close
  };

  const pendingRewards = user?.pending_bloom || 0;

  if (!connected || !user || pendingRewards === 0) {
    return null;
  }

  return (
    <>
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative">
        {pendingRewards >= 10 && (
          <div className="absolute inset-0 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-lg blur-xl opacity-50 animate-pulse" />
        )}
        
        <Button
          onClick={() => setShowModal(true)}
          disabled={claiming}
          className="relative gradient-primary flex items-center gap-2 shadow-lg"
        >
          <Coins className="w-5 h-5" />
          <span className="font-bold">Claim {pendingRewards.toFixed(2)} $BLOOM</span>
        </Button>
      </motion.div>

      <Dialog open={showModal} onOpenChange={handleCloseModal}>
        <DialogContent className="bg-[#15161A] border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold flex items-center gap-2">
              <Coins className="w-6 h-6 text-yellow-400" />
              Claim Your Rewards
            </DialogTitle>
            <DialogDescription className="text-gray-400">
              Withdraw your earned $BLOOM tokens to your wallet
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Amount Display */}
            <div className="bg-gradient-to-r from-yellow-900/30 to-orange-900/30 border border-yellow-500/30 rounded-lg p-6 text-center">
              <p className="text-sm text-gray-400 mb-2">Available to Claim</p>
              <p className="text-5xl font-bold text-yellow-300 mb-2">{pendingRewards.toFixed(2)}</p>
              <p className="text-sm text-gray-400">$BLOOM Tokens</p>
            </div>

            {/* Gas Fee Notice */}
            <Alert className="bg-yellow-500/10 border-yellow-500/30">
              <AlertCircle className="w-4 h-4 text-yellow-400" />
              <AlertDescription className="text-yellow-200 text-sm">
                <strong>Note:</strong> Gas fee paid by platform. You receive the full amount!
              </AlertDescription>
            </Alert>

            {/* Result Display */}
            <AnimatePresence>
              {claimResult && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }} 
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  {claimResult.success ? (
                    <Alert className="bg-green-500/10 border-green-500/30">
                      <CheckCircle className="w-4 h-4 text-green-400" />
                      <AlertDescription className="text-green-200 text-sm">
                        <strong>✅ Success!</strong> Claimed {claimResult.amount} $BLOOM
                        <br />
                        <a 
                          href={claimResult.explorer_url} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="text-green-300 underline mt-2 block hover:text-green-200"
                        >
                          View on Solscan →
                        </a>
                      </AlertDescription>
                    </Alert>
                  ) : (
                    <Alert className="bg-red-500/10 border-red-500/30">
                      <AlertCircle className="w-4 h-4 text-red-400" />
                      <AlertDescription className="text-red-200 text-sm">
                        <strong>❌ Failed:</strong> {claimResult.error}
                        <br />
                        <span className="text-xs text-red-300 mt-1 block">
                          Your rewards are safe. Try again or contact support.
                        </span>
                      </AlertDescription>
                    </Alert>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              <Button 
                variant="outline" 
                onClick={handleCloseModal}
                disabled={claiming} 
                className="flex-1 border-white/20"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleClaim} 
                disabled={claiming || claimResult?.success} 
                className="flex-1 gradient-primary"
              >
                {claiming ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : claimResult?.success ? (
                  <>
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Claimed!
                  </>
                ) : (
                  <>
                    <Coins className="w-4 h-4 mr-2" />
                    Claim Now
                  </>
                )}
              </Button>
            </div>

            {/* Balance Info */}
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/10">
              <div className="text-center">
                <p className="text-sm text-gray-400">Wallet Balance</p>
                <p className="text-xl font-bold">{(user?.bloom_balance || 0).toFixed(2)}</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-400">Total Earned</p>
                <p className="text-xl font-bold">{(user?.total_earned || 0).toFixed(2)}</p>
              </div>
            </div>

            {/* Refresh Button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={loadUser}
              className="w-full text-gray-400 hover:text-white"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh Balance
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}