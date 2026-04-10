import React, { useState, useEffect, useRef, lazy, Suspense } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Plus, TrendingUp, Clock, Image, Video, FileText, Filter } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import PostCard from "../components/social/PostCard";
import { useBackend } from "@/hooks/useBackend";

// Lazy load modals for better performance
const CreatePostModal = lazy(() => import("../components/social/CreatePostModal"));
const TipModal = lazy(() => import("../components/social/TipModal"));

export default function Explore() {
  const base44 = useBackend();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showTipModal, setShowTipModal] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [sortBy, setSortBy] = useState("recent");
  const [filterType, setFilterType] = useState("all");
  const [page, setPage] = useState(1);
  const [allPosts, setAllPosts] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const observerRef = useRef(null);
  const loadMoreRef = useRef(null);

  const queryClient = useQueryClient();

  // Fetch current user once at page level
  useEffect(() => {
    const loadUser = async () => {
      try {
        
        const isAuth = await base44.auth.isAuthenticated();
        if (isAuth) {
          const user = await base44.auth.me();
          setCurrentUser(user);
        }
      } catch (e) {
        console.error('Failed to load user:', e);
      }
    };
    loadUser();
  }, []);

  // Fetch posts with pagination
  const { data: posts, isLoading, isFetching, error } = useQuery({
    queryKey: ['posts', page],
    queryFn: async () => {
      console.log('📰 Fetching posts for page:', page);
      try {
        const token = localStorage.getItem('bloomfeed_token');
        console.log('📰 Auth token present:', !!token);
        
        const response = await fetch('/api/functions/getPosts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({}),
        });
        
        const data = await response.json();
        console.log('📰 Posts fetch response - Success:', data?.success, 'Count:', data?.posts?.length || 0);
        console.log('📰 Full response:', data);
        
        return data?.success ? data.posts : [];
      } catch (err) {
        console.error('📰 Error fetching posts:', err);
        throw err;
      }
    },
    staleTime: 30000,
    cacheTime: 5 * 60 * 1000,
    retry: 2,
  });

  useEffect(() => {
    console.log('📰 Posts state:', { 
      page,
      count: allPosts?.length || 0, 
      isLoading, 
      isFetching,
      hasError: !!error 
    });
    if (error) {
      console.error('📰 Posts query error:', error);
    }
  }, [allPosts, isLoading, isFetching, error, page]);

  // Accumulate posts as pages load
  useEffect(() => {
    if (posts) {
      if (page === 1) {
        // First page - replace all
        setAllPosts(posts);
      } else if (posts.length > 0) {
        // Subsequent pages - append
        setAllPosts(prev => {
          const existingIds = new Set(prev.map(p => p.id));
          const newPosts = posts.filter(p => !existingIds.has(p.id));
          return [...prev, ...newPosts];
        });
      }
    }
  }, [posts, page]);

  // Reset posts when filters change
  useEffect(() => {
    setAllPosts([]);
    setPage(1);
  }, [sortBy, filterType]);

  // Infinite scroll observer
  useEffect(() => {
    if (observerRef.current) observerRef.current.disconnect();

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isFetching && posts.length >= 10) {
          setPage(prev => prev + 1);
        }
      },
      { threshold: 0.5 }
    );

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }

    return () => observerRef.current?.disconnect();
  }, [isFetching, posts]);

  // Apply sorting and filtering
  const filteredPosts = React.useMemo(() => {
    let result = [...allPosts];

    // Filter by type
    if (filterType !== "all") {
      result = result.filter(post => {
        if (filterType === "image") return post.media_type === "image";
        if (filterType === "video") return post.media_type === "video";
        if (filterType === "text") return !post.media_type || post.media_type === "text";
        return true;
      });
    }

    // Sort
    if (sortBy === "recent") {
      result.sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
    } else if (sortBy === "top") {
      result.sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0));
    } else if (sortBy === "trending") {
      result.sort((a, b) => {
        const scoreA = (a.likes?.length || 0) + (a.comments_count || 0) * 2 + (a.tips_received || 0) * 3;
        const scoreB = (b.likes?.length || 0) + (b.comments_count || 0) * 2 + (b.tips_received || 0) * 3;
        return scoreB - scoreA;
      });
    }

    return result;
  }, [allPosts, sortBy, filterType]);

  const likeMutation = useMutation({
    mutationFn: async (postId) => {
      const token = localStorage.getItem('bloomfeed_token');
      if (!token) {
        throw new Error("Please connect your wallet to like posts");
      }
      
      // Get current user via backend
      const userResponse = await fetch('/api/functions/getCurrentUser', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });
      const userData = await userResponse.json();
      const user = userData?.success ? userData.user : null;
      
      if (!user) throw new Error("Please log in to like posts");
      
      const post = posts.find(p => p.id === postId);
      if (!post) throw new Error("Post not found");

      const likes = post.likes || [];
      const userIdentifier = user.wallet_address || user.email;

      if (!userIdentifier) throw new Error("User identifier not available for liking.");

      const newLikes = likes.includes(userIdentifier)
        ? likes.filter(l => l !== userIdentifier)
        : [...likes, userIdentifier];
      
      // Use direct fetch to update likes
      await fetch('/api/functions/updatePostLikes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          post_id: postId,
          likes: newLikes,
          liker_name: user.full_name,
          liker_avatar: user.avatar_url,
          creator: post.creator,
        }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });

  const handleTip = (postId) => {
    const post = posts.find(p => p.id === postId);
    setSelectedPost(post);
    setShowTipModal(true);
  };

  const renderPosts = () => {
    if (isLoading && allPosts.length === 0) {
      return Array(3).fill(0).map((_, i) => (
        <Skeleton key={i} className="h-96 theme-card rounded-xl" />
      ));
    }

    if (filteredPosts.length === 0) {
      return (
        <div className="text-center py-20">
          <p className="theme-text-secondary text-lg mb-4">
            {allPosts.length === 0 ? "No posts yet" : "No posts match your filters"}
          </p>
          {allPosts.length === 0 && (
            <Button onClick={() => setShowCreateModal(true)} className="gradient-primary">
              Create the first post
            </Button>
          )}
        </div>
      );
    }

    return (
      <>
        {filteredPosts.map((post, index) => (
          <motion.div
            key={post.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.05 }}
          >
            <PostCard
              post={post}
              currentUser={currentUser}
              onUpdate={() => {
                setAllPosts([]);
                setPage(1);
                queryClient.invalidateQueries({ queryKey: ['posts'] });
              }}
              onTip={handleTip}
            />
          </motion.div>
        ))}
        
        {/* Enhanced Infinite scroll loader */}
        <div ref={loadMoreRef} className="py-8 text-center">
          {isFetching && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-4"
            >
              <div className="flex justify-center">
                <div className="w-8 h-8 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
              </div>
              <p className="theme-text-tertiary text-sm">Loading more posts...</p>
            </motion.div>
          )}
        </div>
      </>
    );
  };

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        {/* Enhanced Header with Animation */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <div>
            <h1 className="text-3xl md:text-4xl font-bold theme-text glow-text mb-2">
              Explore Feed
            </h1>
            <p className="theme-text-secondary text-sm md:text-base">
              Discover amazing content from creators worldwide
            </p>
          </div>
          <Button
            onClick={() => setShowCreateModal(true)}
            className="gradient-primary glow-border shadow-lg hover:shadow-xl transition-all"
          >
            <Plus className="w-5 h-5 mr-2" />
            <span className="hidden sm:inline">Create</span>
          </Button>
        </motion.div>

        {/* Enhanced Filters and Sorting */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8"
        >
          <div className="glass-effect rounded-xl p-4 border border-white/10">
            <div className="flex flex-wrap items-center gap-3">
              {/* Sort Tabs */}
              <Tabs value={sortBy} onValueChange={setSortBy} className="flex-1 min-w-[280px]">
                <TabsList className="theme-card grid w-full grid-cols-3">
                  <TabsTrigger value="recent" className="data-[state=active]:gradient-primary data-[state=active]:text-white">
                    <Clock className="w-4 h-4 mr-1.5" />
                    <span className="hidden sm:inline">Recent</span>
                  </TabsTrigger>
                  <TabsTrigger value="top" className="data-[state=active]:gradient-primary data-[state=active]:text-white">
                    <TrendingUp className="w-4 h-4 mr-1.5" />
                    <span className="hidden sm:inline">Top</span>
                  </TabsTrigger>
                  <TabsTrigger value="trending" className="data-[state=active]:gradient-primary data-[state=active]:text-white">
                    <TrendingUp className="w-4 h-4 mr-1.5" />
                    <span className="hidden sm:inline">Hot</span>
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              {/* Content Type Filter */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="outline" 
                    className="border-white/20 hover:bg-white/10 backdrop-blur-sm"
                  >
                    <Filter className="w-4 h-4 mr-2" />
                    <span className="hidden sm:inline">
                      {filterType === "all" && "All"}
                      {filterType === "image" && "Images"}
                      {filterType === "video" && "Videos"}
                      {filterType === "text" && "Text"}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="theme-card border-white/10">
                  <DropdownMenuItem onClick={() => setFilterType("all")}>
                    <FileText className="w-4 h-4 mr-2" />
                    All Content
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setFilterType("image")}>
                    <Image className="w-4 h-4 mr-2" />
                    Images Only
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setFilterType("video")}>
                    <Video className="w-4 h-4 mr-2" />
                    Videos Only
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setFilterType("text")}>
                    <FileText className="w-4 h-4 mr-2" />
                    Text Only
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            
            {/* Results Count */}
            {filteredPosts.length > 0 && (
              <p className="theme-text-tertiary text-xs mt-3">
                Showing <span className="text-purple-400 font-semibold">{filteredPosts.length}</span> posts
              </p>
            )}
          </div>
        </motion.div>

        <div className="space-y-6">
          {renderPosts()}
        </div>
      </div>

      <Suspense fallback={null}>
        {showCreateModal && (
          <CreatePostModal
            open={showCreateModal}
            onClose={() => setShowCreateModal(false)}
            onSuccess={() => queryClient.invalidateQueries({ queryKey: ['posts'] })}
          />
        )}
      </Suspense>
      
      <Suspense fallback={null}>
        {showTipModal && (
          <TipModal
            open={showTipModal}
            onClose={() => {
              setShowTipModal(false);
              setSelectedPost(null);
            }}
            post={selectedPost}
            onSuccess={() => queryClient.invalidateQueries({ queryKey: ['posts'] })}
          />
        )}
      </Suspense>
    </div>
  );
}