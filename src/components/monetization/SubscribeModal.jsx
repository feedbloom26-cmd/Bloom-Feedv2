import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Crown, Star, Sparkles, Check, Loader2, Lock } from "lucide-react";
import { useSolanaWallet } from "@/components/wallet/SolanaWalletProvider";
import { motion } from "framer-motion";

const DEFAULT_TIERS = [
  {
    tier_name: "basic",
    price: 50,
    benefits: ["Early access to posts", "Exclusive badge on comments", "Support the creator"],
    icon: Star,
    color: "from-blue-500 to-cyan-500",
  },
  {
    tier_name: "premium",
    price: 150,
    benefits: ["All Basic benefits", "Exclusive content access", "Monthly shoutout", "Direct messages"],
    icon: Sparkles,
    color: "from-purple-500 to-pink-500",
    popular: true,
  },
  {
    tier_name: "vip",
    price: 500,
    benefits: ["All Premium benefits", "1-on-1 video calls", "Personalized content", "Behind the scenes", "Vote on content"],
    icon: Crown,
    color: "from-yellow-500 to-orange-500",
  },
];

export default function SubscribeModal({ isOpen, onClose, creator }) {
  const { connected, publicKey, bloomBalance } = useSolanaWallet();
  const [tiers, setTiers] = useState(DEFAULT_TIERS);
  const [selectedTier, setSelectedTier] = useState(null);
  const [subscribing, setSubscribing] = useState(false);
  const [existingSubscription, setExistingSubscription] = useState(null);

  useEffect(() => {
    if (!isOpen || !creator) return;

    const loadData = async () => {
      try {
        // Use direct fetch to avoid SDK permission issues
        const token = localStorage.getItem('bloomfeed_token');
        const response = await fetch('/api/functions/getSubscriptionData', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            creator_address: creator.wallet_address || creator.creator,
            subscriber_address: publicKey,
          }),
        });
        const data = await response.json();
        
        if (data?.success) {
          if (data.tiers?.length > 0) {
            const mergedTiers = DEFAULT_TIERS.map((dt) => {
              const custom = data.tiers.find((ct) => ct.tier_name === dt.tier_name);
              return custom ? { ...dt, ...custom } : dt;
            });
            setTiers(mergedTiers);
          }
          
          if (data.subscription) {
            setExistingSubscription(data.subscription);
          }
        }
      } catch (e) {
        console.log("Using default tiers");
      }
    };
    loadData();
  }, [isOpen, creator, publicKey]);

  const handleSubscribe = async () => {
    if (!connected || !selectedTier || !creator) return;

    if (bloomBalance < selectedTier.price) {
      alert(`Insufficient $BLOOM balance. You need ${selectedTier.price} $BLOOM`);
      return;
    }

    setSubscribing(true);
    try {
      const token = localStorage.getItem('bloomfeed_token');
      if (!token) {
        alert("Please log in to subscribe");
        setSubscribing(false);
        return;
      }

      // Use direct fetch to create subscription
      const response = await fetch('/api/functions/createSubscription', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          creator_address: creator.wallet_address || creator.creator,
          creator_name: creator.full_name || creator.creator_name,
          subscriber_address: publicKey,
          tier: selectedTier.tier_name,
          price: selectedTier.price,
        }),
      });
      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Subscription failed');
      }

      alert("Successfully subscribed! Welcome to the community 🎉");
      onClose();
    } catch (error) {
      console.error("Error subscribing:", error);
      alert("Failed to subscribe. Please try again.");
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-yellow-400" />
            Subscribe to {creator?.full_name || creator?.creator_name}
          </DialogTitle>
        </DialogHeader>

        {existingSubscription ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center mx-auto mb-4">
              <Check className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-xl font-bold mb-2">You're Subscribed!</h3>
            <p className="text-gray-400 mb-4">
              You have an active <span className="capitalize text-purple-400">{existingSubscription.tier}</span> subscription
            </p>
            <p className="text-sm text-gray-500">
              Renews on {new Date(existingSubscription.end_date).toLocaleDateString()}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Creator Info */}
            <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
              {creator?.avatar_url || creator?.creator_avatar ? (
                <img
                  src={creator.avatar_url || creator.creator_avatar}
                  alt=""
                  className="w-12 h-12 rounded-full"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center font-bold text-lg">
                  {(creator?.full_name || creator?.creator_name)?.[0] || "C"}
                </div>
              )}
              <div>
                <p className="font-semibold text-lg">{creator?.full_name || creator?.creator_name}</p>
                <p className="text-sm text-gray-400">Choose a subscription tier</p>
              </div>
            </div>

            {/* Tier Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {tiers.map((tier) => {
                const Icon = tier.icon;
                const isSelected = selectedTier?.tier_name === tier.tier_name;
                
                return (
                  <motion.div
                    key={tier.tier_name}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Card
                      onClick={() => setSelectedTier(tier)}
                      className={`relative p-4 cursor-pointer transition-all ${
                        isSelected
                          ? "bg-purple-500/20 border-purple-500"
                          : "bg-white/5 border-white/10 hover:border-white/20"
                      }`}
                    >
                      {tier.popular && (
                        <Badge className="absolute -top-2 left-1/2 -translate-x-1/2 bg-gradient-to-r from-purple-500 to-pink-500">
                          Most Popular
                        </Badge>
                      )}

                      <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${tier.color} flex items-center justify-center mb-3`}>
                        <Icon className="w-5 h-5 text-white" />
                      </div>

                      <h3 className="font-bold capitalize text-lg mb-1">{tier.tier_name}</h3>
                      <p className="text-2xl font-bold text-purple-400 mb-3">
                        {tier.price} <span className="text-sm font-normal text-gray-400">$BLOOM/mo</span>
                      </p>

                      <ul className="space-y-2">
                        {tier.benefits.map((benefit, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                            <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                            {benefit}
                          </li>
                        ))}
                      </ul>
                    </Card>
                  </motion.div>
                );
              })}
            </div>

            {/* Subscribe Button */}
            <div className="pt-4 border-t border-white/10">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-sm text-gray-400">Selected Tier</p>
                  <p className="font-semibold capitalize">{selectedTier?.tier_name || "None"}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-400">Your Balance</p>
                  <p className={`font-semibold ${bloomBalance >= (selectedTier?.price || 0) ? "text-green-400" : "text-red-400"}`}>
                    {bloomBalance?.toFixed(2) || 0} $BLOOM
                  </p>
                </div>
              </div>

              <Button
                onClick={handleSubscribe}
                disabled={!selectedTier || subscribing || !connected || bloomBalance < (selectedTier?.price || 0)}
                className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:opacity-90 py-6 text-lg"
              >
                {subscribing ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Subscribing...
                  </>
                ) : !connected ? (
                  <>
                    <Lock className="w-5 h-5 mr-2" />
                    Connect Wallet
                  </>
                ) : !selectedTier ? (
                  "Select a Tier"
                ) : bloomBalance < selectedTier.price ? (
                  "Insufficient Balance"
                ) : (
                  <>
                    <Crown className="w-5 h-5 mr-2" />
                    Subscribe for {selectedTier.price} $BLOOM/month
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