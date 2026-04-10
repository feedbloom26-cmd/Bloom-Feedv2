import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Trophy, Zap, Shield, Users, TrendingUp, Star, Settings, 
  Play, Crown, Coins, Award, Target, Flag, Map, Car as CarIcon,
  DollarSign, Lock, Unlock, Timer, AlertCircle, CheckCircle, ShoppingCart, Video, Code
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { useSolanaWallet } from "@/components/wallet/SolanaWalletProvider";
import { useQuery } from "@tanstack/react-query";
import { useBackend } from "@/hooks/useBackend";

import RacingGame from "@/components/racing/RacingGame";
import CarGarage from "@/components/racing/CarGarage";
import RacingLeaderboard from "@/components/racing/RacingLeaderboard";
import BloomFeedIntegration from "@/components/racing/BloomFeedIntegration";
import RaceChat from "@/components/racing/RaceChat";
import PrologueCutscene from "@/components/racing/PrologueCutscene";
import DailyChallengeButton from "@/components/racing/DailyChallengeButton";
import MultiplayerLobby from "@/components/racing/MultiplayerLobby";
import WebGLScene from "@/components/WebGLScene";

export default function Racing() {
  const base44 = useBackend();
  const [activeView, setActiveView] = useState("menu"); // menu, game, garage, leaderboard, bloomfeed, multiplayer
  const [user, setUser] = useState(null);
  const [showPrologue, setShowPrologue] = useState(false);
  const [hasSeenPrologue, setHasSeenPrologue] = useState(false);
  const [multiplayerConfig, setMultiplayerConfig] = useState(null);
  const { connected, publicKey, bloomBalance } = useSolanaWallet();

  // Fetch player cars
  const { data: playerCars, isLoading: carsLoading } = useQuery({
    queryKey: ['player-cars', publicKey?.toString()],
    queryFn: async () => {
      if (!publicKey) return [];
      const cars = await base44.entities.PlayerCar.filter({ owner: publicKey.toString() });
      console.log('🚗 Racing page loaded cars:', cars);
      return cars || [];
    },
    enabled: !!publicKey,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });

  const activeCar = playerCars?.find(c => c.is_active) || null;
  
  // Debug active car
  React.useEffect(() => {
    if (playerCars) {
      console.log('🚗 Total cars:', playerCars.length);
      console.log('🚗 Active car:', activeCar ? activeCar.car_name : 'None');
    }
  }, [playerCars, activeCar]);

  useEffect(() => {
    loadUser();
    // Check if user has seen prologue
    const prologueSeen = localStorage.getItem('prologue_seen');
    setHasSeenPrologue(!!prologueSeen);
  }, [connected, publicKey]);

  const loadUser = async () => {
    try {
      const isAuth = await base44.auth.isAuthenticated();
      if (isAuth) {
        const currentUser = await base44.auth.me();
        setUser(currentUser);
      }
    } catch (e) {
      console.log("User not authenticated");
    }
  };

  // Show prologue on first race start
  if (showPrologue && !hasSeenPrologue) {
    return (
      <PrologueCutscene
        onComplete={() => {
          setShowPrologue(false);
          setHasSeenPrologue(true);
          localStorage.setItem('prologue_seen', 'true');
          setActiveView('game');
        }}
      />
    );
  }

  if (activeView === "multiplayer") {
    return (
      <MultiplayerLobby
        onStartRace={(config) => {
          setMultiplayerConfig(config);
          setActiveView("game");
        }}
        onCancel={() => setActiveView("menu")}
      />
    );
  }

  if (activeView === "game") {
    // Check if player has active car
    if (!carsLoading && !activeCar) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-black via-purple-900/20 to-black flex items-center justify-center p-8">
          <Card className="glass-effect border-red-500/30 max-w-md w-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-white">
                <AlertCircle className="w-8 h-8 text-red-400" />
                No Active Car
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-gray-300 text-lg font-semibold">
                Upload car in Garage first!
              </p>
              <p className="text-gray-400 text-sm">
                You need to upload and activate a BRS car model (brs_car_*.glb) to start racing.
              </p>
              <div className="flex gap-3">
                <Button onClick={() => setActiveView("menu")} variant="outline" className="flex-1">
                  Back to Menu
                </Button>
                <Button onClick={() => setActiveView("garage")} className="flex-1 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600">
                  <CarIcon className="w-4 h-4 mr-2" />
                  Open Garage
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    return (
      <RacingGame 
        onExit={() => {
          setActiveView("menu");
          setMultiplayerConfig(null);
        }}
        multiplayerConfig={multiplayerConfig}
        activeCar={activeCar}
      />
    );
  }

  if (activeView === "garage") {
    return <CarGarage onBack={() => setActiveView("menu")} user={user} />;
  }

  if (activeView === "leaderboard") {
    return <RacingLeaderboard onBack={() => setActiveView("menu")} />;
  }

  if (activeView === "bloomfeed") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-black via-purple-900/20 to-black">
        <BloomFeedIntegration onClose={() => setActiveView("menu")} />
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-black via-purple-900/20 to-black">
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
      </div>

      {/* Neon Grid Effect */}
      <div className="absolute inset-0 opacity-20">
        <div className="absolute inset-0" style={{
          backgroundImage: 'linear-gradient(rgba(168, 85, 247, 0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(168, 85, 247, 0.3) 1px, transparent 1px)',
          backgroundSize: '50px 50px',
          transform: 'perspective(500px) rotateX(60deg)',
          transformOrigin: 'center top',
        }} />
      </div>

      <div className="relative z-10 p-8 max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="flex items-center justify-center gap-3 mb-4">
            <Trophy className="w-12 h-12 text-yellow-400" />
            <h1 className="text-6xl font-black text-white" style={{
              textShadow: '0 0 30px rgba(234, 179, 8, 0.5), 0 0 60px rgba(168, 85, 247, 0.3)'
            }}>
              BLOOM RUSH SYNDICATE
            </h1>
            <Zap className="w-12 h-12 text-purple-400" />
          </div>
          <p className="text-xl text-gray-300 mb-2">Neon Bloomara Megacity • Play-to-Earn Racing on Solana</p>
          <Badge className="bg-gradient-to-r from-yellow-500 to-orange-500 text-black font-bold px-4 py-1 text-sm">
            EARN $BLOOM TOKENS
          </Badge>
        </motion.div>

        {/* User Stats Bar */}
        {user && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-effect rounded-2xl p-4 mb-8 border border-white/10"
          >
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <Coins className="w-5 h-5 text-yellow-400" />
                  <span className="text-white font-bold">{bloomBalance?.toFixed(0) || 0} $BLOOM</span>
                </div>
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-purple-400" />
                  <span className="text-white font-semibold">Level {user.racing_level || 1}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Star className="w-5 h-5 text-blue-400" />
                  <span className="text-white font-semibold">{user.racing_wins || 0} Wins</span>
                </div>
              </div>
              <div className="flex gap-2">
                <Button className="bg-gradient-to-r from-yellow-500 to-orange-500 text-black font-bold">
                  <DollarSign className="w-4 h-4 mr-2" />
                  Claim Rewards
                </Button>
                <Button
                  variant="outline"
                  onClick={() => window.open('/integration-guide', '_blank')}
                  className="border-purple-500 text-purple-400 hover:bg-purple-500/20"
                >
                  <Code className="w-4 h-4 mr-2" />
                  Embed
                </Button>
              </div>
            </div>
          </motion.div>
        )}

        {/* 3D Track Preview */}
        <Card className="glass-effect border-purple-500/30 mb-8 overflow-hidden">
          <CardContent className="p-0">
            <div className="relative h-[300px]">
              <WebGLScene />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-center pointer-events-none">
                <h3 className="text-2xl font-bold text-white mb-2">Underground Neon Tunnels</h3>
                <p className="text-gray-300">Bloom Rush Syndicate • Upload custom BRS assets</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Daily Challenge Button */}
        <div className="flex justify-center mb-8">
          <DailyChallengeButton
            onStartChallenge={(challenge) => {
              console.log("Starting challenge:", challenge);
              setActiveView('game');
            }}
          />
        </div>

        {/* Main Menu Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {/* Quick Race */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.02 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="glass-effect border-2 border-purple-500/30 hover:border-purple-500/60 transition-all cursor-pointer group"
              onClick={() => {
                if (!hasSeenPrologue && connected) {
                  setShowPrologue(true);
                } else {
                  setActiveView("game");
                }
              }}
            >
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                    <Play className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-white">Solo Race</p>
                    <p className="text-sm text-gray-400">vs AI opponents</p>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Players Online</span>
                    <span className="text-green-400 font-semibold">1,247</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Entry Fee</span>
                    <span className="text-yellow-400 font-semibold">50 $BLOOM</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">1st Prize</span>
                    <span className="text-yellow-400 font-bold">300 $BLOOM</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Car Garage */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.02 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="glass-effect border-2 border-blue-500/30 hover:border-blue-500/60 transition-all cursor-pointer group"
              onClick={() => setActiveView("garage")}
            >
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                    <CarIcon className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-white">Car Garage</p>
                    <p className="text-sm text-gray-400">Manage your fleet</p>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Your Cars</span>
                    <span className="text-blue-400 font-semibold">{user?.racing_cars || 0} NFTs</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Total Value</span>
                    <span className="text-green-400 font-semibold">0 SOL</span>
                  </div>
                  <Button className="w-full bg-blue-500 hover:bg-blue-600 text-white">
                    View Garage
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* 1v1 PvP */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.02 }}
            transition={{ delay: 0.25 }}
          >
            <Card className="glass-effect border-2 border-red-500/30 hover:border-red-500/60 transition-all cursor-pointer group"
              onClick={() => setActiveView("multiplayer")}
            >
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center">
                    <Users className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-white">1v1 PvP</p>
                    <p className="text-sm text-gray-400">Challenge players</p>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Active Matches</span>
                    <span className="text-green-400 font-semibold">127</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Your W/L</span>
                    <span className="text-yellow-400 font-semibold">12-8</span>
                  </div>
                  <Button className="w-full bg-red-500 hover:bg-red-600 text-white">
                    Find Match
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Leaderboard */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.02 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="glass-effect border-2 border-yellow-500/30 hover:border-yellow-500/60 transition-all cursor-pointer group"
              onClick={() => setActiveView("leaderboard")}
            >
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-yellow-500 to-orange-500 flex items-center justify-center">
                    <Crown className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-white">Leaderboard</p>
                    <p className="text-sm text-gray-400">Top racers</p>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Your Rank</span>
                    <span className="text-yellow-400 font-semibold">#{user?.racing_rank || "Unranked"}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Season Ends</span>
                    <span className="text-gray-300 font-semibold">14 days</span>
                  </div>
                  <Button className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-bold">
                    View Rankings
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <FeatureCard
            icon={ShoppingCart}
            title="NFT Marketplace"
            description="Buy & sell racing NFTs"
            color="from-purple-500 to-pink-500"
            onClick={() => setActiveView("bloomfeed")}
          />
          <FeatureCard
            icon={TrendingUp}
            title="DEX Trading"
            description="Swap $BLOOM tokens instantly"
            color="from-green-500 to-emerald-500"
            onClick={() => setActiveView("bloomfeed")}
          />
          <FeatureCard
            icon={Video}
            title="Race Replays"
            description="Share epic moments as shorts"
            color="from-red-500 to-orange-500"
          />
          <FeatureCard
            icon={Lock}
            title="Staking"
            description="Earn passive income on $BLOOM"
            color="from-yellow-500 to-orange-500"
            onClick={() => setActiveView("bloomfeed")}
          />
        </div>

        {/* Lobby Chat */}
        <Card className="glass-effect border border-white/10 mb-8">
          <CardContent className="p-0">
            <div className="h-[500px]">
              <RaceChat channel="lobby" />
            </div>
          </CardContent>
        </Card>

        {/* Info Tabs */}
        <Card className="glass-effect border border-white/10">
          <CardContent className="p-6">
            <Tabs defaultValue="howto" className="w-full">
              <TabsList className="grid w-full grid-cols-3 bg-white/5">
                <TabsTrigger value="howto">How to Play</TabsTrigger>
                <TabsTrigger value="rewards">Rewards</TabsTrigger>
                <TabsTrigger value="economy">Economy</TabsTrigger>
              </TabsList>
              
              <TabsContent value="howto" className="space-y-4 text-white">
                <h3 className="text-xl font-bold">Getting Started</h3>
                <ul className="space-y-2 text-gray-300">
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-5 h-5 text-green-400 mt-0.5" />
                    <span>Connect your wallet and claim a free starter car</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-5 h-5 text-green-400 mt-0.5" />
                    <span>Race in Quick Race mode to earn $BLOOM tokens</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-5 h-5 text-green-400 mt-0.5" />
                    <span>Upgrade your car with NFT parts for better performance</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-5 h-5 text-green-400 mt-0.5" />
                    <span>Join ranked matches and tournaments for big prizes</span>
                  </li>
                </ul>
              </TabsContent>

              <TabsContent value="rewards" className="space-y-4 text-white">
                <h3 className="text-xl font-bold">Earning $BLOOM</h3>
                <div className="grid gap-3">
                  <div className="glass-effect p-4 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold">Race Win</span>
                      <span className="text-yellow-400 font-bold">50-300 $BLOOM</span>
                    </div>
                    <p className="text-sm text-gray-400">Based on race difficulty and opponents</p>
                  </div>
                  <div className="glass-effect p-4 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold">Police Escape</span>
                      <span className="text-yellow-400 font-bold">25-150 $BLOOM</span>
                    </div>
                    <p className="text-sm text-gray-400">Higher heat levels = bigger rewards</p>
                  </div>
                  <div className="glass-effect p-4 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold">Daily Challenge</span>
                      <span className="text-yellow-400 font-bold">100 $BLOOM</span>
                    </div>
                    <p className="text-sm text-gray-400">Complete daily objectives</p>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="economy" className="space-y-4 text-white">
                <h3 className="text-xl font-bold">NFT Economy</h3>
                <ul className="space-y-2 text-gray-300">
                  <li className="flex items-start gap-2">
                    <Coins className="w-5 h-5 text-yellow-400 mt-0.5" />
                    <span><strong>Car NFTs:</strong> Each car is a unique NFT with stats, rarity, and visual customization</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Coins className="w-5 h-5 text-yellow-400 mt-0.5" />
                    <span><strong>Parts:</strong> Upgrade your car with NFT engine, tires, nitro systems</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Coins className="w-5 h-5 text-yellow-400 mt-0.5" />
                    <span><strong>Marketplace:</strong> Trade cars and parts with other players</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Coins className="w-5 h-5 text-yellow-400 mt-0.5" />
                    <span><strong>Sustainable:</strong> Entry fees fund prize pools, creating balanced economy</span>
                  </li>
                </ul>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, description, color, onClick }) {
  return (
    <motion.div
      whileHover={{ y: -5 }}
      className={`glass-effect p-4 rounded-xl border border-white/10 hover:border-white/20 transition-all ${onClick ? 'cursor-pointer' : ''}`}
      onClick={onClick}
    >
      <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${color} flex items-center justify-center mb-3`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <h4 className="font-bold text-white mb-1">{title}</h4>
      <p className="text-sm text-gray-400">{description}</p>
    </motion.div>
  );
}