import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Trophy, Lock, Star, TrendingUp, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

export default function Achievements() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    } catch (error) {
      console.error("Error loading user:", error);
    }
  };

  const { data: achievements } = useQuery({
    queryKey: ['achievements'],
    queryFn: () => base44.entities.Achievement.list(),
    initialData: [],
  });

  const { data: userAchievements } = useQuery({
    queryKey: ['user-achievements', user?.wallet_address],
    queryFn: () => base44.entities.UserAchievement.filter({ 
      user_address: user.wallet_address || user.email 
    }),
    enabled: !!user,
    initialData: [],
  });

  const unlockedCount = userAchievements.filter(a => a.is_unlocked).length;
  const totalBloomEarned = userAchievements
    .filter(a => a.is_unlocked)
    .reduce((sum, ua) => {
      const achievement = achievements.find(a => a.id === ua.achievement_id);
      return sum + (achievement?.reward_bloom || 0);
    }, 0);

  const getRarityColor = (rarity) => {
    switch (rarity) {
      case "common": return "bg-gray-500";
      case "rare": return "bg-blue-500";
      case "epic": return "bg-purple-500";
      case "legendary": return "bg-yellow-500";
      default: return "bg-gray-500";
    }
  };

  const getRarityGlow = (rarity) => {
    switch (rarity) {
      case "legendary": return "shadow-[0_0_30px_rgba(234,179,8,0.5)]";
      case "epic": return "shadow-[0_0_20px_rgba(168,85,247,0.5)]";
      case "rare": return "shadow-[0_0_15px_rgba(59,130,246,0.5)]";
      default: return "";
    }
  };

  const filterByCategory = (category) => {
    if (category === "all") return achievements;
    return achievements.filter(a => a.category === category);
  };

  const filterByStatus = (status, categoryAchievements) => {
    if (status === "all") return categoryAchievements;
    if (status === "unlocked") {
      return categoryAchievements.filter(a => 
        userAchievements.some(ua => ua.achievement_id === a.id && ua.is_unlocked)
      );
    }
    return categoryAchievements.filter(a => 
      !userAchievements.some(ua => ua.achievement_id === a.id && ua.is_unlocked)
    );
  };

  if (!user) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center">
        <p className="theme-text-secondary">Please log in to view achievements</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold theme-text glow-text flex items-center gap-3">
            <Trophy className="w-8 h-8 text-yellow-400" />
            Achievements
          </h1>
          <p className="theme-text-secondary mt-1">Unlock rewards and show off your accomplishments</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="theme-card border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-yellow-500/20 rounded-xl flex items-center justify-center">
                  <Trophy className="w-6 h-6 text-yellow-400" />
                </div>
                <div>
                  <p className="theme-text-tertiary text-sm">Unlocked</p>
                  <p className="text-2xl font-bold theme-text">
                    {unlockedCount} / {achievements.length}
                  </p>
                </div>
              </div>
              <Progress 
                value={(unlockedCount / achievements.length) * 100} 
                className="mt-4"
              />
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-purple-400" />
                </div>
                <div>
                  <p className="theme-text-tertiary text-sm">$BLOOM Earned</p>
                  <p className="text-2xl font-bold theme-text">{totalBloomEarned}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <p className="theme-text-tertiary text-sm">Completion</p>
                  <p className="text-2xl font-bold theme-text">
                    {((unlockedCount / achievements.length) * 100).toFixed(0)}%
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Achievements Grid */}
        <Tabs defaultValue="all">
          <TabsList className="bg-white/5 border border-white/10 mb-6">
            <TabsTrigger value="all" className="data-[state=active]:bg-purple-500">All</TabsTrigger>
            <TabsTrigger value="creator" className="data-[state=active]:bg-purple-500">Creator</TabsTrigger>
            <TabsTrigger value="collector" className="data-[state=active]:bg-purple-500">Collector</TabsTrigger>
            <TabsTrigger value="social" className="data-[state=active]:bg-purple-500">Social</TabsTrigger>
            <TabsTrigger value="trader" className="data-[state=active]:bg-purple-500">Trader</TabsTrigger>
          </TabsList>

          {["all", "creator", "collector", "social", "trader"].map((category) => (
            <TabsContent key={category} value={category}>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filterByCategory(category).map((achievement, index) => {
                  const userAchievement = userAchievements.find(ua => ua.achievement_id === achievement.id);
                  const isUnlocked = userAchievement?.is_unlocked || false;
                  const progress = userAchievement?.progress || 0;

                  return (
                    <motion.div
                      key={achievement.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <Card className={`theme-card border-white/10 overflow-hidden hover:border-purple-500/50 transition-all ${
                        isUnlocked ? getRarityGlow(achievement.rarity) : "opacity-60"
                      }`}>
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between mb-4">
                            <div className={`text-4xl ${isUnlocked ? "" : "grayscale opacity-50"}`}>
                              {isUnlocked ? achievement.icon : <Lock className="w-10 h-10 text-gray-500" />}
                            </div>
                            <Badge className={getRarityColor(achievement.rarity)}>
                              {achievement.rarity}
                            </Badge>
                          </div>

                          <h3 className="font-bold theme-text text-lg mb-2">{achievement.name}</h3>
                          <p className="theme-text-secondary text-sm mb-4">{achievement.description}</p>

                          {!isUnlocked && (
                            <>
                              <p className="theme-text-tertiary text-xs mb-2">{achievement.requirement}</p>
                              <Progress value={progress} className="mb-2" />
                              <p className="theme-text-tertiary text-xs">{progress}% complete</p>
                            </>
                          )}

                          {isUnlocked && userAchievement?.unlocked_at && (
                            <p className="theme-text-tertiary text-xs">
                              Unlocked {new Date(userAchievement.unlocked_at).toLocaleDateString()}
                            </p>
                          )}

                          <div className="flex items-center gap-2 mt-4 pt-4 border-t border-white/10">
                            <Sparkles className="w-4 h-4 text-purple-400" />
                            <span className="theme-text font-semibold">{achievement.reward_bloom} $BLOOM</span>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </div>
  );
}