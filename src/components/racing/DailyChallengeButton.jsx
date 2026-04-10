import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trophy, Zap, Target, Clock, Coins, X } from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";

export default function DailyChallengeButton({ onStartChallenge }) {
  const base44 = useBackend();
  const [showModal, setShowModal] = useState(false);
  const [challenge, setChallenge] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState("");
  const [completed, setCompleted] = useState(false);
  const { connected } = useSolanaWallet();

  useEffect(() => {
    loadDailyChallenge();
  }, []);

  useEffect(() => {
    if (challenge) {
      const interval = setInterval(() => {
        const now = new Date();
        const end = new Date(challenge.expiresAt);
        const diff = end - now;
        
        if (diff <= 0) {
          setTimeRemaining("Expired");
          loadDailyChallenge();
        } else {
          const hours = Math.floor(diff / 3600000);
          const minutes = Math.floor((diff % 3600000) / 60000);
          setTimeRemaining(`${hours}h ${minutes}m`);
        }
      }, 1000);
      
      return () => clearInterval(interval);
    }
  }, [challenge]);

  const loadDailyChallenge = async () => {
    try {
      const user = await base44.auth.me();
      if (!user) return;

      // Check today's challenge
      const today = new Date().toISOString().split('T')[0];
      
      // Generate daily challenge (in real app, fetch from backend)
      const dailyChallenge = {
        id: `drift-${today}`,
        type: "drift",
        title: "Drift Master",
        description: "Accumulate 5,000 drift points in a single race",
        target: 5000,
        reward: 500,
        expiresAt: new Date(new Date().setHours(23, 59, 59, 999)),
      };
      
      setChallenge(dailyChallenge);
      
      // Check if completed (simplified)
      const completedKey = `challenge_completed_${today}`;
      const isCompleted = localStorage.getItem(completedKey) === "true";
      setCompleted(isCompleted);
    } catch (error) {
      console.error("Failed to load daily challenge:", error);
    }
  };

  const handleStartChallenge = () => {
    setShowModal(false);
    if (onStartChallenge) {
      onStartChallenge(challenge);
    }
  };

  if (!connected || !challenge) return null;

  return (
    <>
      {/* Floating Button */}
      <motion.div
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", duration: 0.8 }}
        className="relative"
      >
        <Button
          onClick={() => setShowModal(true)}
          size="lg"
          className={`relative ${
            completed 
              ? "bg-gradient-to-r from-green-600 to-emerald-600" 
              : "bg-gradient-to-r from-yellow-500 to-orange-500"
          } text-black font-bold shadow-2xl`}
          disabled={completed}
        >
          <Trophy className="w-5 h-5 mr-2" />
          Daily Challenge
          {!completed && (
            <Badge className="ml-2 bg-red-500 animate-pulse">
              {timeRemaining}
            </Badge>
          )}
        </Button>
        
        {/* Pulsing glow effect */}
        {!completed && (
          <motion.div
            animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0, 0.5] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="absolute inset-0 bg-yellow-500 rounded-lg blur-xl -z-10"
          />
        )}
      </motion.div>

      {/* Challenge Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-gradient-to-br from-gray-900 to-black border-2 border-yellow-500 rounded-2xl w-full max-w-md overflow-hidden"
            >
              <div className="relative bg-gradient-to-r from-yellow-500 to-orange-500 p-6">
                <Button
                  onClick={() => setShowModal(false)}
                  variant="ghost"
                  size="icon"
                  className="absolute top-2 right-2 text-black hover:bg-black/20"
                >
                  <X className="w-5 h-5" />
                </Button>
                
                <div className="flex items-center gap-3 mb-2">
                  <Trophy className="w-10 h-10 text-black" />
                  <div>
                    <h2 className="text-2xl font-bold text-black">Daily Challenge</h2>
                    <p className="text-sm text-black/80">Limited Time</p>
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-4">
                {/* Challenge Details */}
                <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                  <h3 className="text-xl font-bold text-white mb-2">{challenge.title}</h3>
                  <p className="text-gray-300 text-sm mb-4">{challenge.description}</p>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-black/40 rounded-lg p-3">
                      <Target className="w-5 h-5 text-cyan-400 mb-1" />
                      <p className="text-xs text-gray-400">Target</p>
                      <p className="text-lg font-bold text-white">{challenge.target.toLocaleString()} pts</p>
                    </div>
                    <div className="bg-black/40 rounded-lg p-3">
                      <Coins className="w-5 h-5 text-yellow-400 mb-1" />
                      <p className="text-xs text-gray-400">Reward</p>
                      <p className="text-lg font-bold text-yellow-400">+{challenge.reward} $BLOOM</p>
                    </div>
                  </div>
                </div>

                {/* Timer */}
                <div className="bg-red-900/20 rounded-lg p-3 border border-red-500/30">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-red-400" />
                    <p className="text-sm text-red-300">
                      <span className="font-semibold">Expires in:</span> {timeRemaining}
                    </p>
                  </div>
                </div>

                {/* Action Button */}
                {completed ? (
                  <div className="bg-green-900/20 rounded-lg p-4 border border-green-500/30 text-center">
                    <p className="text-green-400 font-semibold">✓ Challenge Completed!</p>
                    <p className="text-sm text-gray-400">Come back tomorrow for a new challenge</p>
                  </div>
                ) : (
                  <Button
                    onClick={handleStartChallenge}
                    className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 text-black font-bold text-lg py-6"
                  >
                    <Zap className="w-5 h-5 mr-2" />
                    Start Challenge
                  </Button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}