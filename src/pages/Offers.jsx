import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShoppingBag, Check, X, Clock, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { motion } from "framer-motion";

export default function Offers() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState("received");
  const queryClient = useQueryClient();

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    } catch (error) {
      console.error("Error loading user:", error);
    }
  };

  // Offers received (for NFTs I own)
  const { data: receivedOffers, isLoading: receivedLoading } = useQuery({
    queryKey: ['received-offers', user?.wallet_address],
    queryFn: async () => {
      if (!user?.wallet_address) return [];
      return base44.entities.Offer.filter({ to_address: user.wallet_address }, "-created_date");
    },
    enabled: !!user,
    initialData: [],
  });

  // Offers made (offers I created)
  const { data: madeOffers, isLoading: madeLoading } = useQuery({
    queryKey: ['made-offers', user?.wallet_address],
    queryFn: async () => {
      if (!user?.wallet_address) return [];
      return base44.entities.Offer.filter({ from_address: user.wallet_address }, "-created_date");
    },
    enabled: !!user,
    initialData: [],
  });

  const acceptOfferMutation = useMutation({
    mutationFn: async (offer) => {
      // Update offer status
      await base44.entities.Offer.update(offer.id, { status: "accepted" });
      
      // Update NFT ownership
      await base44.entities.NFT.update(offer.nft_id, {
        owner: offer.from_address,
        owner_name: offer.from_name,
        price: offer.amount,
        last_sale_price: offer.amount,
        is_listed: false,
      });

      // Create transaction record
      await base44.entities.Transaction.create({
        nft_id: offer.nft_id,
        nft_title: offer.nft_title,
        nft_image: offer.nft_image,
        from_address: offer.to_address,
        to_address: offer.from_address,
        price: offer.amount,
        transaction_type: "sale",
        blockchain: "Solana",
        transaction_hash: "offer_" + Date.now(),
      });

      // Notify buyer
      await base44.entities.Notification.create({
        user_address: offer.from_address,
        type: "nft_sold",
        title: "Offer Accepted!",
        message: `Your offer of ${offer.amount} SOL for "${offer.nft_title}" was accepted!`,
        from_user: offer.to_address,
        from_user_name: user.full_name || "Seller",
        from_user_avatar: user.avatar_url || "",
        is_read: false,
        action_url: `/NFTDetail?id=${offer.nft_id}`,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['received-offers'] });
      queryClient.invalidateQueries({ queryKey: ['made-offers'] });
      alert("✅ Offer accepted! NFT transferred to buyer.");
    },
  });

  const rejectOfferMutation = useMutation({
    mutationFn: async (offer) => {
      await base44.entities.Offer.update(offer.id, { status: "rejected" });
      
      // Notify buyer
      await base44.entities.Notification.create({
        user_address: offer.from_address,
        type: "nft_offer",
        title: "Offer Declined",
        message: `Your offer of ${offer.amount} SOL for "${offer.nft_title}" was declined.`,
        from_user: offer.to_address,
        from_user_name: user.full_name || "Seller",
        from_user_avatar: user.avatar_url || "",
        is_read: false,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['received-offers'] });
      alert("Offer rejected");
    },
  });

  const cancelOfferMutation = useMutation({
    mutationFn: async (offer) => {
      await base44.entities.Offer.update(offer.id, { status: "cancelled" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['made-offers'] });
      alert("Offer cancelled");
    },
  });

  if (!user) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center">
        <p className="theme-text-secondary">Please log in to view offers</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold theme-text flex items-center gap-3 mb-2">
            <ShoppingBag className="w-8 h-8" />
            NFT Offers
          </h1>
          <p className="theme-text-secondary">Manage offers you've received and made</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-white/5 border border-white/10 mb-6">
            <TabsTrigger value="received">
              Received ({receivedOffers.filter(o => o.status === "pending").length})
            </TabsTrigger>
            <TabsTrigger value="made">
              Made ({madeOffers.length})
            </TabsTrigger>
          </TabsList>

          {/* Received Offers */}
          <TabsContent value="received">
            {receivedLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-32 theme-card rounded-lg animate-pulse" />
                ))}
              </div>
            ) : receivedOffers.length === 0 ? (
              <Card className="theme-card p-12 text-center">
                <ShoppingBag className="w-16 h-16 mx-auto mb-4 text-gray-500" />
                <h3 className="text-xl font-semibold theme-text mb-2">No Offers Yet</h3>
                <p className="theme-text-secondary">You haven't received any offers on your NFTs</p>
              </Card>
            ) : (
              <div className="space-y-4">
                {receivedOffers.map((offer, index) => (
                  <motion.div
                    key={offer.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card className="theme-card p-6">
                      <div className="flex items-center gap-6">
                        <img
                          src={offer.nft_image}
                          alt={offer.nft_title}
                          className="w-24 h-24 rounded-lg object-cover"
                        />
                        
                        <div className="flex-1">
                          <h3 className="font-bold text-lg theme-text mb-1">{offer.nft_title}</h3>
                          <p className="theme-text-secondary text-sm mb-2">
                            Offer from <strong>{offer.from_name}</strong>
                          </p>
                          {offer.message && (
                            <p className="text-sm theme-text-tertiary italic mb-2">"{offer.message}"</p>
                          )}
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="bg-white/5">
                              {offer.status}
                            </Badge>
                            <span className="text-xs theme-text-tertiary">
                              <Clock className="w-3 h-3 inline mr-1" />
                              {formatDistanceToNow(new Date(offer.created_date), { addSuffix: true })}
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <p className="text-3xl font-bold text-purple-400 mb-1">
                            {offer.amount} SOL
                          </p>
                          <p className="text-sm theme-text-secondary mb-4">
                            ~${(offer.amount * 125).toFixed(2)} USD
                          </p>

                          {offer.status === "pending" && (
                            <div className="flex gap-2">
                              <Button
                                onClick={() => acceptOfferMutation.mutate(offer)}
                                disabled={acceptOfferMutation.isLoading}
                                size="sm"
                                className="bg-green-600 hover:bg-green-700"
                              >
                                {acceptOfferMutation.isLoading ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <>
                                    <Check className="w-4 h-4 mr-1" />
                                    Accept
                                  </>
                                )}
                              </Button>
                              <Button
                                onClick={() => rejectOfferMutation.mutate(offer)}
                                disabled={rejectOfferMutation.isLoading}
                                size="sm"
                                variant="outline"
                                className="border-red-500/50 text-red-400 hover:bg-red-500/10"
                              >
                                <X className="w-4 h-4 mr-1" />
                                Decline
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Made Offers */}
          <TabsContent value="made">
            {madeLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-32 theme-card rounded-lg animate-pulse" />
                ))}
              </div>
            ) : madeOffers.length === 0 ? (
              <Card className="theme-card p-12 text-center">
                <ShoppingBag className="w-16 h-16 mx-auto mb-4 text-gray-500" />
                <h3 className="text-xl font-semibold theme-text mb-2">No Offers Made</h3>
                <p className="theme-text-secondary">You haven't made any offers yet</p>
              </Card>
            ) : (
              <div className="space-y-4">
                {madeOffers.map((offer, index) => (
                  <motion.div
                    key={offer.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card className="theme-card p-6">
                      <div className="flex items-center gap-6">
                        <img
                          src={offer.nft_image}
                          alt={offer.nft_title}
                          className="w-24 h-24 rounded-lg object-cover"
                        />
                        
                        <div className="flex-1">
                          <h3 className="font-bold text-lg theme-text mb-1">{offer.nft_title}</h3>
                          <p className="theme-text-secondary text-sm mb-2">
                            Offered to owner
                          </p>
                          {offer.message && (
                            <p className="text-sm theme-text-tertiary italic mb-2">Your message: "{offer.message}"</p>
                          )}
                          <div className="flex items-center gap-2">
                            <Badge 
                              className={
                                offer.status === "accepted" ? "bg-green-500" :
                                offer.status === "rejected" ? "bg-red-500" :
                                offer.status === "pending" ? "bg-yellow-500" :
                                "bg-gray-500"
                              }
                            >
                              {offer.status}
                            </Badge>
                            <span className="text-xs theme-text-tertiary">
                              <Clock className="w-3 h-3 inline mr-1" />
                              {formatDistanceToNow(new Date(offer.created_date), { addSuffix: true })}
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <p className="text-3xl font-bold text-purple-400 mb-1">
                            {offer.amount} SOL
                          </p>
                          <p className="text-sm theme-text-secondary mb-4">
                            ~${(offer.amount * 125).toFixed(2)} USD
                          </p>

                          {offer.status === "pending" && (
                            <Button
                              onClick={() => cancelOfferMutation.mutate(offer)}
                              disabled={cancelOfferMutation.isLoading}
                              size="sm"
                              variant="outline"
                              className="border-red-500/50 text-red-400 hover:bg-red-500/10"
                            >
                              {cancelOfferMutation.isLoading ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <>
                                  <X className="w-4 h-4 mr-1" />
                                  Cancel Offer
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}