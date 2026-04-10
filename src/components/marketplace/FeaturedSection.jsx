import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Crown, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function FeaturedSection({ nfts }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const navigate = useNavigate();

  if (!nfts || nfts.length === 0) return null;

  const featured = nfts[currentIndex];

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % nfts.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + nfts.length) % nfts.length);
  };

  const handleViewNFT = () => {
    navigate(createPageUrl("NFTDetail") + `?id=${featured.id}`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative rounded-3xl overflow-hidden mb-12 group"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Background Image with Gradient Overlay */}
          <div className="relative h-[500px]">
            <img
              src={featured.image_url}
              alt={featured.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
            
            {/* Glow Effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 via-pink-500/20 to-purple-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          </div>

          {/* Content */}
          <div className="absolute inset-0 flex items-end">
            <div className="p-8 md:p-12 w-full">
              <div className="max-w-3xl">
                <div className="flex items-center gap-2 mb-4">
                  <Crown className="w-5 h-5 text-yellow-400" />
                  <span className="text-yellow-400 font-semibold">Featured NFT {currentIndex + 1} of {nfts.length}</span>
                </div>
                
                <h2 className="text-4xl md:text-6xl font-bold text-white mb-4 glow-text">
                  {featured.title}
                </h2>
                
                <p className="text-gray-300 text-lg mb-6 max-w-2xl">
                  {featured.description || "Discover exclusive digital art from top creators"}
                </p>

                <div className="flex flex-wrap items-center gap-4 mb-6">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 gradient-secondary rounded-full" />
                    <div>
                      <p className="text-white font-semibold">{featured.creator_name || `@${featured.creator?.slice(0, 8)}`}</p>
                      <p className="text-gray-400 text-sm">Creator</p>
                    </div>
                  </div>
                  
                  <div className="h-8 w-px bg-white/20" />
                  
                  <div>
                    <p className="text-white text-2xl font-bold">{featured.price} SOL</p>
                    <p className="text-gray-400 text-sm">Current Price</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Button onClick={handleViewNFT} className="gradient-primary glow-border text-lg px-8 py-6">
                    <Sparkles className="w-5 h-5 mr-2" />
                    View NFT
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Navigation Arrows */}
      {nfts.length > 1 && (
        <>
          <Button
            variant="ghost"
            size="icon"
            onClick={handlePrev}
            className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-black/50 hover:bg-black/70 rounded-full flex items-center justify-center text-white transition-all z-10"
          >
            <ChevronLeft className="w-6 h-6" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleNext}
            className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-black/50 hover:bg-black/70 rounded-full flex items-center justify-center text-white transition-all z-10"
          >
            <ChevronRight className="w-6 h-6" />
          </Button>

          {/* Dots Indicator */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-10">
            {nfts.map((_, index) => (
              <Button
                key={index}
                variant="ghost"
                onClick={() => setCurrentIndex(index)}
                className={`p-0 min-h-0 h-2 rounded-full transition-all ${
                  index === currentIndex ? 'bg-white w-8' : 'w-2 bg-white/50 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </motion.div>
  );
}