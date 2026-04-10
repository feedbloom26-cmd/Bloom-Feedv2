import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useBackend } from "@/hooks/useBackend";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, ArrowRight, Loader2, History } from "lucide-react";
import { motion } from "framer-motion";
import moment from "moment";

export default function TradingHistory({ userAddress }) {
  const base44 = useBackend();
  const { data: trades, isLoading } = useQuery({
    queryKey: ['swap-history', userAddress],
    queryFn: async () => {
      if (!userAddress) return [];
      return await base44.entities.SwapHistory.filter(
        { user_address: userAddress },
        '-created_date',
        50
      );
    },
    enabled: !!userAddress,
    initialData: [],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin theme-text-tertiary" />
      </div>
    );
  }

  if (!trades || trades.length === 0) {
    return (
      <div className="text-center py-12">
        <History className="w-16 h-16 mx-auto theme-text-tertiary mb-4" />
        <h3 className="text-xl font-bold theme-text mb-2">No Trading History</h3>
        <p className="theme-text-secondary">Your completed swaps will appear here</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {trades.map((trade, index) => (
        <motion.div
          key={trade.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.05 }}
        >
          <Card className="theme-card border-white/10 hover:border-purple-500/30 transition-colors">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                {/* Tokens Swapped */}
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    {trade.from_token_logo ? (
                      <img 
                        src={trade.from_token_logo} 
                        alt={trade.from_token_symbol} 
                        className="w-8 h-8 rounded-full"
                        onError={(e) => { e.target.style.display = 'none'; }}
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center">
                        <span className="text-xs font-bold theme-text">{trade.from_token_symbol?.slice(0, 2)}</span>
                      </div>
                    )}
                    <div>
                      <p className="font-bold theme-text">{parseFloat(trade.from_amount).toLocaleString(undefined, { maximumFractionDigits: 6 })}</p>
                      <p className="text-xs theme-text-tertiary">{trade.from_token_symbol}</p>
                    </div>
                  </div>

                  <ArrowRight className="w-5 h-5 theme-text-tertiary" />

                  <div className="flex items-center gap-2">
                    {trade.to_token_logo ? (
                      <img 
                        src={trade.to_token_logo} 
                        alt={trade.to_token_symbol} 
                        className="w-8 h-8 rounded-full"
                        onError={(e) => { e.target.style.display = 'none'; }}
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center">
                        <span className="text-xs font-bold theme-text">{trade.to_token_symbol?.slice(0, 2)}</span>
                      </div>
                    )}
                    <div>
                      <p className="font-bold text-green-400">{parseFloat(trade.to_amount).toLocaleString(undefined, { maximumFractionDigits: 6 })}</p>
                      <p className="text-xs theme-text-tertiary">{trade.to_token_symbol}</p>
                    </div>
                  </div>
                </div>

                {/* Status & Details */}
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm theme-text-secondary">
                      {moment(trade.created_date).format('MMM D, YYYY')}
                    </p>
                    <p className="text-xs theme-text-tertiary">
                      {moment(trade.created_date).format('h:mm A')}
                    </p>
                  </div>

                  <Badge className={`${
                    trade.status === 'confirmed' ? 'bg-green-500/20 text-green-300' :
                    trade.status === 'pending' ? 'bg-yellow-500/20 text-yellow-300' :
                    'bg-red-500/20 text-red-300'
                  }`}>
                    {trade.status || 'Confirmed'}
                  </Badge>

                  <a
                    href={`https://solscan.io/tx/${trade.transaction_signature}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button variant="ghost" size="sm" className="theme-text-secondary hover:theme-text">
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  </a>
                </div>
              </div>

              {/* Extra Details */}
              {trade.platform_fee > 0 && (
                <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between text-xs">
                  <span className="theme-text-tertiary">Platform Fee</span>
                  <span className="theme-text-secondary">{trade.platform_fee} {trade.to_token_symbol}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}