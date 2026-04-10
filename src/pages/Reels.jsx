import React, { useState, useRef, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Upload, ArrowUp, ArrowDown, Home, Play, Search, User, Menu, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

import ReelPlayer from "../components/reels/ReelPlayer";
import CreateReelModal from "../components/reels/CreateReelModal";
import TipModal from "../components/social/TipModal";
import CommentModal from "../components/social/CommentModal";
import ShareModal from "../components/social/ShareModal";

export default function Reels() {
  const base44 = useBackend();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showTipModal, setShowTipModal] = useState(false);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [selectedReel, setSelectedReel] = useState(null);
  const [direction, setDirection] = useState(0);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const containerRef = useRef(null);
  const touchStartY = useRef(0);
  const isScrolling = useRef(false);
  
  const queryClient = useQueryClient();

  const { data: reels, isLoading, error } = useQuery({
    queryKey: ['reels'],
    queryFn: async () => {
      console.log('🎬 Fetching reels...');
      try {
        const result = await base44.entities.Reel.list("-created_date");
        console.log('🎬 Reels fetched - Count:', result?.length || 0);
        console.log('🎬 Full result:', result);
        return result || [];
      } catch (err) {
        console.error('🎬 Error fetching reels:', err);
        throw err;
      }
    },
    initialData: [],
    retry: 2,
  });

  useEffect(() => {
    console.log('🎬 Reels state updated:', { 
      count: reels?.length || 0, 
      isLoading, 
      hasError: !!error 
    });
    if (error) {
      console.error('🎬 Reels query error:', error);
    }
  }, [reels, isLoading, error]);

  const likeMutation = useMutation({
    mutationFn: async (reelId) => {
      const user = await base44.auth.me();
      const reel = reels.find(r => r.id === reelId);
      const likes = reel.likes || [];
      const newLikes = likes.includes(user.wallet_address || user.email)
        ? likes.filter(l => l !== (user.wallet_address || user.email))
        : [...likes, user.wallet_address || user.email];
      
      return base44.entities.Reel.update(reelId, { likes: newLikes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reels'] });
    },
  });

  const updateViewsMutation = useMutation({
    mutationFn: async (reelId) => {
      const reel = reels.find(r => r.id === reelId);
      return base44.entities.Reel.update(reelId, { 
        views: (reel.views || 0) + 1 
      });
    },
  });

  const updateSharesMutation = useMutation({
    mutationFn: async (reelId) => {
      const reel = reels.find(r => r.id === reelId);
      return base44.entities.Reel.update(reelId, { 
        shares: (reel.shares || 0) + 1 
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reels'] });
    },
  });

  useEffect(() => {
    if (reels.length > 0 && reels[currentIndex]) {
      updateViewsMutation.mutate(reels[currentIndex].id);
    }
  }, [currentIndex, reels.length]);

  const handleScroll = (dir) => {
    if (isScrolling.current) return;
    
    if (dir === "up" && currentIndex > 0) {
      isScrolling.current = true;
      setDirection(-1);
      setCurrentIndex(currentIndex - 1);
      setTimeout(() => { isScrolling.current = false; }, 500);
    } else if (dir === "down" && currentIndex < reels.length - 1) {
      isScrolling.current = true;
      setDirection(1);
      setCurrentIndex(currentIndex + 1);
      setTimeout(() => { isScrolling.current = false; }, 500);
    }
  };

  const handleWheel = (e) => {
    // Don't handle scroll if any modal/dialog is open
    if (document.querySelector('[role="dialog"]')) return;
    
    if (e.deltaY > 0) {
      handleScroll("down");
    } else {
      handleScroll("up");
    }
  };

  const handleTouchStart = (e) => {
    // Don't handle touch if any modal/dialog is open
    if (document.querySelector('[role="dialog"]')) return;
    
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e) => {
    // Don't handle touch if any modal/dialog is open
    if (document.querySelector('[role="dialog"]')) return;
    
    const touchEndY = e.changedTouches[0].clientY;
    const diff = touchStartY.current - touchEndY;
    
    if (Math.abs(diff) > 50) {
      if (diff > 0) {
        handleScroll("down");
      } else {
        handleScroll("up");
      }
    }
  };

  const handleTip = (reelId) => {
    const reel = reels.find(r => r.id === reelId);
    setSelectedReel(reel);
    setShowTipModal(true);
  };

  const handleComment = (reel) => {
    setSelectedReel(reel);
    setShowCommentModal(true);
  };

  const handleShare = (reel) => {
    setSelectedReel(reel);
    setShowShareModal(true);
    // Update share count
    updateSharesMutation.mutate(reel.id);
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "ArrowUp") handleScroll("up");
      if (e.key === "ArrowDown") handleScroll("down");
    };
    
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentIndex, reels.length]);

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center z-50">
        <div className="text-white">Loading reels...</div>
      </div>
    );
  }

  if (reels.length === 0) {
    return (
      <div className="fixed inset-0 bg-black flex flex-col items-center justify-center text-white z-50">
        <Upload className="w-16 h-16 mb-4 text-purple-500" />
        <h2 className="text-2xl font-bold mb-2">No Reels Yet</h2>
        <p className="text-gray-400 mb-6">Be the first to create a reel!</p>
        <Button onClick={() => setShowCreateModal(true)} className="gradient-primary">
          <Upload className="w-5 h-5 mr-2" />
          Create First Reel
        </Button>
        <CreateReelModal
          open={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => queryClient.invalidateQueries({ queryKey: ['reels'] })}
        />
      </div>
    );
  }

  return (
    <div 
      ref={containerRef}
      className="fixed inset-0 w-full overflow-hidden bg-black z-40"
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Modern Navigation Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="absolute top-0 left-0 right-0 z-30 bg-gradient-to-b from-black/80 via-black/40 to-transparent backdrop-blur-md"
      >
        <div className="flex items-center justify-between px-4 py-3">
          {/* Logo */}
          <Link to={createPageUrl("Marketplace")} className="flex items-center gap-2">
            <div className="w-8 h-8 gradient-primary rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">B</span>
            </div>
            <span className="text-white font-bold text-lg hidden sm:inline">BloomFeed</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1">
            <Link to={createPageUrl("Marketplace")}>
              <Button variant="ghost" size="sm" className="text-white/70 hover:text-white hover:bg-white/10">
                <Home className="w-4 h-4 mr-2" />
                Home
              </Button>
            </Link>
            <Link to={createPageUrl("Reels")}>
              <Button variant="ghost" size="sm" className="text-white bg-white/10">
                <Play className="w-4 h-4 mr-2" />
                Reels
              </Button>
            </Link>
            <Link to={createPageUrl("Search")}>
              <Button variant="ghost" size="sm" className="text-white/70 hover:text-white hover:bg-white/10">
                <Search className="w-4 h-4 mr-2" />
                Explore
              </Button>
            </Link>
            <Link to={createPageUrl("Profile")}>
              <Button variant="ghost" size="sm" className="text-white/70 hover:text-white hover:bg-white/10">
                <User className="w-4 h-4 mr-2" />
                Profile
              </Button>
            </Link>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <Button
              onClick={() => setShowCreateModal(true)}
              size="sm"
              className="gradient-primary hover:opacity-90 transition-opacity shadow-lg"
            >
              <Upload className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">Create</span>
            </Button>
            
            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden text-white"
              onClick={() => setShowMobileMenu(!showMobileMenu)}
            >
              {showMobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Menu Dropdown */}
        <AnimatePresence>
          {showMobileMenu && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden bg-black/90 backdrop-blur-lg border-t border-white/10"
            >
              <div className="px-4 py-3 space-y-2">
                <Link to={createPageUrl("Marketplace")} onClick={() => setShowMobileMenu(false)}>
                  <Button variant="ghost" className="w-full justify-start text-white/70 hover:text-white hover:bg-white/10">
                    <Home className="w-4 h-4 mr-3" />
                    Home
                  </Button>
                </Link>
                <Link to={createPageUrl("Reels")} onClick={() => setShowMobileMenu(false)}>
                  <Button variant="ghost" className="w-full justify-start text-white bg-white/10">
                    <Play className="w-4 h-4 mr-3" />
                    Reels
                  </Button>
                </Link>
                <Link to={createPageUrl("Search")} onClick={() => setShowMobileMenu(false)}>
                  <Button variant="ghost" className="w-full justify-start text-white/70 hover:text-white hover:bg-white/10">
                    <Search className="w-4 h-4 mr-3" />
                    Explore
                  </Button>
                </Link>
                <Link to={createPageUrl("Profile")} onClick={() => setShowMobileMenu(false)}>
                  <Button variant="ghost" className="w-full justify-start text-white/70 hover:text-white hover:bg-white/10">
                    <User className="w-4 h-4 mr-3" />
                    Profile
                  </Button>
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
      {/* Reels Container with Enhanced Animations */}
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={currentIndex}
          custom={direction}
          initial={{ 
            opacity: 0, 
            y: direction > 0 ? '100%' : '-100%',
            scale: 0.9
          }}
          animate={{ 
            opacity: 1, 
            y: 0,
            scale: 1
          }}
          exit={{ 
            opacity: 0, 
            y: direction > 0 ? '-100%' : '100%',
            scale: 0.9
          }}
          transition={{ 
            type: "spring",
            stiffness: 300,
            damping: 30,
            mass: 0.8
          }}
          className="absolute inset-0"
        >
          <ReelPlayer
            reel={reels[currentIndex]}
            onLike={likeMutation.mutate}
            onTip={handleTip}
            onComment={handleComment}
            onShare={handleShare}
            isActive={true}
          />
        </motion.div>
      </AnimatePresence>
      
      {/* Preload next/previous videos */}
      {currentIndex < reels.length - 1 && (
        <div className="hidden">
          <video 
            src={reels[currentIndex + 1]?.video_url} 
            preload="auto"
          />
        </div>
      )}
      {currentIndex > 0 && (
        <div className="hidden">
          <video 
            src={reels[currentIndex - 1]?.video_url} 
            preload="auto"
          />
        </div>
      )}

      {/* Enhanced Navigation Buttons with Modern Design */}
      <div className="absolute left-1/2 -translate-x-1/2 bottom-8 z-20 flex flex-col gap-3">
        {currentIndex > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0 }}
          >
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleScroll("up")}
              className="bg-gradient-to-br from-purple-500/30 to-pink-500/30 backdrop-blur-xl hover:from-purple-500/50 hover:to-pink-500/50 text-white rounded-full border border-white/20 shadow-2xl hover:scale-110 transition-all duration-200"
            >
              <ArrowUp className="w-5 h-5" />
            </Button>
          </motion.div>
        )}
        {currentIndex < reels.length - 1 && (
          <motion.div
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0 }}
          >
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleScroll("down")}
              className="bg-gradient-to-br from-purple-500/30 to-pink-500/30 backdrop-blur-xl hover:from-purple-500/50 hover:to-pink-500/50 text-white rounded-full border border-white/20 shadow-2xl hover:scale-110 transition-all duration-200"
            >
              <ArrowDown className="w-5 h-5" />
            </Button>
          </motion.div>
        )}
      </div>

      {/* Progress Indicator - Bottom Right */}
      <motion.div 
        key={currentIndex}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="absolute bottom-24 right-4 z-20 text-white text-sm bg-gradient-to-r from-purple-500/40 to-pink-500/40 backdrop-blur-xl px-4 py-2 rounded-full border border-white/20 font-semibold shadow-2xl"
      >
        <span className="text-purple-200">{currentIndex + 1}</span>
        <span className="mx-1 text-white/50">/</span>
        <span className="text-white/80">{reels.length}</span>
      </motion.div>

      {/* Modals */}
      <CreateReelModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ['reels'] })}
      />
      
      <TipModal
        open={showTipModal}
        onClose={() => {
          setShowTipModal(false);
          setSelectedReel(null);
        }}
        post={selectedReel}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ['reels'] })}
      />

      <CommentModal
        open={showCommentModal}
        onClose={() => {
          setShowCommentModal(false);
          setSelectedReel(null);
        }}
        post={selectedReel}
        isReel={true}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ['reels'] })}
      />

      <ShareModal
        open={showShareModal}
        onClose={() => {
          setShowShareModal(false);
          setSelectedReel(null);
        }}
        post={selectedReel}
      />
    </div>
  );
}