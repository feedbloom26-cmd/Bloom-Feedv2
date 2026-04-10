import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Gift, Sparkles, Star, Crown, Loader2, Send, Heart } from "lucide-react";
import { useSolanaWallet } from "@/components/wallet/SolanaWalletProvider";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";

const DEFAULT_GIFTS = [
  { id: "heart", name: "Heart", icon: "❤️", price: 1, category: "basic", animation: "float" },
  { id: "fire", name: "Fire", icon: "🔥", price: 5, category: "basic", animation: "float" },
  { id: "star", name: "Star", icon: "⭐", price: 10, category: "basic", animation: "burst" },
  { id: "rocket", name: "Rocket", icon: "🚀", price: 25, category: "premium", animation: "float" },
  { id: "diamond", name: "Diamond", icon: "💎", price: 50, category: "premium", animation: "burst" },
  { id: "crown", name: "Crown", icon: "👑", price: 100, category: "premium", animation: "fireworks" },
  { id: "unicorn", name: "Unicorn", icon: "🦄", price: 250, category: "legendary", animation: "rain" },
  { id: "galaxy", name: "Galaxy", icon: "🌌", price: 500, category: "legendary", animation: "fireworks" },
  { id: "bloom", name: "Bloom Special", icon: "🌸", price: 1000, category: "legendary", animation: "fireworks" },
];

export default function GiftModal({ isOpen, onClose, creator, contextType = "post", contextId }) {
  const { connected, publicKey, bloomBalance, updateBloomBalance } = useSolanaWallet();
  const queryClient = useQueryClient();
  const [gifts, setGifts] = useState(DEFAULT_GIFTS);
  const [selectedGift, setSelectedGift] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState("basic");

  useEffect(() => {
    // Load custom gifts if any using direct fetch
    const loadGifts = async () => {
      try {
        const token = localStorage.getItem('bloomfeed_token');
        const response = await fetch('/api/functions/getActiveGifts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({}),
        });
        const data = await response.json();
        if (data?.success && data?.gifts?.length > 0) {
          setGifts([...DEFAULT_GIFTS, ...data.gifts]);
        }
      } catch (e) {
        console.log("Using default gifts");
      }
    };
    loadGifts();
  }, []);

  const handleSendGift = async () => {
    if (!connected || !selectedGift || !creator) return;

    const totalCost = selectedGift.price * quantity;
    if (bloomBalance < totalCost) {
      alert(`Insufficient $BLOOM balance. You need ${totalCost} $BLOOM`);
      return;
    }

    // Get creator's wallet address - handle both profile objects and post/reel objects
    const creatorAddress = creator.wallet_address || creator.creator;
    
    if (!creatorAddress) {
      alert("Creator wallet address not found");
      return;
    }
    
    // Prevent sending gift to yourself
    if (creatorAddress === publicKey) {
      alert("You cannot send a gift to yourself!");
      return;
    }
    
    console.log("Sending gift to:", creatorAddress, "from:", publicKey);

    setSending(true);
    try {
      // Use direct fetch to avoid SDK User permission issues
      const token = localStorage.getItem('bloomfeed_token');
      if (!token) {
        alert("Please log in to send gifts");
        setSending(false);
        return;
      }
      
      // Get user via backend function
      let user = null;
      try {
        const userResponse = await fetch('/api/functions/getCurrentUser', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({}),
        });
        const userData = await userResponse.json();
        user = userData?.success ? userData.user : null;
      } catch (e) {
        alert("Could not load user. Please try again.");
        setSending(false);
        return;
      }
      
      if (!user) {
        alert("Please log in to send gifts");
        setSending(false);
        return;
      }
      const platformFee = totalCost * 0.1; // 10% platform fee
      const creatorEarnings = totalCost - platformFee;

      // For gifts, we use internal balance transfers (gas-free)
      // Credit creator's balance first (internal transfer)
      console.log("Transferring", creatorEarnings, "$BLOOM to creator:", creatorAddress);
      
      // Use direct fetch to avoid SDK permission issues
      const transferResponse = await fetch('/api/functions/transferBloomTokens', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          to_address: creatorAddress,
          amount: creatorEarnings,
          is_internal: true,
        }),
      });
      const transferResult = await transferResponse.json();
      console.log("Transfer result:", transferResult);

      if (!transferResult?.success) {
        throw new Error(transferResult?.error || "Token transfer failed");
      }
      
      // Deduct from sender's balance after successful transfer via backend
      const currentBalance = user.bloom_balance || 0;
      const newBalance = Math.max(0, currentBalance - totalCost);
      console.log("Deducting from sender:", currentBalance, "->", newBalance);
      
      await fetch('/api/functions/updateUserRewards', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          bloom_balance_set: newBalance,
        }),
      });
      
      // Refresh the wallet balance in the UI
      if (publicKey) {
        updateBloomBalance(publicKey);
      }

      // Record the gift transaction and notification via backend using direct fetch
      await fetch('/api/functions/recordGiftTransaction', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          sender_address: publicKey,
          sender_name: user.full_name || "Anonymous",
          receiver_address: creatorAddress,
          receiver_name: creator.full_name || creator.creator_name || "Creator",
          gift_id: selectedGift.id,
          gift_name: selectedGift.name,
          gift_icon: selectedGift.icon,
          amount: totalCost,
          quantity,
          creator_earnings: creatorEarnings,
          platform_fee: platformFee,
          context_type: contextType,
          context_id: contextId,
          message,
        }),
      });

      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        onClose();
        setSelectedGift(null);
        setQuantity(1);
        setMessage("");
      }, 2000);
    } catch (error) {
      console.error("Error sending gift:", error);
      alert(error.message || "Failed to send gift. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const filteredGifts = gifts.filter(g => g.category === activeTab);
  const totalCost = selectedGift ? selectedGift.price * quantity : 0;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Gift className="w-5 h-5 text-pink-400" />
            Send a Gift
          </DialogTitle>
        </DialogHeader>

        <AnimatePresence>
          {showSuccess ? (
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              className="py-12 text-center"
            >
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 0.5 }}
                className="text-6xl mb-4"
              >
                {selectedGift?.icon}
              </motion.div>
              <p className="text-xl font-bold text-green-400">Gift Sent!</p>
              <p className="text-gray-400 mt-2">
                {creator?.full_name || creator?.creator_name} received your gift
              </p>
            </motion.div>
          ) : (
            <div className="space-y-4">
              {/* Creator Info */}
              <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
                {creator?.avatar_url || creator?.creator_avatar ? (
                  <img
                    src={creator.avatar_url || creator.creator_avatar}
                    alt=""
                    className="w-10 h-10 rounded-full"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center font-bold">
                    {(creator?.full_name || creator?.creator_name)?.[0] || "C"}
                  </div>
                )}
                <div>
                  <p className="font-semibold">{creator?.full_name || creator?.creator_name || "Creator"}</p>
                  <p className="text-xs text-gray-400">Sending gift to this creator</p>
                </div>
              </div>

              {/* Gift Categories */}
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="w-full bg-white/5">
                  <TabsTrigger value="basic" className="flex-1 data-[state=active]:bg-purple-500">
                    <Heart className="w-3 h-3 mr-1" />
                    Basic
                  </TabsTrigger>
                  <TabsTrigger value="premium" className="flex-1 data-[state=active]:bg-purple-500">
                    <Star className="w-3 h-3 mr-1" />
                    Premium
                  </TabsTrigger>
                  <TabsTrigger value="legendary" className="flex-1 data-[state=active]:bg-purple-500">
                    <Crown className="w-3 h-3 mr-1" />
                    Legendary
                  </TabsTrigger>
                </TabsList>

                <TabsContent value={activeTab} className="mt-3">
                  <div className="grid grid-cols-3 gap-2">
                    {filteredGifts.map((gift) => (
                      <Button variant="ghost"
                        key={gift.id}
                        onClick={() => setSelectedGift(gift)}
                        className={`p-3 rounded-lg border text-center transition-all ${
                          selectedGift?.id === gift.id
                            ? "bg-purple-500/20 border-purple-500 scale-105"
                            : "bg-white/5 border-white/10 hover:border-white/20"
                        }`}
                      >
                        <span className="text-2xl block mb-1">{gift.icon}</span>
                        <p className="text-xs font-medium truncate">{gift.name}</p>
                        <p className="text-xs text-purple-400">{gift.price} $BLOOM</p>
                      </Button>
                    ))}
                  </div>
                </TabsContent>
              </Tabs>

              {/* Quantity & Message */}
              {selectedGift && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="space-y-3"
                >
                  <div>
                    <label className="text-sm text-gray-400 mb-1 block">Quantity</label>
                    <div className="flex items-center gap-2">
                      {[1, 5, 10, 25].map((q) => (
                        <Button variant="ghost"
                          key={q}
                          onClick={() => setQuantity(q)}
                          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                            quantity === q
                              ? "bg-purple-500 text-white"
                              : "bg-white/5 text-gray-400 hover:bg-white/10"
                          }`}
                        >
                          {q}x
                        </Button>
                      ))}
                      <Input
                        type="number"
                        min="1"
                        max="100"
                        value={quantity}
                        onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-20 bg-white/5 border-white/10 text-center"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-sm text-gray-400 mb-1 block">Message (optional)</label>
                    <Input
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Add a message..."
                      maxLength={100}
                      className="bg-white/5 border-white/10"
                    />
                  </div>
                </motion.div>
              )}

              {/* Summary & Send */}
              <div className="pt-3 border-t border-white/10">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-sm text-gray-400">Total Cost</p>
                    <p className="text-xl font-bold text-purple-400">{totalCost} $BLOOM</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-400">Your Balance</p>
                    <p className={`font-semibold ${bloomBalance >= totalCost ? "text-green-400" : "text-red-400"}`}>
                      {bloomBalance?.toFixed(2) || 0} $BLOOM
                    </p>
                  </div>
                </div>

                <Button
                  onClick={handleSendGift}
                  disabled={!selectedGift || sending || !connected || bloomBalance < totalCost}
                  className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:opacity-90"
                >
                  {sending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Sending...
                    </>
                  ) : !connected ? (
                    "Connect Wallet"
                  ) : bloomBalance < totalCost ? (
                    "Insufficient Balance"
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      Send {selectedGift?.icon} Gift
                    </>
                  )}
                </Button>

                <p className="text-xs text-gray-500 text-center mt-2">
                  Creator receives 90% • 10% platform fee
                </p>
              </div>
            </div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}