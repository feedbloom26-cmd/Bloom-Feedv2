import React, { useState, useEffect, useRef } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Radio, Eye, Play, Coins, TrendingUp, Sparkles, Flame } from "lucide-react";
import { motion } from "framer-motion";

import LiveStreamChat from "../components/live/LiveStreamChat";
import GoLiveModal from "../components/live/GoLiveModal";
import StreamHighlights from "../components/live/StreamHighlights";
import MonetizationAssistant from "../components/live/MonetizationAssistant";

export default function Live() {
  const base44 = useBackend();
  const [selectedStream, setSelectedStream] = useState(null);
  const [showGoLiveModal, setShowGoLiveModal] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [user, setUser] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);
  const viewTrackingRef = useRef(null);
  const [showHighlights, setShowHighlights] = useState(false);

  const { data: liveStreams, isLoading } = useQuery({
    queryKey: ['live-streams'],
    queryFn: () => base44.entities.LiveStream.filter({ is_live: true }, "-viewers"),
    initialData: [],
    refetchInterval: 5000,
  });

  const categories = ["All", "Art", "NFTs", "Gaming", "Music", "Photography", "Talk Show", "Tutorial"];

  // Calculate filtered streams
  const filteredStreams = categoryFilter === "All" 
    ? liveStreams 
    : liveStreams.filter(s => s.category === categoryFilter);

  // Calculate featured stream
  const featuredStream = selectedStream || filteredStreams[0];
  
  // Calculate remaining streams
  const remainingStreams = filteredStreams.filter(s => s.id !== featuredStream?.id);

  // Calculate trending streams
  const trendingStreams = React.useMemo(() => {
    return [...liveStreams]
      .map(stream => {
        const score = (stream.viewers || 0) + 
                     ((stream.tips_received || 0) * 10) +
                     ((stream.total_views || 0) * 0.1);
        return { ...stream, trendingScore: score };
      })
      .sort((a, b) => b.trendingScore - a.trendingScore)
      .slice(0, 6);
  }, [liveStreams]);

  useEffect(() => {
    loadUserAndRecommendations();
  }, []);

  useEffect(() => {
    // Track viewing time when user watches a stream
    if (featuredStream && user) {
      trackStreamView(featuredStream);
    }

    return () => {
      if (viewTrackingRef.current) {
        clearInterval(viewTrackingRef.current);
      }
    };
  }, [featuredStream?.id, user]);

  // Check for viewer milestones and send notifications
  useEffect(() => {
    if (!featuredStream || !user || user.wallet_address !== featuredStream.streamer) {
      return;
    }

    // Check milestone thresholds: 50, 100, 250, 500, 1000
    const milestones = [50, 100, 250, 500, 1000];
    const currentViewers = featuredStream.viewers;

    // Find if we just crossed a milestone
    // We filter for milestones that are >= currentViewers and then find the minimum of these.
    // This assumes `last_milestone` is always the highest milestone crossed.
    const crossedMilestone = milestones.find(m => 
      currentViewers >= m && 
      (!featuredStream.last_milestone || featuredStream.last_milestone < m)
    );

    if (crossedMilestone) {
      // Send milestone notification
      base44.functions.invoke('sendCreatorNotifications', {
        notification_type: 'viewer_milestone',
        user_address: featuredStream.streamer,
        data: {
          viewer_count: crossedMilestone,
          stream_id: featuredStream.id
        }
      }).then(() => {
        console.log(`Milestone notification sent for ${crossedMilestone} viewers`);
        // Update stream to track last milestone
        base44.entities.LiveStream.update(featuredStream.id, {
          last_milestone: crossedMilestone
        }).catch(err => console.error('Failed to update milestone:', err));
      }).catch(err => {
        console.error('Failed to send milestone notification:', err);
      });
    }
  }, [featuredStream?.viewers, featuredStream?.id, featuredStream?.streamer, featuredStream?.last_milestone, user]);

  const loadUserAndRecommendations = async () => {
    try {
      const isAuth = await base44.auth.isAuthenticated();
      if (isAuth) {
        const currentUser = await base44.auth.me();
        setUser(currentUser);
        
        if (currentUser && currentUser.wallet_address) {
          await generateRecommendations(currentUser);
        }
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error("Error loading user:", error);
      setUser(null);
    }
  };

  const trackStreamView = async (stream) => {
    if (!user || !user.wallet_address) return;

    const startTime = Date.now();
    
    // Track viewing every 30 seconds
    viewTrackingRef.current = setInterval(async () => {
      const duration = Math.floor((Date.now() - startTime) / 1000);
      
      try {
        const existingHistory = await base44.entities.StreamViewHistory.filter({
          user_address: user.wallet_address,
          stream_id: stream.id,
        });

        const engagementScore = duration / 60;

        if (existingHistory.length > 0) {
          await base44.entities.StreamViewHistory.update(existingHistory[0].id, {
            watch_duration: duration,
            engagement_score: engagementScore,
          });
        } else {
          await base44.entities.StreamViewHistory.create({
            user_address: user.wallet_address,
            stream_id: stream.id,
            stream_title: stream.title,
            stream_category: stream.category,
            streamer: stream.streamer,
            watch_duration: duration,
            engagement_score: engagementScore,
          });
        }
      } catch (error) {
        console.error("Error tracking view:", error);
      }
    }, 30000);
  };

  const generateRecommendations = async (currentUser) => {
    setLoadingRecommendations(true);
    try {
      const viewHistory = await base44.entities.StreamViewHistory.filter({
        user_address: currentUser.wallet_address,
      });

      if (viewHistory.length === 0) {
        setRecommendations([]);
        setLoadingRecommendations(false);
        return;
      }

      const categoryPreferences = {};
      const streamerPreferences = {};
      let totalTips = 0;

      viewHistory.forEach(view => {
        categoryPreferences[view.stream_category] = 
          (categoryPreferences[view.stream_category] || 0) + view.engagement_score;
        
        streamerPreferences[view.streamer] = 
          (streamerPreferences[view.streamer] || 0) + 1;
        
        totalTips += view.tipped_amount || 0;
      });

      const topCategories = Object.entries(categoryPreferences)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([cat]) => cat);

      const prompt = `Based on this user's viewing history, recommend which live streams they would enjoy:

User Preferences:
- Favorite categories: ${topCategories.join(", ")}
- Total streams watched: ${viewHistory.length}
- Total tips given: ${totalTips} $BLOOM
- Most engaged category: ${topCategories[0] || "None"}

Available Live Streams:
${liveStreams.slice(0, 20).map((s, i) => 
  `${i + 1}. "${s.title}" - ${s.category} by ${s.streamer_name} (${s.viewers} viewers, ${s.tips_received} tips)`
).join("\n")}

Return a JSON array of stream indices (0-based) that best match the user's preferences, ordered by relevance. Return up to 6 recommendations.
Only return indices, nothing else.`;

      const { data: aiResponse } = await base44.functions.invoke('invokeAI', {
        prompt: prompt,
        response_json_schema: {
          type: "object",
          properties: {
            recommended_indices: {
              type: "array",
              items: { type: "number" }
            }
          }
        }
      });

      if (aiResponse?.recommended_indices) {
        const recommendedStreams = aiResponse.recommended_indices
          .filter(idx => idx < liveStreams.length)
          .map(idx => liveStreams[idx])
          .filter(Boolean)
          .slice(0, 6);
        
        setRecommendations(recommendedStreams);
      }
    } catch (error) {
      console.error("Error generating recommendations:", error);
      setRecommendations([]);
    }
    setLoadingRecommendations(false);
  };

  const handleStreamClick = (stream) => {
    setSelectedStream(stream);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#0A0B0D] p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white glow-text flex items-center gap-3">
              <Radio className="w-8 h-8 text-red-500" />
              Live Streams
              <span className="w-3 h-3 bg-red-500 rounded-full live-pulse" />
            </h1>
            <p className="text-gray-400 mt-1">
              {liveStreams.length} creators live now • Watch, tip with $BLOOM, and connect
            </p>
          </div>
          <Button onClick={() => setShowGoLiveModal(true)} className="gradient-primary glow-border">
            <Radio className="w-5 h-5 mr-2" />
            Go Live
          </Button>
        </div>

        {/* AI Recommended Section */}
        {user && recommendations.length > 0 && (
          <div className="mb-12">
            <div className="flex items-center gap-2 mb-6">
              <Sparkles className="w-6 h-6 text-purple-400" />
              <h2 className="text-2xl font-bold text-white">Recommended For You</h2>
              <Badge className="bg-purple-500/20 text-purple-400">AI Powered</Badge>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {recommendations.map((stream, index) => (
                <motion.div
                  key={stream.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  onClick={() => handleStreamClick(stream)}
                  className="cursor-pointer"
                >
                  <Card className="bg-[#15161A] border-white/10 overflow-hidden group hover:border-purple-500/50 transition-all hover:shadow-lg hover:shadow-purple-500/20">
                    <div className="relative aspect-video">
                      <img
                        src={stream.thumbnail_url}
                        alt={stream.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center">
                          <Play className="w-6 h-6 text-white ml-1" />
                        </div>
                      </div>

                      <Badge className="absolute top-2 left-2 bg-red-500 text-white gap-1 text-xs">
                        <span className="w-1.5 h-1.5 bg-white rounded-full live-pulse" />
                        LIVE
                      </Badge>

                      <div className="absolute top-2 right-2 flex items-center gap-1 bg-black/70 rounded-full px-2 py-0.5">
                        <Eye className="w-3 h-3 text-white" />
                        <span className="text-white text-xs font-semibold">{stream.viewers}</span>
                      </div>
                    </div>

                    <CardContent className="p-3">
                      <Badge variant="secondary" className="bg-purple-500/20 text-purple-400 text-xs mb-1.5">
                        {stream.category}
                      </Badge>
                      <h3 className="font-semibold text-white text-sm mb-1 line-clamp-1 group-hover:text-purple-400 transition-colors">
                        {stream.title}
                      </h3>
                      <p className="text-gray-400 text-xs truncate">{stream.streamer_name}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Trending Streams Section */}
        {trendingStreams.length > 0 && (
          <div className="mb-12">
            <div className="flex items-center gap-2 mb-6">
              <Flame className="w-6 h-6 text-orange-400" />
              <h2 className="text-2xl font-bold text-white">Trending Now</h2>
              <Badge className="bg-orange-500/20 text-orange-400">
                <TrendingUp className="w-3 h-3 mr-1" />
                Hot
              </Badge>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {trendingStreams.map((stream, index) => (
                <motion.div
                  key={stream.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  onClick={() => handleStreamClick(stream)}
                  className="cursor-pointer relative"
                >
                  <div className="absolute -top-2 -left-2 z-10 w-8 h-8 bg-gradient-to-br from-orange-500 to-red-500 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-lg">
                    {index + 1}
                  </div>

                  <Card className="bg-[#15161A] border-orange-500/30 overflow-hidden group hover:border-orange-500/70 transition-all hover:shadow-lg hover:shadow-orange-500/20">
                    <div className="relative aspect-video">
                      <img
                        src={stream.thumbnail_url}
                        alt={stream.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <div className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center">
                          <Play className="w-6 h-6 text-white ml-1" />
                        </div>
                      </div>

                      <Badge className="absolute top-2 left-2 bg-red-500 text-white gap-1 text-xs">
                        <span className="w-1.5 h-1.5 bg-white rounded-full live-pulse" />
                        LIVE
                      </Badge>

                      <div className="absolute top-2 right-2 flex items-center gap-1 bg-black/70 rounded-full px-2 py-0.5">
                        <Flame className="w-3 h-3 text-orange-400" />
                        <span className="text-white text-xs font-semibold">{stream.viewers}</span>
                      </div>
                    </div>

                    <CardContent className="p-3">
                      <Badge variant="secondary" className="bg-orange-500/20 text-orange-400 text-xs mb-1.5">
                        {stream.category}
                      </Badge>
                      <h3 className="font-semibold text-white text-sm mb-1 line-clamp-1 group-hover:text-orange-400 transition-colors">
                        {stream.title}
                      </h3>
                      <p className="text-gray-400 text-xs truncate">{stream.streamer_name}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Category Filter */}
        <div className="flex flex-wrap gap-2 mb-8">
          {categories.map((category) => (
            <Button
              key={category}
              variant={category === categoryFilter ? "default" : "outline"}
              onClick={() => setCategoryFilter(category)}
              className={category === categoryFilter ? "gradient-primary" : "border-white/20 text-white hover:bg-white/10"}
            >
              {category}
            </Button>
          ))}
        </div>

        {isLoading ? (
          <div className="text-center py-20">
            <p className="text-gray-400">Loading live streams...</p>
          </div>
        ) : filteredStreams.length === 0 ? (
          <div className="text-center py-20">
            <Radio className="w-16 h-16 text-gray-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">No Live Streams</h2>
            <p className="text-gray-400 mb-6">Be the first to go live!</p>
            <Button onClick={() => setShowGoLiveModal(true)} className="gradient-primary">
              <Radio className="w-5 h-5 mr-2" />
              Start Your Stream
            </Button>
          </div>
        ) : (
          <>
            {/* Featured Stream with Chat, Highlights, and Monetization */}
            {featuredStream && (
              <motion.div
                key={featuredStream.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-12"
              >
                <div className="grid lg:grid-cols-[1fr,400px] gap-4">
                  <div className="space-y-4">
                    <div className="glass-effect rounded-3xl overflow-hidden">
                      <div className="relative aspect-video group bg-black">
                        {featuredStream.stream_url && featuredStream.stream_url.includes('livepeer') ? (
                          <video
                            className="w-full h-full"
                            controls
                            autoPlay
                            muted
                            playsInline
                            poster={featuredStream.thumbnail_url}
                          >
                            <source src={featuredStream.stream_url} type="application/x-mpegURL" />
                            Your browser does not support HLS video playback.
                          </video>
                        ) : (
                          <>
                            <img
                              src={featuredStream.thumbnail_url}
                              alt={featuredStream.title}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
                            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                              <div className="w-20 h-20 bg-purple-500 rounded-full flex items-center justify-center">
                                <Play className="w-10 h-10 text-white ml-1" />
                              </div>
                            </div>
                          </>
                        )}
                        
                        <Badge className="absolute top-4 left-4 bg-red-500 text-white gap-2 px-3 py-1">
                          <span className="w-2 h-2 bg-white rounded-full live-pulse" />
                          LIVE
                        </Badge>

                        <div className="absolute top-4 right-4 flex items-center gap-2 glass-effect rounded-full px-3 py-1 animate-pulse-slow">
                          <Eye className="w-4 h-4 text-white" />
                          <span className="text-white font-semibold">{featuredStream.viewers.toLocaleString()}</span>
                        </div>

                        {featuredStream.tips_received > 0 && (
                          <div className="absolute top-16 right-4 flex items-center gap-2 glass-effect rounded-full px-3 py-1">
                            <Coins className="w-4 h-4 text-yellow-400" />
                            <span className="text-yellow-400 font-semibold">{featuredStream.tips_received.toLocaleString()}</span>
                          </div>
                        )}

                        <div className="absolute bottom-0 left-0 right-0 p-6">
                          <Badge variant="secondary" className="bg-purple-500/20 text-purple-400 mb-2">
                            {featuredStream.category}
                          </Badge>
                          <h2 className="text-3xl font-bold text-white mb-2">{featuredStream.title}</h2>
                          <div className="flex items-center gap-3">
                            {featuredStream.streamer_avatar ? (
                              <img 
                                src={featuredStream.streamer_avatar} 
                                alt={featuredStream.streamer_name}
                                className="w-10 h-10 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-10 h-10 gradient-secondary rounded-full" />
                            )}
                            <span className="text-white font-semibold">{featuredStream.streamer_name}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Stream Highlights Section */}
                    {user && featuredStream && (user.wallet_address === featuredStream.streamer || user.role === 'admin') && (
                      <div className="glass-effect rounded-2xl p-4">
                        <Button
                          onClick={() => setShowHighlights(!showHighlights)}
                          variant="outline"
                          className="w-full border-purple-500/50 text-purple-400 hover:bg-purple-500/10 mb-4"
                        >
                          <Sparkles className="w-4 h-4 mr-2" />
                          {showHighlights ? 'Hide' : 'View'} AI Stream Highlights
                        </Button>
                        
                        {showHighlights && (
                          <StreamHighlights
                            streamId={featuredStream.id}
                            streamTitle={featuredStream.title}
                            streamCategory={featuredStream.category}
                          />
                        )}
                      </div>
                    )}

                    {/* AI Monetization Assistant */}
                    {user && user.wallet_address === featuredStream.streamer && (
                      <MonetizationAssistant
                        streamId={featuredStream.id}
                        streamerWallet={featuredStream.streamer}
                        isStreamer={true}
                      />
                    )}
                  </div>

                  <div className="h-[600px] glass-effect rounded-3xl overflow-hidden">
                    <LiveStreamChat 
                      streamId={featuredStream.id} 
                      streamerName={featuredStream.streamer_name}
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {/* More Live Streams */}
            {remainingStreams.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold text-white mb-6">More Live Streams</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {remainingStreams.map((stream, index) => (
                    <motion.div
                      key={stream.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      onClick={() => handleStreamClick(stream)}
                      className="cursor-pointer"
                    >
                      <Card className="bg-[#15161A] border-white/10 overflow-hidden group hover:border-purple-500/50 transition-all hover:shadow-lg hover:shadow-purple-500/20">
                        <div className="relative aspect-video">
                          <img
                            src={stream.thumbnail_url}
                            alt={stream.title}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <div className="w-16 h-16 bg-purple-500 rounded-full flex items-center justify-center">
                              <Play className="w-8 h-8 text-white ml-1" />
                            </div>
                          </div>

                          <Badge className="absolute top-3 left-3 bg-red-500 text-white gap-1 text-xs">
                            <span className="w-2 h-2 bg-white rounded-full live-pulse" />
                            LIVE
                          </Badge>

                          <div className="absolute top-3 right-3 flex items-center gap-1 bg-black/70 rounded-full px-2 py-1">
                            <Eye className="w-3 h-3 text-white" />
                            <span className="text-white text-xs font-semibold">{stream.viewers.toLocaleString()}</span>
                          </div>

                          {stream.tips_received > 0 && (
                            <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-yellow-500/20 backdrop-blur-sm rounded-full px-2 py-1 border border-yellow-500/50">
                              <Coins className="w-3 h-3 text-yellow-400" />
                              <span className="text-yellow-400 text-xs font-semibold">{stream.tips_received}</span>
                            </div>
                          )}
                        </div>

                        <CardContent className="p-4">
                          <Badge variant="secondary" className="bg-purple-500/20 text-purple-400 text-xs mb-2">
                            {stream.category}
                          </Badge>
                          <h3 className="font-semibold text-white mb-2 line-clamp-2 group-hover:text-purple-400 transition-colors">
                            {stream.title}
                          </h3>
                          <div className="flex items-center gap-2">
                            {stream.streamer_avatar ? (
                              <img 
                                src={stream.streamer_avatar} 
                                alt={stream.streamer_name}
                                className="w-6 h-6 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-6 h-6 gradient-secondary rounded-full" />
                            )}
                            <span className="text-gray-400 text-sm">{stream.streamer_name}</span>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* How to Earn Section */}
        <div className="mt-12 grid md:grid-cols-3 gap-6">
          <Card className="glass-effect border-white/10 p-6">
            <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center mb-4">
              <Eye className="w-6 h-6 text-purple-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Watch & Interact</h3>
            <p className="text-gray-400">Join live streams, chat in real-time, and connect with creators</p>
          </Card>

          <Card className="glass-effect border-white/10 p-6">
            <div className="w-12 h-12 bg-pink-500/20 rounded-xl flex items-center justify-center mb-4">
              <Coins className="w-6 h-6 text-yellow-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Tip with $BLOOM</h3>
            <p className="text-gray-400">Send blockchain-verified tips instantly with zero gas fees</p>
          </Card>

          <Card className="glass-effect border-white/10 p-6">
            <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center mb-4">
              <Radio className="w-6 h-6 text-blue-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Go Live Yourself</h3>
            <p className="text-gray-400">Stream with OBS/Streamlabs and earn $BLOOM tokens from your community</p>
          </Card>
        </div>
      </div>

      <GoLiveModal
        open={showGoLiveModal}
        onClose={() => setShowGoLiveModal(false)}
      />
    </div>
  );
}