import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Star, Eye, ThumbsUp, Flame } from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import WatchlistButton from "./WatchlistButton";
import TokenSentimentVote from "./TokenSentimentVote";

export default function CommunityPicks({ onTokenClick }) {
  const base44 = useBackend();
  const { data: topSentiment, refetch: refetchSentiment } = useQuery({
    queryKey: ['top-sentiment-tokens'],
    queryFn: async () => {
      const tokens = await base44.entities.Token.filter(
        { status: 'approved' },
        '-sentiment_score',
        10
      );
      return tokens.filter(t => (t.sentiment_score || 0) > 0);
    },
    initialData: [],
  });

  const { data: mostWatched } = useQuery({
    queryKey: ['most-watched-tokens'],
    queryFn: async () => {
      const tokens = await base44.entities.Token.filter(
        { status: 'approved' },
        '-watch_count',
        10
      );
      return tokens.filter(t => (t.watch_count || 0) > 0);
    },
    initialData: [],
  });

  const formatNumber = (num) => {
    if (!num) return '$0';
    if (num >= 1000000) return `$${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `$${(num / 1000).toFixed(0)}K`;
    return `$${num.toFixed(2)}`;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
      {/* Top Community Picks */}
      <Card className="theme-card border-white/10">
        <CardHeader>
          <CardTitle className="text-lg theme-text flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-400" />
            🔥 Top Community Picks
          </CardTitle>
          <p className="text-xs theme-text-tertiary">Highest sentiment from the community</p>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {topSentiment.slice(0, 5).map((token, index) => (
              <div
                key={token.id}
                onClick={() => onTokenClick?.(token)}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 cursor-pointer transition-colors"
              >
                <span className="text-xs text-gray-500 w-4">{index + 1}</span>
                
                {token.logo ? (
                  <img src={token.logo} alt={token.symbol} className="w-8 h-8 rounded-full" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center">
                    <span className="text-xs font-bold text-purple-400">{token.symbol?.slice(0, 2)}</span>
                  </div>
                )}
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold theme-text text-sm">{token.symbol}</span>
                    {token.sector && (
                      <Badge className="text-[9px] bg-blue-500/20 text-blue-400 border-0">{token.sector}</Badge>
                    )}
                  </div>
                  <div className="text-xs theme-text-tertiary">
                    MCap: {formatNumber(token.marketCap)}
                  </div>
                </div>

                <TokenSentimentVote token={token} onVoteChange={refetchSentiment} />
                <WatchlistButton token={token} />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Most Watched */}
      <Card className="theme-card border-white/10">
        <CardHeader>
          <CardTitle className="text-lg theme-text flex items-center gap-2">
            <Eye className="w-5 h-5 text-purple-400" />
            👀 Most Watched
          </CardTitle>
          <p className="text-xs theme-text-tertiary">Tokens actively tracked by users</p>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {mostWatched.slice(0, 5).map((token, index) => (
              <div
                key={token.id}
                onClick={() => onTokenClick?.(token)}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 cursor-pointer transition-colors"
              >
                <span className="text-xs text-gray-500 w-4">{index + 1}</span>
                
                {token.logo ? (
                  <img src={token.logo} alt={token.symbol} className="w-8 h-8 rounded-full" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center">
                    <span className="text-xs font-bold text-purple-400">{token.symbol?.slice(0, 2)}</span>
                  </div>
                )}
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold theme-text text-sm">{token.symbol}</span>
                    {token.sector && (
                      <Badge className="text-[9px] bg-blue-500/20 text-blue-400 border-0">{token.sector}</Badge>
                    )}
                  </div>
                  <div className="text-xs text-gray-400 flex items-center gap-2">
                    <Eye className="w-3 h-3" />
                    {token.watch_count} watchers
                  </div>
                </div>

                <div className={`text-xs font-semibold ${
                  (token.priceChange24h || 0) > 0 ? 'text-green-400' : 'text-red-400'
                }`}>
                  {(token.priceChange24h || 0) > 0 ? '+' : ''}{(token.priceChange24h || 0).toFixed(1)}%
                </div>

                <WatchlistButton token={token} />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}