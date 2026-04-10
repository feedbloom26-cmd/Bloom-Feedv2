import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Star, Loader2 } from "lucide-react";

// Cache to avoid repeated API calls
const watchlistCache = new Map();

export default function WatchlistButton({ nft, user, size = "default" }) {
  const [isWatchlisted, setIsWatchlisted] = useState(false);
  const [loading, setLoading] = useState(false);
  const checkTimeoutRef = useRef(null);

  useEffect(() => {
    // Clear any pending timeout
    if (checkTimeoutRef.current) {
      clearTimeout(checkTimeoutRef.current);
    }

    // Debounce the check to avoid rate limits
    checkTimeoutRef.current = setTimeout(() => {
      checkWatchlist();
    }, 100); // Small delay to batch requests

    return () => {
      if (checkTimeoutRef.current) {
        clearTimeout(checkTimeoutRef.current);
      }
    };
  }, [nft?.id, user?.wallet_address]);

  const checkWatchlist = async () => {
    if (!user || !nft) return;
    
    const cacheKey = `${user.wallet_address || user.email}_${nft.id}`;
    
    // Check cache first
    if (watchlistCache.has(cacheKey)) {
      setIsWatchlisted(watchlistCache.get(cacheKey));
      return;
    }
    
    try {
      // Use direct fetch to avoid SDK permission issues
      const token = localStorage.getItem('bloomfeed_token');
      const response = await fetch('/api/functions/checkWatchlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          user_address: user.wallet_address || user.email,
          nft_id: nft.id
        }),
      });
      const data = await response.json();
      
      const isInWatchlist = data?.isWatchlisted || false;
      setIsWatchlisted(isInWatchlist);
      
      // Cache the result
      watchlistCache.set(cacheKey, isInWatchlist);
    } catch (error) {
      console.error("Error checking watchlist:", error);
    }
  };

  const handleToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      alert("Please log in to add to watchlist");
      return;
    }

    setLoading(true);
    try {
      const cacheKey = `${user.wallet_address || user.email}_${nft.id}`;
      const token = localStorage.getItem('bloomfeed_token');
      
      const response = await fetch('/api/functions/toggleWatchlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          user_address: user.wallet_address || user.email,
          nft_id: nft.id,
          nft_title: nft.title,
          nft_image: nft.image_url,
          nft_price: nft.price,
          action: isWatchlisted ? 'remove' : 'add'
        }),
      });
      const data = await response.json();
      
      if (data?.success) {
        setIsWatchlisted(!isWatchlisted);
        watchlistCache.set(cacheKey, !isWatchlisted);
      } else {
        alert("Failed to update watchlist");
      }
    } catch (error) {
      console.error("Error toggling watchlist:", error);
      alert("Failed to update watchlist");
    }
    setLoading(false);
  };

  return (
    <Button
      variant="ghost"
      size={size === "icon" ? "icon" : "sm"}
      onClick={handleToggle}
      disabled={loading}
      className={`${
        isWatchlisted 
          ? "text-yellow-400 hover:text-yellow-500" 
          : "text-gray-400 hover:text-yellow-400"
      }`}
    >
      {loading ? (
        <Loader2 className="w-5 h-5 animate-spin" />
      ) : (
        <Star className={`w-5 h-5 ${isWatchlisted ? "fill-yellow-400" : ""}`} />
      )}
    </Button>
  );
}