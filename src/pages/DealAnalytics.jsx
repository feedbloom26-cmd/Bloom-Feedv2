import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  BarChart3, 
  TrendingUp, 
  Target,
  Calendar,
  Users,
  Filter,
  Download,
  Loader2
} from "lucide-react";
import { motion } from "framer-motion";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";

export default function DealAnalytics() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [teamMemberFilter, setTeamMemberFilter] = useState("all");

  useEffect(() => {
    loadUser();
    // Set default date range (last 90 days)
    const today = new Date();
    const ninetyDaysAgo = new Date(today.getTime() - 90 * 24 * 60 * 60 * 1000);
    setDateFrom(ninetyDaysAgo.toISOString().split('T')[0]);
    setDateTo(today.toISOString().split('T')[0]);
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    } catch (error) {
      console.error("Error loading user:", error);
    }
  };

  const { data: deals = [], isLoading } = useQuery({
    queryKey: ['deals-analytics'],
    queryFn: async () => {
      const data = await base44.entities.Deal.list();
      return data;
    },
  });

  const { data: activities = [] } = useQuery({
    queryKey: ['deal-activities-analytics'],
    queryFn: async () => {
      const data = await base44.entities.DealActivity.list();
      return data;
    },
  });

  // Filter deals by date and team member
  const filteredDeals = deals.filter(deal => {
    const dealDate = new Date(deal.created_date);
    const fromDate = dateFrom ? new Date(dateFrom) : null;
    const toDate = dateTo ? new Date(dateTo) : null;

    const matchesDate = (!fromDate || dealDate >= fromDate) && (!toDate || dealDate <= toDate);
    const matchesTeam = teamMemberFilter === "all" || deal.assigned_to === teamMemberFilter;

    return matchesDate && matchesTeam;
  });

  // Get unique team members
  const teamMembers = [...new Set(deals.map(d => d.assigned_to).filter(Boolean))];

  // Analytics Calculations
  const calculateDealFlowBySource = () => {
    const sourceCounts = {};
    filteredDeals.forEach(deal => {
      const source = deal.source || 'Unknown';
      sourceCounts[source] = (sourceCounts[source] || 0) + 1;
    });
    return Object.entries(sourceCounts).map(([name, value]) => ({ name, value }));
  };

  const calculateSectorPerformance = () => {
    const sectorData = {};
    filteredDeals.forEach(deal => {
      const sector = deal.sector || 'Unknown';
      if (!sectorData[sector]) {
        sectorData[sector] = { sector, count: 0, avgScore: 0, totalScore: 0, closed: 0 };
      }
      sectorData[sector].count += 1;
      sectorData[sector].totalScore += deal.score || 0;
      if (deal.status === 'Closed') sectorData[sector].closed += 1;
    });

    return Object.values(sectorData).map(d => ({
      sector: d.sector,
      count: d.count,
      avgScore: d.count > 0 ? Math.round(d.totalScore / d.count) : 0,
      conversionRate: d.count > 0 ? Math.round((d.closed / d.count) * 100) : 0
    }));
  };

  const calculateScoresOverTime = () => {
    const scoresByMonth = {};
    filteredDeals.forEach(deal => {
      if (deal.score && deal.created_date) {
        const month = new Date(deal.created_date).toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
        if (!scoresByMonth[month]) {
          scoresByMonth[month] = { month, totalScore: 0, count: 0 };
        }
        scoresByMonth[month].totalScore += deal.score;
        scoresByMonth[month].count += 1;
      }
    });

    return Object.values(scoresByMonth)
      .map(d => ({
        month: d.month,
        avgScore: Math.round(d.totalScore / d.count)
      }))
      .sort((a, b) => new Date(a.month) - new Date(b.month));
  };

  const calculateConversionByStage = () => {
    const stages = ['New', 'Reviewing', 'Due Diligence', 'Term Sheet', 'Closed'];
    const stageCounts = {};
    
    filteredDeals.forEach(deal => {
      const stage = deal.status || 'New';
      stageCounts[stage] = (stageCounts[stage] || 0) + 1;
    });

    return stages.map(stage => ({
      stage,
      count: stageCounts[stage] || 0
    }));
  };

  const calculateTeamPerformance = () => {
    const teamData = {};
    
    filteredDeals.forEach(deal => {
      const member = deal.assigned_to_name || deal.assigned_to || 'Unassigned';
      if (!teamData[member]) {
        teamData[member] = { 
          name: member, 
          totalDeals: 0, 
          avgScore: 0, 
          totalScore: 0,
          closed: 0 
        };
      }
      teamData[member].totalDeals += 1;
      teamData[member].totalScore += deal.score || 0;
      if (deal.status === 'Closed') teamData[member].closed += 1;
    });

    return Object.values(teamData).map(d => ({
      name: d.name,
      totalDeals: d.totalDeals,
      avgScore: d.totalDeals > 0 ? Math.round(d.totalScore / d.totalDeals) : 0,
      closed: d.closed,
      conversionRate: d.totalDeals > 0 ? Math.round((d.closed / d.totalDeals) * 100) : 0
    }));
  };

  // Summary Stats
  const stats = {
    totalDeals: filteredDeals.length,
    avgScore: filteredDeals.length > 0 
      ? Math.round(filteredDeals.reduce((sum, d) => sum + (d.score || 0), 0) / filteredDeals.length)
      : 0,
    closedDeals: filteredDeals.filter(d => d.status === 'Closed').length,
    conversionRate: filteredDeals.length > 0
      ? Math.round((filteredDeals.filter(d => d.status === 'Closed').length / filteredDeals.length) * 100)
      : 0
  };

  const COLORS = ['#A855F7', '#EC4899', '#6366F1', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#14B8A6'];

  const exportData = () => {
    const csvContent = [
      ['Company', 'Sector', 'Stage', 'Status', 'Score', 'Deal Size', 'Source', 'Created Date'].join(','),
      ...filteredDeals.map(d => [
        d.company_name,
        d.sector,
        d.stage,
        d.status,
        d.score || 0,
        d.deal_size || 0,
        d.source || '',
        new Date(d.created_date).toLocaleDateString()
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deal-analytics-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  if (!user) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center p-4">
        <Card className="theme-card border-white/10 max-w-md">
          <CardContent className="p-8 text-center">
            <BarChart3 className="w-16 h-16 mx-auto mb-4 text-purple-500" />
            <h2 className="text-2xl font-bold theme-text mb-2">Sign In Required</h2>
            <p className="theme-text-secondary">Access deal analytics</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-4xl font-bold theme-text flex items-center gap-3">
              <BarChart3 className="w-10 h-10 text-purple-500" />
              Deal Analytics
            </h1>
            <p className="theme-text-secondary">Visualize your deal pipeline performance</p>
          </div>
          <Button onClick={exportData} variant="outline" className="border-white/20">
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
        </div>

        {/* Filters */}
        <Card className="theme-card border-white/10">
          <CardContent className="p-4">
            <div className="grid md:grid-cols-4 gap-4">
              <div>
                <Label className="mb-2 block text-sm">From Date</Label>
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="bg-white/5 border-white/10"
                />
              </div>
              <div>
                <Label className="mb-2 block text-sm">To Date</Label>
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="bg-white/5 border-white/10"
                />
              </div>
              <div>
                <Label className="mb-2 block text-sm">Team Member</Label>
                <Select value={teamMemberFilter} onValueChange={setTeamMemberFilter}>
                  <SelectTrigger className="bg-white/5 border-white/10">
                    <SelectValue placeholder="All Team" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Team Members</SelectItem>
                    {teamMembers.map(member => (
                      <SelectItem key={member} value={member}>{member}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <Button
                  onClick={() => {
                    setDateFrom("");
                    setDateTo("");
                    setTeamMemberFilter("all");
                  }}
                  variant="outline"
                  className="w-full border-white/20"
                >
                  <Filter className="w-4 h-4 mr-2" />
                  Reset
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="theme-card border-white/10">
              <CardContent className="p-6">
                <p className="text-sm theme-text-tertiary mb-2">Total Deals</p>
                <p className="text-3xl font-bold theme-text">{stats.totalDeals}</p>
              </CardContent>
            </Card>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card className="theme-card border-white/10">
              <CardContent className="p-6">
                <p className="text-sm theme-text-tertiary mb-2">Avg Score</p>
                <p className="text-3xl font-bold text-green-400">{stats.avgScore}</p>
              </CardContent>
            </Card>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card className="theme-card border-white/10">
              <CardContent className="p-6">
                <p className="text-sm theme-text-tertiary mb-2">Closed Deals</p>
                <p className="text-3xl font-bold text-blue-400">{stats.closedDeals}</p>
              </CardContent>
            </Card>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <Card className="theme-card border-white/10">
              <CardContent className="p-6">
                <p className="text-sm theme-text-tertiary mb-2">Conversion Rate</p>
                <p className="text-3xl font-bold text-purple-400">{stats.conversionRate}%</p>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 theme-text-tertiary" />
            <p className="theme-text-secondary">Loading analytics...</p>
          </div>
        ) : (
          <>
            {/* Deal Flow by Source */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
              <Card className="theme-card border-white/10">
                <CardHeader>
                  <CardTitle className="theme-text">Deal Flow by Source</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={calculateDealFlowBySource()}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        label
                      >
                        {calculateDealFlowBySource().map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1F2937', border: '1px solid rgba(255,255,255,0.1)' }}
                        labelStyle={{ color: '#fff' }}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </motion.div>

            {/* Sector Performance */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
              <Card className="theme-card border-white/10">
                <CardHeader>
                  <CardTitle className="theme-text">Sector Performance</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={calculateSectorPerformance()}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                      <XAxis dataKey="sector" stroke="#9CA3AF" />
                      <YAxis stroke="#9CA3AF" />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1F2937', border: '1px solid rgba(255,255,255,0.1)' }}
                        labelStyle={{ color: '#fff' }}
                      />
                      <Legend />
                      <Bar dataKey="count" fill="#A855F7" name="Deal Count" />
                      <Bar dataKey="avgScore" fill="#EC4899" name="Avg Score" />
                      <Bar dataKey="conversionRate" fill="#10B981" name="Conversion %" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </motion.div>

            {/* Scores Over Time */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
              <Card className="theme-card border-white/10">
                <CardHeader>
                  <CardTitle className="theme-text">Average Deal Scores Over Time</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={calculateScoresOverTime()}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                      <XAxis dataKey="month" stroke="#9CA3AF" />
                      <YAxis stroke="#9CA3AF" />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1F2937', border: '1px solid rgba(255,255,255,0.1)' }}
                        labelStyle={{ color: '#fff' }}
                      />
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="avgScore" 
                        stroke="#A855F7" 
                        strokeWidth={3}
                        name="Avg Score"
                        dot={{ fill: '#A855F7', r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </motion.div>

            {/* Conversion by Stage */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>
              <Card className="theme-card border-white/10">
                <CardHeader>
                  <CardTitle className="theme-text">Deal Funnel - Conversion by Stage</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={calculateConversionByStage()} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                      <XAxis type="number" stroke="#9CA3AF" />
                      <YAxis dataKey="stage" type="category" stroke="#9CA3AF" width={120} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1F2937', border: '1px solid rgba(255,255,255,0.1)' }}
                        labelStyle={{ color: '#fff' }}
                      />
                      <Bar dataKey="count" fill="#6366F1" name="Deals" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </motion.div>

            {/* Team Performance */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>
              <Card className="theme-card border-white/10">
                <CardHeader>
                  <CardTitle className="theme-text">Team Performance</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-white/10">
                          <th className="text-left py-3 px-4 theme-text font-semibold">Team Member</th>
                          <th className="text-right py-3 px-4 theme-text font-semibold">Total Deals</th>
                          <th className="text-right py-3 px-4 theme-text font-semibold">Avg Score</th>
                          <th className="text-right py-3 px-4 theme-text font-semibold">Closed</th>
                          <th className="text-right py-3 px-4 theme-text font-semibold">Conversion %</th>
                        </tr>
                      </thead>
                      <tbody>
                        {calculateTeamPerformance().map((member, index) => (
                          <tr key={index} className="border-b border-white/5 hover:bg-white/5">
                            <td className="py-3 px-4 theme-text">{member.name}</td>
                            <td className="text-right py-3 px-4 theme-text">{member.totalDeals}</td>
                            <td className="text-right py-3 px-4 text-green-400 font-semibold">{member.avgScore}</td>
                            <td className="text-right py-3 px-4 text-blue-400">{member.closed}</td>
                            <td className="text-right py-3 px-4 text-purple-400 font-semibold">{member.conversionRate}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </>
        )}
      </div>
    </div>
  );
}