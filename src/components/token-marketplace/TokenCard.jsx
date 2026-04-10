import React from "react";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Activity, DollarSign } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function TokenCard({ token, onClick }) {
  const priceChange = token.priceChange24h || 0;
  const isPositive = priceChange > 0;

  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -4 }}
      onClick={onClick}
      className="theme-card p-6 rounded-xl cursor-pointer border border-white/10 hover:border-purple-500/50 transition-all group"
    >
      {/* Token Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          {token.logo ? (
            <img
              src={token.logo}
              alt={token.symbol}
              className="w-12 h-12 rounded-full border-2 border-white/10"
              onError={(e) => {
                e.target.src = `https://ui-avatars.com/api/?name=${token.symbol}&background=A855F7&color=fff`;
              }}
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold">
              {token.symbol?.charAt(0)}
            </div>
          )}
          <div>
            <h3 className="font-bold theme-text text-lg group-hover:text-purple-400 transition-colors">
              {token.symbol}
            </h3>
            <p className="text-sm theme-text-secondary truncate max-w-[120px]">
              {token.name}
            </p>
          </div>
        </div>

        {Math.abs(priceChange) > 10 && (
          <Badge className={isPositive ? "bg-green-500" : "bg-red-500"}>
            🔥 HOT
          </Badge>
        )}
      </div>

      {/* Price Info */}
      <div className="space-y-3">
        <div>
          <p className="text-sm theme-text-secondary">Price</p>
          <p className="text-2xl font-bold theme-text">
            ${token.price?.toFixed(token.price < 0.01 ? 6 : 4) || '0.00'}
          </p>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isPositive ? (
              <TrendingUp className="w-4 h-4 text-green-500" />
            ) : (
              <TrendingDown className="w-4 h-4 text-red-500" />
            )}
            <span className={`font-bold ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
              {isPositive ? '+' : ''}{priceChange.toFixed(2)}%
            </span>
          </div>
          <span className="text-sm theme-text-tertiary">24h</span>
        </div>

        {/* Stats */}
        <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs theme-text-tertiary flex items-center gap-1">
              <Activity className="w-3 h-3" />
              Volume 24h
            </p>
            <p className="text-sm font-semibold theme-text">
              ${token.volume24h ? (token.volume24h / 1000000).toFixed(2) : '0'}M
            </p>
          </div>
          <div>
            <p className="text-xs theme-text-tertiary flex items-center gap-1">
              <DollarSign className="w-3 h-3" />
              Market Cap
            </p>
            <p className="text-sm font-semibold theme-text">
              ${token.marketCap ? (token.marketCap / 1000000).toFixed(1) : '0'}M
            </p>
          </div>
        </div>

        {/* Liquidity */}
        {token.liquidity && (
          <div className="pt-2">
            <p className="text-xs theme-text-tertiary">Liquidity</p>
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-white/5 rounded-full h-2">
                <div
                  className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full"
                  style={{ width: `${Math.min((token.liquidity / 1000000) * 10, 100)}%` }}
                />
              </div>
              <span className="text-xs theme-text-secondary">
                ${(token.liquidity / 1000000).toFixed(1)}M
              </span>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}