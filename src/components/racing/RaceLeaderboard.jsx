import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useBackend } from "@/hooks/useBackend";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trophy, TrendingUp, Clock, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function RaceLeaderboard({ track = null }) {
  const base44 = useBackend();
  const { data: topRaces, isLoading } = useQuery({
    queryKey: ['race-leaderboard', track],
    queryFn: async () => {
      const query = track ? { track } : {};
      const races = await base44.entities.Race.filter(query, '-distance_meters', 10);
      return races;
    }
  });

  const { data: myBestRace } = useQuery({
    queryKey: ['my-best-race', track],
    queryFn: async () => {
      try {
        const user = await base44.auth.me();
        if (!user) return null;
        
        const query = track ? { player_wallet: user.email, track } : { player_wallet: user.email };
        const races = await base44.entities.Race.filter(query, '-distance_meters', 1);
        return races[0] || null;
      } catch {
        return null;
      }
    }
  });

  if (isLoading) {
    return (
      <Card className="theme-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-400" />
            Loading Leaderboard...
          </CardTitle>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="theme-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-yellow-400" />
          Top Racers {track && `- ${track.charAt(0).toUpperCase() + track.slice(1)}`}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {myBestRace && (
          <div className="bg-purple-900/30 border border-purple-500/30 rounded-lg p-3 mb-4">
            <p className="text-sm text-purple-300 mb-2">Your Best Race</p>
            <div className="flex justify-between items-center">
              <div>
                <p className="font-bold theme-text">{Math.floor(myBestRace.distance_meters)}m</p>
                <p className="text-xs theme-text-tertiary">{myBestRace.time_seconds.toFixed(1)}s</p>
              </div>
              <Badge className="bg-purple-600">+{myBestRace.bloom_earned} $BLOOM</Badge>
            </div>
          </div>
        )}

        {topRaces?.map((race, index) => (
          <div
            key={race.id}
            className={`flex items-center gap-3 p-3 rounded-lg ${
              index === 0 ? 'bg-yellow-900/20 border border-yellow-500/30' :
              index === 1 ? 'bg-gray-700/20 border border-gray-500/30' :
              index === 2 ? 'bg-orange-900/20 border border-orange-700/30' :
              'bg-white/5 border border-white/10'
            }`}
          >
            <div className="flex-shrink-0 w-8 text-center">
              {index === 0 && <Trophy className="w-6 h-6 text-yellow-400 mx-auto" />}
              {index === 1 && <Trophy className="w-6 h-6 text-gray-400 mx-auto" />}
              {index === 2 && <Trophy className="w-6 h-6 text-orange-600 mx-auto" />}
              {index > 2 && <span className="text-lg font-bold theme-text-tertiary">#{index + 1}</span>}
            </div>

            <div className="flex-1">
              <p className="font-semibold theme-text text-sm truncate">
                {race.player_wallet.slice(0, 16)}...
              </p>
              <div className="flex items-center gap-3 text-xs theme-text-tertiary mt-1">
                <span className="flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" />
                  {Math.floor(race.distance_meters)}m
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {race.time_seconds.toFixed(1)}s
                </span>
                {race.top_speed > 0 && (
                  <span className="flex items-center gap-1">
                    <Zap className="w-3 h-3" />
                    {Math.floor(race.top_speed)} km/h
                  </span>
                )}
              </div>
            </div>

            <Badge className="bg-gradient-to-r from-purple-600 to-pink-600 text-white border-0">
              {race.bloom_earned} $BLOOM
            </Badge>
          </div>
        ))}

        {!topRaces || topRaces.length === 0 && (
          <p className="text-center theme-text-tertiary py-8">
            No races yet. Be the first to race!
          </p>
        )}
      </CardContent>
    </Card>
  );
}