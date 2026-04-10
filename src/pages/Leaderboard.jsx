import React, { useState, useMemo } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Trophy, TrendingUp, Flame, Zap, Crown, Medal, Award } from "lucide-react";
import { motion } from "framer-motion";

export default function Leaderboard() {
  const base44 = useBackend();
  const [timeRange, setTimeRange] = useState("all"); // all, week, month

  const { data: users } = useQuery({
    queryKey: ['users'],
    queryFn: () => base44.entities.User.list(),
    initialData: [],
  });

  const { data: nfts } = useQuery({
    queryKey: ['nfts'],
    queryFn: () => base44.entities.NFT.list(),
    initialData: [],
  });

  const { data: posts } = useQuery({
    queryKey: ['posts'],
    queryFn: () => base44.entities.Post.list(),
    initialData: [],
  });

  const { data: transactions } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => base44.entities.Transaction.list(),
    initialData: [],
  });

  // Calculate top creators by NFTs created
  const topCreators = useMemo(() => {
    const creatorStats = {};
    
    nfts.forEach(nft => {
      if (!creatorStats[nft.creator]) {
        const user = users.find(u => u.wallet_address === nft.creator || u.email === nft.creator);
        creatorStats[nft.creator] = {
          wallet: nft.creator,
          name: nft.creator_name || user?.full_name || "Anonymous",
          avatar: user?.avatar_url || "",
          nfts_created: 0,
          total_volume: 0,
          total_likes: 0,
        };
      }
      creatorStats[nft.creator].nfts_created++;
      creatorStats[nft.creator].total_volume += nft.total_volume || 0;
      creatorStats[nft.creator].total_likes += nft.likes?.length || 0;
    });

    return Object.values(creatorStats)
      .sort((a, b) => b.nfts_created - a.nfts_created)
      .slice(0, 100);
  }, [nfts, users]);

  // Calculate top collectors by NFTs owned
  const topCollectors = useMemo(() => {
    const collectorStats = {};
    
    nfts.forEach(nft => {
      if (nft.owner) {
        if (!collectorStats[nft.owner]) {
          const user = users.find(u => u.wallet_address === nft.owner || u.email === nft.owner);
          collectorStats[nft.owner] = {
            wallet: nft.owner,
            name: nft.owner_name || user?.full_name || "Anonymous",
            avatar: user?.avatar_url || "",
            nfts_owned: 0,
            total_value: 0,
          };
        }
        collectorStats[nft.owner].nfts_owned++;
        collectorStats[nft.owner].total_value += nft.price || 0;
      }
    });

    return Object.values(collectorStats)
      .sort((a, b) => b.nfts_owned - a.nfts_owned)
      .slice(0, 100);
  }, [nfts, users]);

  // Calculate top traders by volume
  const topTraders = useMemo(() => {
    const traderStats = {};
    
    transactions.forEach(tx => {
      // Seller stats
      if (!traderStats[tx.from_address]) {
        traderStats[tx.from_address] = {
          wallet: tx.from_address,
          name: tx.from_name || "Anonymous",
          avatar: "",
          sales_volume: 0,
          purchase_volume: 0,
          total_trades: 0,
        };
      }
      traderStats[tx.from_address].sales_volume += tx.price;
      traderStats[tx.from_address].total_trades++;

      // Buyer stats
      if (!traderStats[tx.to_address]) {
        traderStats[tx.to_address] = {
          wallet: tx.to_address,
          name: tx.to_name || "Anonymous",
          avatar: "",
          sales_volume: 0,
          purchase_volume: 0,
          total_trades: 0,
        };
      }
      traderStats[tx.to_address].purchase_volume += tx.price;
      traderStats[tx.to_address].total_trades++;
    });

    return Object.values(traderStats)
      .sort((a, b) => (b.sales_volume + b.purchase_volume) - (a.sales_volume + a.purchase_volume))
      .slice(0, 100);
  }, [transactions]);

  // Calculate top by $BLOOM balance
  const topBloomHolders = useMemo(() => {
    return [...users]
      .filter(u => u.bloom_balance > 0)
      .sort((a, b) => b.bloom_balance - a.bloom_balance)
      .slice(0, 100)
      .map(u => ({
        wallet: u.wallet_address || u.email,
        name: u.full_name || "Anonymous",
        avatar: u.avatar_url || "",
        bloom_balance: u.bloom_balance || 0,
        total_earned: u.total_earned || 0,
      }));
  }, [users]);

  const getRankIcon = (rank) => {
    if (rank === 1) return <Crown className="w-5 h-5 text-yellow-400" />;
    if (rank === 2) return <Medal className="w-5 h-5 text-gray-400" />;
    if (rank === 3) return <Award className="w-5 h-5 text-orange-400" />;
    return <span className="text-gray-400 font-bold">#{rank}</span>;
  };

  const getRankBadge = (rank) => {
    if (rank === 1) return "bg-gradient-to-r from-yellow-500 to-orange-500";
    if (rank === 2) return "bg-gradient-to-r from-gray-400 to-gray-600";
    if (rank === 3) return "bg-gradient-to-r from-orange-400 to-orange-600";
    return "bg-white/5";
  };

  const LeaderboardList = ({ data, type }) => (
    <div className="space-y-3">
      {data.map((item, index) => {
        const rank = index + 1;
        return (
          <motion.div
            key={item.wallet}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.02 }}
          >
            <Card className={`theme-card border-white/10 overflow-hidden hover:border-purple-500/50 transition-all ${
              rank <= 3 ? 'ring-2 ring-purple-500/30' : ''
            }`}>
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  {/* Rank */}
                  <div className={`w-12 h-12 rounded-lg ${getRankBadge(rank)} flex items-center justify-center flex-shrink-0`}>
                    {getRankIcon(rank)}
                  </div>

                  {/* Avatar */}
                  <div className="w-12 h-12 rounded-full overflow-hidden flex-shrink-0">
                    {item.avatar ? (
                      <img src={item.avatar} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full gradient-secondary flex items-center justify-center text-white font-bold text-lg">
                        {item.name[0]?.toUpperCase()}
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="theme-text font-semibold truncate">{item.name}</p>
                    <p className="theme-text-tertiary text-sm truncate">
                      {item.wallet?.slice(0, 8)}...{item.wallet?.slice(-6)}
                    </p>
                  </div>

                  {/* Stats */}
                  <div className="text-right">
                    {type === "creators" && (
                      <>
                        <p className="theme-text font-bold text-lg">{item.nfts_created}</p>
                        <p className="theme-text-tertiary text-sm">NFTs Created</p>
                      </>
                    )}
                    {type === "collectors" && (
                      <>
                        <p className="theme-text font-bold text-lg">{item.nfts_owned}</p>
                        <p className="theme-text-tertiary text-sm">NFTs Owned</p>
                      </>
                    )}
                    {type === "traders" && (
                      <>
                        <p className="theme-text font-bold text-lg">
                          {(item.sales_volume + item.purchase_volume).toFixed(2)} SOL
                        </p>
                        <p className="theme-text-tertiary text-sm">{item.total_trades} Trades</p>
                      </>
                    )}
                    {type === "bloom" && (
                      <>
                        <p className="theme-text font-bold text-lg flex items-center justify-end gap-1">
                          <Zap className="w-4 h-4 text-yellow-400" />
                          {item.bloom_balance.toFixed(0)}
                        </p>
                        <p className="theme-text-tertiary text-sm">$BLOOM</p>
                      </>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold theme-text glow-text flex items-center gap-3">
            <Trophy className="w-8 h-8 text-yellow-400" />
            Leaderboard
          </h1>
          <p className="theme-text-secondary mt-1">Top performers in the BloomFeed community</p>
        </div>

        {/* Top 3 Podium */}
        {topCreators.length >= 3 && (
          <div className="grid grid-cols-3 gap-4 mb-12">
            {/* 2nd Place */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="flex flex-col items-center"
            >
              <div className="relative mb-4">
                <div className="w-20 h-20 rounded-full overflow-hidden ring-4 ring-gray-400">
                  {topCreators[1].avatar ? (
                    <img src={topCreators[1].avatar} alt={topCreators[1].name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full gradient-secondary flex items-center justify-center text-white font-bold text-2xl">
                      {topCreators[1].name[0]}
                    </div>
                  )}
                </div>
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-8 h-8 bg-gray-400 rounded-full flex items-center justify-center text-white font-bold">
                  2
                </div>
              </div>
              <p className="theme-text font-semibold text-center mb-1">{topCreators[1].name}</p>
              <p className="theme-text-tertiary text-sm">{topCreators[1].nfts_created} NFTs</p>
            </motion.div>

            {/* 1st Place */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center -mt-4"
            >
              <Crown className="w-8 h-8 text-yellow-400 mb-2 animate-pulse" />
              <div className="relative mb-4">
                <div className="w-24 h-24 rounded-full overflow-hidden ring-4 ring-yellow-400 shadow-[0_0_30px_rgba(234,179,8,0.5)]">
                  {topCreators[0].avatar ? (
                    <img src={topCreators[0].avatar} alt={topCreators[0].name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full gradient-primary flex items-center justify-center text-white font-bold text-3xl">
                      {topCreators[0].name[0]}
                    </div>
                  )}
                </div>
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-10 h-10 bg-yellow-400 rounded-full flex items-center justify-center text-white font-bold text-lg">
                  1
                </div>
              </div>
              <p className="theme-text font-bold text-lg text-center mb-1">{topCreators[0].name}</p>
              <p className="text-yellow-400 font-semibold">{topCreators[0].nfts_created} NFTs</p>
            </motion.div>

            {/* 3rd Place */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="flex flex-col items-center"
            >
              <div className="relative mb-4">
                <div className="w-20 h-20 rounded-full overflow-hidden ring-4 ring-orange-400">
                  {topCreators[2].avatar ? (
                    <img src={topCreators[2].avatar} alt={topCreators[2].name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full gradient-secondary flex items-center justify-center text-white font-bold text-2xl">
                      {topCreators[2].name[0]}
                    </div>
                  )}
                </div>
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-8 h-8 bg-orange-400 rounded-full flex items-center justify-center text-white font-bold">
                  3
                </div>
              </div>
              <p className="theme-text font-semibold text-center mb-1">{topCreators[2].name}</p>
              <p className="theme-text-tertiary text-sm">{topCreators[2].nfts_created} NFTs</p>
            </motion.div>
          </div>
        )}

        {/* Tabs */}
        <Tabs defaultValue="creators">
          <TabsList className="bg-white/5 border border-white/10 mb-6 grid grid-cols-4 w-full">
            <TabsTrigger value="creators" className="data-[state=active]:bg-purple-500">
              <Flame className="w-4 h-4 mr-2" />
              Creators
            </TabsTrigger>
            <TabsTrigger value="collectors" className="data-[state=active]:bg-purple-500">
              <Trophy className="w-4 h-4 mr-2" />
              Collectors
            </TabsTrigger>
            <TabsTrigger value="traders" className="data-[state=active]:bg-purple-500">
              <TrendingUp className="w-4 h-4 mr-2" />
              Traders
            </TabsTrigger>
            <TabsTrigger value="bloom" className="data-[state=active]:bg-purple-500">
              <Zap className="w-4 h-4 mr-2" />
              $BLOOM
            </TabsTrigger>
          </TabsList>

          <TabsContent value="creators">
            <LeaderboardList data={topCreators} type="creators" />
          </TabsContent>

          <TabsContent value="collectors">
            <LeaderboardList data={topCollectors} type="collectors" />
          </TabsContent>

          <TabsContent value="traders">
            <LeaderboardList data={topTraders} type="traders" />
          </TabsContent>

          <TabsContent value="bloom">
            <LeaderboardList data={topBloomHolders} type="bloom" />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}