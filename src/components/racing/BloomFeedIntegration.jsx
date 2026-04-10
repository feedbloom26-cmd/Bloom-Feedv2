import React, { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ShoppingCart, TrendingUp, Lock, X, ExternalLink,
  Coins, Zap, Award
} from "lucide-react";

export default function BloomFeedIntegration({ onClose }) {
  const [activeTab, setActiveTab] = useState("marketplace");

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-gradient-to-br from-gray-900 to-black border-2 border-purple-500 rounded-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">BloomFeed Hub</h2>
              <p className="text-sm text-gray-400">NFTs, Trading & Staking</p>
            </div>
          </div>
          <Button
            onClick={onClose}
            variant="ghost"
            size="icon"
            className="text-white hover:bg-white/10"
          >
            <X className="w-6 h-6" />
          </Button>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full grid grid-cols-3 bg-black/40 border-b border-white/10">
            <TabsTrigger value="marketplace" className="data-[state=active]:bg-purple-500/20">
              <ShoppingCart className="w-4 h-4 mr-2" />
              NFT Marketplace
            </TabsTrigger>
            <TabsTrigger value="dex" className="data-[state=active]:bg-purple-500/20">
              <TrendingUp className="w-4 h-4 mr-2" />
              DEX Trading
            </TabsTrigger>
            <TabsTrigger value="staking" className="data-[state=active]:bg-purple-500/20">
              <Lock className="w-4 h-4 mr-2" />
              Staking
            </TabsTrigger>
          </TabsList>

          <div className="p-4 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 140px)' }}>
            <TabsContent value="marketplace" className="mt-0">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-white">Car & Parts NFTs</h3>
                    <p className="text-sm text-gray-400">Trade racing NFTs on BloomFeed marketplace</p>
                  </div>
                  <Button
                    onClick={() => window.open('https://bloom-feed.com/nft-market', '_blank')}
                    className="bg-gradient-to-r from-purple-500 to-pink-500"
                  >
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Open Full Market
                  </Button>
                </div>

                <div className="bg-black/40 rounded-xl border border-white/10 overflow-hidden">
                  <iframe
                    src="https://bloom-feed.com/nft-market"
                    className="w-full h-[500px] border-0"
                    title="BloomFeed NFT Marketplace"
                  />
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <Card className="bg-white/5 border-purple-500/30">
                    <CardContent className="p-4">
                      <ShoppingCart className="w-8 h-8 text-purple-400 mb-2" />
                      <h4 className="font-bold text-white mb-1">Buy Cars</h4>
                      <p className="text-sm text-gray-400">Browse racing car NFTs</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-white/5 border-blue-500/30">
                    <CardContent className="p-4">
                      <Award className="w-8 h-8 text-blue-400 mb-2" />
                      <h4 className="font-bold text-white mb-1">Upgrade Parts</h4>
                      <p className="text-sm text-gray-400">Buy performance parts</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-white/5 border-green-500/30">
                    <CardContent className="p-4">
                      <Coins className="w-8 h-8 text-yellow-400 mb-2" />
                      <h4 className="font-bold text-white mb-1">Sell & Earn</h4>
                      <p className="text-sm text-gray-400">List your NFTs for sale</p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="dex" className="mt-0">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-white">Swap $BLOOM Tokens</h3>
                    <p className="text-sm text-gray-400">Trade racing rewards on BloomFeed DEX</p>
                  </div>
                  <Button
                    onClick={() => window.open('https://bloom-feed.com/dex', '_blank')}
                    className="bg-gradient-to-r from-green-500 to-emerald-500"
                  >
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Open Full DEX
                  </Button>
                </div>

                <div className="bg-black/40 rounded-xl border border-white/10 overflow-hidden">
                  <iframe
                    src="https://bloom-feed.com/dex"
                    className="w-full h-[500px] border-0"
                    title="BloomFeed DEX"
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <Card className="bg-white/5 border-green-500/30">
                    <CardContent className="p-4">
                      <TrendingUp className="w-8 h-8 text-green-400 mb-2" />
                      <h4 className="font-bold text-white mb-1">Instant Swaps</h4>
                      <p className="text-sm text-gray-400">Convert $BLOOM to SOL/USDC instantly</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-white/5 border-blue-500/30">
                    <CardContent className="p-4">
                      <Coins className="w-8 h-8 text-blue-400 mb-2" />
                      <h4 className="font-bold text-white mb-1">Add Liquidity</h4>
                      <p className="text-sm text-gray-400">Earn fees by providing liquidity</p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="staking" className="mt-0">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-white">Stake $BLOOM Tokens</h3>
                    <p className="text-sm text-gray-400">Earn passive income on your racing rewards</p>
                  </div>
                  <Button
                    onClick={() => window.open('https://bloom-feed.com/staking', '_blank')}
                    className="bg-gradient-to-r from-yellow-500 to-orange-500 text-black font-bold"
                  >
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Open Staking
                  </Button>
                </div>

                <div className="bg-gradient-to-br from-purple-900/20 to-pink-900/20 rounded-xl border-2 border-yellow-500/30 p-6">
                  <div className="text-center mb-6">
                    <Lock className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
                    <h4 className="text-3xl font-bold text-white mb-2">Stake & Earn</h4>
                    <p className="text-gray-300">Lock your $BLOOM tokens to earn rewards</p>
                  </div>

                  <div className="grid md:grid-cols-3 gap-4 mb-6">
                    <div className="text-center">
                      <p className="text-sm text-gray-400 mb-1">APY</p>
                      <p className="text-3xl font-bold text-yellow-400">24.5%</p>
                    </div>
                    <div className="text-center">
                      <p className="text-sm text-gray-400 mb-1">Total Staked</p>
                      <p className="text-2xl font-bold text-white">12.4M $BLOOM</p>
                    </div>
                    <div className="text-center">
                      <p className="text-sm text-gray-400 mb-1">Lock Period</p>
                      <p className="text-2xl font-bold text-cyan-400">Flexible</p>
                    </div>
                  </div>

                  <Button
                    onClick={() => window.open('https://bloom-feed.com/staking', '_blank')}
                    className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 text-black font-bold text-lg py-6"
                  >
                    <Lock className="w-5 h-5 mr-2" />
                    Start Staking Now
                  </Button>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <Card className="bg-white/5 border-yellow-500/30">
                    <CardContent className="p-4">
                      <Zap className="w-8 h-8 text-yellow-400 mb-2" />
                      <h4 className="font-bold text-white mb-1">Flexible Staking</h4>
                      <p className="text-sm text-gray-400">Unstake anytime with no penalties</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-white/5 border-orange-500/30">
                    <CardContent className="p-4">
                      <Award className="w-8 h-8 text-orange-400 mb-2" />
                      <h4 className="font-bold text-white mb-1">Bonus Rewards</h4>
                      <p className="text-sm text-gray-400">Earn extra NFT drops for stakers</p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </motion.div>
    </motion.div>
  );
}