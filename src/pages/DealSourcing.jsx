import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Sparkles, 
  Plus, 
  Search, 
  TrendingUp, 
  AlertCircle,
  Filter,
  RefreshCw,
  Target,
  BarChart3,
  Calendar,
  Users,
  Loader2
} from "lucide-react";
import { motion } from "framer-motion";
import AddDealModal from "../components/deals/AddDealModal";
import DealCard from "../components/deals/DealCard";
import DealScoreModal from "../components/deals/DealScoreModal";
import ConfigureScanModal from "../components/deals/ConfigureScanModal";

export default function DealSourcing() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showScoreModal, setShowScoreModal] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [selectedDeal, setSelectedDeal] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [sectorFilter, setSectorFilter] = useState("all");
  const [scanning, setScanning] = useState(false);

  const queryClient = useQueryClient();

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

  const { data: deals = [], isLoading } = useQuery({
    queryKey: ['deals'],
    queryFn: async () => {
      const data = await base44.entities.Deal.list('-last_activity_date');
      return data;
    },
  });

  const { data: activities = [] } = useQuery({
    queryKey: ['deal-activities'],
    queryFn: async () => {
      const data = await base44.entities.DealActivity.list('-created_date', 50);
      return data;
    },
  });

  const { data: configs = [] } = useQuery({
    queryKey: ['deal-configs'],
    queryFn: async () => {
      const data = await base44.entities.DealSourcingConfig.list();
      return data;
    },
  });

  const runScan = async (configId) => {
    setScanning(true);
    try {
      const result = await base44.functions.invoke('scanDeals', { config_id: configId });
      
      if (result.data.success) {
        alert(`✅ Scan Complete!\n\nFound: ${result.data.deals_found} opportunities\nCreated: ${result.data.deals_created} new deals`);
        queryClient.invalidateQueries(['deals']);
        queryClient.invalidateQueries(['deal-activities']);
      } else {
        alert(`Scan failed: ${result.data.error}`);
      }
    } catch (error) {
      console.error('Scan error:', error);
      alert(`Error: ${error.message}`);
    }
    setScanning(false);
  };

  const handleScoreDeal = (deal) => {
    setSelectedDeal(deal);
    setShowScoreModal(true);
  };

  // Filter deals
  const filteredDeals = deals.filter(deal => {
    const matchesSearch = deal.company_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         deal.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || deal.status === statusFilter;
    const matchesPriority = priorityFilter === "all" || deal.priority === priorityFilter;
    const matchesSector = sectorFilter === "all" || deal.sector === sectorFilter;
    
    return matchesSearch && matchesStatus && matchesPriority && matchesSector;
  });

  // Stats
  const stats = {
    total: deals.length,
    new: deals.filter(d => d.status === 'New').length,
    reviewing: deals.filter(d => d.status === 'Reviewing' || d.status === 'Due Diligence').length,
    highPriority: deals.filter(d => d.priority === 'High' || d.priority === 'Critical').length,
    avgScore: deals.length > 0 ? (deals.reduce((sum, d) => sum + (d.score || 0), 0) / deals.length).toFixed(1) : 0
  };

  if (!user) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center p-4">
        <Card className="theme-card border-white/10 max-w-md">
          <CardContent className="p-8 text-center">
            <Target className="w-16 h-16 mx-auto mb-4 text-purple-500" />
            <h2 className="text-2xl font-bold theme-text mb-2">Sign In Required</h2>
            <p className="theme-text-secondary">Access the deal sourcing platform</p>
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
              <Target className="w-10 h-10 text-purple-500" />
              Deal Sourcing
            </h1>
            <p className="theme-text-secondary">AI-powered investment opportunity tracking</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setShowConfigModal(true)} variant="outline" className="border-white/20">
              <Sparkles className="w-4 h-4 mr-2" />
              Configure AI Scan
            </Button>
            <Button onClick={() => setShowAddModal(true)} className="gradient-primary">
              <Plus className="w-4 h-4 mr-2" />
              Add Deal
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <p className="text-sm theme-text-tertiary">Total Deals</p>
              <p className="text-2xl font-bold theme-text">{stats.total}</p>
            </CardContent>
          </Card>
          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <p className="text-sm theme-text-tertiary">New</p>
              <p className="text-2xl font-bold text-blue-400">{stats.new}</p>
            </CardContent>
          </Card>
          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <p className="text-sm theme-text-tertiary">In Review</p>
              <p className="text-2xl font-bold text-yellow-400">{stats.reviewing}</p>
            </CardContent>
          </Card>
          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <p className="text-sm theme-text-tertiary">High Priority</p>
              <p className="text-2xl font-bold text-red-400">{stats.highPriority}</p>
            </CardContent>
          </Card>
          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <p className="text-sm theme-text-tertiary">Avg Score</p>
              <p className="text-2xl font-bold text-green-400">{stats.avgScore}</p>
            </CardContent>
          </Card>
        </div>

        {/* Active Scans */}
        {configs.filter(c => c.is_active).length > 0 && (
          <Card className="theme-card border-purple-500/30 bg-purple-500/5">
            <CardHeader>
              <CardTitle className="theme-text flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-400" />
                AI Scan Configs
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {configs.filter(c => c.is_active).map(config => (
                  <div key={config.id} className="bg-white/5 rounded-lg p-4">
                    <p className="font-bold theme-text mb-2">{config.config_name}</p>
                    <p className="text-xs theme-text-tertiary mb-3">
                      {config.sectors?.join(', ') || 'All sectors'} • {config.stages?.join(', ') || 'All stages'}
                    </p>
                    <Button
                      onClick={() => runScan(config.id)}
                      disabled={scanning}
                      size="sm"
                      className="w-full bg-purple-600 hover:bg-purple-700"
                    >
                      {scanning ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Scanning...
                        </>
                      ) : (
                        <>
                          <RefreshCw className="w-4 h-4 mr-2" />
                          Run Scan
                        </>
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Filters */}
        <Card className="theme-card border-white/10">
          <CardContent className="p-4">
            <div className="grid md:grid-cols-5 gap-4">
              <div className="md:col-span-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 theme-text-tertiary" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search deals..."
                    className="pl-10 bg-white/5 border-white/10"
                  />
                </div>
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="bg-white/5 border-white/10">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="New">New</SelectItem>
                  <SelectItem value="Reviewing">Reviewing</SelectItem>
                  <SelectItem value="Due Diligence">Due Diligence</SelectItem>
                  <SelectItem value="Term Sheet">Term Sheet</SelectItem>
                  <SelectItem value="Closed">Closed</SelectItem>
                  <SelectItem value="Passed">Passed</SelectItem>
                </SelectContent>
              </Select>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="bg-white/5 border-white/10">
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priority</SelectItem>
                  <SelectItem value="Low">Low</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Critical">Critical</SelectItem>
                </SelectContent>
              </Select>
              <Select value={sectorFilter} onValueChange={setSectorFilter}>
                <SelectTrigger className="bg-white/5 border-white/10">
                  <SelectValue placeholder="Sector" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sectors</SelectItem>
                  <SelectItem value="DeFi">DeFi</SelectItem>
                  <SelectItem value="NFT">NFT</SelectItem>
                  <SelectItem value="Gaming">Gaming</SelectItem>
                  <SelectItem value="Infrastructure">Infrastructure</SelectItem>
                  <SelectItem value="AI">AI</SelectItem>
                  <SelectItem value="Social">Social</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Deals List */}
        <Tabs defaultValue="pipeline" className="w-full">
          <TabsList className="bg-white/5">
            <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
            <TabsTrigger value="activity">Activity</TabsTrigger>
          </TabsList>
          
          <TabsContent value="pipeline" className="space-y-4 mt-6">
            {isLoading ? (
              <div className="text-center py-12">
                <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 theme-text-tertiary" />
                <p className="theme-text-secondary">Loading deals...</p>
              </div>
            ) : filteredDeals.length === 0 ? (
              <Card className="theme-card border-white/10">
                <CardContent className="p-12 text-center">
                  <Target className="w-16 h-16 mx-auto mb-4 theme-text-tertiary" />
                  <p className="theme-text-secondary mb-4">No deals found</p>
                  <Button onClick={() => setShowAddModal(true)} className="gradient-primary">
                    <Plus className="w-4 h-4 mr-2" />
                    Add First Deal
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {filteredDeals.map((deal, index) => (
                  <motion.div
                    key={deal.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <DealCard deal={deal} onScore={handleScoreDeal} />
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="activity" className="space-y-4 mt-6">
            <Card className="theme-card border-white/10">
              <CardHeader>
                <CardTitle className="theme-text">Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                {activities.length === 0 ? (
                  <p className="text-center theme-text-tertiary py-8">No activity yet</p>
                ) : (
                  <div className="space-y-4">
                    {activities.map((activity, index) => (
                      <div key={activity.id} className="flex items-start gap-4 pb-4 border-b border-white/10 last:border-0">
                        <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                          <BarChart3 className="w-4 h-4 text-purple-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="theme-text font-medium">{activity.deal_company_name}</p>
                          <p className="text-sm theme-text-secondary">{activity.content}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="text-xs">
                              {activity.activity_type}
                            </Badge>
                            <span className="text-xs theme-text-tertiary">
                              {activity.user_name} • {new Date(activity.created_date).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Modals */}
      <AddDealModal 
        open={showAddModal} 
        onClose={() => setShowAddModal(false)} 
      />
      
      {selectedDeal && (
        <DealScoreModal 
          open={showScoreModal}
          onClose={() => {
            setShowScoreModal(false);
            setSelectedDeal(null);
          }}
          deal={selectedDeal}
        />
      )}

      <ConfigureScanModal
        open={showConfigModal}
        onClose={() => setShowConfigModal(false)}
      />
    </div>
  );
}