import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Gavel, Clock, TrendingUp, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import { useSolanaWallet } from "../components/wallet/SolanaWalletProvider";

export default function Auctions() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [bidAmount, setBidAmount] = useState({});
  const [bidding, setBidding] = useState({});
  const { connected, publicKey } = useSolanaWallet();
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

  const { data: auctions, isLoading } = useQuery({
    queryKey: ['auctions'],
    queryFn: () => base44.entities.Auction.filter({ status: "active" }, "-end_time"),
    initialData: [],
    refetchInterval: 5000,
  });

  const placeBidMutation = useMutation({
    mutationFn: async ({ auctionId, amount }) => {
      const auction = auctions.find(a => a.id === auctionId);
      
      // Validate bid
      if (amount <= auction.current_bid) {
        throw new Error(`Bid must be higher than current bid of ${auction.current_bid} SOL`);
      }

      // Update auction
      const newBid = {
        bidder: publicKey,
        bidder_name: user.full_name || "Anonymous",
        amount: amount,
        timestamp: new Date().toISOString()
      };

      await base44.entities.Auction.update(auctionId, {
        current_bid: amount,
        highest_bidder: publicKey,
        highest_bidder_name: user.full_name || "Anonymous",
        bid_count: auction.bid_count + 1,
        bids: [...auction.bids, newBid]
      });

      // Create notification for seller
      await base44.entities.Notification.create({
        user_address: auction.seller,
        type: "nft_offer",
        title: "New Auction Bid!",
        message: `${user.full_name || "Someone"} bid ${amount} SOL on "${auction.nft_title}"`,
        from_user: publicKey,
        from_user_name: user.full_name || "Anonymous",
        from_user_avatar: user.avatar_url || "",
        metadata: { auction_id: auctionId, bid_amount: amount }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auctions'] });
      alert("✅ Bid placed successfully!");
    },
    onError: (error) => {
      alert(`❌ ${error.message}`);
    }
  });

  const handlePlaceBid = async (auctionId) => {
    if (!connected || !publicKey) {
      alert("Please connect your wallet to place a bid");
      return;
    }

    const amount = parseFloat(bidAmount[auctionId]);
    if (!amount || amount <= 0) {
      alert("Please enter a valid bid amount");
      return;
    }

    setBidding({ ...bidding, [auctionId]: true });
    try {
      await placeBidMutation.mutateAsync({ auctionId, amount });
      setBidAmount({ ...bidAmount, [auctionId]: "" });
    } catch (error) {
      // Error already handled in mutation
    }
    setBidding({ ...bidding, [auctionId]: false });
  };

  const getTimeRemaining = (endTime) => {
    const now = new Date();
    const end = new Date(endTime);
    const diff = end - now;

    if (diff <= 0) return "Ended";

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold theme-text glow-text flex items-center gap-3">
            <Gavel className="w-8 h-8 text-purple-400" />
            NFT Auctions
          </h1>
          <p className="theme-text-secondary mt-1">{auctions.length} active auctions</p>
        </div>

        {isLoading ? (
          <div className="text-center py-20">
            <Loader2 className="w-8 h-8 animate-spin theme-text mx-auto" />
          </div>
        ) : auctions.length === 0 ? (
          <div className="text-center py-20">
            <Gavel className="w-16 h-16 theme-text-tertiary mx-auto mb-4" />
            <p className="theme-text-secondary text-lg">No active auctions</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {auctions.map((auction, index) => {
              const timeRemaining = getTimeRemaining(auction.end_time);
              const isEnding = new Date(auction.end_time) - new Date() < 3600000; // Less than 1 hour

              return (
                <motion.div
                  key={auction.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className="theme-card border-white/10 overflow-hidden hover:border-purple-500/50 transition-all">
                    {/* Image */}
                    <div className="relative aspect-square">
                      <img 
                        src={auction.nft_image} 
                        alt={auction.nft_title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                      
                      {/* Time Badge */}
                      <Badge className={`absolute top-3 right-3 ${isEnding ? 'bg-red-500' : 'bg-purple-500'}`}>
                        <Clock className="w-3 h-3 mr-1" />
                        {timeRemaining}
                      </Badge>

                      {/* Bid Count */}
                      <div className="absolute top-3 left-3 bg-black/50 backdrop-blur-sm rounded-full px-3 py-1 text-white text-sm">
                        <TrendingUp className="w-3 h-3 inline mr-1" />
                        {auction.bid_count} bids
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-4 space-y-4">
                      <div>
                        <h3 className="font-bold theme-text text-lg mb-1">{auction.nft_title}</h3>
                        <p className="theme-text-tertiary text-sm">by {auction.seller_name}</p>
                      </div>

                      {/* Bid Info */}
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="theme-text-tertiary text-xs">Current Bid</p>
                          <p className="theme-text font-bold text-xl">{auction.current_bid} SOL</p>
                        </div>
                        {auction.reserve_price && (
                          <div className="text-right">
                            <p className="theme-text-tertiary text-xs">Reserve</p>
                            <p className="theme-text-secondary text-sm">{auction.reserve_price} SOL</p>
                          </div>
                        )}
                      </div>

                      {/* Highest Bidder */}
                      {auction.highest_bidder && (
                        <p className="theme-text-tertiary text-sm">
                          Leading: {auction.highest_bidder_name}
                        </p>
                      )}

                      {/* Bid Input */}
                      <div className="flex gap-2">
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="Your bid"
                          value={bidAmount[auction.id] || ""}
                          onChange={(e) => setBidAmount({ ...bidAmount, [auction.id]: e.target.value })}
                          className="flex-1 bg-white/5 border-white/10 text-white"
                          disabled={!connected}
                        />
                        <Button
                          onClick={() => handlePlaceBid(auction.id)}
                          disabled={bidding[auction.id] || !connected}
                          className="gradient-primary"
                        >
                          {bidding[auction.id] ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            "Bid"
                          )}
                        </Button>
                      </div>

                      {!connected && (
                        <p className="theme-text-tertiary text-xs text-center">
                          Connect wallet to place bid
                        </p>
                      )}
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}