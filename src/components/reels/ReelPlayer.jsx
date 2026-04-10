import React, { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Heart, MessageCircle, Share2, Coins, Volume2, VolumeX, Pause, Play, UserPlus, Check, Gift, Crown, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useBackend } from "@/hooks/useBackend";
import GiftModal from "@/components/monetization/GiftModal";
import SubscribeModal from "@/components/monetization/SubscribeModal";
import LaunchReelTokenModal from "./LaunchReelTokenModal";

export default function ReelPlayer({ reel, onLike, onTip, onComment, onShare, isActive }) {
  const base44 = useBackend();
  const [isLiked, setIsLiked] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [showSubscribeModal, setShowSubscribeModal] = useState(false);
  const [showLaunchTokenModal, setShowLaunchTokenModal] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const videoRef = useRef(null);

  // Check if already following and liked
  useEffect(() => {
    const checkFollowStatus = async () => {
      try {
        const isAuth = await base44.auth.isAuthenticated();
        if (!isAuth) return;
        const user = await base44.auth.me();
        setCurrentUser(user);
        const following = user.following || [];
        setIsFollowing(following.includes(reel.creator));
        
        // Check if user already liked this reel
        const userIdentifier = user.wallet_address || user.email;
        setIsLiked(reel.likes?.includes(userIdentifier) || false);
      } catch (e) {
        // Not logged in
      }
    };
    checkFollowStatus();
  }, [reel.creator, reel.id, reel.likes]);

  const handleFollow = async () => {
    if (followLoading || !currentUser) return;
    
    setFollowLoading(true);
    try {
      const following = currentUser.following || [];
      let newFollowing;
      
      if (isFollowing) {
        // Unfollow
        newFollowing = following.filter(f => f !== reel.creator);
      } else {
        // Follow
        newFollowing = [...following, reel.creator];
      }
      
      await base44.auth.updateMe({ following: newFollowing });
      setIsFollowing(!isFollowing);
      setCurrentUser({ ...currentUser, following: newFollowing });
    } catch (error) {
      console.error("Follow error:", error);
    } finally {
      setFollowLoading(false);
    }
  };

  useEffect(() => {
    if (isActive && videoRef.current) {
      videoRef.current.play();
      setIsPlaying(true);
    } else if (!isActive && videoRef.current) {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  }, [isActive]);

  const handleLike = async () => {
    if (!currentUser) {
      alert('Please connect your wallet to like reels');
      return;
    }
    
    try {
      const userIdentifier = currentUser.wallet_address || currentUser.email;
      const likes = reel.likes || [];
      const userHasLiked = likes.includes(userIdentifier);
      
      // Optimistically update UI
      setIsLiked(!userHasLiked);
      
      const newLikes = userHasLiked
        ? likes.filter(l => l !== userIdentifier)
        : [...likes, userIdentifier];
      
      // Update reel likes
      await base44.entities.Reel.update(reel.id, { likes: newLikes });
      
      onLike?.(reel.id);
    } catch (error) {
      console.error("Error liking reel:", error);
      // Revert on error
      const userIdentifier = currentUser.wallet_address || currentUser.email;
      setIsLiked(reel.likes?.includes(userIdentifier) || false);
      alert('Failed to like reel. Please try again.');
    }
  };

  const handleComment = () => {
    onComment?.(reel);
  };

  const handleShare = () => {
    onShare?.(reel);
  };

  const handleVideoClick = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        videoRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  return (
    <div className="relative w-full h-full bg-black">
      {/* Video */}
      <video
        ref={videoRef}
        src={reel.video_url}
        loop
        playsInline
        preload="auto"
        muted={isMuted}
        className="absolute inset-0 w-full h-full object-contain"
        onClick={handleVideoClick}
      />

      {/* Gradient Overlays */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 pointer-events-none" />

      {/* Play/Pause Overlay */}
      {!isPlaying && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
        >
          <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
            <Play className="w-10 h-10 text-white ml-1" />
          </div>
        </motion.div>
      )}

      {/* Top Info */}
      <div className="absolute top-16 left-4 right-20 z-10">
        <div className="flex items-center gap-3 mb-2">
          {reel.creator_avatar ? (
            <img src={reel.creator_avatar} alt="" className="w-10 h-10 rounded-full object-cover" />
          ) : (
            <div className="w-10 h-10 gradient-secondary rounded-full" />
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-white">{reel.creator_name || "Creator"}</span>
              {currentUser && currentUser.wallet_address !== reel.creator && currentUser.email !== reel.creator && (
                <Button variant="ghost"
                  onClick={handleFollow}
                  disabled={followLoading}
                  className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 transition-all ${
                    isFollowing
                      ? "bg-white/20 text-white"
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
              )}
            </div>
            <p className="text-sm text-white/80">{reel.views?.toLocaleString() || 0} views</p>
          </div>
        </div>
      </div>

      {/* Mute Button */}
      <Button
        variant="ghost"
        size="icon"
        onClick={toggleMute}
        className="absolute top-4 right-4 z-10 bg-black/30 hover:bg-black/50 text-white"
      >
        {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
      </Button>

      {/* Right Action Buttons */}
      <div className="absolute right-4 bottom-24 z-10 flex flex-col items-center gap-6">
        {/* Like */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={handleLike}
          className="flex flex-col items-center gap-1"
        >
          <div className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center">
            <Heart
              className={`w-6 h-6 ${isLiked ? "fill-red-500 text-red-500" : "text-white"}`}
            />
          </div>
          <span className="text-white text-xs font-semibold">{reel.likes?.length || 0}</span>
        </motion.button>

        {/* Comment */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={handleComment}
          className="flex flex-col items-center gap-1"
        >
          <div className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center">
            <MessageCircle className="w-6 h-6 text-white" />
          </div>
          <span className="text-white text-xs font-semibold">{reel.comments_count || 0}</span>
        </motion.button>

        {/* Gift */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => setShowGiftModal(true)}
          className="flex flex-col items-center gap-1"
        >
          <div className="w-12 h-12 bg-gradient-to-r from-pink-400 to-pink-600 rounded-full flex items-center justify-center">
            <Gift className="w-6 h-6 text-white" />
          </div>
          <span className="text-white text-xs font-semibold">Gift</span>
        </motion.button>

        {/* Subscribe */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => setShowSubscribeModal(true)}
          className="flex flex-col items-center gap-1"
        >
          <div className="w-12 h-12 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center">
            <Crown className="w-6 h-6 text-white" />
          </div>
          <span className="text-white text-xs font-semibold">Sub</span>
        </motion.button>

        {/* Tip */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => onTip?.(reel.id)}
          className="flex flex-col items-center gap-1"
        >
          <div className="w-12 h-12 bg-gradient-to-r from-purple-400 to-purple-600 rounded-full flex items-center justify-center">
            <Coins className="w-6 h-6 text-white" />
          </div>
          <span className="text-white text-xs font-semibold">Tip</span>
        </motion.button>

        {/* Share */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={handleShare}
          className="flex flex-col items-center gap-1"
        >
          <div className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center">
            <Share2 className="w-6 h-6 text-white" />
          </div>
          <span className="text-white text-xs font-semibold">{reel.shares || 0}</span>
        </motion.button>

        {/* Launch Token */}
        {currentUser && (currentUser.wallet_address === reel.creator || currentUser.email === reel.creator) && (
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => setShowLaunchTokenModal(true)}
            className="flex flex-col items-center gap-1"
          >
            <div className="w-12 h-12 bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 rounded-full flex items-center justify-center shadow-lg shadow-orange-500/50">
              <Rocket className="w-6 h-6 text-white" />
            </div>
            <span className="text-white text-xs font-semibold">Launch</span>
          </motion.button>
        )}
      </div>

      {/* Bottom Info */}
      <div className="absolute bottom-4 left-4 right-20 z-10">
        <p className="text-white font-medium mb-2">{reel.caption}</p>
        {reel.hashtags && reel.hashtags.length > 0 && (
          <p className="text-purple-300 text-sm mb-2">
            {reel.hashtags.map((tag) => `#${tag}`).join(" ")}
          </p>
        )}
        {reel.music && (
          <div className="flex items-center gap-2 text-white/80 text-sm">
            <span>♪</span>
            <span className="truncate">{reel.music}</span>
          </div>
        )}
      </div>

      {/* Modals */}
      <GiftModal
        isOpen={showGiftModal}
        onClose={() => setShowGiftModal(false)}
        creator={{
          wallet_address: reel.creator,
          full_name: reel.creator_name,
          avatar_url: reel.creator_avatar,
        }}
        contextType="reel"
        contextId={reel.id}
      />

      <SubscribeModal
        isOpen={showSubscribeModal}
        onClose={() => setShowSubscribeModal(false)}
        creator={reel}
      />

      <LaunchReelTokenModal
        open={showLaunchTokenModal}
        onClose={() => setShowLaunchTokenModal(false)}
        reel={reel}
      />
    </div>
  );
}