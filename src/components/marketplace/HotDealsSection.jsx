import React from "react";
import { motion } from "framer-motion";
import { Flame, TrendingDown, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import NFTCard from "./NFTCard";

export default function HotDealsSection({ nfts, currentUser = null }) {
  // Get NFTs with significant price drops in last 24h
  const hotDeals = nfts
    .filter(nft => {
      if (!nft.price_change_24h || !nft.last_price_update) return false;
      
      // Check if price updated in last 24 hours
      const updateTime = new Date(nft.last_price_update);
      const now = new Date();
      const hoursSinceUpdate = (now - updateTime) / (1000 * 60 * 60);
      
      // Price drop of 15% or more in last 24h
      return hoursSinceUpdate <= 24 && nft.price_change_24h <= -15;
    })
    .sort((a, b) => a.price_change_24h - b.price_change_24h)
    .slice(0, 8);

  if (hotDeals.length === 0) return null;

  return (
    <div className="mb-12">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-red-500/20 rounded-xl flex items-center justify-center">
          <Flame className="w-6 h-6 text-red-400" />
        </div>
        <div>
          <h2 className="text-2xl font-bold theme-text">🔥 Hot Deals</h2>
          <p className="theme-text-tertiary text-sm">Limited time price drops</p>
        </div>
        <Badge className="bg-red-500 text-white ml-auto animate-pulse">
          <Clock className="w-3 h-3 mr-1" />
          Ending Soon
        </Badge>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
        {hotDeals.map((nft, index) => (
          <motion.div
            key={nft.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.05 }}
            className="relative"
          >
            {/* Price Drop Badge */}
            <div className="absolute top-2 left-2 z-10">
              <Badge className="bg-red-500 text-white font-bold">
                <TrendingDown className="w-3 h-3 mr-1" />
                {Math.abs(nft.price_change_24h).toFixed(0)}% OFF
              </Badge>
            </div>
            
            <NFTCard nft={nft} currentUser={currentUser} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}