import React from "react";
import { motion } from "framer-motion";
import { TrendingUp, Zap } from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatDistanceToNow } from "date-fns";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function RecentlySoldSection({ transactions }) {
  // Get last 10 sales
  const recentSales = transactions
    .filter(t => t.transaction_type === "sale")
    .sort((a, b) => new Date(b.created_date) - new Date(a.created_date))
    .slice(0, 10);

  if (recentSales.length === 0) return null;

  return (
    <div className="mb-12">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-green-500/20 rounded-xl flex items-center justify-center">
          <TrendingUp className="w-6 h-6 text-green-400" />
        </div>
        <div>
          <h2 className="text-2xl font-bold theme-text">💎 Recently Sold</h2>
          <p className="theme-text-tertiary text-sm">Latest marketplace activity</p>
        </div>
      </div>

      <Card className="theme-card border-white/10 overflow-hidden">
        <div className="divide-y divide-white/10">
          {recentSales.map((sale, index) => (
            <motion.div
              key={sale.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Link 
                to={`${createPageUrl("NFTDetail")}?id=${sale.nft_id}`}
                className="flex items-center gap-4 p-4 hover:bg-white/5 transition-colors"
              >
                {/* NFT Image */}
                <img 
                  src={sale.nft_image} 
                  alt={sale.nft_title}
                  className="w-12 h-12 rounded-lg object-cover"
                />

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <p className="theme-text font-semibold truncate">{sale.nft_title}</p>
                  <p className="theme-text-tertiary text-sm">
                    {sale.from_name} → {sale.to_name}
                  </p>
                </div>

                {/* Price */}
                <div className="text-right">
                  <p className="theme-text font-bold flex items-center gap-1">
                    <Zap className="w-4 h-4 text-yellow-400" />
                    {sale.price} SOL
                  </p>
                  <p className="theme-text-tertiary text-xs">
                    {formatDistanceToNow(new Date(sale.created_date), { addSuffix: true })}
                  </p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </Card>
    </div>
  );
}