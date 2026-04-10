import React from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Trophy, Medal, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";

const mockLeaderboard = [
  { rank: 1, name: "SpeedDemon", wins: 247, earnings: 12450, avatar: "🏆" },
  { rank: 2, name: "NitroKing", wins: 198, earnings: 9870, avatar: "⚡" },
  { rank: 3, name: "DriftMaster", wins: 176, earnings: 8920, avatar: "🔥" },
  { rank: 4, name: "RoadRunner", wins: 154, earnings: 7650, avatar: "💨" },
  { rank: 5, name: "TurboQueen", wins: 142, earnings: 7100, avatar: "👑" },
  { rank: 6, name: "NeonRacer", wins: 128, earnings: 6450, avatar: "✨" },
  { rank: 7, name: "StreetLegend", wins: 115, earnings: 5890, avatar: "🌟" },
  { rank: 8, name: "MidnightRider", wins: 103, earnings: 5320, avatar: "🌙" },
  { rank: 9, name: "PhantomDriver", wins: 97, earnings: 4980, avatar: "👻" },
  { rank: 10, name: "VelocityX", wins: 89, earnings: 4560, avatar: "⚙️" },
];

export default function RacingLeaderboard({ onBack }) {
  return (
    <div className="min-h-screen theme-bg p-8">
      <div className="max-w-4xl mx-auto">
        <Button
          onClick={onBack}
          variant="ghost"
          className="mb-6 text-white hover:text-purple-400"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Menu
        </Button>

        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Global Leaderboard</h1>
          <p className="text-gray-400">Season 1 - Ends in 14 days</p>
        </div>

        {/* Top 3 Podium */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {/* 2nd Place */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-center"
          >
            <Card className="glass-effect border-2 border-gray-400/30 pt-8">
              <CardContent>
                <div className="text-6xl mb-2">{mockLeaderboard[1].avatar}</div>
                <Trophy className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className="text-2xl font-bold text-white">#2</p>
                <p className="text-lg font-semibold text-white">{mockLeaderboard[1].name}</p>
                <p className="text-sm text-gray-400">{mockLeaderboard[1].wins} wins</p>
                <p className="text-yellow-400 font-bold mt-2">{mockLeaderboard[1].earnings} $BLOOM</p>
              </CardContent>
            </Card>
          </motion.div>

          {/* 1st Place */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-center -mt-4"
          >
            <Card className="glass-effect border-2 border-yellow-500/50 pt-8">
              <CardContent>
                <div className="text-7xl mb-2">{mockLeaderboard[0].avatar}</div>
                <Trophy className="w-10 h-10 text-yellow-400 mx-auto mb-2" />
                <p className="text-3xl font-bold text-yellow-400">#1</p>
                <p className="text-xl font-bold text-white">{mockLeaderboard[0].name}</p>
                <p className="text-sm text-gray-400">{mockLeaderboard[0].wins} wins</p>
                <p className="text-yellow-400 font-bold mt-2 text-lg">{mockLeaderboard[0].earnings} $BLOOM</p>
              </CardContent>
            </Card>
          </motion.div>

          {/* 3rd Place */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-center"
          >
            <Card className="glass-effect border-2 border-orange-600/30 pt-8">
              <CardContent>
                <div className="text-6xl mb-2">{mockLeaderboard[2].avatar}</div>
                <Trophy className="w-8 h-8 text-orange-600 mx-auto mb-2" />
                <p className="text-2xl font-bold text-white">#3</p>
                <p className="text-lg font-semibold text-white">{mockLeaderboard[2].name}</p>
                <p className="text-sm text-gray-400">{mockLeaderboard[2].wins} wins</p>
                <p className="text-yellow-400 font-bold mt-2">{mockLeaderboard[2].earnings} $BLOOM</p>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Rest of Leaderboard */}
        <Card className="glass-effect border border-white/10">
          <CardContent className="p-6">
            <div className="space-y-2">
              {mockLeaderboard.slice(3).map((player, index) => (
                <motion.div
                  key={player.rank}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 * index }}
                  className="flex items-center justify-between p-4 hover:bg-white/5 rounded-lg transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-8 text-center">
                      <span className="text-xl font-bold text-gray-400">#{player.rank}</span>
                    </div>
                    <div className="text-3xl">{player.avatar}</div>
                    <div>
                      <p className="font-semibold text-white">{player.name}</p>
                      <p className="text-sm text-gray-400">{player.wins} wins</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-yellow-400 font-bold">{player.earnings} $BLOOM</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Your Rank */}
        <Card className="glass-effect border-2 border-purple-500/50 mt-6">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-xl">
                  ?
                </div>
                <div>
                  <p className="font-semibold text-white text-lg">Your Rank</p>
                  <p className="text-sm text-gray-400">Complete races to get ranked</p>
                </div>
              </div>
              <Button className="gradient-primary">
                Start Racing
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}