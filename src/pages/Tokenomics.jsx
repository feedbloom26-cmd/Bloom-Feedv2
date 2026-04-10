import React from "react";
import { motion } from "framer-motion";
import { Coins, TrendingUp, Users, Lock, Gift, Rocket, Award, DollarSign } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";

export default function Tokenomics() {
  const totalSupply = 10_000_000_000; // 10 Billion

  const allocation = [
    {
      category: "User Rewards",
      percentage: 20,
      amount: 2_000_000_000,
      icon: Gift,
      color: "bg-purple-500",
      description: "Rewards for minting, posting, reels, streaming, and engagement",
      breakdown: [
        "300M mints × 5 = 1.5B tokens",
        "250M posts × 2 = 500M tokens",
        "Total supports massive user growth"
      ]
    },
    {
      category: "Staking Rewards",
      percentage: 25,
      amount: 2_500_000_000,
      icon: Lock,
      color: "bg-blue-500",
      description: "Long-term holder rewards, vested over 5-10 years",
      breakdown: [
        "Passive income for holders",
        "Reduces circulating supply",
        "Incentivizes long-term commitment"
      ]
    },
    {
      category: "Liquidity & Treasury",
      percentage: 15,
      amount: 1_500_000_000,
      icon: DollarSign,
      color: "bg-green-500",
      description: "DEX liquidity, platform operations, emergency reserves",
      breakdown: [
        "DEX liquidity pools: 800M",
        "Platform operations: 500M",
        "Emergency reserves: 200M"
      ]
    },
    {
      category: "Investors",
      percentage: 15,
      amount: 1_500_000_000,
      icon: TrendingUp,
      color: "bg-yellow-500",
      description: "Seed, private, and public sale (vested 2-4 years)",
      breakdown: [
        "Seed round: 300M (40% vesting)",
        "Private sale: 500M (30% vesting)",
        "Public sale: 700M (20% vesting)"
      ]
    },
    {
      category: "Team & Advisors",
      percentage: 10,
      amount: 1_000_000_000,
      icon: Users,
      color: "bg-pink-500",
      description: "Core team, developers, advisors (4-year vesting)",
      breakdown: [
        "1-year cliff, then monthly unlock",
        "Aligned with long-term success",
        "Prevents early dumps"
      ]
    },
    {
      category: "Marketing & Airdrops",
      percentage: 10,
      amount: 1_000_000_000,
      icon: Rocket,
      color: "bg-indigo-500",
      description: "User acquisition, community airdrops, partnerships",
      breakdown: [
        "Launch airdrops: 300M",
        "Marketing campaigns: 400M",
        "Strategic partnerships: 300M"
      ]
    },
    {
      category: "Ecosystem Growth",
      percentage: 5,
      amount: 500_000_000,
      icon: Award,
      color: "bg-orange-500",
      description: "Developer grants, creator funds, platform expenses",
      breakdown: [
        "Developer grants: 200M",
        "Creator fund: 200M",
        "Platform growth: 100M"
      ]
    }
  ];

  const rewardRates = [
    { action: "Mint NFT", reward: 5, color: "text-purple-400" },
    { action: "Create Post", reward: 2, color: "text-blue-400" },
    { action: "Create Reel", reward: 3, color: "text-pink-400" },
    { action: "Go Live", reward: 10, color: "text-green-400" },
    { action: "Daily Login", reward: 1, color: "text-yellow-400" },
  ];

  const vestingSchedule = [
    { category: "Team", duration: "4 years", cliff: "1 year", unlock: "Monthly after cliff" },
    { category: "Investors", duration: "2-4 years", cliff: "6-12 months", unlock: "Quarterly" },
    { category: "Staking", duration: "5-10 years", cliff: "None", unlock: "Continuous" },
  ];

  return (
    <div className="min-h-screen bg-[#0A0B0D] py-12 px-4 md:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="w-16 h-16 gradient-primary rounded-2xl flex items-center justify-center mx-auto mb-6 glow-border">
            <Coins className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl md:text-6xl font-bold text-white mb-4 glow-text">
            $BLOOM Tokenomics
          </h1>
          <p className="text-xl text-gray-400">
            Total Supply: {(totalSupply / 1_000_000_000).toFixed(1)} Billion Tokens
          </p>
        </motion.div>

        {/* Token Allocation */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-white mb-8 text-center">Token Allocation</h2>
          
          {/* Pie Chart */}
          <Card className="glass-effect border-white/10 mb-8 max-w-4xl mx-auto">
            <CardContent className="p-8">
              <ResponsiveContainer width="100%" height={400}>
                <PieChart>
                  <Pie
                    data={allocation.map(item => ({
                      name: item.category,
                      value: item.percentage,
                      color: item.color.replace('bg-', '')
                    }))}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={120}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {allocation.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={
                          entry.color.includes('purple') ? '#a855f7' :
                          entry.color.includes('blue') ? '#3b82f6' :
                          entry.color.includes('green') ? '#22c55e' :
                          entry.color.includes('yellow') ? '#eab308' :
                          entry.color.includes('pink') ? '#ec4899' :
                          entry.color.includes('indigo') ? '#6366f1' :
                          '#f97316'
                        }
                      />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1a1b1f', 
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                      color: '#fff'
                    }}
                  />
                  <Legend 
                    wrapperStyle={{ color: '#fff' }}
                    formatter={(value, entry) => `${value}: ${entry.payload.value}%`}
                  />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {allocation.map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="glass-effect border-white/10 h-full">
                  <CardHeader>
                    <div className="flex items-center justify-between mb-4">
                      <div className={`w-12 h-12 ${item.color} rounded-xl flex items-center justify-center`}>
                        <item.icon className="w-6 h-6 text-white" />
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-white">{item.percentage}%</p>
                        <p className="text-sm text-gray-400">
                          {(item.amount / 1_000_000_000).toFixed(1)}B
                        </p>
                      </div>
                    </div>
                    <CardTitle className="text-white">{item.category}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-400 text-sm mb-4">{item.description}</p>
                    <ul className="space-y-2">
                      {item.breakdown.map((point, i) => (
                        <li key={i} className="text-xs text-gray-500 flex items-start gap-2">
                          <span className="text-purple-400">•</span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Reward Rates */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mb-16"
        >
          <h2 className="text-3xl font-bold text-white mb-8 text-center">Reward Rates</h2>
          <Card className="glass-effect border-white/10 max-w-2xl mx-auto">
            <CardContent className="p-8">
              <div className="space-y-4">
                {rewardRates.map((rate, index) => (
                  <div key={index} className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                    <span className="text-white font-semibold">{rate.action}</span>
                    <span className={`text-2xl font-bold ${rate.color}`}>
                      +{rate.reward} $BLOOM
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Vesting Schedule */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mb-16"
        >
          <h2 className="text-3xl font-bold text-white mb-8 text-center">Vesting Schedule</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {vestingSchedule.map((schedule, index) => (
              <Card key={index} className="glass-effect border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">{schedule.category}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-400">Duration</p>
                    <p className="text-white font-semibold">{schedule.duration}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Cliff Period</p>
                    <p className="text-white font-semibold">{schedule.cliff}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Unlock Schedule</p>
                    <p className="text-white font-semibold">{schedule.unlock}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </motion.div>

        {/* Key Metrics */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
        >
          <h2 className="text-3xl font-bold text-white mb-8 text-center">Key Metrics</h2>
          <div className="grid md:grid-cols-4 gap-6">
            <Card className="glass-effect border-white/10 text-center p-6">
              <p className="text-gray-400 mb-2">Circulating Supply (Year 1)</p>
              <p className="text-3xl font-bold text-white">2.5B</p>
              <p className="text-sm text-gray-500">25% of total</p>
            </Card>
            <Card className="glass-effect border-white/10 text-center p-6">
              <p className="text-gray-400 mb-2">Projected Users (5Y)</p>
              <p className="text-3xl font-bold text-white">100M+</p>
              <p className="text-sm text-gray-500">Sustainable growth</p>
            </Card>
            <Card className="glass-effect border-white/10 text-center p-6">
              <p className="text-gray-400 mb-2">For Investors</p>
              <p className="text-3xl font-bold text-white">15%</p>
              <p className="text-sm text-gray-500">1.5B tokens</p>
            </Card>
            <Card className="glass-effect border-white/10 text-center p-6">
              <p className="text-gray-400 mb-2">Platform Reserves</p>
              <p className="text-3xl font-bold text-white">20%</p>
              <p className="text-sm text-gray-500">2B tokens</p>
            </Card>
          </div>
        </motion.div>

        {/* Summary */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="mt-16"
        >
          <Card className="glass-effect border-purple-500/30 border-2">
            <CardContent className="p-8">
              <h3 className="text-2xl font-bold text-white mb-4 text-center">
                Why This Tokenomics Model Works
              </h3>
              <div className="grid md:grid-cols-2 gap-6 text-gray-300">
                <div>
                  <h4 className="text-white font-semibold mb-2">✅ User Growth</h4>
                  <p className="text-sm">2B tokens support 400M mints + billions of social actions over 5+ years</p>
                </div>
                <div>
                  <h4 className="text-white font-semibold mb-2">✅ Investor Appeal</h4>
                  <p className="text-sm">15% allocation with proper vesting protects token value while funding growth</p>
                </div>
                <div>
                  <h4 className="text-white font-semibold mb-2">✅ Long-term Sustainability</h4>
                  <p className="text-sm">25% staking rewards ensure holders benefit from platform success</p>
                </div>
                <div>
                  <h4 className="text-white font-semibold mb-2">✅ Platform Stability</h4>
                  <p className="text-sm">20% reserves for liquidity, operations, and future expansion</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}