import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Wallet, ExternalLink, Check, Sparkles } from "lucide-react";
import { useSolanaWallet } from "./SolanaWalletProvider";
import { useBackend } from "@/hooks/useBackend";

export default function WalletOnboarding() {
  const base44 = useBackend();
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const { connected, connectWallet, connecting, publicKey } = useSolanaWallet();
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [referralCode, setReferralCode] = useState('');

  // Check for referral code in URL on mount
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const ref = urlParams.get('ref');
    if (ref) {
      setReferralCode(ref);
      localStorage.setItem('referral_code', ref);
    } else {
      const savedRef = localStorage.getItem('referral_code');
      if (savedRef) setReferralCode(savedRef);
    }
  }, []);

  // Check every time component mounts or connected status changes
  useEffect(() => {
    checkOnboarding();
  }, [connected]); // Re-run when connection status changes

  // Also check periodically (every 2 seconds) for newly logged in users
  useEffect(() => {
    const interval = setInterval(() => {
      if (!connected && !dismissed) {
        checkOnboarding();
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [connected, dismissed]);

  const checkOnboarding = async () => {
    try {
      setChecking(true);
      const isAuth = await base44.auth.isAuthenticated();
      if (!isAuth) {
        setChecking(false);
        return;
      }
      
      let currentUser = null;
      try {
        currentUser = await base44.auth.me();
      } catch (e) {
        console.log('Could not get user for onboarding check');
        setChecking(false);
        return;
      }
      setUser(currentUser);

      console.log('Wallet Onboarding Check:', {
        userEmail: currentUser?.email,
        hasWallet: !!currentUser?.wallet_address,
        connected,
        dismissed
      });

      // Show onboarding if:
      // 1. User is logged in
      // 2. Wallet not connected
      // 3. User hasn't dismissed onboarding in this session
      const hasSeenOnboarding = localStorage.getItem('wallet_onboarding_dismissed');
      
      // Show modal if not connected AND (no wallet saved OR haven't dismissed)
      if (currentUser && !connected && !dismissed) {
        // If they have a wallet but aren't connected, clear the dismissed flag
        // This handles browser refresh / cache clear cases
        if (currentUser.wallet_address && hasSeenOnboarding) {
          localStorage.removeItem('wallet_onboarding_dismissed');
        }
        
        // Show modal if they haven't explicitly dismissed it this session
        if (!hasSeenOnboarding || currentUser.wallet_address) {
          console.log('✅ Showing wallet connection prompt');
          setTimeout(() => {
            setOpen(true);
          }, 1000);
        }
      } else {
        console.log('❌ Not showing wallet onboarding:', {
          hasUser: !!currentUser,
          hasWallet: !!currentUser?.wallet_address,
          hasSeen: !!hasSeenOnboarding,
          dismissed,
          connected
        });
      }
    } catch (error) {
      console.log('User not logged in yet or error:', error.message);
      // User not logged in - this is normal, don't show modal
    } finally {
      setChecking(false);
    }
  };

  const handleDismiss = () => {
    console.log('User dismissed wallet onboarding');
    setDismissed(true);
    setOpen(false);
    localStorage.setItem('wallet_onboarding_dismissed', 'true');
  };

  const handleConnect = async () => {
    try {
      console.log('User clicked connect wallet');
      await connectWallet();
      
      // Skip user entity updates to avoid permission errors
      // Wallet address sync will happen during actual transactions
      if (referralCode) {
        localStorage.removeItem('referral_code');
      }
      
      setOpen(false);
    } catch (error) {
      console.error('Error connecting wallet:', error);
    }
  };

  // Don't show if already connected
  if (connected) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) {
        handleDismiss();
      }
    }}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-center mb-4">
            Welcome to BloomFeed! 🎉
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Hero Section */}
          <div className="text-center">
            <div className="w-20 h-20 gradient-primary rounded-full flex items-center justify-center mx-auto mb-4 glow-border">
              <Wallet className="w-10 h-10 text-white" />
            </div>
            <p className="text-gray-400 text-lg">
              {user?.wallet_address 
                ? "Reconnect your Phantom wallet to continue"
                : "Connect your Solana wallet to unlock the full BloomFeed experience"
              }
            </p>
          </div>

          {/* Benefits */}
          <div className="space-y-3">
            <div className="flex items-start gap-3 p-3 bg-purple-500/10 border border-purple-500/20 rounded-lg">
              <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <Check className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-white font-semibold">Earn $BLOOM Tokens</p>
                <p className="text-sm text-gray-400">Get rewarded for creating content</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 bg-purple-500/10 border border-purple-500/20 rounded-lg">
              <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <Check className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-white font-semibold">Trade & Collect NFTs</p>
                <p className="text-sm text-gray-400">Buy, sell, and showcase your collection</p>
              </div>
            </div>
          </div>

          {/* Don't have Phantom? */}
          <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
            <p className="text-sm text-white mb-2">
              <strong>Don't have Phantom wallet?</strong>
            </p>
            <a 
              href="https://phantom.app/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-sm text-purple-400 hover:text-purple-300 inline-flex items-center gap-1"
            >
              Download Phantom (Free) <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Actions */}
          <div className="space-y-3">
            <Button 
              onClick={handleConnect}
              disabled={connecting}
              className="w-full gradient-primary glow-border text-lg py-6"
            >
              {connecting ? (
                <>Connecting...</>
              ) : (
                <>
                  <Wallet className="w-5 h-5 mr-2" />
                  Connect Phantom Wallet
                </>
              )}
            </Button>

            <Button 
              variant="ghost" 
              onClick={handleDismiss}
              className="w-full text-gray-400 hover:text-white"
            >
              I'll do this later
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}