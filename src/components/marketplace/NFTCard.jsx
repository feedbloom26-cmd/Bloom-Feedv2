import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Heart, Eye, TrendingUp, TrendingDown, Flame, Tag } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import WatchlistButton from "./WatchlistButton";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";

export default function NFTCard({ nft, onLike, currentUser = null }) {
  const { publicKey } = useSolanaWallet();
  const [isLiked, setIsLiked] = React.useState(false);
  const [user, setUser] = useState(currentUser);

  // Use currentUser prop if provided, otherwise fetch
  useEffect(() => {
    if (currentUser) {
      setUser(currentUser);
    } else {
      // Fetch current user
      const fetchUser = async () => {
        try {
          const token = localStorage.getItem('bloomfeed_token');
          if (!token) return;
          
          const response = await fetch('/api/functions/getCurrentUser', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({}),
          });
          const data = await response.json();
          if (data?.success && data?.user) {
            setUser(data.user);
          }
        } catch (e) {
          console.log("Could not load user");
        }
      };
      fetchUser();
    }
  }, [currentUser]);

  // Update isLiked when user or nft changes
  useEffect(() => {
    if (user) {
      const userIdentifier = user.wallet_address || user.email;
      setIsLiked(nft.likes?.includes(userIdentifier) || false);
    }
  }, [nft.likes, user]);

  const handleLike = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!user) {
      alert("Please log in to like NFTs");
      return;
    }
    
    try {
      const userIdentifier = user.wallet_address || user.email;
      const likes = nft.likes || [];
      const userHasLiked = likes.includes(userIdentifier);

      setIsLiked(!userHasLiked);

      const newLikes = userHasLiked
        ? likes.filter(l => l !== userIdentifier)
        : [...likes, userIdentifier];
      
      const token = localStorage.getItem('bloomfeed_token');
      await fetch('/api/functions/updateNFTLikes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          nft_id: nft.id,
          likes: newLikes,
        }),
      });

      onLike?.(nft.id);
    } catch (error) {
      console.error("Error liking NFT:", error);
      const userIdentifier = user?.wallet_address || user?.email;
      setIsLiked(nft.likes?.includes(userIdentifier) || false);
    }
  };

  // Calculate time since last sale
  const getTimeSinceSale = () => {
    if (!nft.last_sale_date) return null;
    const now = new Date();
    const saleDate = new Date(nft.last_sale_date);
    const hoursSince = (now - saleDate) / (1000 * 60 * 60);
    
    if (hoursSince < 1) return "Just sold";
    if (hoursSince < 24) return `Sold ${Math.floor(hoursSince)}h ago`;
    return null;
  };

  const timeSinceSale = getTimeSinceSale();
  
  // Check if current user owns this NFT
  const connectedWallet = publicKey || user?.wallet_address;
  const isOwner = connectedWallet && (nft.owner === connectedWallet || nft.creator === connectedWallet);

  // Rarity colors
  const rarityColors = {
    common: "bg-gray-500/20 text-gray-400",
    uncommon: "bg-green-500/20 text-green-400",
    rare: "bg-blue-500/20 text-blue-400",
    epic: "bg-purple-500/20 text-purple-400",
    legendary: "bg-orange-500/20 text-orange-400"
  };

  return (
    <Link to={`${createPageUrl("NFTDetail")}?id=${nft.id}`}>
      <motion.div
        whileHover={{ y: -8 }}
        transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
        className="group cursor-pointer relative"
      >
        <div className="absolute -inset-0.5 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl opacity-0 group-hover:opacity-20 blur transition duration-500"></div>
        <Card className="overflow-hidden glass-panel border-white/5 hover:border-purple-500/30 transition-all duration-500 relative z-10 rounded-xl">
          {/* Image */}
          <div className="relative aspect-square overflow-hidden bg-black/20">
            <img
              src={nft.image_url}
              alt={nft.title}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <div className="absolute inset-0 bg-purple-500/10 opacity-0 group-hover:opacity-100 mix-blend-overlay transition-opacity duration-300" />
            
            {/* Top Badges */}
            <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
              <div className="flex flex-col gap-2">
                {nft.rarity_tier && (
                  <Badge className={`${rarityColors[nft.rarity_tier]} border-0`}>
                    {nft.rarity_tier}
                  </Badge>
                )}
                {timeSinceSale && (
                  <Badge className="bg-green-500 text-white">
                    <Flame className="w-3 h-3 mr-1" />
                    {timeSinceSale}
                  </Badge>
                )}
              </div>
              
              {user && <WatchlistButton nft={nft} user={user} size="icon" />}
            </div>

            {/* Like Button - Always visible on mobile, hover on desktop */}
            {user && (
              <Button
                variant="ghost"
                size="icon"
                onClick={handleLike}
                className="absolute top-3 right-14 bg-black/50 backdrop-blur-sm hover:bg-black/70 text-white rounded-full opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
              >
                <Heart
                  className={`w-5 h-5 ${isLiked ? "fill-pink-500 text-pink-500" : ""}`}
                />
              </Button>
            )}

            {/* Stats Overlay */}
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="flex items-center gap-3 text-white text-sm bg-black/40 backdrop-blur-md px-2 md:px-0 md:bg-transparent md:backdrop-blur-none rounded-md md:rounded-none">
                <span className="flex items-center gap-1">
                  <Heart className="w-4 h-4" />
                  {nft.likes?.length || 0}
                </span>
                <span className="flex items-center gap-1">
                  <Eye className="w-4 h-4" />
                  {nft.views || 0}
                </span>
              </div>
            </div>
          </div>

          {/* Info */}
          <div className="p-3 md:p-4 space-y-2 md:space-y-3">
            <div className="flex items-start justify-between gap-1.5 md:gap-2">
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-sm md:text-base theme-text truncate group-hover:text-purple-400 transition-colors">
                  {nft.title}
                </h3>
                <p className="text-xs md:text-sm theme-text-secondary truncate">{nft.collection}</p>
              </div>
              {nft.category && (
                <Badge variant="secondary" className="bg-purple-500/20 text-purple-400 border-0 text-[10px] md:text-xs px-1.5 py-0 md:px-2 md:py-0.5 whitespace-nowrap">
                  {nft.category}
                </Badge>
              )}
            </div>

            {/* Price & Stats */}
            <div className="flex items-center justify-between pt-2 border-t border-white/10 hidden-scrollbar overflow-x-hidden">
              <div className="flex-1 min-w-0 pr-1">
                <p className="text-[10px] md:text-xs theme-text-tertiary">Price</p>
                <div className="flex flex-wrap items-center gap-1 md:gap-2">
                  <p className="text-sm md:text-lg font-bold theme-text leading-tight">{nft.price} <span className="text-[10px] md:text-sm font-normal">SOL</span></p>
                  {nft.price_change_24h && (
                    <span className={`text-[10px] md:text-xs font-semibold flex items-center gap-0.5 md:gap-1 ${
                      nft.price_change_24h >= 0 ? "text-green-400" : "text-red-400"
                    }`}>
                      {nft.price_change_24h >= 0 ? (
                        <TrendingUp className="w-2.5 h-2.5 md:w-3 md:h-3" />
                      ) : (
                        <TrendingDown className="w-2.5 h-2.5 md:w-3 md:h-3" />
                      )}
                      {Math.abs(nft.price_change_24h).toFixed(1)}%
                    </span>
                  )}
                </div>
                {nft.floor_price && (
                  <p className="text-[10px] md:text-xs theme-text-tertiary truncate">Floor: {nft.floor_price} SOL</p>
                )}
              </div>
              {isOwner ? (
                <Button className="bg-green-600 hover:bg-green-700 text-xs md:text-sm px-2 md:px-4 py-1.5 md:py-2 h-auto shrink-0">
                  <Tag className="w-3 h-3 mr-1 hidden md:block" />
                  {nft.is_listed ? "Edit" : "List"}
                </Button>
              ) : (
                <Button className="gradient-primary text-xs md:text-sm px-3 md:px-4 py-1.5 md:py-2 h-auto shrink-0">
                  Buy
                </Button>
              )}
            </div>

            {/* Rarity Rank */}
            {nft.rarity_rank && (
              <div className="text-[10px] md:text-xs theme-text-tertiary">
                Rank #{nft.rarity_rank} of {nft.collection?.total_supply || "???"}
              </div>
            )}
          </div>
        </Card>
      </motion.div>
    </Link>
  );
}