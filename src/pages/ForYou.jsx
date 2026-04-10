import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Sparkles, TrendingUp, Heart, Eye, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import NFTCard from "../components/marketplace/NFTCard";
import PostCard from "../components/social/PostCard";
import ReelPlayer from "../components/reels/ReelPlayer";

export default function ForYou() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [recommendations, setRecommendations] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState("nfts");

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    if (user) {
      generateRecommendations();
    }
  }, [user]);

  const loadUser = async () => {
    try {
      const isAuth = await base44.auth.isAuthenticated();
      if (!isAuth) {
        setLoading(false);
        return;
      }
      try {
        const currentUser = await base44.auth.me();
        setUser(currentUser);
      } catch (e) {
        console.log("Could not load user for ForYou page");
        setLoading(false);
      }
    } catch (error) {
      console.log("User not authenticated");
      setLoading(false);
    }
  };

  const { data: allNFTs } = useQuery({
    queryKey: ['all-nfts-for-you'],
    queryFn: () => base44.entities.NFT.list('-created_date'),
    initialData: [],
  });

  const { data: allPosts } = useQuery({
    queryKey: ['all-posts-for-you'],
    queryFn: () => base44.entities.Post.list('-created_date'),
    initialData: [],
  });

  const { data: allReels } = useQuery({
    queryKey: ['all-reels-for-you'],
    queryFn: () => base44.entities.Reel.list('-created_date'),
    initialData: [],
  });

  const generateRecommendations = async () => {
    setLoading(true);
    try {
      // Gather user interaction data
      const userInteractions = {
        liked_nfts: allNFTs.filter(nft => nft.likes?.includes(user.wallet_address || user.email)).map(n => ({
          title: n.title,
          category: n.category,
          collection: n.collection,
          price: n.price
        })),
        following: user.following || [],
        created_nfts: allNFTs.filter(nft => nft.creator === (user.wallet_address || user.email)).map(n => ({
          category: n.category,
          collection: n.collection
        })),
        liked_posts: allPosts.filter(post => post.likes?.includes(user.wallet_address || user.email)).map(p => ({
          caption: p.caption,
          hashtags: p.hashtags
        })),
      };

      // Call AI to generate personalized recommendations
      const aiResponse = await base44.integrations.Core.InvokeLLM({
        prompt: `You are a personalized content recommendation engine for an NFT marketplace and social platform.

User Profile:
- Username: ${user.full_name || 'Anonymous'}
- Following: ${userInteractions.following.length} creators
- Liked NFTs: ${userInteractions.liked_nfts.length} (Categories: ${[...new Set(userInteractions.liked_nfts.map(n => n.category))].join(', ')})
- Created NFTs: ${userInteractions.created_nfts.length} (Categories: ${[...new Set(userInteractions.created_nfts.map(n => n.category))].join(', ')})
- Liked Posts: ${userInteractions.liked_posts.length}

User Interaction Data:
${JSON.stringify(userInteractions, null, 2)}

Available Content to Recommend:
NFTs: ${allNFTs.length} total
Posts: ${allPosts.length} total
Reels: ${allReels.length} total

Task: Generate personalized recommendations for this user.

Analyze their preferences based on:
1. Categories they interact with most
2. Creators they follow
3. Price ranges they prefer
4. Content themes from liked posts
5. Hashtags they engage with

Return a JSON object with:
{
  "user_profile_summary": "Brief analysis of user's interests",
  "recommended_categories": ["category1", "category2", "category3"],
  "recommended_creators": ["creator1", "creator2"],
  "recommended_price_range": {"min": 0, "max": 100},
  "trending_topics": ["topic1", "topic2", "topic3"],
  "personalization_score": 85,
  "recommendation_reason": "Why these recommendations fit the user"
}`,
        response_json_schema: {
          type: "object",
          properties: {
            user_profile_summary: { type: "string" },
            recommended_categories: { type: "array", items: { type: "string" } },
            recommended_creators: { type: "array", items: { type: "string" } },
            recommended_price_range: {
              type: "object",
              properties: {
                min: { type: "number" },
                max: { type: "number" }
              }
            },
            trending_topics: { type: "array", items: { type: "string" } },
            personalization_score: { type: "number" },
            recommendation_reason: { type: "string" }
          }
        }
      });

      console.log('AI Recommendations:', aiResponse);

      // Filter content based on AI recommendations
      const recommendedNFTs = allNFTs.filter(nft => {
        const matchesCategory = aiResponse.recommended_categories?.includes(nft.category);
        const matchesCreator = aiResponse.recommended_creators?.some(creator => 
          nft.creator_name?.toLowerCase().includes(creator.toLowerCase()) ||
          nft.creator?.includes(creator)
        );
        const matchesPrice = nft.price >= (aiResponse.recommended_price_range?.min || 0) && 
                            nft.price <= (aiResponse.recommended_price_range?.max || 1000);
        const isListed = nft.is_listed;
        const notOwnNFT = nft.creator !== (user.wallet_address || user.email);
        
        return (matchesCategory || matchesCreator) && matchesPrice && isListed && notOwnNFT;
      }).slice(0, 20);

      const recommendedPosts = allPosts.filter(post => {
        const matchesHashtags = post.hashtags?.some(tag => 
          aiResponse.trending_topics?.some(topic => 
            tag.toLowerCase().includes(topic.toLowerCase())
          )
        );
        const matchesCreator = aiResponse.recommended_creators?.some(creator =>
          post.creator_name?.toLowerCase().includes(creator.toLowerCase())
        );
        const notOwnPost = post.creator !== (user.wallet_address || user.email);
        
        return (matchesHashtags || matchesCreator) && notOwnPost;
      }).slice(0, 15);

      const recommendedReels = allReels.filter(reel => {
        const matchesHashtags = reel.hashtags?.some(tag =>
          aiResponse.trending_topics?.some(topic =>
            tag.toLowerCase().includes(topic.toLowerCase())
          )
        );
        const notOwnReel = reel.creator !== (user.wallet_address || user.email);
        
        return matchesHashtags && notOwnReel;
      }).slice(0, 10);

      setRecommendations({
        ...aiResponse,
        nfts: recommendedNFTs,
        posts: recommendedPosts,
        reels: recommendedReels,
      });
      
    } catch (error) {
      console.error("Error generating recommendations:", error);
      
      // Fallback: Show trending content
      setRecommendations({
        user_profile_summary: "Showing trending content",
        recommended_categories: [],
        recommended_creators: [],
        personalization_score: 0,
        recommendation_reason: "Unable to generate personalized recommendations. Showing trending content instead.",
        nfts: allNFTs.filter(n => n.is_listed).slice(0, 20),
        posts: allPosts.slice(0, 15),
        reels: allReels.slice(0, 10),
      });
    }
    setLoading(false);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await generateRecommendations();
    setRefreshing(false);
  };

  if (!user) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center">
        <div className="absolute inset-0 bg-gradient-to-b from-purple-900/20 to-transparent opacity-50 blur-3xl pointer-events-none" />
        <Card className="glass-panel border-white/5 p-8 max-w-md text-center relative z-10 hover:glow-border transition-all duration-500">
          <CardContent>
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
              <Sparkles className="w-10 h-10 text-purple-400 animate-pulse" />
            </div>
            <h2 className="text-3xl font-black theme-text mb-3 tracking-tight">Access Your Feed</h2>
            <p className="theme-text-secondary text-lg">
              Sign in to unlock AI-powered content recommendations tailored just for you.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8 relative overflow-hidden">
      {/* Subtle Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-1/2 h-1/2 bg-purple-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-1/2 h-1/2 bg-pink-500/10 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <div className="flex flex-col md:flex-row items-center justify-between mb-6 gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 gradient-primary rounded-2xl flex items-center justify-center shadow-lg shadow-purple-500/20">
                <Sparkles className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-4xl md:text-5xl font-black theme-text tracking-tighter">For You</h1>
                <p className="theme-text-secondary md:text-lg font-medium">Your personalized AI stream</p>
              </div>
            </div>
            <Button
              onClick={handleRefresh}
              disabled={refreshing}
              variant="outline"
              className="glass-panel border-white/10 theme-text hover:bg-white/5 transition-all text-sm h-10 px-5 rounded-full"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh Feed
            </Button>
          </div>

          {/* AI Insights Card */}
          {recommendations && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="glass-panel border-white/5 bg-gradient-to-r from-purple-500/5 via-transparent to-pink-500/5 hover:border-purple-500/20 transition-all duration-300 relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-1 h-full gradient-primary"></div>
                <CardContent className="p-6 md:p-8">
                  <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
                    <div className="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300">
                      <TrendingUp className="w-6 h-6 text-purple-400" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-bold theme-text mb-2 tracking-tight">Feed Insights</h3>
                      <p className="theme-text-secondary text-base mb-4 leading-relaxed">
                        {recommendations.user_profile_summary}
                      </p>
                      <div className="flex flex-wrap gap-2 mb-3">
                        {recommendations.recommended_categories?.slice(0, 5).map((cat, i) => (
                          <span key={i} className="px-4 py-1.5 glass-panel border border-purple-500/20 text-purple-300 rounded-full text-xs font-semibold uppercase tracking-wider backdrop-blur-md">
                            {cat}
                          </span>
                        ))}
                      </div>
                      <p className="text-sm theme-text-tertiary">
                        {recommendations.recommendation_reason}
                      </p>
                    </div>
                    <div className="text-center md:ml-auto md:min-w-[120px] bg-black/20 rounded-2xl p-4 border border-white/5">
                      <div className="relative w-16 h-16 rounded-full border-4 border-purple-500 flex items-center justify-center mx-auto mb-2 group-hover:glow-border transition-all">
                        <span className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-br from-purple-400 to-pink-400">
                          {recommendations.personalization_score || 0}
                        </span>
                      </div>
                      <p className="text-xs theme-text-secondary font-medium uppercase tracking-widest">Match</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </motion.div>

        {/* Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="glass-panel border-white/5 mb-8 p-1 inline-flex rounded-xl overflow-hidden shadow-lg shadow-black/20">
            <TabsTrigger value="nfts" className="rounded-lg data-[state=active]:bg-purple-500/20 data-[state=active]:text-purple-300 transition-all font-medium py-2.5 px-6">
              NFTs <span className="ml-2 opacity-60 text-xs">({recommendations?.nfts?.length || 0})</span>
            </TabsTrigger>
            <TabsTrigger value="posts" className="rounded-lg data-[state=active]:bg-purple-500/20 data-[state=active]:text-purple-300 transition-all font-medium py-2.5 px-6">
              Posts <span className="ml-2 opacity-60 text-xs">({recommendations?.posts?.length || 0})</span>
            </TabsTrigger>
            <TabsTrigger value="reels" className="rounded-lg data-[state=active]:bg-purple-500/20 data-[state=active]:text-purple-300 transition-all font-medium py-2.5 px-6">
              Reels <span className="ml-2 opacity-60 text-xs">({recommendations?.reels?.length || 0})</span>
            </TabsTrigger>
          </TabsList>

          {/* Loading State */}
          {loading && (
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4 text-purple-500" />
                <p className="theme-text-secondary">Analyzing your interests...</p>
                <p className="theme-text-tertiary text-sm">Creating your personalized feed</p>
              </div>
            </div>
          )}

          {/* NFTs Tab */}
          {!loading && (
            <TabsContent value="nfts">
              {recommendations?.nfts?.length === 0 ? (
                <div className="text-center py-20">
                  <Eye className="w-16 h-16 mx-auto mb-4 theme-text-tertiary" />
                  <p className="theme-text-secondary text-lg">No recommendations yet</p>
                  <p className="theme-text-tertiary">Interact with more content to get personalized recommendations</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                  {recommendations?.nfts?.map((nft, index) => (
                    <motion.div
                      key={nft.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <NFTCard nft={nft} />
                    </motion.div>
                  ))}
                </div>
              )}
            </TabsContent>
          )}

          {/* Posts Tab */}
          {!loading && (
            <TabsContent value="posts">
              {recommendations?.posts?.length === 0 ? (
                <div className="text-center py-20">
                  <Heart className="w-16 h-16 mx-auto mb-4 theme-text-tertiary" />
                  <p className="theme-text-secondary text-lg">No post recommendations yet</p>
                  <p className="theme-text-tertiary">Like and engage with posts to get personalized recommendations</p>
                </div>
              ) : (
                <div className="max-w-2xl mx-auto space-y-6">
                  {recommendations?.posts?.map((post, index) => (
                    <motion.div
                      key={post.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <PostCard post={post} />
                    </motion.div>
                  ))}
                </div>
              )}
            </TabsContent>
          )}

          {/* Reels Tab */}
          {!loading && (
            <TabsContent value="reels">
              {recommendations?.reels?.length === 0 ? (
                <div className="text-center py-20">
                  <Sparkles className="w-16 h-16 mx-auto mb-4 theme-text-tertiary" />
                  <p className="theme-text-secondary text-lg">No reel recommendations yet</p>
                  <p className="theme-text-tertiary">Watch and like reels to get personalized recommendations</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {recommendations?.reels?.map((reel, index) => (
                    <motion.div
                      key={reel.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.05 }}
                      className="aspect-[9/16] rounded-xl overflow-hidden theme-card border-white/10 cursor-pointer hover:scale-105 transition-transform"
                    >
                      <div className="relative w-full h-full">
                        <img
                          src={reel.thumbnail_url || reel.video_url}
                          alt={reel.caption}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        <div className="absolute bottom-0 left-0 right-0 p-3">
                          <p className="text-white text-sm font-medium line-clamp-2">
                            {reel.caption}
                          </p>
                          <div className="flex items-center gap-3 mt-2 text-xs text-white/80">
                            <span className="flex items-center gap-1">
                              <Heart className="w-3 h-3" />
                              {reel.likes?.length || 0}
                            </span>
                            <span className="flex items-center gap-1">
                              <Eye className="w-3 h-3" />
                              {reel.views || 0}
                            </span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );
}