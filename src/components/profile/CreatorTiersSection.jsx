import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Crown, Star, Sparkles, Check, Edit, Plus, Loader2 } from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { useSolanaWallet } from "@/components/wallet/SolanaWalletProvider";
import SubscribeModal from "@/components/monetization/SubscribeModal";
import EditTiersModal from "./EditTiersModal";

const DEFAULT_TIERS = [
  { tier_name: "basic", price: 50, icon: Star, color: "from-blue-500 to-cyan-500" },
  { tier_name: "premium", price: 150, icon: Sparkles, color: "from-purple-500 to-pink-500" },
  { tier_name: "vip", price: 500, icon: Crown, color: "from-yellow-500 to-orange-500" },
];

export default function CreatorTiersSection({ profileUser, isOwnProfile }) {
  const base44 = useBackend();
  const walletContext = useSolanaWallet();
  const publicKey = walletContext?.publicKey;
  const [tiers, setTiers] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [subscriberCount, setSubscriberCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showSubscribeModal, setShowSubscribeModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  useEffect(() => {
    loadData();
  }, [profileUser]);

  const loadData = async () => {
    if (!profileUser?.wallet_address) return;
    
    setLoading(true);
    try {
      // Load creator's tiers
      const creatorTiers = await base44.entities.CreatorTier.filter({
        creator_address: profileUser.wallet_address,
        is_enabled: true,
      });

      if (creatorTiers.length > 0) {
        const merged = DEFAULT_TIERS.map(dt => {
          const custom = creatorTiers.find(ct => ct.tier_name === dt.tier_name);
          return custom ? { ...dt, ...custom } : dt;
        });
        setTiers(merged);
      } else {
        setTiers(DEFAULT_TIERS);
      }

      // Load subscriptions
      const subs = await base44.entities.CreatorSubscription.filter({
        creator_address: profileUser.wallet_address,
        status: "active",
      });
      setSubscriptions(subs);
      setSubscriberCount(subs.length);
    } catch (e) {
      console.error("Error loading tiers:", e);
      setTiers(DEFAULT_TIERS);
    } finally {
      setLoading(false);
    }
  };

  // Check if current user is subscribed
  const userSubscription = subscriptions.find(s => s.subscriber_address === publicKey);

  if (loading) {
    return (
      <Card className="theme-card border-white/10">
        <CardContent className="p-6 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-purple-400" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="theme-card border-white/10 overflow-hidden">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-lg theme-text">
              <Crown className="w-5 h-5 text-yellow-400" />
              Subscription Tiers
            </CardTitle>
            {isOwnProfile && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowEditModal(true)}
                className="text-purple-400 hover:text-purple-300"
              >
                <Edit className="w-4 h-4 mr-1" />
                Edit
              </Button>
            )}
          </div>
          {subscriberCount > 0 && (
            <p className="text-sm text-gray-400">{subscriberCount} active subscriber{subscriberCount !== 1 ? 's' : ''}</p>
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          {tiers.map((tier) => {
            const Icon = tier.icon || Star;
            const isUserTier = userSubscription?.tier === tier.tier_name;
            
            return (
              <div
                key={tier.tier_name}
                className={`p-4 rounded-lg border transition-all ${
                  isUserTier
                    ? "bg-purple-500/20 border-purple-500"
                    : "bg-white/5 border-white/10"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${tier.color} flex items-center justify-center`}>
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold capitalize text-white">{tier.tier_name}</h4>
                        {isUserTier && (
                          <Badge className="bg-purple-500 text-xs">Subscribed</Badge>
                        )}
                      </div>
                      <p className="text-purple-400 font-bold">{tier.price} $BLOOM/mo</p>
                    </div>
                  </div>
                </div>
                
                {tier.benefits && tier.benefits.length > 0 && (
                  <ul className="mt-3 space-y-1.5">
                    {tier.benefits.slice(0, 3).map((benefit, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-gray-300">
                        <Check className="w-3 h-3 text-green-400 flex-shrink-0" />
                        {benefit}
                      </li>
                    ))}
                    {tier.benefits.length > 3 && (
                      <li className="text-xs text-gray-500">+{tier.benefits.length - 3} more benefits</li>
                    )}
                  </ul>
                )}
              </div>
            );
          })}

          {!isOwnProfile && !userSubscription && (
            <Button
              onClick={() => setShowSubscribeModal(true)}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:opacity-90"
            >
              <Crown className="w-4 h-4 mr-2" />
              Subscribe Now
            </Button>
          )}
        </CardContent>
      </Card>

      <SubscribeModal
        isOpen={showSubscribeModal}
        onClose={() => setShowSubscribeModal(false)}
        creator={profileUser}
      />

      {isOwnProfile && (
        <EditTiersModal
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          creatorAddress={profileUser.wallet_address}
          onSuccess={loadData}
        />
      )}
    </>
  );
}