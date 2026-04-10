import React, { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBackend } from "@/hooks/useBackend";

import NFTCard from "../components/marketplace/NFTCard";
import MarketplaceFilters from "../components/marketplace/MarketplaceFilters";
import HeroCarousel from "../components/marketplace/HeroCarousel";
import AdvancedFilters from "../components/marketplace/AdvancedFilters";
import SearchBar from "../components/marketplace/SearchBar";
import StatsBar from "../components/marketplace/StatsBar";
import CollectionCard from "../components/marketplace/CollectionCard";
import HotDealsSection from "../components/marketplace/HotDealsSection";
import MainnetStatusBadge from "../components/MainnetStatusBadge";

export default function Marketplace() {
  const base44 = useBackend();
  const [activeTab, setActiveTab] = useState("nfts");
  const [contentFilter, setContentFilter] = useState("all");
  const [sortBy, setSortBy] = useState("recent");
  const [category, setCategory] = useState("all");
  const [viewMode, setViewMode] = useState("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [itemsToShow, setItemsToShow] = useState(12);
  const [currentUser, setCurrentUser] = useState(null);

  // Load user once at page level using direct fetch to avoid SDK permission issues
  useEffect(() => {
    const loadUser = async () => {
      try {
        const token = localStorage.getItem('bloomfeed_token');
        if (!token) {
          setCurrentUser(null);
          return;
        }
        
        const response = await fetch('/api/functions/getCurrentUser', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({}),
        });
        const data = await response.json();
        
        if (data?.success && data?.user) {
          setCurrentUser(data.user);
        } else {
          setCurrentUser(null);
        }
      } catch (e) {
        console.log("User not authenticated");
        setCurrentUser(null);
      }
    };
    loadUser();
  }, []);
  
  const [advancedFilters, setAdvancedFilters] = useState({
    category: "all",
    blockchain: "all",
    status: "all",
    priceMin: 0,
    priceMax: 1000,
    verifiedOnly: false,
    hasOffers: false,
    rarity: "all",
    selectedTraits: [],
  });

  // Use SDK directly
  const { data: nfts, isLoading: nftsLoading } = useQuery({
    queryKey: ['nfts'],
    queryFn: async () => {
      try {
        const data = await base44.entities.NFT.list("-created_date");
        console.log("NFTs loaded:", data?.length || 0);
        return data || [];
      } catch (e) {
        console.error("Error loading NFTs:", e);
        return [];
      }
    },
    initialData: [],
  });

  const { data: collections, isLoading: collectionsLoading } = useQuery({
    queryKey: ['collections'],
    queryFn: async () => {
      try {
        const data = await base44.entities.Collection.list("-created_date");
        console.log("Collections loaded:", data?.length || 0);
        return data || [];
      } catch (e) {
        console.error("Error loading collections:", e);
        return [];
      }
    },
    initialData: [],
  });

  const { data: transactions } = useQuery({
    queryKey: ['transactions'],
    queryFn: async () => {
      try {
        const data = await base44.entities.Transaction.list("-created_date", 20);
        return data || [];
      } catch (e) {
        console.error("Error loading transactions:", e);
        return [];
      }
    },
    initialData: [],
  });

  // Get all unique traits from NFTs for filtering
  const allTraits = useMemo(() => {
    const traitsMap = {};
    nfts.forEach(nft => {
      if (nft.traits && Array.isArray(nft.traits)) {
        nft.traits.forEach(trait => {
          if (!traitsMap[trait.trait_type]) {
            traitsMap[trait.trait_type] = new Set();
          }
          traitsMap[trait.trait_type].add(trait.value);
        });
      }
    });
    
    // Convert to array format
    return Object.entries(traitsMap).map(([type, values]) => ({
      trait_type: type,
      values: Array.from(values)
    }));
  }, [nfts]);

  const featuredCollections = useMemo(() => {
    // Return only collections marked as featured by admin
    return collections.filter((c) => c.featured === true);
  }, [collections]);

  const filteredAndSortedNFTs = useMemo(() => {
    let filtered = [...nfts];

    // Search filter
    if (searchQuery.length > 2) {
      filtered = filtered.filter(
        (nft) =>
          nft.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          nft.collection?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          nft.creator_name?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Content filter (Trending, New)
    if (contentFilter === "trending") {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      filtered = filtered.filter(nft => {
        const createdDate = new Date(nft.created_date);
        return createdDate >= sevenDaysAgo;
      });
      filtered.sort((a, b) => {
        const aScore = (a.views || 0) + (a.likes?.length || 0) * 10;
        const bScore = (b.views || 0) + (b.likes?.length || 0) * 10;
        return bScore - aScore;
      });
    } else if (contentFilter === "new") {
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      filtered = filtered.filter(nft => {
        const createdDate = new Date(nft.created_date);
        return createdDate >= oneDayAgo;
      });
    }

    // Category filter
    if (advancedFilters.category !== "all") {
      filtered = filtered.filter((nft) => nft.category === advancedFilters.category);
    }

    // Price filter
    filtered = filtered.filter(
      (nft) => nft.price >= advancedFilters.priceMin && nft.price <= advancedFilters.priceMax
    );

    // Blockchain filter
    if (advancedFilters.blockchain !== "all") {
      filtered = filtered.filter((nft) => nft.blockchain === advancedFilters.blockchain);
    }

    // Status filter
    if (advancedFilters.status !== "all") {
      filtered = filtered.filter((nft) => nft.status === advancedFilters.status);
    }

    // Rarity filter
    if (advancedFilters.rarity !== "all") {
      filtered = filtered.filter((nft) => nft.rarity_tier === advancedFilters.rarity);
    }

    // Traits filter
    if (advancedFilters.selectedTraits && advancedFilters.selectedTraits.length > 0) {
      filtered = filtered.filter((nft) => {
        if (!nft.traits || !Array.isArray(nft.traits)) return false;
        
        return advancedFilters.selectedTraits.every(selectedTrait => {
          return nft.traits.some(trait => 
            trait.trait_type === selectedTrait.trait_type && 
            trait.value === selectedTrait.value
          );
        });
      });
    }

    // Verified only
    if (advancedFilters.verifiedOnly) {
      filtered = filtered.filter((nft) => nft.is_verified);
    }

    // Only listed NFTs
    filtered = filtered.filter((nft) => nft.is_listed);

    // Sorting
    if (contentFilter === "all") {
      if (sortBy === "price_high") {
        filtered.sort((a, b) => b.price - a.price);
      } else if (sortBy === "price_low") {
        filtered.sort((a, b) => a.price - b.price);
      } else if (sortBy === "popular") {
        filtered.sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0));
      } else if (sortBy === "trending") {
        filtered.sort((a, b) => (b.views || 0) - (a.views || 0));
      } else if (sortBy === "newest") {
        filtered.sort((a, b) => new Date(b.created_date).getTime() - new Date(a.created_date).getTime());
      } else if (sortBy === "oldest") {
        filtered.sort((a, b) => new Date(a.created_date).getTime() - new Date(b.created_date).getTime());
      } else if (sortBy === "rarity") {
        filtered.sort((a, b) => (a.rarity_rank || 999999) - (b.rarity_rank || 999999));
      }
    }

    return filtered;
  }, [nfts, searchQuery, advancedFilters, sortBy, contentFilter]);

  const displayedNFTs = showAll ? filteredAndSortedNFTs : filteredAndSortedNFTs.slice(0, itemsToShow);
  const hasMore = filteredAndSortedNFTs.length > itemsToShow;

  const handleLoadMore = () => {
    setItemsToShow(prev => prev + 12);
  };

  const handleViewAll = () => {
    setShowAll(true);
  };

  const gridClass = viewMode === "grid" 
    ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4"
    : "flex flex-col gap-4";

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-[1600px] mx-auto">
        {/* Premium Hero Text Section */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="relative text-center mb-16 pt-8 pb-4"
        >
          {/* Subtle Background Glow behind hero text */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-3xl h-[250px] bg-purple-500/10 blur-[100px] rounded-full pointer-events-none" />
          
          <div className="relative z-10 flex justify-center mb-8">
            <MainnetStatusBadge variant="hero" />
          </div>

          <h1 className="relative z-10 text-4xl sm:text-5xl md:text-6xl lg:text-8xl font-black mb-6 tracking-tighter leading-[1.1]">
            <span className="theme-text block mb-2 drop-shadow-sm">BloomFeed <span className="hidden sm:inline opacity-30 font-light mx-2">|</span><br className="sm:hidden" /> The Web3 Super-App</span>
            <span className="gradient-text bg-gradient-to-r from-purple-400 via-pink-500 to-indigo-500 block pb-2 drop-shadow-[0_0_15px_rgba(236,72,153,0.3)] bg-[length:200%_auto] animate-gradient">
              <span className="hidden md:inline">Videos · NFTs · Tokens · Play-to-Earn</span>
              <span className="md:hidden">Videos · NFTs · P2E</span>
            </span>
          </h1>
          
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.8 }}
            className="relative z-10 theme-text-secondary text-lg md:text-xl lg:text-2xl max-w-2xl mx-auto mt-6 font-medium"
          >
            Live exclusively on <span className="text-white font-bold tracking-wide">Solana Mainnet</span>
          </motion.p>
        </motion.div>

        {/* Search Bar */}
        <div className="mb-12">
          <SearchBar nfts={nfts} onSearch={setSearchQuery} />
        </div>

        {/* Hero Carousel - Featured Collections & NFTs */}
        {!collectionsLoading && !nftsLoading && !searchQuery && (
          <HeroCarousel 
            featuredCollections={featuredCollections} 
            featuredNFTs={nfts.filter(n => n.featured === true)} 
          />
        )}

        {/* Stats */}
        <StatsBar nfts={nfts} collections={collections} />

        {/* Hot Deals Section */}
        {!searchQuery && <HotDealsSection nfts={nfts} currentUser={currentUser} />}

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
          <TabsList className="bg-white/5 border border-white/10">
            <TabsTrigger value="nfts" className="data-[state=active]:bg-purple-500">
              NFTs
            </TabsTrigger>
            <TabsTrigger value="collections" className="data-[state=active]:bg-purple-500">
              Collections
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {activeTab === "nfts" && (
          <>
            {/* Filters */}
            <div className="flex flex-row items-center gap-2 md:gap-3 mb-6 w-full max-w-full overflow-x-auto no-scrollbar pb-2">
              <MarketplaceFilters
                activeTab={contentFilter}
                setActiveTab={setContentFilter}
                sortBy={sortBy}
                setSortBy={setSortBy}
                category={category}
                setCategory={setCategory}
                viewMode={viewMode}
                setViewMode={setViewMode}
              />
              <AdvancedFilters
                filters={advancedFilters}
                setFilters={setAdvancedFilters}
                allTraits={allTraits}
              />
            </div>

            {/* Results Count */}
            {filteredAndSortedNFTs.length > 0 && (
              <div className="mb-4">
                <p className="theme-text-secondary text-sm">
                  Showing {displayedNFTs.length} of {filteredAndSortedNFTs.length} NFTs
                </p>
              </div>
            )}

            {/* NFT Grid */}
            {nftsLoading ? (
              <div className={gridClass}>
                {Array(24).fill(0).map((_, i) => (
                  <Skeleton key={i} className="h-80 theme-card rounded-xl" />
                ))}
              </div>
            ) : filteredAndSortedNFTs.length === 0 ? (
              <div className="text-center py-20">
                <p className="theme-text-secondary text-lg mb-2">
                  {contentFilter === "new" ? "No new NFTs in the last 24 hours" :
                   contentFilter === "trending" ? "No trending NFTs this week" :
                   "No NFTs found"}
                </p>
                <p className="theme-text-tertiary">Try adjusting your filters</p>
              </div>
            ) : (
              <>
                <div className={gridClass}>
                  {displayedNFTs.map((nft, index) => (
                    <motion.div
                      key={nft.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: index * 0.02 }}
                    >
                      <NFTCard nft={nft} currentUser={currentUser} />
                    </motion.div>
                  ))}
                </div>

                {/* View All / Load More Button */}
                {!showAll && hasMore && (
                  <div className="flex justify-center mt-12">
                    <Button
                      onClick={handleViewAll}
                      size="lg"
                      className="gradient-primary glow-border px-8 py-6 text-lg"
                    >
                      View All {filteredAndSortedNFTs.length} NFTs
                      <ChevronRight className="w-5 h-5 ml-2" />
                    </Button>
                  </div>
                )}

                {showAll && hasMore && !nftsLoading && displayedNFTs.length < filteredAndSortedNFTs.length && (
                  <div className="flex justify-center mt-12">
                    <Button
                      onClick={handleLoadMore}
                      variant="outline"
                      size="lg"
                      className="border-white/20 text-white hover:bg-white/5 px-8 py-6 text-lg"
                    >
                      Load More
                    </Button>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {activeTab === "collections" && (
          <>
            {collectionsLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array(6).fill(0).map((_, i) => (
                  <Skeleton key={i} className="h-64 theme-card rounded-xl" />
                ))}
              </div>
            ) : collections.length === 0 ? (
              <div className="text-center py-20">
                <p className="theme-text-secondary text-lg">No collections found</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {collections.map((collection, index) => (
                  <motion.div
                    key={collection.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                  >
                    <CollectionCard collection={collection} />
                  </motion.div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}