import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { 
  TrendingUp, 
  Users, 
  Grid3x3, 
  Activity,
  Share2,
  ExternalLink,
  Sparkles
} from "lucide-react";

import NFTCard from "../components/marketplace/NFTCard";

export default function CollectionDetail() {
  const base44 = useBackend();
  const location = useLocation();
  const navigate = useNavigate();
  const [collection, setCollection] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const urlParams = new URLSearchParams(location.search);
  const collectionId = urlParams.get("id");

  useEffect(() => {
    loadCollection();
  }, [collectionId]);

  const loadCollection = async () => {
    if (!collectionId) {
      setIsLoading(false);
      return;
    }

    try {
      const collections = await base44.entities.Collection.list();
      const found = collections.find(c => c.id === collectionId);
      setCollection(found);
    } catch (error) {
      console.error("Error loading collection:", error);
    }
    setIsLoading(false);
  };

  // Fetch NFTs for this collection
  const { data: collectionNFTs, isLoading: nftsLoading } = useQuery({
    queryKey: ['collection-nfts', collectionId],
    queryFn: async () => {
      if (!collection) return [];
      return base44.entities.NFT.filter({ collection_id: collectionId });
    },
    enabled: !!collection,
    initialData: [],
  });

  // Fetch transactions for this collection
  const { data: transactions } = useQuery({
    queryKey: ['collection-transactions', collectionId],
    queryFn: async () => {
      if (!collection) return [];
      const allTransactions = await base44.entities.Transaction.list("-created_date", 50);
      return allTransactions.filter(t => 
        collectionNFTs.some(nft => nft.id === t.nft_id)
      );
    },
    enabled: !!collection && collectionNFTs.length > 0,
    initialData: [],
  });

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({
        title: collection.name,
        text: collection.description,
        url: url
      }).catch(err => console.log("Share failed:", err));
    } else {
      navigator.clipboard.writeText(url);
      alert("Collection link copied to clipboard!");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen theme-bg">
        <Skeleton className="h-64 w-full" />
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
          <Skeleton className="h-12 w-64 mb-4" />
          <Skeleton className="h-24 w-full mb-8" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {Array(4).fill(0).map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold theme-text mb-4">Collection Not Found</h2>
          <Button onClick={() => navigate(-1)}>Go Back</Button>
        </div>
      </div>
    );
  }

  const stats = [
    {
      label: "Floor Price",
      value: `${collection.floor_price?.toFixed(2) || "0"} SOL`,
      icon: TrendingUp,
      color: "text-green-400"
    },
    {
      label: "Total Volume",
      value: `${collection.total_volume?.toFixed(0) || "0"} SOL`,
      icon: Activity,
      color: "text-blue-400"
    },
    {
      label: "Total Items",
      value: collection.total_supply?.toLocaleString() || "0",
      icon: Grid3x3,
      color: "text-purple-400"
    },
    {
      label: "Owners",
      value: collection.owners_count?.toLocaleString() || "0",
      icon: Users,
      color: "text-pink-400"
    }
  ];

  return (
    <div className="min-h-screen theme-bg">
      {/* Banner */}
      <div className="relative h-64 md:h-80 bg-gradient-to-r from-purple-900 to-pink-900">
        {collection.banner_url && (
          <img
            src={collection.banner_url}
            alt={collection.name}
            className="w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <div className="relative -mt-24 mb-8">
          {/* Logo & Header */}
          <div className="flex flex-col md:flex-row gap-6 items-start md:items-end mb-8">
            {/* Logo */}
            <div className="relative">
              <div className="w-32 h-32 rounded-2xl border-4 theme-bg overflow-hidden">
                {collection.logo_url ? (
                  <img
                    src={collection.logo_url}
                    alt={collection.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full gradient-secondary flex items-center justify-center text-white text-4xl font-bold">
                    {collection.name[0]}
                  </div>
                )}
              </div>
              {collection.is_verified && (
                <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center border-4 theme-bg">
                  <img 
                    src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68eb13a81222896c87c279fe/228703cb2_modern--removebg-preview.png"
                    alt="Verified"
                    className="w-6 h-6"
                  />
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h1 className="text-4xl font-bold theme-text mb-2">{collection.name}</h1>
                  <p className="theme-text-secondary text-lg">{collection.description}</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleShare}
                    className="border-white/20 theme-text hover:bg-white/5"
                  >
                    <Share2 className="w-5 h-5" />
                  </Button>
                  {collection.social_links?.website && (
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => window.open(collection.social_links.website, '_blank')}
                      className="border-white/20 theme-text hover:bg-white/5"
                    >
                      <ExternalLink className="w-5 h-5" />
                    </Button>
                  )}
                </div>
              </div>

              {/* Creator */}
              <div className="flex items-center gap-4 mb-4">
                <div>
                  <p className="text-sm theme-text-tertiary">Created by</p>
                  <p className="theme-text font-semibold">{collection.creator_name || "Unknown"}</p>
                </div>
                {collection.category && (
                  <>
                    <div className="h-8 w-px bg-white/20" />
                    <Badge className="bg-purple-500/20 text-purple-400">
                      {collection.category}
                    </Badge>
                  </>
                )}
                {collection.royalty_percentage && (
                  <>
                    <div className="h-8 w-px bg-white/20" />
                    <div>
                      <p className="text-sm theme-text-tertiary">Royalty</p>
                      <p className="theme-text font-semibold">{collection.royalty_percentage}%</p>
                    </div>
                  </>
                )}
              </div>

              {/* Social Links */}
              {collection.social_links && (
                <div className="flex gap-3">
                  {collection.social_links.twitter && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(collection.social_links.twitter, '_blank')}
                      className="border-white/20 theme-text hover:bg-white/5"
                    >
                      Twitter
                    </Button>
                  )}
                  {collection.social_links.discord && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(collection.social_links.discord, '_blank')}
                      className="border-white/20 theme-text hover:bg-white/5"
                    >
                      Discord
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="theme-card p-6">
                  <div className="flex items-center gap-3 mb-2">
                    <div className={`w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center ${stat.color}`}>
                      <stat.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm theme-text-tertiary">{stat.label}</p>
                      <p className="text-xl font-bold theme-text">{stat.value}</p>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Tabs */}
          <Tabs defaultValue="items">
            <TabsList className="bg-white/5 border border-white/10 mb-6">
              <TabsTrigger value="items" className="data-[state=active]:bg-purple-500">
                <Grid3x3 className="w-4 h-4 mr-2" />
                Items ({collectionNFTs.length})
              </TabsTrigger>
              <TabsTrigger value="activity" className="data-[state=active]:bg-purple-500">
                <Activity className="w-4 h-4 mr-2" />
                Activity
              </TabsTrigger>
            </TabsList>

            {/* Items Tab */}
            <TabsContent value="items">
              {nftsLoading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {Array(10).fill(0).map((_, i) => (
                    <Skeleton key={i} className="h-80 theme-card rounded-xl" />
                  ))}
                </div>
              ) : collectionNFTs.length === 0 ? (
                <div className="text-center py-20">
                  <Sparkles className="w-16 h-16 mx-auto mb-4 theme-text-tertiary" />
                  <h3 className="text-xl font-bold theme-text mb-2">No Items Yet</h3>
                  <p className="theme-text-secondary">This collection doesn't have any items yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {collectionNFTs.map((nft, index) => (
                    <motion.div
                      key={nft.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.02 }}
                    >
                      <NFTCard nft={nft} />
                    </motion.div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Activity Tab */}
            <TabsContent value="activity">
              {transactions.length === 0 ? (
                <div className="text-center py-20">
                  <Activity className="w-16 h-16 mx-auto mb-4 theme-text-tertiary" />
                  <h3 className="text-xl font-bold theme-text mb-2">No Activity Yet</h3>
                  <p className="theme-text-secondary">No transactions have been recorded for this collection.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {transactions.map((tx) => (
                    <Card key={tx.id} className="theme-card p-4">
                      <div className="flex items-center gap-4">
                        <img
                          src={tx.nft_image}
                          alt={tx.nft_title}
                          className="w-16 h-16 rounded-lg object-cover"
                        />
                        <div className="flex-1">
                          <p className="theme-text font-semibold">{tx.nft_title}</p>
                          <p className="text-sm theme-text-secondary">
                            {tx.transaction_type === 'sale' ? 'Sold' : 'Transferred'} for {tx.price} SOL
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="theme-text-tertiary text-xs">
                            {new Date(tx.created_date).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}