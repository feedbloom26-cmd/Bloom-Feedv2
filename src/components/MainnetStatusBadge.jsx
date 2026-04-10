import React from "react";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Zap } from "lucide-react";
import { motion } from "framer-motion";

export default function MainnetStatusBadge({ variant = "default" }) {
  if (variant === "hero") {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/50 rounded-full backdrop-blur-sm"
      >
        <div className="relative flex items-center">
          <Zap className="w-4 h-4 text-green-400 animate-pulse" />
          <span className="absolute inset-0 w-4 h-4">
            <span className="absolute inset-0 rounded-full bg-green-400 animate-ping opacity-75" />
          </span>
        </div>
        <span className="text-sm font-semibold text-green-400">LIVE ON MAINNET</span>
        <CheckCircle className="w-4 h-4 text-green-400" />
      </motion.div>
    );
  }

  return (
    <Badge className="bg-green-500/20 text-green-400 border-green-500/50 gap-1.5">
      <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
      Mainnet
    </Badge>
  );
}