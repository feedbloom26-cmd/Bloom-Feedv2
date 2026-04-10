import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, TrendingUp, TrendingDown } from "lucide-react";

export default function BotTradeHistory({ trades, loading }) {
  if (loading) {
    return (
      <div className="text-center py-12">
        <Loader2 className="w-8 h-8 animate-spin mx-auto theme-text-tertiary" />
      </div>
    );
  }

  if (trades.length === 0) {
    return (
      <Card className="theme-card border-white/10">
        <CardContent className="p-12 text-center">
          <TrendingUp className="w-16 h-16 theme-text-tertiary mx-auto mb-4" />
          <h3 className="text-xl font-bold theme-text mb-2">No Trades Yet</h3>
          <p className="theme-text-secondary">
            Your bots haven't executed any trades yet. Activate a bot to start trading.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="theme-card border-white/10">
      <CardHeader>
        <CardTitle className="theme-text">Recent Bot Trades</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {trades.map((trade) => (
            <div key={trade.id} className="bg-white/5 rounded-lg p-4 border border-white/10">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h4 className="font-semibold theme-text">{trade.bot_name}</h4>
                  <p className="text-sm theme-text-tertiary">{trade.strategy_signal}</p>
                </div>
                <Badge className={trade.trade_type === 'buy' ? "bg-green-500/20 text-green-300" : "bg-red-500/20 text-red-300"}>
                  {trade.trade_type}
                </Badge>
              </div>
              
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="theme-text-tertiary">Amount</p>
                  <p className="theme-text font-mono">
                    {trade.from_amount?.toFixed(4)} {trade.from_token_symbol}
                  </p>
                </div>
                <div>
                  <p className="theme-text-tertiary">Price</p>
                  <p className="theme-text font-mono">
                    ${trade.execution_price?.toFixed(6)}
                  </p>
                </div>
                <div>
                  <p className="theme-text-tertiary">Received</p>
                  <p className="theme-text font-mono">
                    {trade.to_amount?.toFixed(2)} {trade.to_token_symbol}
                  </p>
                </div>
              </div>

              {trade.execution_date && (
                <p className="text-xs theme-text-tertiary mt-2">
                  {new Date(trade.execution_date).toLocaleString()}
                </p>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}