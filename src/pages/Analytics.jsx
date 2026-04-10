import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TrendingUp, DollarSign, Eye, Heart, ShoppingBag, Users, Zap, Sparkles, Loader2, Target } from "lucide-react";
import { motion } from "framer-motion";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Button } from "@/components/ui/button"; // Assuming Button is available in ui/button
import { Badge } from "@/components/ui/badge"; // Assuming Badge is available in ui/badge
import NotificationPreferences from "../components/notifications/NotificationPreferences";


export default function Analytics() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [timeRange, setTimeRange] = useState("7d"); // 7d, 30d, all
  const [aiInsights, setAiInsights] = useState(null);
  const [generatingInsights, setGeneratingInsights] = useState(false);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const isAuth = await base44.auth.isAuthenticated();
      if (isAuth) {
        const currentUser = await base44.auth.me();
        setUser(currentUser);
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error("Error loading user:", error);
      setUser(null);
    }
  };

  const { data: nfts } = useQuery({
    queryKey: ['nfts'],
    queryFn: () => base44.entities.NFT.list("-created_date"),
    initialData: [],
  });

  const { data: transactions } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => base44.entities.Transaction.list("-created_date"),
    initialData: [],
  });

  const { data: posts } = useQuery({
    queryKey: ['posts'],
    queryFn: () => base44.entities.Post.list("-created_date"),
    initialData: [],
  });

  // Calculate stats
  const userNFTs = nfts.filter(n => n.creator === (user?.wallet_address || user?.email));
  const userSales = transactions.filter(t => t.from_address === (user?.wallet_address || user?.email));
  const userPurchases = transactions.filter(t => t.to_address === (user?.wallet_address || user?.email));
  const userPosts = posts.filter(p => p.creator === (user?.wallet_address || user?.email));

  const totalEarned = userSales.reduce((sum, t) => sum + t.price, 0);
  const totalSpent = userPurchases.reduce((sum, t) => sum + t.price, 0);
  const totalViews = userNFTs.reduce((sum, n) => sum + (n.views || 0), 0);
  const totalLikes = userNFTs.reduce((sum, n) => sum + (n.likes?.length || 0), 0);

  const generateAIInsights = async () => {
    setGeneratingInsights(true);
    try {
      const prompt = `Analyze this creator's performance and provide actionable insights:

Creator Stats:
- NFTs Created: ${userNFTs.length}
- Total Earned: ${totalEarned.toFixed(2)} SOL
- Total Views: ${totalViews}
- Total Likes: ${totalLikes}
- Engagement Rate: ${totalViews > 0 ? ((totalLikes / totalViews) * 100).toFixed(1) : 0}%
- $BLOOM Balance: ${user?.bloom_balance || 0}

Content Performance:
- Most Viewed NFT: ${userNFTs.length > 0 ? Math.max(...userNFTs.map(n => n.views || 0)) : 0} views
- Average Views: ${userNFTs.length > 0 ? (totalViews / userNFTs.length).toFixed(0) : 0}
- Average Likes: ${userNFTs.length > 0 ? (totalLikes / userNFTs.length).toFixed(1) : 0}

Sales Data:
- Total Sales: ${userSales.length}
- Average Sale Price: ${userSales.length > 0 ? (totalEarned / userSales.length).toFixed(3) : 0} SOL

Provide:
1. Performance summary (2-3 sentences)
2. Top 3 strengths
3. Top 3 areas for improvement
4. 4-5 revenue optimization strategies
5. Content strategy recommendations (3-4)
6. Audience engagement tips (3-4)
7. Growth forecast (potential increase %)

Return as structured JSON.`;

      const { data: aiResponse } = await base44.functions.invoke('invokeAI', {
        prompt: prompt,
        response_json_schema: {
          type: "object",
          properties: {
            performance_summary: { type: "string" },
            strengths: {
              type: "array",
              items: { type: "string" }
            },
            improvements: {
              type: "array",
              items: { type: "string" }
            },
            revenue_strategies: {
              type: "array",
              items: { type: "string" }
            },
            content_recommendations: {
              type: "array",
              items: { type: "string" }
            },
            engagement_tips: {
              type: "array",
              items: { type: "string" }
            },
            growth_forecast: { type: "number" }
          }
        }
      });

      setAiInsights(aiResponse);
    } catch (error) {
      console.error("Error generating insights:", error);
      alert("Failed to generate AI insights. Please try again.");
    }
    setGeneratingInsights(false);
  };


  // Sales over time data
  const salesData = userSales.slice(0, 10).reverse().map((t, i) => ({
    name: `Sale ${i + 1}`,
    amount: t.price,
    date: new Date(t.created_date).toLocaleDateString()
  }));

  // NFT category distribution
  const categoryData = userNFTs.reduce((acc, nft) => {
    const category = nft.category || 'Other';
    acc[category] = (acc[category] || 0) + 1;
    return acc;
  }, {});

  const pieData = Object.entries(categoryData).map(([name, value]) => ({
    name,
    value
  }));

  const COLORS = ['#A855F7', '#EC4899', '#6366F1', '#8B5CF6', '#F59E0B', '#10B981'];

  const stats = [
    {
      title: "Total Earned",
      value: `${totalEarned.toFixed(2)} SOL`,
      icon: DollarSign,
      color: "text-green-400",
      bgColor: "bg-green-500/20",
      change: "+12.5%"
    },
    {
      title: "NFTs Created",
      value: userNFTs.length,
      icon: ShoppingBag,
      color: "text-purple-400",
      bgColor: "bg-purple-500/20",
      change: "+3"
    },
    {
      title: "Total Views",
      value: totalViews.toLocaleString(),
      icon: Eye,
      color: "text-blue-400",
      bgColor: "bg-blue-500/20",
      change: "+45%"
    },
    {
      title: "Total Likes",
      value: totalLikes.toLocaleString(),
      icon: Heart,
      color: "text-pink-400",
      bgColor: "bg-pink-500/20",
      change: "+28"
    },
    {
      title: "$BLOOM Balance",
      value: user?.bloom_balance || 0,
      icon: Zap,
      color: "text-yellow-400",
      bgColor: "bg-yellow-500/20",
      change: "+15"
    },
    {
      title: "Engagement Rate",
      value: totalViews > 0 ? `${((totalLikes / totalViews) * 100).toFixed(1)}%` : "0%",
      icon: TrendingUp,
      color: "text-orange-400",
      bgColor: "bg-orange-500/20",
      change: "+5.2%"
    }
  ];

  if (!user) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center">
        <p className="theme-text-secondary">Please log in to view analytics</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold theme-text glow-text mb-2">Analytics Dashboard</h1>
            <p className="theme-text-secondary">Track your performance and growth</p>
          </div>
          <Button
            onClick={generateAIInsights}
            disabled={generatingInsights}
            className="gradient-primary"
          >
            {generatingInsights ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                AI Insights
              </>
            )}
          </Button>
        </div>

        {/* AI Insights Section */}
        {aiInsights && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <Card className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 border-purple-500/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Sparkles className="w-6 h-6 text-purple-400" />
                  AI-Powered Insights
                  {typeof aiInsights.growth_forecast === 'number' && (
                    <Badge className="bg-purple-500 text-white ml-auto">
                      +{aiInsights.growth_forecast}% growth potential
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Performance Summary */}
                {aiInsights.performance_summary && (
                  <div className="bg-white/5 rounded-lg p-4">
                    <h3 className="text-white font-bold mb-2">Performance Summary</h3>
                    <p className="text-gray-300">{aiInsights.performance_summary}</p>
                  </div>
                )}

                {/* Strengths & Improvements */}
                <div className="grid md:grid-cols-2 gap-4">
                  {aiInsights.strengths && aiInsights.strengths.length > 0 && (
                    <div>
                      <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-green-400" />
                        Your Strengths
                      </h3>
                      <div className="space-y-2">
                        {aiInsights.strengths.map((strength, index) => (
                          <div key={index} className="flex items-start gap-2 p-2 bg-green-500/10 rounded-lg">
                            <span className="text-green-400">✓</span>
                            <p className="text-white text-sm">{strength}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {aiInsights.improvements && aiInsights.improvements.length > 0 && (
                    <div>
                      <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                        <Target className="w-5 h-5 text-orange-400" />
                        Areas to Improve
                      </h3>
                      <div className="space-y-2">
                        {aiInsights.improvements.map((improvement, index) => (
                          <div key={index} className="flex items-start gap-2 p-2 bg-orange-500/10 rounded-lg">
                            <span className="text-orange-400">→</span>
                            <p className="text-white text-sm">{improvement}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Revenue Strategies */}
                {aiInsights.revenue_strategies && aiInsights.revenue_strategies.length > 0 && (
                  <div>
                    <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                      <DollarSign className="w-5 h-5 text-green-400" />
                      Revenue Optimization Strategies
                    </h3>
                    <div className="grid md:grid-cols-2 gap-3">
                      {aiInsights.revenue_strategies.map((strategy, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: index * 0.1 }}
                          className="p-3 bg-green-500/10 border border-green-500/30 rounded-lg"
                        >
                          <div className="flex items-start gap-2">
                            <div className="w-6 h-6 bg-green-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                              <span className="text-green-400 font-bold text-xs">{index + 1}</span>
                            </div>
                            <p className="text-white text-sm">{strategy}</p>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Content Recommendations */}
                {aiInsights.content_recommendations && aiInsights.content_recommendations.length > 0 && (
                  <div>
                    <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-purple-400" />
                      Content Strategy
                    </h3>
                    <div className="space-y-2">
                      {aiInsights.content_recommendations.map((rec, index) => (
                        <div key={index} className="flex items-start gap-2 p-3 bg-purple-500/10 rounded-lg">
                          <Sparkles className="w-4 h-4 text-purple-400 flex-shrink-0 mt-0.5" />
                          <p className="text-white text-sm">{rec}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Engagement Tips */}
                {aiInsights.engagement_tips && aiInsights.engagement_tips.length > 0 && (
                  <div>
                    <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                      <Users className="w-5 h-5 text-blue-400" />
                      Audience Engagement
                    </h3>
                    <div className="space-y-2">
                      {aiInsights.engagement_tips.map((tip, index) => (
                        <div key={index} className="flex items-start gap-2 p-3 bg-blue-500/10 rounded-lg">
                          <Heart className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
                          <p className="text-white text-sm">{tip}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Notification Preferences Section */}
        <div className="mb-8">
          <NotificationPreferences user={user} />
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="theme-card border-white/10 hover:border-purple-500/50 transition-all">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-12 h-12 ${stat.bgColor} rounded-xl flex items-center justify-center`}>
                      <stat.icon className={`w-6 h-6 ${stat.color}`} />
                    </div>
                    <span className="text-green-400 text-sm font-semibold">{stat.change}</span>
                  </div>
                  <p className="theme-text-tertiary text-sm mb-1">{stat.title}</p>
                  <p className="text-2xl font-bold theme-text">{stat.value}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Charts */}
        <Tabs defaultValue="sales" className="mb-8">
          <TabsList className="bg-white/5 border border-white/10 mb-6">
            <TabsTrigger value="sales" className="data-[state=active]:bg-purple-500">
              Sales Activity
            </TabsTrigger>
            <TabsTrigger value="categories" className="data-[state=active]:bg-purple-500">
              NFT Categories
            </TabsTrigger>
            <TabsTrigger value="engagement" className="data-[state=active]:bg-purple-500">
              Engagement
            </TabsTrigger>
          </TabsList>

          <TabsContent value="sales">
            <Card className="theme-card border-white/10 p-6">
              <CardHeader>
                <CardTitle className="theme-text">Sales Over Time</CardTitle>
              </CardHeader>
              <CardContent>
                {salesData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={salesData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                      <XAxis dataKey="name" stroke="#9CA3AF" />
                      <YAxis stroke="#9CA3AF" />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151' }}
                        labelStyle={{ color: '#fff' }}
                      />
                      <Legend />
                      <Line type="monotone" dataKey="amount" stroke="#A855F7" strokeWidth={2} name="Sale Amount (SOL)" />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-center py-20">
                    <p className="theme-text-secondary">No sales data yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="categories">
            <Card className="theme-card border-white/10 p-6">
              <CardHeader>
                <CardTitle className="theme-text">NFT Distribution by Category</CardTitle>
              </CardHeader>
              <CardContent>
                {pieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-center py-20">
                    <p className="theme-text-secondary">No NFTs created yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="engagement">
            <Card className="theme-card border-white/10 p-6">
              <CardHeader>
                <CardTitle className="theme-text">Views vs Likes</CardTitle>
              </CardHeader>
              <CardContent>
                {userNFTs.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={userNFTs.slice(0, 10).map(nft => ({
                      name: nft.title.slice(0, 15),
                      views: nft.views || 0,
                      likes: nft.likes?.length || 0
                    }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                      <XAxis dataKey="name" stroke="#9CA3AF" angle={-45} textAnchor="end" height={100} />
                      <YAxis stroke="#9CA3AF" />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151' }}
                      />
                      <Legend />
                      <Bar dataKey="views" fill="#6366F1" name="Views" />
                      <Bar dataKey="likes" fill="#EC4899" name="Likes" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-center py-20">
                    <p className="theme-text-secondary">No engagement data yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Recent Activity */}
        <Card className="theme-card border-white/10">
          <CardHeader>
            <CardTitle className="theme-text">Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            {userSales.length > 0 ? (
              <div className="space-y-4">
                {userSales.slice(0, 5).map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                    <div className="flex items-center gap-3">
                      <img 
                        src={transaction.nft_image} 
                        alt={transaction.nft_title}
                        className="w-12 h-12 rounded-lg object-cover"
                      />
                      <div>
                        <p className="theme-text font-semibold">{transaction.nft_title}</p>
                        <p className="theme-text-tertiary text-sm">
                          Sold to {transaction.to_name}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="theme-text font-bold">{transaction.price} SOL</p>
                      <p className="theme-text-tertiary text-sm">
                        {new Date(transaction.created_date).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10">
                <p className="theme-text-secondary">No transactions yet</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}