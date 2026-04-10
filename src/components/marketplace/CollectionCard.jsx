
import React from "react";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function CollectionCard({ collection }) {
  return (
    <Link to={`${createPageUrl("CollectionDetail")}?id=${collection.id}`}>
      <motion.div whileHover={{ y: -8 }} transition={{ duration: 0.3 }}>
        <Card className="overflow-hidden bg-[#15161A] border-white/10 hover:border-purple-500/50 transition-all">
          {/* Banner */}
          <div className="relative h-32 bg-gradient-to-r from-purple-900 to-pink-900">
            {collection.banner_url && (
              <img
                src={collection.banner_url}
                alt={collection.name}
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-black/30" />
          </div>

          {/* Logo */}
          <div className="relative px-4 pb-4">
            <div className="absolute -top-8 left-4">
              <div className="w-16 h-16 rounded-xl border-4 border-[#15161A] overflow-hidden bg-gradient-to-br from-purple-500 to-pink-500">
                {collection.logo_url ? (
                  <img
                    src={collection.logo_url}
                    alt={collection.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white font-bold text-xl">
                    {collection.name[0]}
                  </div>
                )}
              </div>
            </div>

            <div className="pt-10">
              <div className="flex items-center gap-1.5 mb-2">
                <h3 className="font-bold text-white text-lg truncate">{collection.name}</h3>
                {collection.is_verified && (
                  <img 
                    src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68eb13a81222896c87c279fe/228703cb2_modern--removebg-preview.png"
                    alt="Verified"
                    className="w-5 h-5 flex-shrink-0"
                  />
                )}
              </div>

              <p className="text-sm text-gray-400 line-clamp-2 mb-3">
                {collection.description || "No description available"}
              </p>

              <div className="grid grid-cols-3 gap-2 mb-3">
                <div>
                  <p className="text-xs text-gray-500">Floor</p>
                  <p className="text-sm font-semibold text-white">
                    {collection.floor_price?.toFixed(2) || "0"} SOL
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Volume</p>
                  <p className="text-sm font-semibold text-white">
                    {collection.total_volume?.toFixed(0) || "0"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Items</p>
                  <p className="text-sm font-semibold text-white">
                    {collection.total_supply?.toLocaleString() || "0"}
                  </p>
                </div>
              </div>

              {collection.category && (
                <Badge variant="secondary" className="bg-purple-500/20 text-purple-400">
                  {collection.category}
                </Badge>
              )}
            </div>
          </div>
        </Card>
      </motion.div>
    </Link>
  );
}
