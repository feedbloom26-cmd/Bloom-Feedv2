import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Bot,
  Plus,
  Play,
  Pause,
  Trash2,
  TrendingUp,
  Activity,
  Loader2,
  DollarSign,
  BarChart3,
  Sparkles,
  Brain,
  Zap,
  Copy
} from "lucide-react";
import { useSolanaWallet } from "../components/wallet/SolanaWalletProvider";
import { motion } from "framer-motion";
import WebSocketPriceProvider from "../components/dex/WebSocketPriceProvider";
import CreateBotModal from "../components/bots/CreateBotModal";
import BotPerformance from "../components/bots/BotPerformance";
import BotTradeHistory from "../components/bots/BotTradeHistory";
import BotPerformanceAdvisor from "../components/bots/BotPerformanceAdvisor";
import BotMonitoringDashboard from "../components/bots/BotMonitoringDashboard";
import RealTimeAlerts from "../components/bots/RealTimeAlerts";
import BotDebugPanel from "../components/bots/BotDebugPanel";
import BotExecutionDebug from "../components/bots/BotExecutionDebug";
import RealTimeAIAdvisor from "../components/bots/RealTimeAIAdvisor";
import SentimentAnalysis from "../components/bots/SentimentAnalysis";
import MLSignalsPanel from "../components/bots/MLSignalsPanel";
import WhaleTracker from "../components/bots/WhaleTracker";
import ArbitrageScanner from "../components/bots/ArbitrageScanner";
import CopyTradingPanel from "../components/bots/CopyTradingPanel";
import PortfolioRebalancer from "../components/bots/PortfolioRebalancer";
import SmartOrderRouting from "../components/bots/SmartOrderRouting";
import MarketScanner from "../components/bots/MarketScanner";

function TradingBotsContent() {
  const [user, setUser] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedBot, setSelectedBot] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [scannerOpportunity, setScannerOpportunity] = useState(null);
  
  const walletContext = useSolanaWallet();
  const connected = walletContext?.connected || false;
  const queryClient = useQueryClient();

  useEffect(() => {
    loadUser();
  }, [connected]);

  const loadUser = async () => {
    setIsLoading(true);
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
    } finally {
      setIsLoading(false);
    }
  };

  const handleAlert = (alert) => {
  const base44 = useBackend();
    const newAlert = { ...alert, id: Date.now() + Math.random() };
    setAlerts(prev => [...prev, newAlert]);
    setTimeout(() => {
      dismissAlert(newAlert.id);
    }, 8000);
  };

  const dismissAlert = (id) => {
    setAlerts(prev => prev.filter(a => a.id !== id));
  };

  const { data: bots = [], isLoading: botsLoading } = useQuery({
    queryKey: ['trading-bots', user?.wallet_address || user?.email],
    queryFn: async () => {
      if (!user) return [];
      // Try to match by wallet address or email/name
      const userIdentifier = user.wallet_address || user.email || user.full_name;
      console.log('Fetching bots for user:', userIdentifier);
      const allBots = await base44.entities.TradingBot.list('-created_date');
      // Filter by wallet, email, or name
      return allBots.filter(bot => 
        bot.user_address === userIdentifier ||
        bot.user_address === user.wallet_address ||
        bot.user_address === user.email ||
        bot.user_address === user.full_name
      );
    },
    enabled: !!user && connected,
    refetchInterval: 10000,
  });

  const { data: trades = [], isLoading: tradesLoading } = useQuery({
    queryKey: ['bot-trades', user?.wallet_address],
    queryFn: async () => {
      if (!user?.wallet_address) return [];
      return await base44.entities.BotTrade.filter({
        user_address: user.wallet_address
      }, '-created_date', 50);
    },
    enabled: !!user?.wallet_address && connected,
    refetchInterval: 10000,
  });

  const toggleBotMutation = useMutation({
    mutationFn: async ({ botId, isActive }) => {
      await base44.entities.TradingBot.update(botId, { is_active: !isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['trading-bots']);
    }
  });

  const deleteBotMutation = useMutation({
    mutationFn: async (botId) => {
      await base44.entities.TradingBot.delete(botId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['trading-bots']);
    }
  });

  const [executing, setExecuting] = useState(false);
  const [autoExecuteEnabled, setAutoExecuteEnabled] = useState(true);

  // Calculate active bots count
  const activeBots = bots.filter(b => b.is_active).length;

  // Auto-execute bots every 5 minutes if enabled and there are active bots
  useEffect(() => {
    if (!autoExecuteEnabled || activeBots === 0) return;

    console.log('[TradingBots] Setting up auto-execution interval (5 minutes)');
    
    // Execute immediately on mount
    executeBotsNow();
    
    // Then every 5 minutes
    const interval = setInterval(() => {
      console.log('[TradingBots] Auto-executing bots...');
      executeBotsNow();
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearInterval(interval);
  }, [autoExecuteEnabled, activeBots]);
  
  const executeBotsNow = async () => {
    setExecuting(true);
    try {
      console.log('[TradingBots] Invoking executeTradingBots function...');
      const result = await base44.functions.invoke('executeTradingBots', {});
      console.log('[TradingBots] Bot execution result:', result);
      if (result?.data?.success) {
        const { results } = result.data;
        
        // Log detailed errors from failed swaps
        if (results.signals && results.signals.length > 0) {
          console.log('🔍 Bot Execution Signals:', results.signals);
          results.signals.forEach(signal => {
            if (signal.failed && signal.error) {
              console.error(`❌ ${signal.signal}`);
            }
          });
        }
        
        if (results.executed > 0) {
          handleAlert({
            type: 'success',
            title: 'Bots Executed',
            message: `${results.executed} trade(s) executed successfully!`
          });
        } else {
          handleAlert({
            type: 'info',
            title: 'No Trades',
            message: `Checked ${results.checked} bot(s). No trading signals triggered.`
          });
        }
        queryClient.invalidateQueries(['trading-bots']);
        queryClient.invalidateQueries(['bot-trades']);
      } else {
        handleAlert({
          type: 'error',
          title: 'Execution Failed',
          message: result?.data?.error || 'Failed to execute bots'
        });
      }
    } catch (error) {
      console.error('[TradingBots] Error executing bots:', error);
      console.error('[TradingBots] Error details:', {
        message: error.message,
        code: error.code,
        status: error.response?.status,
        data: error.response?.data
      });
      handleAlert({
        type: 'error',
        title: 'Error',
        message: error.response?.data?.error || error.message || 'Failed to execute bots'
      });
    } finally {
      setExecuting(false);
    }
  };

  const handleToggleBot = (bot) => {
    if (!bot.is_active) {
      if (!confirm(`Activate ${bot.bot_name}? It will start executing trades based on its strategy.`)) return;
    }
    toggleBotMutation.mutate({ botId: bot.id, isActive: bot.is_active });
  };

  const handleDeleteBot = (bot) => {
    if (!confirm(`Delete ${bot.bot_name}? This cannot be undone.`)) return;
    deleteBotMutation.mutate(bot.id);
  };

  const handleCreateBotFromScanner = (opportunity) => {
    setScannerOpportunity(opportunity);
    setShowCreateModal(true);
  };

  const getStrategyIcon = (type) => {
    switch (type) {
      case 'dca': return '📅';
      case 'grid_trading': return '📊';
      case 'rsi_based': return '📈';
      case 'macd_based': return '📉';
      case 'trend_following': return '🔄';
      case 'auto_discovery': return '🔮';
      case 'mean_reversion': return '↩️';
      case 'scalping': return '⚡';
      case 'arbitrage': return '💱';
      default: return '🤖';
    }
  };

  const getStrategyName = (type) => {
    switch (type) {
      case 'dca': return 'Dollar Cost Averaging';
      case 'grid_trading': return 'Grid Trading';
      case 'rsi_based': return 'RSI Strategy';
      case 'macd_based': return 'MACD Strategy';
      case 'trend_following': return 'Trend Following';
      case 'auto_discovery': return 'AI Auto-Discovery';
      case 'mean_reversion': return 'Mean Reversion';
      case 'scalping': return 'Scalping';
      case 'arbitrage': return 'Arbitrage';
      default: return type;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen theme-bg p-6">
        <div className="max-w-7xl mx-auto flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin theme-text-tertiary" />
        </div>
      </div>
    );
  }

  if (!connected) {
    return (
      <div className="min-h-screen theme-bg p-6">
        <div className="max-w-7xl mx-auto">
          <Card className="theme-card border-white/10">
            <CardContent className="p-12 text-center">
              <Bot className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-2xl font-bold theme-text mb-2">Connect Your Wallet</h3>
              <p className="theme-text-secondary">
                Connect your Solana wallet to create and manage AI trading bots
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const totalTrades = bots.reduce((sum, b) => sum + (b.total_trades || 0), 0);
  const totalProfitLoss = bots.reduce((sum, b) => sum + (b.total_profit_loss || 0), 0);
  const totalBudget = bots.reduce((sum, b) => sum + (b.total_budget || 0), 0);
  const totalSpent = bots.reduce((sum, b) => sum + (b.budget_spent || 0), 0);

  return (
    <div className="min-h-screen theme-bg p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold theme-text mb-2 flex items-center gap-3">
              <Bot className="w-10 h-10" />
              AI Trading Bots
            </h1>
            <p className="theme-text-secondary">Automate your trading with AI-powered strategies</p>
          </div>
          <div className="flex items-center gap-3">
            <Button 
              onClick={() => setAutoExecuteEnabled(!autoExecuteEnabled)} 
              variant="outline"
              className={autoExecuteEnabled ? "border-green-500/30 bg-green-500/10 text-green-400" : "border-gray-500/30 hover:bg-gray-500/10 text-gray-400"}
            >
              {autoExecuteEnabled ? (
                <>
                  <Activity className="w-4 h-4 mr-2 animate-pulse" />
                  Auto-Run: ON
                </>
              ) : (
                <>
                  <Pause className="w-4 h-4 mr-2" />
                  Auto-Run: OFF
                </>
              )}
            </Button>
            <Button 
              onClick={executeBotsNow} 
              disabled={executing || activeBots === 0}
              variant="outline"
              className="border-green-500/30 hover:bg-green-500/10 text-green-400"
            >
              {executing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Running...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Run Now
                </>
              )}
            </Button>
            <Button onClick={() => setShowCreateModal(true)} className="gradient-primary">
              <Plus className="w-5 h-5 mr-2" />
              Create Bot
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">Active Bots</span>
                <Activity className="w-4 h-4 text-green-500" />
              </div>
              <p className="text-2xl font-bold theme-text">{activeBots}</p>
              <p className="text-xs theme-text-tertiary">of {bots.length} total</p>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">Total Trades</span>
                <BarChart3 className="w-4 h-4 text-blue-500" />
              </div>
              <p className="text-2xl font-bold theme-text">{totalTrades}</p>
              <p className="text-xs theme-text-tertiary">All time</p>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">Budget Used</span>
                <DollarSign className="w-4 h-4 text-yellow-500" />
              </div>
              <p className="text-2xl font-bold theme-text">{totalSpent.toFixed(4)}</p>
              <p className="text-xs theme-text-tertiary">of {totalBudget.toFixed(4)}</p>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">Total P&L</span>
                <TrendingUp className={`w-4 h-4 ${totalProfitLoss >= 0 ? 'text-green-500' : 'text-red-500'}`} />
              </div>
              <p className={`text-2xl font-bold ${totalProfitLoss >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                {totalProfitLoss >= 0 ? '+' : ''}{totalProfitLoss.toFixed(4)}
              </p>
              <p className="text-xs theme-text-tertiary">{totalProfitLoss >= 0 ? 'Profit' : 'Loss'}</p>
            </CardContent>
          </Card>
        </div>

        <Alert className={autoExecuteEnabled && activeBots > 0 ? "bg-green-500/10 border-green-500/30" : "bg-blue-500/10 border-blue-500/30"}>
          <Sparkles className={autoExecuteEnabled && activeBots > 0 ? "w-4 h-4 text-green-400" : "w-4 h-4 text-blue-400"} />
          <AlertDescription className={autoExecuteEnabled && activeBots > 0 ? "text-green-200" : "text-blue-200"}>
            {autoExecuteEnabled && activeBots > 0 ? (
              <>
                <strong>🟢 Auto-Execution Active:</strong> Your {activeBots} active bot{activeBots > 1 ? 's' : ''} will automatically check for trading signals every 5 minutes.
              </>
            ) : activeBots === 0 ? (
              <>
                <strong>No Active Bots:</strong> Create and activate a bot to start automated trading.
              </>
            ) : (
              <>
                <strong>Auto-Execution Paused:</strong> Click "Auto-Run: OFF" to enable automatic trading.
              </>
            )}
          </AlertDescription>
        </Alert>

        <RealTimeAlerts alerts={alerts} onDismiss={dismissAlert} />

        <Tabs defaultValue="bots" className="space-y-6">
          <TabsList className="theme-card border-white/10 flex-wrap h-auto p-1">
            <TabsTrigger value="bots">My Bots ({bots.length})</TabsTrigger>
            <TabsTrigger value="scanner" className="flex items-center gap-1">
              <Activity className="w-3 h-3 animate-pulse text-green-400" /> Market Scanner
            </TabsTrigger>
            <TabsTrigger value="monitor">Live Monitor</TabsTrigger>
            <TabsTrigger value="trades">Trade History</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
            <TabsTrigger value="ai" className="flex items-center gap-1">
              <Brain className="w-3 h-3" /> AI Signals
            </TabsTrigger>
            <TabsTrigger value="copy" className="flex items-center gap-1">
              <Copy className="w-3 h-3" /> Copy Trading
            </TabsTrigger>
            <TabsTrigger value="advanced" className="flex items-center gap-1">
              <Zap className="w-3 h-3" /> Advanced
            </TabsTrigger>
          </TabsList>

          <TabsContent value="scanner">
            <MarketScanner 
              onCreateBot={handleCreateBotFromScanner}
              userAddress={user?.wallet_address}
              userName={user?.full_name}
            />
          </TabsContent>

          <TabsContent value="bots">
            {botsLoading ? (
              <div className="text-center py-12">
                <Loader2 className="w-8 h-8 animate-spin mx-auto theme-text-tertiary" />
              </div>
            ) : bots.length === 0 ? (
              <Card className="theme-card border-white/10">
                <CardContent className="p-12 text-center">
                  <Bot className="w-16 h-16 theme-text-tertiary mx-auto mb-4" />
                  <h3 className="text-xl font-bold theme-text mb-2">No Trading Bots Yet</h3>
                  <p className="theme-text-secondary mb-6">Create your first AI trading bot to automate your trading strategy</p>
                  <Button onClick={() => setShowCreateModal(true)} className="gradient-primary">
                    <Plus className="w-5 h-5 mr-2" />
                    Create Your First Bot
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {bots.map((bot, index) => (
                  <motion.div
                    key={bot.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card className="theme-card border-white/10 hover:border-purple-500/30 transition-all">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className="text-3xl">{getStrategyIcon(bot.strategy_type)}</div>
                            <div>
                              <CardTitle className="theme-text text-lg">{bot.bot_name}</CardTitle>
                              <p className="text-sm theme-text-tertiary">{getStrategyName(bot.strategy_type)}</p>
                            </div>
                          </div>
                          <Badge className={bot.is_active ? "bg-green-500/20 text-green-300" : "bg-gray-500/20 text-gray-300"}>
                            {bot.is_active ? 'Active' : 'Paused'}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="bg-white/5 rounded-lg p-3">
                          <div className="flex items-center justify-between text-sm mb-2">
                            <span className="theme-text-tertiary">Strategy</span>
                            <span className="theme-text font-semibold">{bot.strategy_type}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm mb-2">
                            <span className="theme-text-tertiary">Budget</span>
                            <span className="theme-text">{bot.budget_spent?.toFixed(2) || '0.00'} / {bot.total_budget?.toFixed(2)} {bot.from_token_symbol}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="theme-text-tertiary">Trades</span>
                            <span className="theme-text font-bold">{bot.total_trades || 0}</span>
                          </div>
                        </div>
                        {bot.last_execution_date && (
                          <p className="text-xs theme-text-tertiary">Last trade: {new Date(bot.last_execution_date).toLocaleString()}</p>
                        )}
                        
                        {selectedBot?.id === bot.id && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="space-y-3"
                          >
                            <Alert className="bg-purple-500/10 border-purple-500/30">
                              <Activity className="w-4 h-4 text-purple-400" />
                              <AlertDescription className="text-purple-200 text-sm font-semibold">
                                🔍 Bot Diagnostic Active - Check details below
                              </AlertDescription>
                            </Alert>
                            <BotExecutionDebug bot={bot} />
                            <BotDebugPanel bot={bot} />
                          </motion.div>
                        )}
                        
                        {bot.strategy_type === 'auto_discovery' && bot.discovered_tokens?.length > 0 && (
                          <div className="mt-2 p-2 bg-purple-500/10 rounded-lg">
                            <p className="text-xs text-purple-300 font-semibold mb-1">🔮 Trading History ({bot.discovered_tokens.length} tokens):</p>
                            <div className="flex flex-wrap gap-1">
                              {bot.discovered_tokens.slice(-10).map((dt, i) => (
                                <div key={i} className="relative group">
                                  <Badge 
                                    className={`text-xs ${
                                      dt.status === 'bought' 
                                        ? 'bg-green-500/20 text-green-200' 
                                        : dt.status === 'skipped' 
                                        ? 'bg-red-500/20 text-red-200' 
                                        : 'bg-purple-500/20 text-purple-200'
                                    }`}
                                  >
                                    {dt.symbol} {dt.status === 'bought' ? '✓' : dt.status === 'skipped' ? '✗' : ''}
                                  </Badge>
                                  {dt.skip_reason && (
                                    <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block z-50">
                                      <div className="bg-gray-900 text-white text-xs rounded px-2 py-1 max-w-xs whitespace-normal border border-red-500/30">
                                        <strong>Failed:</strong> {dt.skip_reason}
                                        <div className="text-[10px] text-gray-400 mt-1">
                                          {new Date(dt.last_updated).toLocaleString()}
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        <div className="grid grid-cols-3 gap-2">
                          <Button
                            onClick={() => handleToggleBot(bot)}
                            variant="outline"
                            size="sm"
                            className={bot.is_active ? 'border-yellow-500/30 hover:bg-yellow-500/10 text-yellow-400' : 'border-green-500/30 hover:bg-green-500/10 text-green-400'}
                            disabled={toggleBotMutation.isPending}
                          >
                            {bot.is_active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                          </Button>
                          <Button
                            onClick={() => setSelectedBot(selectedBot?.id === bot.id ? null : bot)}
                            variant="outline"
                            size="sm"
                            className={selectedBot?.id === bot.id ? "bg-purple-500/20 border-purple-500 text-purple-300" : "border-purple-500/30 hover:bg-purple-500/10 text-purple-400"}
                          >
                            <Activity className="w-4 h-4" />
                          </Button>
                          <Button
                            onClick={() => handleDeleteBot(bot)}
                            variant="outline"
                            size="sm"
                            className="border-red-500/30 hover:bg-red-500/10 text-red-400"
                            disabled={deleteBotMutation.isPending}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="monitor">
            {!selectedBot ? (
              <Card className="theme-card border-white/10">
                <CardContent className="p-12 text-center">
                  <Activity className="w-16 h-16 theme-text-tertiary mx-auto mb-4" />
                  <h3 className="text-xl font-bold theme-text mb-2">Select a Bot to Monitor</h3>
                  <p className="theme-text-secondary">Choose an active bot to view real-time performance metrics</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  <BotMonitoringDashboard bot={selectedBot} onAlert={handleAlert} />
                </div>
                <div>
                  <RealTimeAIAdvisor bot={selectedBot} />
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="trades">
            <BotTradeHistory trades={trades} loading={tradesLoading} />
          </TabsContent>

          <TabsContent value="performance">
            <BotPerformance bots={bots} trades={trades} loading={botsLoading} />
          </TabsContent>

          <TabsContent value="ai">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <SentimentAnalysis tokenSymbol={selectedBot?.from_token_symbol || "SOL"} tokenAddress={selectedBot?.from_token_address} />
              <MLSignalsPanel tokenSymbol={selectedBot?.from_token_symbol || "SOL"} tokenAddress={selectedBot?.from_token_address} historicalData={[]} indicators={{}} />
              <WhaleTracker tokenAddress={selectedBot?.from_token_address || "So11111111111111111111111111111111111111112"} tokenSymbol={selectedBot?.from_token_symbol || "SOL"} />
              <div className="space-y-4">
                {selectedBot ? (
                  <BotPerformanceAdvisor bot={selectedBot} />
                ) : (
                  <Card className="theme-card border-white/10">
                    <CardContent className="p-8 text-center">
                      <Brain className="w-12 h-12 theme-text-tertiary mx-auto mb-4" />
                      <p className="theme-text-secondary">Select a bot from "My Bots" tab for personalized AI insights</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="copy">
            <CopyTradingPanel userAddress={user?.wallet_address} userName={user?.full_name} />
          </TabsContent>

          <TabsContent value="advanced">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ArbitrageScanner />
              <SmartOrderRouting inputMint="So11111111111111111111111111111111111111112" outputMint="EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" inputSymbol="SOL" outputSymbol="USDC" />
              <div className="lg:col-span-2">
                <PortfolioRebalancer userAddress={user?.wallet_address} userName={user?.full_name} />
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {showCreateModal && (
        <CreateBotModal
          userAddress={user?.wallet_address || user?.email || user?.full_name}
          userName={user?.full_name}
          scannerOpportunity={scannerOpportunity}
          onClose={() => {
            setShowCreateModal(false);
            setScannerOpportunity(null);
          }}
          onSuccess={() => {
            setShowCreateModal(false);
            setScannerOpportunity(null);
            queryClient.invalidateQueries(['trading-bots']);
          }}
        />
      )}
    </div>
  );
}

export default function TradingBots() {
  const tokens = [{ symbol: 'SOL' }, { symbol: 'USDC' }];

  return (
    <WebSocketPriceProvider tokens={tokens}>
      <TradingBotsContent />
    </WebSocketPriceProvider>
  );
}