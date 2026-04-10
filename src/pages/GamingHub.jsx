import React from 'react';
import { motion } from 'framer-motion';
import { Gamepad2, Trophy, Coins, Zap, Shield, Crown, Car } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import GameCard from '@/components/gaming/GameCard';
import { useSolanaWallet } from '@/components/wallet/SolanaWalletProvider';

export default function GamingHub() {
  const { connected, bloomBalance } = useSolanaWallet();

  const games = [
    {
      id: 'racing',
      title: 'Bloom Rush Syndicate',
      description: 'High-octane underground racing in Neon Bloomara. Upload your BRS NFT cars, tune your engines, and race for pink slips and token rewards.',
      icon: Car,
      color: 'from-purple-600 to-pink-600',
      isNew: false,
      isHot: true,
      players: '1,247',
      rating: 4.8,
      tags: ['Racing', 'PvP', 'NFT'],
      earnCurrency: '$BLOOM',
      link: '/racing'
    },
    {
      id: 'arena',
      title: 'Cyber Arena',
      description: 'Tactical 3v3 team battles. Build your squad, equip legendary items, and dominate the seasonal leaderboards.',
      icon: Shield,
      color: 'from-blue-600 to-cyan-600',
      isNew: true,
      isHot: false,
      players: '843',
      rating: 4.5,
      tags: ['Strategy', 'Team', 'Turn-Based'],
      earnCurrency: '$CYBER',
      link: '/gaming'
    },
    {
      id: 'city',
      title: 'Neon Bloomara Metaverse',
      description: 'Own virtual real estate, start businesses, and socialize in the ultimate Web3 cyberpunk city.',
      icon: Crown,
      color: 'from-yellow-600 to-orange-600',
      isNew: false,
      isHot: false,
      players: '5,021',
      rating: 4.9,
      tags: ['Metaverse', 'Social', 'Economy'],
      earnCurrency: '$RENT',
      link: '/gaming'
    }
  ];

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8 relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute top-0 right-0 w-1/2 h-1/2 bg-purple-500/10 rounded-full blur-[150px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-1/2 h-1/2 bg-blue-500/10 rounded-full blur-[150px] pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12 text-center md:text-left flex flex-col md:flex-row items-center justify-between gap-6"
        >
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 gradient-primary rounded-2xl flex items-center justify-center shadow-[0_0_30px_rgba(168,85,247,0.3)]">
              <Gamepad2 className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-4xl md:text-5xl font-black theme-text tracking-tighter">Gaming Hub</h1>
              <p className="theme-text-secondary text-lg mt-1 font-medium">Play, compete, and earn on Solana</p>
            </div>
          </div>
          
          {connected ? (
            <div className="glass-panel border-white/10 px-6 py-3 rounded-full flex items-center gap-4 shadow-lg">
              <div className="flex flex-col">
                <span className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Your Balance</span>
                <span className="text-lg font-black bg-clip-text text-transparent bg-gradient-to-r from-yellow-400 to-orange-400">
                  {bloomBalance?.toFixed(0) || 0} $BLOOM
                </span>
              </div>
              <div className="w-px h-8 bg-white/10" />
              <Button size="sm" variant="outline" className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10 rounded-full">
                Claim Rewards
              </Button>
            </div>
          ) : (
            <Button className="gradient-primary text-white rounded-full px-8 shadow-lg shadow-purple-500/25">
              Connect Wallet
            </Button>
          )}
        </motion.div>

        {/* Featured Banner */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="mb-12"
        >
          <Card className="glass-panel border-white/5 overflow-hidden relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-900/80 via-purple-900/40 to-transparent z-10" />
            <div 
              className="absolute inset-0 bg-cover bg-center opacity-40 group-hover:opacity-50 transition-opacity duration-700 group-hover:scale-105" 
              style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80")' }}
            />
            <CardContent className="relative z-20 p-8 md:p-12 h-[350px] flex flex-col justify-center">
              <Badge className="bg-gradient-to-r from-yellow-500 to-orange-500 text-black border-0 w-fit mb-4 font-bold tracking-widest uppercase">
                Season 4 Live
              </Badge>
              <h2 className="text-4xl md:text-6xl font-black text-white mb-4 tracking-tighter drop-shadow-lg">
                Tournament of Champions
              </h2>
              <p className="text-gray-200 font-medium text-lg max-w-2xl mb-8 leading-relaxed drop-shadow-md">
                Compete in the ultimate cross-game tournament. Climb the leaderboards across all supported P2E titles to win a massive 1M $BLOOM prize pool.
              </p>
              <div className="flex gap-4">
                <Button className="gradient-primary text-white border-0 h-12 px-8 text-lg rounded-xl shadow-[0_0_20px_rgba(168,85,247,0.4)] hover:scale-105 transition-transform">
                  Register Now
                </Button>
                <Button variant="outline" className="glass-panel border-white/20 text-white hover:bg-white/10 h-12 px-8 text-lg rounded-xl">
                  View Leaderboard
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Games Grid */}
        <div className="mb-8 flex items-center justify-between">
          <h2 className="text-2xl font-bold theme-text flex items-center gap-2">
            <Zap className="w-6 h-6 text-yellow-500" />
            Top Play-to-Earn Titles
          </h2>
          <Button variant="link" className="text-purple-400 font-semibold p-0">View All</Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {games.map((game, index) => (
            <motion.div
              key={game.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + (index * 0.1) }}
            >
              <GameCard game={game} />
            </motion.div>
          ))}
        </div>

        {/* Quick Stats or Info section */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-12">
          {[
            { label: 'Active Players', value: '12.4K', icon: Users, color: 'text-blue-400' },
            { label: 'Total Paid Out', value: '8.2M', icon: Coins, color: 'text-yellow-400' },
            { label: 'Live Games', value: '14', icon: Gamepad2, color: 'text-purple-400' },
            { label: 'Tournaments', value: '5', icon: Trophy, color: 'text-pink-400' }
          ].map((stat, i) => (
            <Card key={i} className="glass-panel border-white/5 py-6 px-4 text-center hover:bg-white/5 transition-colors">
              <stat.icon className={`w-8 h-8 mx-auto mb-3 ${stat.color} opacity-80`} />
              <h4 className="text-3xl font-black theme-text mb-1">{stat.value}</h4>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500">{stat.label}</p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
