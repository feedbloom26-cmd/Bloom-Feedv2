import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Heart, MessageCircle, Send, MoreVertical, Coins, UserPlus, Check, Trash2, Flag, Bookmark, Link as LinkIcon, Copy, Gift, Crown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { backendProxy as base44 } from "@/hooks/useBackend";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDistanceToNow } from "date-fns";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { EmailNotifications } from "@/components/utils/emailNotifications";

import CommentModal from "./CommentModal";
import ShareModal from "./ShareModal";
import GiftModal from "@/components/monetization/GiftModal";
import SubscribeModal from "@/components/monetization/SubscribeModal";

function PostCard({ post, currentUser, onUpdate, onTip, onComment }) {
  const [isLiked, setIsLiked] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [showSubscribeModal, setShowSubscribeModal] = useState(false);

  // Check follow status and like status on mount
  useEffect(() => {
    if (!currentUser) return;
    
    const following = currentUser.following || [];
    setIsFollowing(following.includes(post.creator));
    
    // Check if user already liked this post
    const userIdentifier = currentUser.wallet_address || currentUser.email;
    setIsLiked(post.likes?.includes(userIdentifier) || false);
  }, [currentUser, post.creator, post.id, post.likes]);

  const handleFollow = async () => {
    if (followLoading || !currentUser) return;
    
    setFollowLoading(true);
    try {
      const following = currentUser.following || [];
      let newFollowing;
      
      if (isFollowing) {
        newFollowing = following.filter(f => f !== post.creator);
      } else {
        newFollowing = [...following, post.creator];
      }
      
      // Update using base44 SDK
      await base44.auth.updateMe({ following: newFollowing });
      
      setIsFollowing(!isFollowing);
      onUpdate?.();
    } catch (error) {
      console.error("Follow error:", error);
    } finally {
      setFollowLoading(false);
    }
  };

  const handleLike = async () => {
    if (!currentUser) {
      alert('Please log in to like posts');
      return;
    }
    
    try {
      const userIdentifier = currentUser.wallet_address || currentUser.email;
      const likes = post.likes || [];
      const userHasLiked = likes.includes(userIdentifier);

      // Optimistically update UI
      setIsLiked(!userHasLiked);

      const newLikes = userHasLiked
        ? likes.filter(l => l !== userIdentifier)
        : [...likes, userIdentifier];
      
      // Update post likes directly
      await base44.entities.Post.update(post.id, { likes: newLikes });
      
      onUpdate?.();
    } catch (error) {
      console.error("Error liking post:", error);
      // Revert optimistic update
      if (currentUser) {
        const userIdentifier = currentUser.wallet_address || currentUser.email;
        setIsLiked(post.likes?.includes(userIdentifier) || false);
      }
      alert('Failed to like post. Please try again.');
    }
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Card className="bg-[#15161A] border-white/10 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-4">
            <Link 
              to={`${createPageUrl("Profile")}?user=${post.creator}`}
              className="flex items-center gap-3 hover:opacity-80 transition-opacity"
            >
              {post.creator_avatar ? (
                <img 
                  src={post.creator_avatar} 
                  alt={post.creator_name}
                  className="w-10 h-10 rounded-full object-cover"
                />
              ) : (
                <div className="w-10 h-10 gradient-secondary rounded-full flex items-center justify-center text-white font-bold">
                  {post.creator_name?.[0]?.toUpperCase() || "U"}
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-white hover:text-purple-400 transition-colors">
                    {post.creator_name || "Anonymous"}
                  </p>
                  {post.is_verified && (
                    <img 
                      src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68eb13a81222896c87c279fe/228703cb2_modern--removebg-preview.png"
                      alt="Verified"
                      className="w-4 h-4 flex-shrink-0"
                    />
                  )}
                  {currentUser && (currentUser.wallet_address || currentUser.email) !== post.creator && (
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant={isFollowing ? "secondary" : "default"}
                        size="sm"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleFollow();
                        }}
                        disabled={followLoading}
                        className={`h-6 px-2.5 rounded-full text-xs font-semibold flex items-center gap-1 transition-all ${
                          isFollowing
                            ? "bg-white/10 text-gray-300 hover:bg-white/20"
                            : "bg-purple-500 hover:bg-purple-600 text-white"
                        }`}
                      >
                        {followLoading ? (
                          <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : isFollowing ? (
                          <>
                            <Check className="w-3 h-3" />
                            Following
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-3 h-3" />
                            Follow
                          </>
                        )}
                      </Button>
                      <Button
                        size="sm"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setShowSubscribeModal(true);
                        }}
                        className="h-6 px-2.5 rounded-full text-xs font-semibold flex items-center gap-1 bg-gradient-to-r from-yellow-500 to-orange-500 text-white hover:opacity-90 transition-all border-0"
                      >
                        <Crown className="w-3 h-3" />
                        Subscribe
                      </Button>
                    </div>
                  )}
                </div>
                <p className="text-sm text-gray-400">
                  {formatDistanceToNow(new Date(post.created_date), { addSuffix: true })}
                </p>
              </div>
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white">
                  <MoreVertical className="w-5 h-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-[#1a1b1f] border-white/10 text-white min-w-[180px]">
                <DropdownMenuItem 
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}${createPageUrl("Explore")}?post=${post.id}`);
                  }}
                  className="cursor-pointer hover:bg-white/10"
                >
                  <Copy className="w-4 h-4 mr-2" />
                  Copy Link
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => {
                    // Save/bookmark functionality
                    console.log("Save post:", post.id);
                  }}
                  className="cursor-pointer hover:bg-white/10"
                >
                  <Bookmark className="w-4 h-4 mr-2" />
                  Save Post
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-white/10" />
                {currentUser && (currentUser.wallet_address === post.creator || currentUser.email === post.creator) ? (
                  <DropdownMenuItem 
                    onClick={async () => {
                      if (window.confirm("Are you sure you want to delete this post?")) {
                        try {
                          // Use direct fetch to delete post
                          const token = localStorage.getItem('bloomfeed_token');
                          await fetch('/api/functions/deletePost', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                              ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
                            },
                            body: JSON.stringify({ post_id: post.id }),
                          });
                          onUpdate?.();
                        } catch (error) {
                          console.error("Error deleting post:", error);
                        }
                      }
                    }}
                    className="cursor-pointer hover:bg-red-500/20 text-red-400"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete Post
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem 
                    onClick={() => {
                      alert("Post reported. Thank you for helping keep the community safe.");
                    }}
                    className="cursor-pointer hover:bg-red-500/20 text-red-400"
                  >
                    <Flag className="w-4 h-4 mr-2" />
                    Report Post
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Media */}
          <div className="relative aspect-square bg-black">
            {post.media_type === "video" ? (
              <video
                src={post.media_url}
                controls
                playsInline
                preload="metadata"
                className="w-full h-full object-contain"
              />
            ) : post.media_type === "audio" ? (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-900/50 to-pink-900/50">
                <audio
                  src={post.media_url}
                  controls
                  preload="none"
                  className="w-4/5"
                />
              </div>
            ) : (
              <img
                src={post.media_url}
                alt="Post"
                loading="lazy"
                className="w-full h-full object-cover"
                onError={(e) => console.error('Image load error:', post.media_url, e)}
              />
            )}
          </div>

          {/* Actions */}
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLike}
                  className="text-gray-400 hover:text-pink-500 transition-colors"
                >
                  <Heart
                    className={`w-6 h-6 ${isLiked ? "fill-pink-500 text-pink-500" : ""}`}
                  />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowComments(true)}
                  className="text-gray-400 hover:text-blue-500"
                >
                  <MessageCircle className="w-6 h-6" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setShowShare(true)}
                  className="text-gray-400 hover:text-green-500"
                >
                  <Send className="w-6 h-6" />
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowGiftModal(true)}
                  className="text-pink-400 hover:text-pink-300 flex items-center gap-2"
                >
                  <Gift className="w-5 h-5" />
                  <span className="text-xs">Gift</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onTip?.(post.id)}
                  className="text-yellow-400 hover:text-yellow-300 flex items-center gap-2"
                >
                  <Coins className="w-5 h-5" />
                  <span className="font-semibold">{post.tips_received || 0}</span>
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm text-white">
                <span className="font-semibold">{post.likes?.length || 0} likes</span>
              </p>
              <p className="text-white">
                <Link 
                  to={`${createPageUrl("Profile")}?user=${post.creator}`}
                  className="font-semibold mr-2 hover:text-purple-400 transition-colors"
                >
                  {post.creator_name}
                </Link>
                {post.caption}
              </p>
              {post.hashtags && post.hashtags.length > 0 && (
                <p className="text-purple-400 text-sm">
                  {post.hashtags.map((tag) => `#${tag}`).join(" ")}
                </p>
              )}
              {post.comments_count > 0 && (
                <Button
                  variant="link"
                  onClick={() => setShowComments(true)}
                  className="p-0 h-auto text-gray-400 text-sm hover:text-white transition-colors justify-start"
                >
                  View all {post.comments_count} comments
                </Button>
              )}
            </div>
          </div>
        </Card>
      </motion.div>

      <CommentModal
        open={showComments}
        onClose={() => setShowComments(false)}
        post={post}
      />

      <ShareModal
        open={showShare}
        onClose={() => setShowShare(false)}
        post={post}
      />

      <GiftModal
        isOpen={showGiftModal}
        onClose={() => setShowGiftModal(false)}
        creator={{
          wallet_address: post.creator,
          full_name: post.creator_name,
          avatar_url: post.creator_avatar,
        }}
        contextType="post"
        contextId={post.id}
      />

      <SubscribeModal
        isOpen={showSubscribeModal}
        onClose={() => setShowSubscribeModal(false)}
        creator={post}
      />
    </>
  );
}

export default React.memo(PostCard, (prevProps, nextProps) => {
  return prevProps.post.id === nextProps.post.id &&
         prevProps.post.likes?.length === nextProps.post.likes?.length &&
         prevProps.post.comments_count === nextProps.post.comments_count;
});