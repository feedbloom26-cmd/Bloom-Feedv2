import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Route, 
  Loader2,
  ArrowRight,
  TrendingUp,
  Zap,
  CheckCircle,
  Info
} from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { motion } from "framer-motion";

export default function SmartOrderRouting({ 
  inputMint, 
  outputMint, 
  inputSymbol = 'SOL',
  outputSymbol = 'USDC'
}) {
  const base44 = useBackend();
  const [amount, setAmount] = useState("");
  const [splitCount, setSplitCount] = useState(3);
  const [routingResult, setRoutingResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const analyzeRouting = async () => {
    if (!amount || parseFloat(amount) <= 0) return;

    setLoading(true);
    try {
      const amountLamports = parseFloat(amount) * 1e9; // Convert to lamports
      
      const { data } = await base44.functions.invoke('smartOrderRouting', {
        inputMint: inputMint || 'So11111111111111111111111111111111111111112',
        outputMint: outputMint || 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        totalAmount: amountLamports,
        splitCount,
        slippageBps: 50
      });

      if (data.success) {
        setRoutingResult(data);
      }
    } catch (err) {
      console.error('Routing analysis error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="theme-card border-white/10">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Route className="w-5 h-5 text-blue-400" />
          Smart Order Routing
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert className="bg-blue-500/10 border-blue-500/30">
          <Info className="w-4 h-4 text-blue-400" />
          <AlertDescription className="text-blue-200 text-sm">
            Split large orders across multiple routes for better execution and reduced price impact
          </AlertDescription>
        </Alert>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm theme-text-secondary mb-2 block">Amount ({inputSymbol})</label>
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="100"
              className="bg-white/5 border-white/10"
            />
          </div>
          <div>
            <label className="text-sm theme-text-secondary mb-2 block">Split Count</label>
            <select
              value={splitCount}
              onChange={(e) => setSplitCount(parseInt(e.target.value))}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white"
            >
              <option value={2}>2 parts</option>
              <option value={3}>3 parts</option>
              <option value={4}>4 parts</option>
              <option value={5}>5 parts</option>
            </select>
          </div>
        </div>

        <Button
          onClick={analyzeRouting}
          disabled={loading || !amount}
          className="w-full gradient-primary"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
          ) : (
            <Zap className="w-4 h-4 mr-2" />
          )}
          Analyze Routing
        </Button>

        {routingResult && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {/* Comparison */}
            <div className="bg-white/5 rounded-lg p-4">
              <div className="flex items-center justify-between mb-4">
                <span className="theme-text-secondary">Routing Comparison</span>
                {routingResult.comparison?.recommendSplit ? (
                  <Badge className="bg-green-500/20 text-green-300">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Split Recommended
                  </Badge>
                ) : (
                  <Badge className="bg-gray-500/20 text-gray-300">
                    Single Order Optimal
                  </Badge>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-black/20 rounded-lg p-3">
                  <p className="text-xs theme-text-tertiary mb-1">Single Order Output</p>
                  <p className="text-lg font-bold text-white">
                    {(routingResult.comparison?.singleOrderOutput / 1e6).toFixed(2)} {outputSymbol}
                  </p>
                  <p className="text-xs text-red-300">
                    Impact: {routingResult.comparison?.singleOrderPriceImpact?.toFixed(2)}%
                  </p>
                </div>
                <div className="bg-green-500/10 rounded-lg p-3 border border-green-500/30">
                  <p className="text-xs theme-text-tertiary mb-1">Split Order Output</p>
                  <p className="text-lg font-bold text-green-400">
                    {(routingResult.routing?.totalOutput / 1e6).toFixed(2)} {outputSymbol}
                  </p>
                  <p className="text-xs text-green-300">
                    Impact: {routingResult.routing?.averagePriceImpact}%
                  </p>
                </div>
              </div>

              {parseFloat(routingResult.comparison?.improvement) > 0 && (
                <div className="mt-3 text-center">
                  <span className="text-green-400 font-bold">
                    +{routingResult.comparison?.improvement}% better execution with split orders
                  </span>
                </div>
              )}
            </div>

            {/* Split Details */}
            {routingResult.routing?.splits && (
              <div>
                <p className="text-sm font-semibold text-white mb-3">Order Splits</p>
                <div className="space-y-2">
                  {routingResult.routing.splits.map((split, i) => (
                    <div key={i} className="bg-white/5 rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm theme-text">Split {split.splitIndex}</span>
                        <span className="text-sm text-green-300">
                          {(split.inputAmount / 1e9).toFixed(4)} → {(split.outputAmount / 1e6).toFixed(2)}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {split.route?.map((r, j) => (
                          <Badge key={j} className="bg-purple-500/20 text-purple-300 text-xs">
                            {r.dex} ({r.percent}%)
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* DEX Distribution */}
            {routingResult.routing?.dexDistribution && (
              <div>
                <p className="text-sm font-semibold text-white mb-3">DEX Distribution</p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(routingResult.routing.dexDistribution).map(([dex, info]) => (
                    <Badge key={dex} className="bg-blue-500/20 text-blue-300">
                      {dex}: {(info.volume / 1e9).toFixed(2)} {inputSymbol}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Recommendation */}
            <Alert className={routingResult.comparison?.recommendSplit ? 
              "bg-green-500/10 border-green-500/30" : 
              "bg-blue-500/10 border-blue-500/30"
            }>
              <TrendingUp className="w-4 h-4" />
              <AlertDescription className={routingResult.comparison?.recommendSplit ?
                "text-green-200" : "text-blue-200"
              }>
                {routingResult.recommendation}
              </AlertDescription>
            </Alert>
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}