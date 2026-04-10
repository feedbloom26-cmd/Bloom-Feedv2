
import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery } from "@tanstack/react-query";
import { Star, TrendingDown, TrendingUp, Bell, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";

export default function Watchlist() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);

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

  const { data: watchlist, isLoading, refetch } = useQuery({
    queryKey: ['watchlist', user?.wallet_address],
    queryFn: async () => {
      if (!user) return [];
      return await base44.entities.Watchlist.filter({
        user_address: user.wallet_address || user.email
      });
    },
    initialData: [],
    enabled: !!user,
  });

  const { data: nfts } = useQuery({
    queryKey: ['nfts'],
    queryFn: () => base44.entities.NFT.list(),
    initialData: [],
  });

  // Monitor price changes for watchlist items
  useEffect(() => {
    if (!user || !watchlist || watchlist.length === 0) return;

    const checkPriceChanges = async () => {
      for (const item of watchlist) {
        try {
          // Get current NFT price
          const nfts = await base44.entities.NFT.filter({ id: item.nft_id });
          if (nfts.length === 0) continue;

          const nft = nfts[0];
          const oldPrice = item.nft_price;
          const newPrice = nft.price;

          if (oldPrice && newPrice && oldPrice !== newPrice) {
            const percentChange = ((newPrice - oldPrice) / oldPrice) * 100;

            // Check if price dropped significantly (10% default threshold)
            if (percentChange <= -10) {
              // Send price drop notification
              base44.functions.invoke('sendCreatorNotifications', {
                notification_type: 'price_drop_alert',
                user_address: user.wallet_address || user.email,
                data: {
                  nft_id: nft.id,
                  nft_title: nft.title,
                  old_price: oldPrice,
                  new_price: newPrice
                }
              }).catch(err => console.error('Failed to send price alert:', err));

              // Update watchlist item with new price
              await base44.entities.Watchlist.update(item.id, {
                nft_price: newPrice
              });
            } else if (Math.abs(percentChange) > 1) {
              // Update price for any change > 1%
              await base44.entities.Watchlist.update(item.id, {
                nft_price: newPrice
              });
            }
          }
        } catch (error) {
          console.error('Error checking price for', item.nft_id, error);
        }
      }
    };

    // Check prices every 5 minutes
    const interval = setInterval(checkPriceChanges, 5 * 60 * 1000);
    
    // Check immediately on load
    checkPriceChanges();

    return () => clearInterval(interval);
  }, [watchlist, user]);

  const handleRemove = async (watchlistId) => {
    try {
      await base44.entities.Watchlist.delete(watchlistId);
      refetch();
    } catch (error) {
      console.error("Error removing from watchlist:", error);
      alert("Failed to remove from watchlist");
    }
  };

  // Get full NFT data for watchlist items
  const watchlistWithNFTs = watchlist.map(item => {
    const nft = nfts.find(n => n.id === item.nft_id);
    return {
      ...item,
      nft: nft || { 
        title: item.nft_title, 
        image_url: item.nft_image, 
        price: item.nft_price 
      }
    };
  });

  if (!user) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center">
        <p className="theme-text-secondary">Please log in to view your watchlist</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 gradient-primary rounded-xl flex items-center justify-center">
            <Star className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold theme-text glow-text">My Watchlist</h1>
            <p className="theme-text-secondary">Track NFTs you're interested in</p>
          </div>
          {watchlist.length > 0 && (
            <Badge className="ml-auto">{watchlist.length} items</Badge>
          )}
        </div>

        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array(6).fill(0).map((_, i) => (
              <Skeleton key={i} className="h-80 theme-card" />
            ))}
          </div>
        ) : watchlist.length === 0 ? (
          <Card className="theme-card border-white/10 p-12 text-center">
            <Star className="w-16 h-16 mx-auto mb-4 text-gray-400" />
            <h3 className="text-xl font-semibold theme-text mb-2">No items in watchlist</h3>
            <p className="theme-text-secondary mb-6">
              Start adding NFTs to your watchlist to track price changes
            </p>
            <Link to={createPageUrl("Marketplace")}>
              <Button className="gradient-primary">
                Browse Marketplace
              </Button>
            </Link>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {watchlistWithNFTs.map((item, index) => {
              const priceChange = item.nft.price - item.nft_price;
              const priceChangePercent = (priceChange / item.nft_price) * 100;
              
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className="theme-card border-white/10 overflow-hidden hover:border-purple-500/50 transition-all">
                    <Link to={`${createPageUrl("NFTDetail")}?id=${item.nft_id}`}>
                      <div className="relative aspect-square">
                        <img
                          src={item.nft.image_url}
                          alt={item.nft.title}
                          className="w-full h-full object-cover"
                        />
                        {Math.abs(priceChangePercent) >= 5 && (
                          <Badge className={`absolute top-3 left-3 ${
                            priceChange < 0 ? "bg-green-500" : "bg-red-500"
                          } text-white`}>
                            {priceChange < 0 ? (
                              <>
                                <TrendingDown className="w-3 h-3 mr-1" />
                                {Math.abs(priceChangePercent).toFixed(0)}% OFF
                              </>
                            ) : (
                              <>
                                <TrendingUp className="w-3 h-3 mr-1" />
                                +{priceChangePercent.toFixed(0)}%
                              </>
                            )}
                          </Badge>
                        )}
                      </div>
                    </Link>

                    <CardContent className="p-4">
                      <Link to={`${createPageUrl("NFTDetail")}?id=${item.nft_id}`}>
                        <h3 className="font-semibold theme-text mb-2 hover:text-purple-400 transition-colors">
                          {item.nft.title}
                        </h3>
                      </Link>

                      <div className="space-y-2 mb-4">
                        <div className="flex items-center justify-between text-sm">
                          <span className="theme-text-tertiary">Added at:</span>
                          <span className="theme-text font-semibold">{item.nft_price} SOL</span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="theme-text-tertiary">Current:</span>
                          <span className="theme-text font-bold">{item.nft.price} SOL</span>
                        </div>
                        {priceChange !== 0 && (
                          <div className="flex items-center justify-between text-sm">
                            <span className="theme-text-tertiary">Change:</span>
                            <span className={`font-semibold flex items-center gap-1 ${
                              priceChange < 0 ? "text-green-400" : "text-red-400"
                            }`}>
                              {priceChange < 0 ? (
                                <TrendingDown className="w-4 h-4" />
                              ) : (
                                <TrendingUp className="w-4 h-4" />
                              )}
                              {priceChange > 0 ? "+" : ""}{priceChange.toFixed(3)} SOL
                              ({priceChangePercent > 0 ? "+" : ""}{priceChangePercent.toFixed(1)}%)
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <Link to={`${createPageUrl("NFTDetail")}?id=${item.nft_id}`} className="flex-1">
                          <Button className="w-full gradient-primary">
                            View NFT
                          </Button>
                        </Link>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleRemove(item.id)}
                          className="border-white/20 text-red-400 hover:text-red-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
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
