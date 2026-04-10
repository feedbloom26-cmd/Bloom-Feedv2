import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { DollarSign, TrendingUp, Users, Activity, Wallet, Shield, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import LaunchBloomModal from "../components/bloom/LaunchBloomModal";
import { motion } from "framer-motion";
import { 
  AreaChart, 
  Area, 
  BarChart, 
  Bar,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend
} from "recharts";
import { Badge } from "@/components/ui/badge";

export default function AdminDashboard() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showLaunchModal, setShowLaunchModal] = useState(false);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      setIsAdmin(currentUser.role === 'admin');
    } catch (error) {
      console.error("Error loading user:", error);
    }
  };

  const { data: platformFees } = useQuery({
    queryKey: ['platform-fees'],
    queryFn: () => base44.entities.PlatformFee.list("-created_date"),
    initialData: [],
    enabled: isAdmin,
  });

  const { data: transactions } = useQuery({
    queryKey: ['admin-transactions'],
    queryFn: () => base44.entities.Transaction.list("-created_date"),
    initialData: [],
    enabled: isAdmin,
  });

  const { data: users } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => base44.entities.User.list("-created_date"),
    initialData: [],
    enabled: isAdmin,
  });

  const { data: nfts } = useQuery({
    queryKey: ['admin-nfts'],
    queryFn: () => base44.entities.NFT.list("-created_date"),
    initialData: [],
    enabled: isAdmin,
  });

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0A0B0D] flex items-center justify-center">
        <p className="text-gray-400">Loading...</p>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#0A0B0D] flex items-center justify-center">
        <Card className="glass-effect border-red-500/50 p-8">
          <div className="text-center">
            <Shield className="w-16 h-16 text-red-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">Access Denied</h2>
            <p className="text-gray-400">You must be an admin to view this page.</p>
          </div>
        </Card>
      </div>
    );
  }

  // Calculate platform revenue
  const totalPlatformFees = platformFees.reduce((sum, f) => sum + f.platform_fee, 0);
  const totalRoyaltiesPaid = platformFees.reduce((sum, f) => sum + f.royalty_fee, 0);
  const totalVolume = platformFees.reduce((sum, f) => sum + f.sale_price, 0);
  const totalTransactions = transactions.length;
  const totalUsers = users.length;
  const activeUsers = users.filter(u => u.wallet_address).length;
  const totalNFTs = nfts.length;

  // Revenue over time (last 7 days)
  const getLast7Days = () => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      days.push(date.toISOString().split('T')[0]);
    }
    return days;
  };

  const last7Days = getLast7Days();
  const revenueData = last7Days.map(date => {
    const dayFees = platformFees.filter(f => f.created_date?.startsWith(date));
    const platformRevenue = dayFees.reduce((sum, f) => sum + f.platform_fee, 0);
    const royalties = dayFees.reduce((sum, f) => sum + f.royalty_fee, 0);
    const volume = dayFees.reduce((sum, f) => sum + f.sale_price, 0);
    
    return {
      date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      revenue: parseFloat(platformRevenue.toFixed(3)),
      royalties: parseFloat(royalties.toFixed(3)),
      volume: parseFloat(volume.toFixed(3)),
    };
  });

  const stats = [
    {
      title: "Platform Revenue",
      value: `${totalPlatformFees.toFixed(3)} SOL`,
      icon: DollarSign,
      color: "text-green-400",
      bgColor: "bg-green-500/20",
      description: `$${(totalPlatformFees * 125).toFixed(2)} USD`,
      change: "2.5% fee"
    },
    {
      title: "Total Volume",
      value: `${totalVolume.toFixed(2)} SOL`,
      icon: TrendingUp,
      color: "text-purple-400",
      bgColor: "bg-purple-500/20",
      description: `$${(totalVolume * 125).toFixed(2)} USD`,
      change: `${totalTransactions} sales`
    },
    {
      title: "Royalties Paid",
      value: `${totalRoyaltiesPaid.toFixed(3)} SOL`,
      icon: Wallet,
      color: "text-blue-400",
      bgColor: "bg-blue-500/20",
      description: "To creators",
      change: "Average 5%"
    },
    {
      title: "Total Users",
      value: totalUsers.toLocaleString(),
      icon: Users,
      color: "text-yellow-400",
      bgColor: "bg-yellow-500/20",
      description: `${activeUsers} with wallet`,
      change: `${((activeUsers/totalUsers)*100).toFixed(0)}% active`
    },
  ];

  return (
    <div className="min-h-screen bg-[#0A0B0D] p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white glow-text mb-2">Admin Dashboard</h1>
            <p className="text-gray-400">Platform revenue and analytics</p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              onClick={() => setShowLaunchModal(true)}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
            >
              <Rocket className="w-4 h-4 mr-2" />
              Launch $BLOOM Liquidity
            </Button>
            <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/50">
              Admin Access
            </Badge>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="glass-effect border-white/10 hover:border-purple-500/50 transition-all">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-12 h-12 ${stat.bgColor} rounded-lg flex items-center justify-center`}>
                      <stat.icon className={`w-6 h-6 ${stat.color}`} />
                    </div>
                  </div>
                  <p className="text-3xl font-bold text-white mb-2">{stat.value}</p>
                  <p className="text-sm text-gray-400 mb-1">{stat.title}</p>
                  <p className="text-xs text-gray-500">{stat.description}</p>
                  <p className="text-xs text-green-400 mt-2">{stat.change}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Revenue Chart */}
        <Card className="glass-effect border-white/10 mb-8">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-green-400" />
              Revenue & Volume (Last 7 Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={400}>
              <AreaChart data={revenueData}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#A855F7" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#A855F7" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                <XAxis dataKey="date" stroke="#9CA3AF" />
                <YAxis stroke="#9CA3AF" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151' }}
                  labelStyle={{ color: '#F3F4F6' }}
                />
                <Legend />
                <Area 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="#10B981" 
                  fillOpacity={1} 
                  fill="url(#colorRevenue)" 
                  name="Platform Revenue (SOL)"
                />
                <Area 
                  type="monotone" 
                  dataKey="volume" 
                  stroke="#A855F7" 
                  fillOpacity={1} 
                  fill="url(#colorVolume)" 
                  name="Total Volume (SOL)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Recent Fees */}
        <Card className="glass-effect border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-purple-400" />
              Recent Platform Fees
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {platformFees.slice(0, 10).map((fee) => (
                <div key={fee.id} className="flex items-center justify-between p-4 bg-white/5 rounded-lg hover:bg-white/10 transition-all">
                  <div className="flex-1">
                    <p className="font-semibold text-white">{fee.nft_title}</p>
                    <p className="text-sm text-gray-400">
                      Buyer: {fee.buyer.slice(0, 8)}... → Seller: {fee.seller.slice(0, 8)}...
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(fee.created_date).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-green-400">+{fee.platform_fee.toFixed(3)} SOL</p>
                    <p className="text-sm text-gray-400">Sale: {fee.sale_price.toFixed(2)} SOL</p>
                    <Badge className="mt-1 bg-green-500/20 text-green-400 text-xs">
                      {fee.fee_status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Launch Modal */}
      <LaunchBloomModal
        open={showLaunchModal}
        onClose={() => setShowLaunchModal(false)}
      />
    </div>
  );
}