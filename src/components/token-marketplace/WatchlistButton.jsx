import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Star, Loader2 } from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";
import { useQuery, useQueryClient } from "@tanstack/react-query";

export default function WatchlistButton({ token, size = "sm", className = "" }) {
  const base44 = useBackend();
  const [loading, setLoading] = useState(false);
  const { connected, publicKey } = useSolanaWallet();
  const queryClient = useQueryClient();

  // Batch fetch ALL watched tokens for the user in a single query
  // This prevents rate limiting by avoiding N requests for N tokens
  const { data: watchedTokens = [] } = useQuery({
    queryKey: ['user-watchlist-all', publicKey?.toString()],
    queryFn: async () => {
      if (!connected || !publicKey) return [];
      try {
        // Fetch up to 1000 items to ensure we get everything
        // This is ONE request shared by ALL buttons
        return await base44.entities.TokenWatchlist.filter({
          user_address: publicKey.toString()
        }, undefined, 1000);
      } catch (error) {
        console.error("Error fetching watchlist:", error);
        return [];
      }
    },
    enabled: !!(connected && publicKey),
    staleTime: 60000, // Cache for 1 minute
    refetchOnWindowFocus: false,
  });

  // Check if this specific token is in the fetched list
  const watchItem = watchedTokens.find(item => item.token_address === token?.address);
  const isWatched = !!watchItem;

  const toggleWatchlist = async (e) => {
    e.stopPropagation();
    
    if (!connected) {
      alert("Please connect your wallet to add tokens to watchlist");
      return;
    }

    setLoading(true);
    try {
      if (isWatched) {
        // Remove from watchlist - use the ID we already found
        if (watchItem?.id) {
          await base44.entities.TokenWatchlist.delete(watchItem.id);
        } else {
           // Fallback if ID missing for some reason
           const items = await base44.entities.TokenWatchlist.filter({
             user_address: publicKey.toString(),
             token_address: token.address
           });
           if (items.length > 0) await base44.entities.TokenWatchlist.delete(items[0].id);
        }
      } else {
        // Add to watchlist
        await base44.entities.TokenWatchlist.create({
          user_address: publicKey.toString(),
          token_address: token.address,
          token_symbol: token.symbol,
          token_name: token.name,
          token_logo: token.logoURI || token.logo,
          price_when_added: token.priceUsd || token.price || 0
        });

        // Increment watch count on the token if it has an id
        if (token.id) {
          await base44.entities.Token.update(token.id, {
            watch_count: (token.watch_count || 0) + 1
          });
        }
      }
      
      // Invalidate the shared query to update ALL buttons
      queryClient.invalidateQueries(['user-watchlist-all', publicKey?.toString()]);
      
    } catch (error) {
      console.error("Error toggling watchlist:", error);
      alert("Failed to update watchlist");
    } finally {
      setLoading(false);
    }
  };

  if (!connected) return null;

  return (
    <Button
      onClick={toggleWatchlist}
      disabled={loading}
      variant="ghost"
      size={size}
      className={`${className} ${isWatched ? 'text-yellow-400 hover:text-yellow-300' : 'text-gray-400 hover:text-yellow-400'}`}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <Star className={`w-4 h-4 ${isWatched ? 'fill-yellow-400' : ''}`} />
      )}
    </Button>
  );
}