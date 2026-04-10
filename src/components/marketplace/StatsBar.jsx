import React from "react";
import { Card } from "@/components/ui/card";
import { TrendingUp, DollarSign, Package, Users } from "lucide-react";
import { motion } from "framer-motion";

export default function StatsBar({ nfts, collections }) {
  const totalVolume = nfts.reduce((sum, nft) => sum + (nft.total_volume || 0), 0);
  const listedCount = nfts.filter((nft) => nft.is_listed).length;
  const avgPrice = nfts.length > 0 ? nfts.reduce((sum, nft) => sum + nft.price, 0) / nfts.length : 0;

  const stats = [
    {
      label: "Total Volume",
      value: `${totalVolume.toFixed(2)} SOL`,
      icon: DollarSign,
      color: "text-green-400",
      bgColor: "bg-green-500/20",
    },
    {
      label: "NFTs Listed",
      value: listedCount.toLocaleString(),
      icon: Package,
      color: "text-blue-400",
      bgColor: "bg-blue-500/20",
    },
    {
      label: "Avg Price",
      value: `${avgPrice.toFixed(2)} SOL`,
      icon: TrendingUp,
      color: "text-purple-400",
      bgColor: "bg-purple-500/20",
    },
    {
      label: "Collections",
      value: collections?.length || 0,
      icon: Users,
      color: "text-pink-400",
      bgColor: "bg-pink-500/20",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {stats.map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
        >
          <Card className="glass-effect border-white/10 p-4 hover:border-purple-500/50 transition-all">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 ${stat.bgColor} rounded-xl flex items-center justify-center`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
              <div>
                <p className="text-sm text-gray-400">{stat.label}</p>
                <p className="text-lg font-bold text-white">{stat.value}</p>
              </div>
            </div>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}