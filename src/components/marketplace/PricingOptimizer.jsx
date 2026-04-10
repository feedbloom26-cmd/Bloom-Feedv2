import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sparkles, Loader2, TrendingUp, DollarSign, BarChart3, Target, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";

export default function PricingOptimizer({ nft, open, onClose, onApplyPrice }) {
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);

  const analyzePricing = async () => {
    setLoading(true);
    try {
      // Get market data via backend to avoid User permission issues
      let allNFTs = [];
      let transactions = [];
      
      try {
        // Use direct fetch to completely bypass SDK
        const token = localStorage.getItem('bloomfeed_token');
        const response = await fetch('/api/functions/getMarketAnalysis', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            category: nft.category,
            collection: nft.collection,
            nft_id: nft.id,
          }),
        });
        const data = await response.json();
        if (data.success) {
          allNFTs = data.similarNFTs || [];
          transactions = data.transactions || [];
        }
      } catch (e) {
        console.log("Could not load market data for analysis");
      }
      
      // Similar NFTs already filtered from backend
      const similarNFTs = allNFTs;

      const prompt = `Analyze and recommend optimal pricing for this NFT:

NFT Details:
- Title: "${nft.title}"
- Category: ${nft.category}
- Collection: ${nft.collection}
- Current Price: ${nft.price} SOL
- Rarity Tier: ${nft.rarity_tier || 'N/A'}
- Rarity Rank: ${nft.rarity_rank ? `#${nft.rarity_rank}` : 'N/A'}
- Views: ${nft.views || 0}
- Likes: ${nft.likes?.length || 0}
- Traits: ${nft.traits?.length || 0}

Market Analysis:
- Similar NFTs Count: ${similarNFTs.length}
- Average Price (Similar): ${similarNFTs.length > 0 ? (similarNFTs.reduce((sum, n) => sum + n.price, 0) / similarNFTs.length).toFixed(3) : 0} SOL
- Category Floor Price: ${Math.min(...similarNFTs.map(n => n.price).filter(p => p > 0))} SOL
- Category Average: ${similarNFTs.length > 0 ? (similarNFTs.reduce((sum, n) => sum + n.price, 0) / similarNFTs.length).toFixed(3) : 0} SOL

Sales History:
- Total Sales: ${transactions.length}
- Last Sale Price: ${transactions.length > 0 ? transactions[0].price : 'N/A'} SOL

Provide:
1. Recommended price (SOL)
2. Price range (min-max SOL)
3. Pricing strategy (competitive, premium, or value)
4. Market positioning analysis
5. Demand indicators
6. 3-4 specific pricing factors
7. Revenue optimization tips

Return as structured JSON.`;

      // Use direct fetch for AI analysis
      const token = localStorage.getItem('bloomfeed_token');
      const aiRes = await fetch('/api/functions/invokeAI', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          prompt: prompt,
          response_json_schema: {
            type: "object",
            properties: {
              recommended_price: { type: "number" },
              price_range: {
                type: "object",
                properties: {
                  min: { type: "number" },
                  max: { type: "number" }
                }
              },
              pricing_strategy: { type: "string" },
              market_positioning: { type: "string" },
              demand_indicators: {
                type: "object",
                properties: {
                  engagement: { type: "string" },
                  rarity: { type: "string" },
                  market_trend: { type: "string" }
                }
              },
              pricing_factors: {
                type: "array",
                items: { type: "string" }
              },
              optimization_tips: {
                type: "array",
                items: { type: "string" }
              }
            }
          }
        }),
      });
      const aiData = await aiRes.json();
      const aiResponse = aiData?.success ? aiData.result : null;

      if (!aiResponse) {
        throw new Error("AI analysis failed");
      }

      setAnalysis(aiResponse);
    } catch (error) {
      console.error("Error analyzing pricing:", error);
      alert("Failed to analyze pricing. Please try again.");
    }
    setLoading(false);
  };

  const handleApplyPrice = (price) => {
    const confirmed = confirm(
      `Apply AI-recommended price?\n\n` +
      `Current: ${nft.price} SOL\n` +
      `New: ${price} SOL\n\n` +
      `This will update your NFT listing.`
    );

    if (confirmed) {
      onApplyPrice?.(price);
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <BarChart3 className="w-6 h-6 text-purple-400" />
            AI Pricing Optimizer
            <Badge className="bg-purple-500/20 text-purple-400">
              <Sparkles className="w-3 h-3 mr-1" />
              AI-Powered
            </Badge>
          </DialogTitle>
        </DialogHeader>

        {!analysis ? (
          <div className="text-center py-12">
            <div className="w-20 h-20 mx-auto mb-6 bg-purple-500/20 rounded-2xl flex items-center justify-center">
              <DollarSign className="w-10 h-10 text-purple-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Optimize Your NFT Pricing</h3>
            <p className="text-gray-400 mb-6 max-w-md mx-auto">
              Get AI-driven pricing recommendations based on market trends, rarity, sales history, and demand indicators.
            </p>
            <Button
              onClick={analyzePricing}
              disabled={loading}
              className="gradient-primary"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Analyzing Market Data...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 mr-2" />
                  Analyze Pricing
                </>
              )}
            </Button>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6"
          >
            {/* Price Recommendation */}
            <Card className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 border-purple-500/50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm text-gray-300 mb-1">AI Recommended Price</p>
                    <p className="text-4xl font-bold text-white">{analysis.recommended_price} SOL</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-300 mb-1">Current Price</p>
                    <p className="text-2xl font-bold text-gray-400">{nft.price} SOL</p>
                  </div>
                </div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm text-gray-400">Optimal Range</p>
                    <p className="text-white font-semibold">
                      {analysis.price_range.min} - {analysis.price_range.max} SOL
                    </p>
                  </div>
                  <Badge className="bg-purple-500 text-white">
                    {analysis.pricing_strategy}
                  </Badge>
                </div>
                <Button
                  onClick={() => handleApplyPrice(analysis.recommended_price)}
                  className="w-full gradient-primary"
                >
                  <DollarSign className="w-4 h-4 mr-2" />
                  Apply Recommended Price
                </Button>
              </CardContent>
            </Card>

            {/* Market Positioning */}
            <Card className="bg-white/5 border-white/10">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Target className="w-5 h-5 text-blue-400" />
                  Market Positioning
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-300">{analysis.market_positioning}</p>
              </CardContent>
            </Card>

            {/* Demand Indicators */}
            <Card className="bg-white/5 border-white/10">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <TrendingUp className="w-5 h-5 text-green-400" />
                  Demand Indicators
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Engagement</p>
                    <Badge className="bg-green-500/20 text-green-400">
                      {analysis.demand_indicators.engagement}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Rarity</p>
                    <Badge className="bg-purple-500/20 text-purple-400">
                      {analysis.demand_indicators.rarity}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Market Trend</p>
                    <Badge className="bg-blue-500/20 text-blue-400">
                      {analysis.demand_indicators.market_trend}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Pricing Factors */}
            <Card className="bg-white/5 border-white/10">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <AlertCircle className="w-5 h-5 text-yellow-400" />
                  Key Pricing Factors
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {analysis.pricing_factors.map((factor, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex items-start gap-2 p-3 bg-white/5 rounded-lg"
                    >
                      <div className="w-6 h-6 bg-yellow-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-yellow-400 font-bold text-xs">{index + 1}</span>
                      </div>
                      <p className="text-white text-sm">{factor}</p>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Optimization Tips */}
            <Card className="bg-white/5 border-white/10">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Sparkles className="w-5 h-5 text-purple-400" />
                  Revenue Optimization Tips
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {analysis.optimization_tips.map((tip, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex items-start gap-2 p-3 bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-lg border border-purple-500/20"
                    >
                      <Sparkles className="w-5 h-5 text-purple-400 flex-shrink-0" />
                      <p className="text-white text-sm">{tip}</p>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button
                onClick={analyzePricing}
                disabled={loading}
                variant="outline"
                className="flex-1 border-white/20"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Reanalyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Reanalyze
                  </>
                )}
              </Button>
              <Button
                onClick={() => handleApplyPrice(analysis.recommended_price)}
                className="flex-1 gradient-primary"
              >
                <DollarSign className="w-4 h-4 mr-2" />
                Apply Price
              </Button>
            </div>
          </motion.div>
        )}
      </DialogContent>
    </Dialog>
  );
}