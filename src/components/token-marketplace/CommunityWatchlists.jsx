import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Share2, Heart, Copy, User, Clock, TrendingUp } from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";

export default function CommunityWatchlists({ onTokenClick }) {
  const base44 = useBackend();
  const { connected, publicKey } = useSolanaWallet();
  const queryClient = useQueryClient();

  const { data: sharedWatchlists } = useQuery({
    queryKey: ['shared-watchlists'],
    queryFn: async () => {
      const lists = await base44.entities.SharedWatchlist.filter(
        { is_public: true },
        '-created_date',
        20
      );
      return lists;
    },
    initialData: [],
  });

  const likeMutation = useMutation({
    mutationFn: async ({ watchlistId, currentLikes }) => {
      const userAddress = publicKey.toString();
      const newLikes = currentLikes.includes(userAddress)
        ? currentLikes.filter(addr => addr !== userAddress)
        : [...currentLikes, userAddress];
      
      await base44.entities.SharedWatchlist.update(watchlistId, { likes: newLikes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['shared-watchlists']);
    },
  });

  const copyWatchlist = async (watchlist) => {
    if (!connected) {
      alert("Connect wallet to copy watchlist");
      return;
    }

    try {
      // Add all tokens to user's watchlist
      for (const token of watchlist.tokens) {
        const exists = await base44.entities.TokenWatchlist.filter({
          user_address: publicKey.toString(),
          token_address: token.address
        });

        if (exists.length === 0) {
          await base44.entities.TokenWatchlist.create({
            user_address: publicKey.toString(),
            token_address: token.address,
            token_symbol: token.symbol,
            token_name: token.name,
            token_logo: token.logo
          });
        }
      }

      // Increment copy count
      await base44.entities.SharedWatchlist.update(watchlist.id, {
        copies: (watchlist.copies || 0) + 1
      });

      queryClient.invalidateQueries(['shared-watchlists']);
      alert(`✅ Copied ${watchlist.tokens.length} tokens to your watchlist!`);
    } catch (error) {
      console.error("Error copying watchlist:", error);
      alert("Failed to copy watchlist");
    }
  };

  return (
    <Card className="theme-card border-white/10 mb-6">
      <CardHeader>
        <CardTitle className="theme-text flex items-center gap-2">
          <Share2 className="w-5 h-5 text-purple-400" />
          Community Watchlists
        </CardTitle>
        <p className="text-xs theme-text-tertiary">Discover trading ideas from other users</p>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sharedWatchlists.map((watchlist) => (
            <div
              key={watchlist.id}
              className="theme-card border border-white/10 rounded-lg p-4 hover:border-purple-500/30 transition-colors"
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h4 className="font-semibold theme-text mb-1">{watchlist.title}</h4>
                  <div className="flex items-center gap-2 text-xs theme-text-tertiary">
                    <User className="w-3 h-3" />
                    {watchlist.creator_name}
                    <Clock className="w-3 h-3 ml-2" />
                    {new Date(watchlist.created_date).toLocaleDateString()}
                  </div>
                </div>
              </div>

              {/* Description */}
              {watchlist.description && (
                <p className="text-sm theme-text-secondary mb-3 line-clamp-2">
                  {watchlist.description}
                </p>
              )}

              {/* Tags */}
              {watchlist.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-3">
                  {watchlist.tags.map(tag => (
                    <Badge key={tag} className="text-[9px] bg-blue-500/20 text-blue-400 border-0">
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}

              {/* Tokens */}
              <div className="flex flex-wrap gap-1 mb-3">
                {watchlist.tokens.slice(0, 5).map((token, i) => (
                  <div
                    key={i}
                    onClick={() => onTokenClick?.({ ...token, address: token.address, logoURI: token.logo })}
                    className="flex items-center gap-1 bg-white/5 rounded-full px-2 py-1 cursor-pointer hover:bg-white/10"
                  >
                    {token.logo && (
                      <img src={token.logo} alt={token.symbol} className="w-4 h-4 rounded-full" />
                    )}
                    <span className="text-xs theme-text">{token.symbol}</span>
                  </div>
                ))}
                {watchlist.tokens.length > 5 && (
                  <Badge className="text-[9px] bg-white/5">
                    +{watchlist.tokens.length - 5}
                  </Badge>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                <Button
                  onClick={() => likeMutation.mutate({ 
                    watchlistId: watchlist.id, 
                    currentLikes: watchlist.likes || [] 
                  })}
                  disabled={!connected}
                  variant="ghost"
                  size="sm"
                  className={`flex-1 ${
                    watchlist.likes?.includes(publicKey?.toString())
                      ? 'text-pink-400 bg-pink-500/10'
                      : 'text-gray-400 hover:text-pink-400'
                  }`}
                >
                  <Heart className={`w-4 h-4 mr-1 ${
                    watchlist.likes?.includes(publicKey?.toString()) ? 'fill-pink-400' : ''
                  }`} />
                  {watchlist.likes?.length || 0}
                </Button>

                <Button
                  onClick={() => copyWatchlist(watchlist)}
                  disabled={!connected}
                  variant="ghost"
                  size="sm"
                  className="flex-1 text-purple-400 hover:text-purple-300 hover:bg-purple-500/10"
                >
                  <Copy className="w-4 h-4 mr-1" />
                  Copy ({watchlist.copies || 0})
                </Button>
              </div>
            </div>
          ))}
        </div>

        {sharedWatchlists.length === 0 && (
          <div className="text-center py-12">
            <Share2 className="w-12 h-12 mx-auto mb-3 theme-text-tertiary" />
            <p className="theme-text-secondary">No community watchlists yet</p>
            <p className="text-xs theme-text-tertiary mt-1">Be the first to share your picks!</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}