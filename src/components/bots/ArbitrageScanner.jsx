import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Zap, 
  RefreshCw, 
  Loader2,
  ArrowRight,
  DollarSign,
  TrendingUp,
  Clock
} from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { motion } from "framer-motion";

export default function ArbitrageScanner({ customPairs }) {
  const base44 = useBackend();
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastScan, setLastScan] = useState(null);

  const scanArbitrage = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const { data } = await base44.functions.invoke('getArbitrageOpportunities', {
        tokenPairs: customPairs,
        minProfitPercent: 0.3
      });
      
      if (data.success) {
        setOpportunities(data.opportunities);
        setLastScan(new Date());
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    scanArbitrage();
    // Auto-scan every 30 seconds
    const interval = setInterval(scanArbitrage, 30000);
    return () => clearInterval(interval);
  }, []);

  const getConfidenceColor = (confidence) => {
    switch (confidence) {
      case 'high': return 'bg-green-500 text-white';
      case 'medium': return 'bg-yellow-500 text-black';
      case 'low': return 'bg-red-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card className="theme-card border-white/10">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-white">
            <Zap className="w-5 h-5 text-yellow-400" />
            Arbitrage Scanner
          </CardTitle>
          <div className="flex items-center gap-2">
            {lastScan && (
              <span className="text-xs theme-text-tertiary flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {lastScan.toLocaleTimeString()}
              </span>
            )}
            <Button onClick={scanArbitrage} variant="ghost" size="icon" disabled={loading}>
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading && opportunities.length === 0 ? (
            <div className="text-center py-8">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-yellow-400" />
              <p className="theme-text-secondary">Scanning for arbitrage opportunities...</p>
            </div>
          ) : error ? (
            <Alert className="bg-red-500/10 border-red-500/30">
              <AlertDescription className="text-red-200">{error}</AlertDescription>
            </Alert>
          ) : opportunities.length === 0 ? (
            <div className="text-center py-8">
              <Zap className="w-12 h-12 text-gray-500 mx-auto mb-4" />
              <p className="theme-text-secondary">No arbitrage opportunities found</p>
              <p className="text-xs theme-text-tertiary mt-2">
                Scanning for opportunities with &gt;0.3% profit
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <Alert className="bg-green-500/10 border-green-500/30">
                <TrendingUp className="w-4 h-4 text-green-400" />
                <AlertDescription className="text-green-200">
                  Found {opportunities.length} potential arbitrage opportunities
                </AlertDescription>
              </Alert>

              {opportunities.map((opp, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-white/5 border border-white/10 rounded-lg p-4 hover:border-yellow-500/30 transition-all"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Badge className={getConfidenceColor(opp.confidence)}>
                        {opp.confidence}
                      </Badge>
                      <span className="text-sm theme-text-tertiary">{opp.type?.replace('_', ' ')}</span>
                    </div>
                    <Badge className="bg-green-500/20 text-green-300 text-lg">
                      +{opp.profitPercent}%
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-lg font-bold text-white">{opp.inputToken}</span>
                    <ArrowRight className="w-4 h-4 theme-text-tertiary" />
                    <span className="text-lg font-bold text-white">{opp.outputToken}</span>
                    <ArrowRight className="w-4 h-4 theme-text-tertiary" />
                    <span className="text-lg font-bold text-white">{opp.inputToken}</span>
                  </div>

                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="theme-text-tertiary">Start</p>
                      <p className="text-white font-mono">{opp.startAmount?.toFixed(4)}</p>
                    </div>
                    <div>
                      <p className="theme-text-tertiary">End</p>
                      <p className="text-white font-mono">{opp.endAmount?.toFixed(4)}</p>
                    </div>
                    <div>
                      <p className="theme-text-tertiary">Net Profit</p>
                      <p className="text-green-400 font-mono flex items-center gap-1">
                        <DollarSign className="w-3 h-3" />
                        {opp.netProfit?.toFixed(6)}
                      </p>
                    </div>
                  </div>

                  {opp.route1 && (
                    <div className="mt-3 pt-3 border-t border-white/10">
                      <p className="text-xs theme-text-tertiary mb-1">Routes:</p>
                      <p className="text-xs text-blue-300">1: {opp.route1}</p>
                      <p className="text-xs text-purple-300">2: {opp.route2}</p>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}

          <p className="text-xs theme-text-tertiary text-center">
            ⚡ Auto-scanning every 30 seconds • Gas costs factored in
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
}