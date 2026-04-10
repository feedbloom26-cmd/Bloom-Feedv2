
import React, { useState, useMemo } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Search as SearchIcon, User, Image, Film, Radio, Sparkles, CheckCircle } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

import NFTCard from "../components/marketplace/NFTCard";
import PostCard from "../components/social/PostCard";
import CollectionCard from "../components/marketplace/CollectionCard";

export default function Search() {
  const base44 = useBackend();
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  const { data: nfts } = useQuery({
    queryKey: ['nfts'],
    queryFn: () => base44.entities.NFT.list("-created_date"),
    initialData: [],
  });

  const { data: collections } = useQuery({
    queryKey: ['collections'],
    queryFn: () => base44.entities.Collection.list("-total_volume"),
    initialData: [],
  });

  const { data: users } = useQuery({
    queryKey: ['users'],
    queryFn: () => base44.entities.User.list(),
    initialData: [],
  });

  const { data: posts } = useQuery({
    queryKey: ['posts'],
    queryFn: () => base44.entities.Post.list("-created_date"),
    initialData: [],
  });

  const { data: reels } = useQuery({
    queryKey: ['reels'],
    queryFn: () => base44.entities.Reel.list("-created_date"),
    initialData: [],
  });

  const searchResults = useMemo(() => {
    if (query.length < 2) return { nfts: [], collections: [], users: [], posts: [], reels: [] };

    const lowerQuery = query.toLowerCase();

    return {
      nfts: nfts.filter(nft => 
        nft.title?.toLowerCase().includes(lowerQuery) ||
        nft.description?.toLowerCase().includes(lowerQuery) ||
        nft.collection?.toLowerCase().includes(lowerQuery) ||
        nft.creator_name?.toLowerCase().includes(lowerQuery)
      ),
      collections: collections.filter(col =>
        col.name?.toLowerCase().includes(lowerQuery) ||
        col.description?.toLowerCase().includes(lowerQuery) ||
        col.creator_name?.toLowerCase().includes(lowerQuery)
      ),
      users: users.filter(user =>
        user.full_name?.toLowerCase().includes(lowerQuery) ||
        user.wallet_address?.toLowerCase().includes(lowerQuery) ||
        user.email?.toLowerCase().includes(lowerQuery) ||
        user.bio?.toLowerCase().includes(lowerQuery)
      ),
      posts: posts.filter(post =>
        post.caption?.toLowerCase().includes(lowerQuery) ||
        post.creator_name?.toLowerCase().includes(lowerQuery) ||
        post.hashtags?.some(tag => tag.toLowerCase().includes(lowerQuery))
      ),
      reels: reels.filter(reel =>
        reel.caption?.toLowerCase().includes(lowerQuery) ||
        reel.creator_name?.toLowerCase().includes(lowerQuery) ||
        reel.hashtags?.some(tag => tag.toLowerCase().includes(lowerQuery))
      )
    };
  }, [query, nfts, collections, users, posts, reels]);

  const totalResults = Object.values(searchResults).reduce((sum, arr) => sum + arr.length, 0);

  const popularSearches = [
    "Art NFTs",
    "Photography",
    "Gaming",
    "Music",
    "Rare Collections",
    "Trending Creators"
  ];

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Search Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold theme-text glow-text mb-6">Search BloomFeed</h1>
          
          {/* Search Bar */}
          <div className="relative max-w-2xl">
            <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 theme-text-tertiary" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search NFTs, collections, users, posts..."
              className="pl-12 pr-4 h-14 bg-white/5 border-white/10 theme-text text-lg rounded-2xl focus:border-purple-500"
            />
          </div>

          {/* Popular Searches */}
          {query.length < 2 && (
            <div className="mt-6">
              <p className="theme-text-secondary text-sm mb-3">Popular Searches:</p>
              <div className="flex flex-wrap gap-2">
                {popularSearches.map((search) => (
                  <Badge
                    key={search}
                    variant="outline"
                    className="border-white/20 theme-text cursor-pointer hover:border-purple-500/10 transition-all"
                    onClick={() => setQuery(search)}
                  >
                    <Sparkles className="w-3 h-3 mr-1" />
                    {search}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Results */}
        {query.length >= 2 && (
          <>
            <div className="mb-6">
              <p className="theme-text-secondary">
                Found <span className="theme-text font-semibold">{totalResults}</span> results for "{query}"
              </p>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="bg-white/5 border border-white/10 mb-8">
                <TabsTrigger value="all" className="data-[state=active]:bg-purple-500">
                  All ({totalResults})
                </TabsTrigger>
                <TabsTrigger value="nfts" className="data-[state=active]:bg-purple-500">
                  <Image className="w-4 h-4 mr-2" />
                  NFTs ({searchResults.nfts.length})
                </TabsTrigger>
                <TabsTrigger value="collections" className="data-[state=active]:bg-purple-500">
                  <Sparkles className="w-4 h-4 mr-2" />
                  Collections ({searchResults.collections.length})
                </TabsTrigger>
                <TabsTrigger value="users" className="data-[state=active]:bg-purple-500">
                  <User className="w-4 h-4 mr-2" />
                  Users ({searchResults.users.length})
                </TabsTrigger>
                <TabsTrigger value="posts" className="data-[state=active]:bg-purple-500">
                  <Image className="w-4 h-4 mr-2" />
                  Posts ({searchResults.posts.length})
                </TabsTrigger>
                <TabsTrigger value="reels" className="data-[state=active]:bg-purple-500">
                  <Film className="w-4 h-4 mr-2" />
                  Reels ({searchResults.reels.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="all">
                {/* NFTs */}
                {searchResults.nfts.length > 0 && (
                  <div className="mb-12">
                    <h2 className="text-2xl font-bold theme-text mb-4">NFTs</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                      {searchResults.nfts.slice(0, 10).map((nft, index) => (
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
                  </div>
                )}

                {/* Collections */}
                {searchResults.collections.length > 0 && (
                  <div className="mb-12">
                    <h2 className="text-2xl font-bold theme-text mb-4">Collections</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {searchResults.collections.slice(0, 6).map((collection, index) => (
                        <motion.div
                          key={collection.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.05 }}
                        >
                          <CollectionCard collection={collection} />
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Users */}
                {searchResults.users.length > 0 && (
                  <div className="mb-12">
                    <h2 className="text-2xl font-bold theme-text mb-4">Users</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {searchResults.users.slice(0, 6).map((user, index) => (
                        <motion.div
                          key={user.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.05 }}
                        >
                          <Link to={`${createPageUrl("Profile")}?user=${user.wallet_address || user.email}`}>
                            <div className="theme-card border-white/10 p-4 rounded-xl hover:border-purple-500/50 transition-all cursor-pointer">
                              <div className="flex items-center gap-4">
                                {user.avatar_url ? (
                                  <img
                                    src={user.avatar_url}
                                    alt={user.full_name}
                                    className="w-16 h-16 rounded-full object-cover"
                                  />
                                ) : (
                                  <div className="w-16 h-16 gradient-secondary rounded-full flex items-center justify-center text-white font-bold text-xl">
                                    {user.full_name?.[0] || "U"}
                                  </div>
                                )}
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-1.5 mb-1">
                                    <p className="theme-text font-semibold truncate">{user.full_name || "Anonymous"}</p>
                                    {user.is_verified && (
                                      <img 
                                        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68eb13a81222896c87c279fe/228703cb2_modern--removebg-preview.png"
                                        alt="Verified"
                                        className="w-4 h-4 flex-shrink-0"
                                      />
                                    )}
                                  </div>
                                  <p className="theme-text-tertiary text-sm truncate">
                                    {user.wallet_address?.slice(0, 8)}...{user.wallet_address?.slice(-6)}
                                  </p>
                                  {user.bio && (
                                    <p className="theme-text-secondary text-sm line-clamp-1 mt-1">{user.bio}</p>
                                  )}
                                </div>
                                <div className="text-right">
                                  <p className="theme-text font-semibold">{user.followers_count || 0}</p>
                                  <p className="theme-text-tertiary text-xs">Followers</p>
                                </div>
                              </div>
                            </div>
                          </Link>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Posts */}
                {searchResults.posts.length > 0 && (
                  <div className="mb-12">
                    <h2 className="text-2xl font-bold theme-text mb-4">Posts</h2>
                    <div className="max-w-2xl mx-auto space-y-6">
                      {searchResults.posts.slice(0, 5).map((post) => (
                        <PostCard key={post.id} post={post} />
                      ))}
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="nfts">
                {searchResults.nfts.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {searchResults.nfts.map((nft, index) => (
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
                ) : (
                  <div className="text-center py-20">
                    <p className="theme-text-secondary">No NFTs found</p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="collections">
                {searchResults.collections.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {searchResults.collections.map((collection, index) => (
                      <motion.div
                        key={collection.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                      >
                        <CollectionCard collection={collection} />
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-20">
                    <p className="theme-text-secondary">No collections found</p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="users">
                {searchResults.users.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {searchResults.users.map((user, index) => (
                      <motion.div
                        key={user.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                      >
                        <Link to={`${createPageUrl("Profile")}?user=${user.wallet_address || user.email}`}>
                          <div className="theme-card border-white/10 p-4 rounded-xl hover:border-purple-500/50 transition-all cursor-pointer">
                            <div className="flex items-center gap-4">
                              {user.avatar_url ? (
                                <img
                                  src={user.avatar_url}
                                  alt={user.full_name}
                                  className="w-16 h-16 rounded-full object-cover"
                                />
                              ) : (
                                <div className="w-16 h-16 gradient-secondary rounded-full flex items-center justify-center text-white font-bold text-xl">
                                  {user.full_name?.[0] || "U"}
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5 mb-1">
                                  <p className="theme-text font-semibold truncate">{user.full_name || "Anonymous"}</p>
                                  {user.is_verified && (
                                    <img 
                                      src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68eb13a81222896c87c279fe/228703cb2_modern--removebg-preview.png"
                                      alt="Verified"
                                      className="w-4 h-4 flex-shrink-0"
                                    />
                                  )}
                                </div>
                                <p className="theme-text-tertiary text-sm truncate">
                                  {user.wallet_address?.slice(0, 8)}...{user.wallet_address?.slice(-6)}
                                </p>
                                {user.bio && (
                                  <p className="theme-text-secondary text-sm line-clamp-2 mt-1">{user.bio}</p>
                                )}
                              </div>
                              <div className="text-right">
                                <p className="theme-text font-semibold">{user.followers_count || 0}</p>
                                <p className="theme-text-tertiary text-xs">Followers</p>
                              </div>
                            </div>
                          </div>
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-20">
                    <p className="theme-text-secondary">No users found</p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="posts">
                {searchResults.posts.length > 0 ? (
                  <div className="max-w-2xl mx-auto space-y-6">
                    {searchResults.posts.map((post) => (
                      <PostCard key={post.id} post={post} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-20">
                    <p className="theme-text-secondary">No posts found</p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="reels">
                {searchResults.reels.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {searchResults.reels.map((reel, index) => (
                      <motion.div
                        key={reel.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.02 }}
                      >
                        <Link to={createPageUrl("Reels")}>
                          <div className="aspect-[9/16] rounded-xl overflow-hidden group cursor-pointer relative">
                            <img
                              src={reel.thumbnail_url || reel.video_url}
                              alt={reel.caption}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                            />
                            <div className="absolute inset-0 bg-black/40 group-hover:bg-black/60 transition-colors" />
                            <div className="absolute bottom-0 left-0 right-0 p-3">
                              <p className="text-white text-sm font-semibold line-clamp-2">{reel.caption}</p>
                              <p className="text-white/70 text-xs mt-1">{reel.views || 0} views</p>
                            </div>
                          </div>
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-20">
                    <p className="theme-text-secondary">No reels found</p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </>
        )}

        {/* No Query */}
        {query.length < 2 && (
          <div className="text-center py-20">
            <SearchIcon className="w-16 h-16 theme-text-tertiary mx-auto mb-4" />
            <p className="theme-text-secondary text-lg">Start typing to search</p>
            <p className="theme-text-tertiary text-sm mt-2">Find NFTs, collections, creators, and more</p>
          </div>
        )}
      </div>
    </div>
  );
}
