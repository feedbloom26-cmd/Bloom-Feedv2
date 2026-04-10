import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function HeroCarousel({ featuredCollections, featuredNFTs }) {
  // Combine collections and NFTs into one array
  const featuredItems = [
    ...(featuredCollections || []).map(c => ({ type: 'collection', data: c })),
    ...(featuredNFTs || []).map(n => ({ type: 'nft', data: n }))
  ];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [autoplay, setAutoplay] = useState(true);

  useEffect(() => {
    if (!autoplay || featuredItems.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % featuredItems.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [autoplay, featuredItems.length]);

  const goToPrevious = () => {
    setAutoplay(false);
    setCurrentIndex((prev) => (prev - 1 + featuredItems.length) % featuredItems.length);
  };

  const goToNext = () => {
    setAutoplay(false);
    setCurrentIndex((prev) => (prev + 1) % featuredItems.length);
  };

  if (featuredItems.length === 0) return null;

  const currentItem = featuredItems[currentIndex];
  const isCollection = currentItem.type === 'collection';
  const currentData = currentItem.data;

  return (
    <div className="relative rounded-3xl overflow-hidden mb-12 group">
      <AnimatePresence mode="wait">
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="relative h-[400px] md:h-[500px] lg:h-[600px]"
        >
          {/* Background Image */}
          <img
            src={isCollection ? currentData.banner_url : currentData.image_url}
            alt={isCollection ? currentData.name : currentData.title}
            className="w-full h-full object-cover"
          />
          
          {/* Gradient Overlays */}
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 via-pink-500/20 to-purple-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

          {/* Content */}
          <div className="absolute inset-0 flex items-end">
            <div className="p-6 md:p-12 w-full">
              <div className="max-w-3xl">
                <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/50 mb-4 text-xs md:text-sm">
                  <Sparkles className="w-4 h-4 mr-2" />
                  {isCollection ? 'Featured Collection' : 'Featured NFT'}
                </Badge>
                
                <h2 className="text-3xl sm:text-4xl md:text-6xl font-bold text-white mb-2 md:mb-4 glow-text leading-tight">
                  {isCollection ? currentData.name : currentData.title}
                </h2>
                
                <p className="text-gray-300 text-sm sm:text-base md:text-lg mb-4 md:mb-6 max-w-2xl line-clamp-2 md:line-clamp-none">
                  {currentData.description}
                </p>

                {isCollection ? (
                  <div className="flex flex-wrap items-center gap-2 md:gap-4 mb-4 md:mb-6">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 md:w-10 md:h-10 rounded-full overflow-hidden border-2 border-purple-500">
                        {currentData.logo_url ? (
                          <img src={currentData.logo_url} alt="Logo" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full gradient-secondary" />
                        )}
                      </div>
                      <div>
                        <p className="text-white text-sm md:text-base font-semibold">{currentData.creator_name || "Creator"}</p>
                        <p className="text-gray-400 text-xs md:text-sm">Creator</p>
                      </div>
                    </div>
                    
                    <div className="h-6 md:h-8 w-px bg-white/20" />
                    
                    <div>
                      <p className="text-white text-lg md:text-2xl font-bold">{currentData.floor_price} SOL</p>
                      <p className="text-gray-400 text-xs md:text-sm">Floor Price</p>
                    </div>

                    <div className="h-6 md:h-8 w-px bg-white/20" />
                    
                    <div>
                      <p className="text-white text-lg md:text-2xl font-bold">{currentData.total_supply?.toLocaleString()}</p>
                      <p className="text-gray-400 text-xs md:text-sm">Items</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 md:gap-4 mb-4 md:mb-6">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 md:w-10 md:h-10 rounded-full overflow-hidden border-2 border-purple-500">
                        {currentData.creator_avatar ? (
                          <img src={currentData.creator_avatar} alt="Creator" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full gradient-secondary flex items-center justify-center text-white font-bold">
                            {currentData.creator_name?.[0] || 'C'}
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="text-white text-sm md:text-base font-semibold">{currentData.creator_name || "Creator"}</p>
                        <p className="text-gray-400 text-xs md:text-sm">Creator</p>
                      </div>
                    </div>
                    
                    <div className="h-6 md:h-8 w-px bg-white/20" />
                    
                    <div>
                      <p className="text-white text-lg md:text-2xl font-bold">{currentData.price} SOL</p>
                      <p className="text-gray-400 text-xs md:text-sm">Price</p>
                    </div>

                    {currentData.rarity_tier && (
                      <>
                        <div className="h-6 md:h-8 w-px bg-white/20" />
                        <div>
                          <p className="text-white text-lg md:text-2xl font-bold capitalize">{currentData.rarity_tier}</p>
                          <p className="text-gray-400 text-xs md:text-sm">Rarity</p>
                        </div>
                      </>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 md:gap-3">
                  {isCollection ? (
                    <>
                      <Link to={`${createPageUrl("CollectionDetail")}?id=${currentData.id}`}>
                        <Button className="gradient-primary glow-border text-sm md:text-lg px-6 py-4 md:px-8 md:py-6">
                          <Sparkles className="w-4 h-4 md:w-5 md:h-5 mr-2" />
                          Explore Collection
                        </Button>
                      </Link>
                      <Link to={`${createPageUrl("CollectionDetail")}?id=${currentData.id}`}>
                        <Button variant="outline" className="border-white/20 text-white hover:bg-white/10 text-sm md:text-lg px-6 py-4 md:px-8 md:py-6">
                          View Items
                        </Button>
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link to={`${createPageUrl("NFTDetail")}?id=${currentData.id}`}>
                        <Button className="gradient-primary glow-border text-sm md:text-lg px-6 py-4 md:px-8 md:py-6">
                          <Sparkles className="w-4 h-4 md:w-5 md:h-5 mr-2" />
                          View NFT
                        </Button>
                      </Link>
                      <Link to={`${createPageUrl("NFTDetail")}?id=${currentData.id}`}>
                        <Button variant="outline" className="border-white/20 text-white hover:bg-white/10 text-sm md:text-lg px-6 py-4 md:px-8 md:py-6">
                          Buy Now - {currentData.price} SOL
                        </Button>
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Navigation Arrows */}
      {featuredItems.length > 1 && (
        <>
          <Button
            variant="ghost"
            size="icon"
            onClick={goToPrevious}
            className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full w-12 h-12 opacity-0 group-hover:opacity-100 transition-opacity z-10"
          >
            <ChevronLeft className="w-6 h-6" />
          </Button>
          
          <Button
            variant="ghost"
            size="icon"
            onClick={goToNext}
            className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full w-12 h-12 opacity-0 group-hover:opacity-100 transition-opacity z-10"
          >
            <ChevronRight className="w-6 h-6" />
          </Button>
        </>
      )}

      {/* Dots Indicator */}
      {featuredItems.length > 1 && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 z-10">
          {featuredItems.map((_, index) => (
            <Button
              key={index}
              variant="ghost"
              onClick={() => {
                setAutoplay(false);
                setCurrentIndex(index);
              }}
              className={`p-0 min-h-0 transition-all ${
                index === currentIndex
                  ? "w-8 h-2 bg-white"
                  : "w-2 h-2 bg-white/50 hover:bg-white/70"
              } rounded-full`}
            />
          ))}
        </div>
      )}
    </div>
  );
}