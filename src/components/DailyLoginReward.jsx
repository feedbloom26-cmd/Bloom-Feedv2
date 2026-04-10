import { Button } from "@/components/ui/button";
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Coins, Flame, X, Calendar } from "lucide-react";
import { useSolanaWallet } from "./wallet/SolanaWalletProvider";
import { useBackend } from "@/hooks/useBackend";

export default function DailyLoginReward() {
  const base44 = useBackend();
  const [showReward, setShowReward] = useState(false);
  const [rewardData, setRewardData] = useState(null);
  const { connected } = useSolanaWallet();

  useEffect(() => {
    if (connected) {
      checkAndAwardDailyLogin();
    }
  }, [connected]);

  const checkAndAwardDailyLogin = async () => {
    try {
      
      const isAuth = await base44.auth.isAuthenticated();
      if (!isAuth) return;
      
      const user = await base44.auth.me();
      if (!user || !user.wallet_address) return;

      const today = new Date().toISOString().split('T')[0];
      console.log('📅 Checking daily login for:', today);

      // Check daily login via SDK
      const { data } = await base44.functions.invoke('checkDailyLogin', {
        wallet_address: user.wallet_address,
        today: today,
      });
      
      if (!data.success) {
        console.error('❌ Daily login check failed:', data.error);
        return;
      }
      
      if (data.already_logged_in) {
        console.log('✅ User already logged in today');
        return;
      }

      const currentStreak = data.streak || 1;
      console.log('🔥 Current streak:', currentStreak);
      console.log('💰 Adding 1 $BLOOM to PENDING rewards...');
      
      // Add to PENDING rewards via SDK
      await base44.auth.updateMe({
        pending_bloom: (user.pending_bloom || 0) + 1,
        total_earned: (user.total_earned || 0) + 1,
      });

      console.log('✅ Daily login recorded');

      setRewardData({
        streak: currentStreak,
        earned: 1,
      });
      setShowReward(true);

      setTimeout(() => {
        setShowReward(false);
      }, 5000);

    } catch (error) {
      console.error('❌ Daily login error:', error);
    }
  };

  return (
    <AnimatePresence>
      {showReward && rewardData && (
        <motion.div
          initial={{ opacity: 0, y: -100, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -100, scale: 0.8 }}
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[100]"
        >
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-yellow-400 via-orange-500 to-pink-500 rounded-2xl blur-xl opacity-50" />
            
            <div className="relative bg-gradient-to-br from-yellow-900/90 to-orange-900/90 backdrop-blur-xl border-2 border-yellow-400/50 rounded-2xl p-6 shadow-2xl min-w-[320px]">
              <Button variant="ghost"
                onClick={() => setShowReward(false)}
                className="absolute top-2 right-2 text-white/60 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </Button>

              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                  <Coins className="w-8 h-8 text-white" />
                </div>

                <h3 className="text-2xl font-bold text-white mb-2">
                  Daily Login Reward! 🎉
                </h3>

                <div className="bg-black/30 rounded-xl p-4 mb-4">
                  <p className="text-4xl font-bold text-yellow-300 mb-1">
                    +{rewardData.earned} $BLOOM
                  </p>
                  <p className="text-sm text-yellow-100/80">Added to pending rewards</p>
                </div>

                <div className="flex items-center justify-center gap-2 text-white mb-2">
                  <Flame className="w-5 h-5 text-orange-400" />
                  <span className="font-semibold">
                    {rewardData.streak} Day Streak!
                  </span>
                </div>

                <p className="text-xs text-yellow-100/60">
                  Claim anytime from your profile! 💰
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}