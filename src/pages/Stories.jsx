import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Plus, X, ChevronLeft, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { formatDistanceToNow } from "date-fns";

import CreateStoryModal from "../components/stories/CreateStoryModal";

export default function Stories() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [currentStoryIndex, setCurrentStoryIndex] = useState(0);
  const [currentUserIndex, setCurrentUserIndex] = useState(0);
  const [viewingStories, setViewingStories] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    } catch (error) {
      console.error("Error loading user:", error);
    }
  };

  const { data: allStories } = useQuery({
    queryKey: ['stories'],
    queryFn: async () => {
      // Get all active stories (not expired)
      const stories = await base44.entities.Story.filter({ is_active: true }, "-created_date");
      return stories.filter(story => {
        const expiresAt = new Date(story.expires_at);
        return expiresAt > new Date();
      });
    },
    initialData: [],
    refetchInterval: 60000, // Refresh every minute
  });

  const markAsViewedMutation = useMutation({
    mutationFn: async (storyId) => {
      const story = allStories.find(s => s.id === storyId);
      const views = story.views || [];
      const userIdentifier = user.wallet_address || user.email;
      
      if (!views.includes(userIdentifier)) {
        await base44.entities.Story.update(storyId, {
          views: [...views, userIdentifier]
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stories'] });
    },
  });

  // Group stories by user
  const storiesByUser = allStories.reduce((acc, story) => {
    const key = story.creator;
    if (!acc[key]) {
      acc[key] = {
        creator: story.creator,
        creator_name: story.creator_name,
        creator_avatar: story.creator_avatar,
        stories: []
      };
    }
    acc[key].stories.push(story);
    return acc;
  }, {});

  const userGroups = Object.values(storiesByUser);
  const currentUserStories = userGroups[currentUserIndex]?.stories || [];
  const currentStory = currentUserStories[currentStoryIndex];

  const handleOpenStories = (userIndex) => {
    setCurrentUserIndex(userIndex);
    setCurrentStoryIndex(0);
    setViewingStories(true);
    
    // Mark first story as viewed
    if (userGroups[userIndex]?.stories[0]) {
      markAsViewedMutation.mutate(userGroups[userIndex].stories[0].id);
    }
  };

  const handleNextStory = () => {
    if (currentStoryIndex < currentUserStories.length - 1) {
      const newIndex = currentStoryIndex + 1;
      setCurrentStoryIndex(newIndex);
      markAsViewedMutation.mutate(currentUserStories[newIndex].id);
    } else if (currentUserIndex < userGroups.length - 1) {
      // Move to next user's stories
      const newUserIndex = currentUserIndex + 1;
      setCurrentUserIndex(newUserIndex);
      setCurrentStoryIndex(0);
      markAsViewedMutation.mutate(userGroups[newUserIndex].stories[0].id);
    } else {
      // End of all stories
      setViewingStories(false);
    }
  };

  const handlePrevStory = () => {
    if (currentStoryIndex > 0) {
      setCurrentStoryIndex(currentStoryIndex - 1);
    } else if (currentUserIndex > 0) {
      // Move to previous user's stories
      const newUserIndex = currentUserIndex - 1;
      setCurrentUserIndex(newUserIndex);
      setCurrentStoryIndex(userGroups[newUserIndex].stories.length - 1);
    }
  };

  const hasUserViewed = (story) => {
    const userIdentifier = user?.wallet_address || user?.email;
    return story.views?.includes(userIdentifier);
  };

  const myStories = allStories.filter(s => s.creator === (user?.wallet_address || user?.email));

  return (
    <div className="min-h-screen theme-bg">
      {/* Stories List View */}
      {!viewingStories && (
        <div className="p-4 md:p-8">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-3xl font-bold theme-text">Stories</h1>
                <p className="theme-text-secondary mt-1">Share moments that disappear in 24 hours</p>
              </div>
            </div>

            <div className="flex gap-4 overflow-x-auto pb-4">
              {/* Create Story Card */}
              <div 
                onClick={() => setShowCreateModal(true)}
                className="flex-shrink-0 cursor-pointer group"
              >
                <div className="w-32 h-48 rounded-2xl bg-white/5 border-2 border-dashed border-white/20 hover:border-purple-500 transition-all flex flex-col items-center justify-center gap-2">
                  <div className="w-12 h-12 rounded-full bg-purple-500 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Plus className="w-6 h-6 text-white" />
                  </div>
                  <span className="theme-text text-sm font-semibold">Create Story</span>
                </div>
              </div>

              {/* User Stories */}
              {userGroups.map((group, index) => {
                const hasUnviewed = group.stories.some(s => !hasUserViewed(s));
                const isMyStory = group.creator === (user?.wallet_address || user?.email);

                return (
                  <motion.div
                    key={group.creator}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => handleOpenStories(index)}
                    className="flex-shrink-0 cursor-pointer group"
                  >
                    <div className="relative">
                      <div className={`w-32 h-48 rounded-2xl overflow-hidden ${
                        hasUnviewed ? 'ring-4 ring-purple-500' : 'ring-2 ring-white/20'
                      } group-hover:ring-purple-400 transition-all`}>
                        <img 
                          src={group.stories[0].media_url} 
                          alt={group.creator_name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40" />
                        
                        {/* Avatar */}
                        <div className={`absolute top-2 left-2 w-10 h-10 rounded-full border-2 ${
                          hasUnviewed ? 'border-purple-500' : 'border-white'
                        } overflow-hidden`}>
                          {group.creator_avatar ? (
                            <img src={group.creator_avatar} alt={group.creator_name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full gradient-secondary flex items-center justify-center text-white font-bold">
                              {group.creator_name[0]}
                            </div>
                          )}
                        </div>

                        {/* Name */}
                        <div className="absolute bottom-2 left-2 right-2">
                          <p className="text-white text-sm font-semibold truncate">
                            {isMyStory ? "Your Story" : group.creator_name}
                          </p>
                          <p className="text-white/70 text-xs">
                            {group.stories.length} {group.stories.length === 1 ? "story" : "stories"}
                          </p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Story Viewer */}
      <AnimatePresence>
        {viewingStories && currentStory && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black z-50 flex items-center justify-center"
          >
            {/* Close Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setViewingStories(false)}
              className="absolute top-4 right-4 z-10 text-white hover:bg-white/10"
            >
              <X className="w-6 h-6" />
            </Button>

            {/* Navigation */}
            <Button
              variant="ghost"
              size="icon"
              onClick={handlePrevStory}
              className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-white hover:bg-white/10"
              disabled={currentUserIndex === 0 && currentStoryIndex === 0}
            >
              <ChevronLeft className="w-8 h-8" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={handleNextStory}
              className="absolute right-4 top-1/2 -translate-y-1/2 z-10 text-white hover:bg-white/10"
            >
              <ChevronRight className="w-8 h-8" />
            </Button>

            {/* Story Content */}
            <div className="relative w-full max-w-lg h-full max-h-[80vh] mx-auto">
              {/* Progress Bars */}
              <div className="absolute top-2 left-0 right-0 z-10 flex gap-1 px-2">
                {currentUserStories.map((_, index) => (
                  <div key={index} className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden">
                    <div 
                      className={`h-full bg-white transition-all duration-300 ${
                        index < currentStoryIndex ? "w-full" : index === currentStoryIndex ? "w-full" : "w-0"
                      }`}
                    />
                  </div>
                ))}
              </div>

              {/* User Info */}
              <div className="absolute top-6 left-0 right-0 z-10 px-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white">
                  {userGroups[currentUserIndex].creator_avatar ? (
                    <img 
                      src={userGroups[currentUserIndex].creator_avatar} 
                      alt={userGroups[currentUserIndex].creator_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full gradient-secondary flex items-center justify-center text-white font-bold">
                      {userGroups[currentUserIndex].creator_name[0]}
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-white font-semibold">{userGroups[currentUserIndex].creator_name}</p>
                  <p className="text-white/70 text-sm">
                    {formatDistanceToNow(new Date(currentStory.created_date), { addSuffix: true })}
                  </p>
                </div>
              </div>

              {/* Story Media */}
              <div className="relative w-full h-full rounded-2xl overflow-hidden">
                {currentStory.media_type === "image" ? (
                  <img 
                    src={currentStory.media_url} 
                    alt="Story"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <video 
                    src={currentStory.media_url}
                    className="w-full h-full object-contain"
                    autoPlay
                    muted
                    onEnded={handleNextStory}
                  />
                )}

                {/* Caption */}
                {currentStory.caption && (
                  <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent">
                    <p className="text-white text-lg">{currentStory.caption}</p>
                  </div>
                )}

                {/* View Count */}
                <div className="absolute bottom-4 left-4 bg-black/50 backdrop-blur-sm rounded-full px-3 py-1 text-white text-sm">
                  {currentStory.views?.length || 0} views
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create Story Modal */}
      <CreateStoryModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ['stories'] })}
      />
    </div>
  );
}