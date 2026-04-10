import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  DollarSign,
  Target,
  AlertCircle,
  CheckCircle,
  Clock,
  BarChart3,
  Zap,
  Calendar,
  PieChart,
  Shield,
  Bell,
  Settings
} from "lucide-react";
import AlertThresholdConfig from "./AlertThresholdConfig";
import TradeMarkerChart from "./TradeMarkerChart";
import BotControlPanel from "./BotControlPanel";
import DiscoveryActivityLog from "./DiscoveryActivityLog";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart as RePieChart,
  Pie,
  Cell,
  Legend
} from "recharts";
import { motion } from "framer-motion";
import { useWebSocketPrice } from "../dex/WebSocketPriceProvider";

export default function BotMonitoringDashboard({ bot, onAlert }) {
  const base44 = useBackend();
  const [plHistory, setPlHistory] = useState([]);
  const [liveMetrics, setLiveMetrics] = useState(null);
  const [previousPrice, setPreviousPrice] = useState(null);
  const [marketData, setMarketData] = useState(null);
  const [dateRange, setDateRange] = useState('7d'); // 1d, 7d, 30d, all
  const [detailedMetrics, setDetailedMetrics] = useState(null);
  const [showAlertConfig, setShowAlertConfig] = useState(false);
  const [alertThresholds, setAlertThresholds] = useState({
    plLoss: { enabled: true, value: -50 },
    plProfit: { enabled: true, value: 100 },
    tradeCount: { enabled: false, value: 10 },
    winRate: { enabled: true, value: 40 },
    drawdown: { enabled: true, value: 20 },
    budgetUsage: { enabled: false, value: 80 },
  });
  
  // Get real-time market data
  const priceContext = useWebSocketPrice();
  const wsPrices = priceContext?.prices || {};
  const wsConnected = priceContext?.connected || false;
  const getPriceForToken = priceContext?.getPriceForToken || (() => null);

  // Real-time bot data (refreshes every 3 seconds)
  const { data: botData } = useQuery({
    queryKey: ['bot-live', bot.id],
    queryFn: async () => {
      const bots = await base44.entities.TradingBot.filter({ id: bot.id });
      return bots[0];
    },
    refetchInterval: 3000,
    initialData: bot,
  });

  // Real-time trades with date filtering
  const { data: recentTrades = [] } = useQuery({
    queryKey: ['bot-trades-live', bot.id, dateRange],
    queryFn: async () => {
      const allTrades = await base44.entities.BotTrade.filter({
        bot_id: bot.id
      }, '-created_date', 1000);
      
      // Filter by date range
      const now = new Date();
      let cutoffDate = new Date();
      
      if (dateRange === '1d') {
        cutoffDate.setDate(now.getDate() - 1);
      } else if (dateRange === '7d') {
        cutoffDate.setDate(now.getDate() - 7);
      } else if (dateRange === '30d') {
        cutoffDate.setDate(now.getDate() - 30);
      } else {
        // 'all' - return all trades
        return allTrades;
      }
      
      return allTrades.filter(t => new Date(t.created_date) >= cutoffDate);
    },
    refetchInterval: 3000,
    initialData: [],
  });

  // Fetch live market data from backend
  const { data: liveMarketData } = useQuery({
    queryKey: ['market-data-live', bot.from_token_address, bot.to_token_address],
    queryFn: async () => {
      // Skip for AUTO tokens (auto-discovery bots)
      if (bot.to_token_address === 'AUTO') return { currentPrice: 0, priceChange24h: 0, volume24h: 0 };
      const { data } = await base44.functions.invoke('getJupiterMarketData', {
        inputMint: bot.from_token_address,
        outputMint: bot.to_token_address,
        timeframe: '24h'
      });
      return data?.success ? data.data : { currentPrice: 0, priceChange24h: 0, volume24h: 0 };
    },
    refetchInterval: 5000,
    enabled: bot.to_token_address !== 'AUTO',
  });

  // Update market data from WebSocket and backend
  useEffect(() => {
    if (wsConnected && bot.from_token_symbol) {
      const wsPrice = getPriceForToken(bot.from_token_symbol);
      if (wsPrice || liveMarketData) {
        const currentPrice = wsPrice?.price || liveMarketData?.currentPrice || 0;
        const priceChange24h = wsPrice?.priceChange24h || liveMarketData?.priceChange24h || 0;
        const volume24h = wsPrice?.volume24h || liveMarketData?.volume24h || 0;
        
        setMarketData({
          price: currentPrice,
          priceChange24h,
          volume24h,
          high24h: wsPrice?.high24h || liveMarketData?.high24h || 0,
          low24h: wsPrice?.low24h || liveMarketData?.low24h || 0,
        });

        // Volatility detection
        if (previousPrice && Math.abs(currentPrice - previousPrice) / previousPrice > 0.05) {
          const direction = currentPrice > previousPrice ? 'surge' : 'drop';
          const percentChange = ((currentPrice - previousPrice) / previousPrice * 100).toFixed(2);
          
          if (onAlert) {
            onAlert({
              type: 'warning',
              title: `⚡ Price ${direction === 'surge' ? 'Surge' : 'Drop'} Detected`,
              message: `${bot.from_token_symbol} moved ${Math.abs(percentChange)}% in seconds`,
              details: `New price: $${currentPrice.toFixed(6)}`
            });
          }
        }
        
        setPreviousPrice(currentPrice);
      }
    }
  }, [wsPrices, liveMarketData, wsConnected, bot.from_token_symbol, previousPrice]);

  // Build P&L history from trades
  useEffect(() => {
    if (recentTrades.length > 0) {
      const history = recentTrades
        .reverse()
        .map((trade, index) => {
          const cumulativePL = recentTrades
            .slice(0, index + 1)
            .reduce((sum, t) => sum + (t.profit_loss || 0), 0);
          
          return {
            time: new Date(trade.created_date).toLocaleTimeString(),
            pl: cumulativePL,
            trade: trade.trade_type
          };
        });
      setPlHistory(history);
    }
  }, [recentTrades]);

  // Calculate live metrics with advanced analytics
  useEffect(() => {
    if (botData && recentTrades) {
      const wins = recentTrades.filter(t => t.profit_loss > 0).length;
      const losses = recentTrades.filter(t => t.profit_loss < 0).length;
      const winRate = recentTrades.length > 0 ? (wins / recentTrades.length) * 100 : 0;
      const avgPL = recentTrades.length > 0 
        ? recentTrades.reduce((sum, t) => sum + (t.profit_loss || 0), 0) / recentTrades.length 
        : 0;

      // Calculate drawdown
      let maxPL = 0;
      let maxDrawdown = 0;
      let currentDrawdown = 0;
      let cumulativePL = 0;
      
      recentTrades.forEach(trade => {
        cumulativePL += (trade.profit_loss || 0);
        if (cumulativePL > maxPL) {
          maxPL = cumulativePL;
          currentDrawdown = 0;
        } else {
          currentDrawdown = maxPL - cumulativePL;
          if (currentDrawdown > maxDrawdown) {
            maxDrawdown = currentDrawdown;
          }
        }
      });

      // Calculate Sharpe Ratio (simplified)
      const returns = recentTrades.map(t => (t.profit_loss || 0) / botData.total_budget);
      const avgReturn = returns.length > 0 ? returns.reduce((a, b) => a + b, 0) / returns.length : 0;
      const stdDev = returns.length > 0 
        ? Math.sqrt(returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length)
        : 0;
      const sharpeRatio = stdDev > 0 ? (avgReturn / stdDev) * Math.sqrt(252) : 0;

      // Calculate profit factor
      const totalWins = recentTrades.filter(t => t.profit_loss > 0).reduce((sum, t) => sum + t.profit_loss, 0);
      const totalLosses = Math.abs(recentTrades.filter(t => t.profit_loss < 0).reduce((sum, t) => sum + t.profit_loss, 0));
      const profitFactor = totalLosses > 0 ? totalWins / totalLosses : totalWins > 0 ? 999 : 0;

      // Average win/loss
      const avgWin = wins > 0 ? totalWins / wins : 0;
      const avgLoss = losses > 0 ? totalLosses / losses : 0;

      setLiveMetrics({
        totalPL: botData.total_profit_loss || 0,
        winRate,
        avgPL,
        roi: ((botData.total_profit_loss || 0) / botData.total_budget) * 100,
        budgetUsed: botData.budget_spent || 0,
        budgetRemaining: botData.total_budget - (botData.budget_spent || 0),
        utilization: ((botData.budget_spent || 0) / botData.total_budget) * 100
      });

      setDetailedMetrics({
        wins,
        losses,
        maxDrawdown,
        sharpeRatio,
        profitFactor,
        avgWin,
        avgLoss,
        totalTrades: recentTrades.length,
        bestTrade: recentTrades.length > 0 ? Math.max(...recentTrades.map(t => t.profit_loss || 0)) : 0,
        worstTrade: recentTrades.length > 0 ? Math.min(...recentTrades.map(t => t.profit_loss || 0)) : 0,
      });

      // Trigger alerts for significant events
      if (onAlert) {
        // Alert on stop-loss hit
        const lastTrade = recentTrades[0];
        if (lastTrade && lastTrade.strategy_signal?.includes('stop-loss')) {
          onAlert({
            type: 'warning',
            title: '⚠️ Stop-Loss Triggered',
            message: `${botData.bot_name} hit stop-loss`,
            details: `Loss: $${Math.abs(lastTrade.profit_loss || 0).toFixed(2)}`
          });
        }

        // Alert on large loss
        if (lastTrade && lastTrade.profit_loss < -50) {
          onAlert({
            type: 'error',
            title: '🚨 Large Loss Detected',
            message: `${botData.bot_name} experienced significant loss`,
            details: `Loss: $${Math.abs(lastTrade.profit_loss).toFixed(2)}`
          });
        }

        // Alert on high win rate achievement
        if (winRate >= 70 && recentTrades.length >= 5) {
          onAlert({
            type: 'success',
            title: '🎯 High Win Rate',
            message: `${botData.bot_name} achieving ${winRate.toFixed(1)}% wins`,
            details: 'Strategy performing well!'
          });
        }

        // Configurable threshold alerts
        if (alertThresholds.plLoss.enabled && (botData.total_profit_loss || 0) <= alertThresholds.plLoss.value) {
          onAlert({
            type: 'error',
            title: '📉 P&L Threshold Breached',
            message: `Loss exceeded $${Math.abs(alertThresholds.plLoss.value)}`,
            details: `Current P&L: $${(botData.total_profit_loss || 0).toFixed(2)}`
          });
        }

        if (alertThresholds.plProfit.enabled && (botData.total_profit_loss || 0) >= alertThresholds.plProfit.value) {
          onAlert({
            type: 'success',
            title: '📈 Profit Target Reached!',
            message: `Profit exceeded $${alertThresholds.plProfit.value}`,
            details: `Current P&L: $${(botData.total_profit_loss || 0).toFixed(2)}`
          });
        }

        if (alertThresholds.winRate.enabled && winRate < alertThresholds.winRate.value && recentTrades.length >= 5) {
          onAlert({
            type: 'warning',
            title: '⚠️ Low Win Rate',
            message: `Win rate dropped below ${alertThresholds.winRate.value}%`,
            details: `Current: ${winRate.toFixed(1)}%`
          });
        }

        if (alertThresholds.drawdown.enabled && maxDrawdown >= alertThresholds.drawdown.value) {
          onAlert({
            type: 'warning',
            title: '📉 High Drawdown',
            message: `Drawdown exceeded ${alertThresholds.drawdown.value}%`,
            details: `Current drawdown: $${maxDrawdown.toFixed(2)}`
          });
        }
      }
    }
  }, [botData, recentTrades, onAlert, alertThresholds]);

  if (!liveMetrics) {
    return (
      <Card className="theme-card border-white/10">
        <CardContent className="p-8 text-center">
          <Activity className="w-12 h-12 animate-spin theme-text-tertiary mx-auto mb-3" />
          <p className="theme-text-secondary">Loading live data...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Live Status Bar with Date Range Selector */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/30 rounded-lg p-4 gap-3">
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full animate-pulse ${botData.is_active ? 'bg-green-500' : 'bg-gray-500'}`} />
          <div>
            <h3 className="font-bold theme-text">{botData.bot_name}</h3>
            <p className="text-xs theme-text-tertiary">
              Live Monitoring • {wsConnected ? 'Real-time data' : 'Updates every 3s'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Alert Config Button */}
          <Button
            onClick={() => setShowAlertConfig(true)}
            size="sm"
            variant="outline"
            className="h-7 px-2 border-purple-500/30 text-purple-400 hover:bg-purple-500/10"
          >
            <Bell className="w-3 h-3 mr-1" />
            Alerts
          </Button>
          
          {/* Date Range Selector */}
          <div className="flex items-center gap-1 bg-white/5 rounded-lg p-1">
            <Calendar className="w-3 h-3 theme-text-tertiary ml-1" />
            {['1d', '7d', '30d', 'all'].map((range) => (
              <Button
                key={range}
                onClick={() => setDateRange(range)}
                size="sm"
                variant="ghost"
                className={`h-7 px-3 text-xs ${
                  dateRange === range
                    ? 'bg-purple-500 text-white hover:bg-purple-600'
                    : 'theme-text-tertiary hover:bg-white/5'
                }`}
              >
                {range === 'all' ? 'All' : range.toUpperCase()}
              </Button>
            ))}
          </div>
          {marketData && (
            <Badge className={`${
              marketData.priceChange24h >= 0 
                ? 'bg-green-500/20 text-green-300 border-green-500/30'
                : 'bg-red-500/20 text-red-300 border-red-500/30'
            }`}>
              ${marketData.price.toFixed(6)} ({marketData.priceChange24h >= 0 ? '+' : ''}{marketData.priceChange24h.toFixed(2)}%)
            </Badge>
          )}
          <Badge className={`${
            botData.is_active 
              ? 'bg-green-500/20 text-green-300 border-green-500/30' 
              : 'bg-gray-500/20 text-gray-300 border-gray-500/30'
          }`}>
            {botData.is_active ? 'Active' : 'Paused'}
          </Badge>
        </div>
      </div>

      {/* Live Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
        >
          <Card className={`${
            liveMetrics.totalPL >= 0 
              ? 'border-green-500/30 bg-green-500/5' 
              : 'border-red-500/30 bg-red-500/5'
          }`}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <DollarSign className="w-4 h-4 theme-text-tertiary" />
                {liveMetrics.totalPL >= 0 ? (
                  <TrendingUp className="w-4 h-4 text-green-500" />
                ) : (
                  <TrendingDown className="w-4 h-4 text-red-500" />
                )}
              </div>
              <p className="text-xs theme-text-tertiary mb-1">Total P&L</p>
              <p className={`text-2xl font-bold ${
                liveMetrics.totalPL >= 0 ? 'text-green-500' : 'text-red-500'
              }`}>
                ${liveMetrics.totalPL.toFixed(2)}
              </p>
              <p className="text-xs theme-text-tertiary mt-1">
                ROI: {liveMetrics.roi.toFixed(2)}%
              </p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: 0.1 }}
        >
          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <Target className="w-4 h-4 theme-text-tertiary" />
                <Activity className="w-4 h-4 text-blue-500" />
              </div>
              <p className="text-xs theme-text-tertiary mb-1">Win Rate</p>
              <p className={`text-2xl font-bold ${
                liveMetrics.winRate >= 60 ? 'text-green-500' :
                liveMetrics.winRate >= 50 ? 'text-yellow-500' : 'text-red-500'
              }`}>
                {liveMetrics.winRate.toFixed(1)}%
              </p>
              <p className="text-xs theme-text-tertiary mt-1">
                Avg: ${liveMetrics.avgPL.toFixed(2)}
              </p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: 0.2 }}
        >
          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <BarChart3 className="w-4 h-4 theme-text-tertiary" />
                <Zap className="w-4 h-4 text-yellow-500" />
              </div>
              <p className="text-xs theme-text-tertiary mb-1">Budget Used</p>
              <p className="text-2xl font-bold theme-text">
                ${liveMetrics.budgetUsed.toFixed(2)}
              </p>
              <div className="mt-2">
                <div className="w-full bg-white/10 rounded-full h-1.5">
                  <div 
                    className="bg-purple-500 h-1.5 rounded-full transition-all"
                    style={{ width: `${liveMetrics.utilization}%` }}
                  />
                </div>
                <p className="text-xs theme-text-tertiary mt-1">
                  {liveMetrics.utilization.toFixed(1)}% utilized
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: 0.3 }}
        >
          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <Clock className="w-4 h-4 theme-text-tertiary" />
                <CheckCircle className="w-4 h-4 text-green-500" />
              </div>
              <p className="text-xs theme-text-tertiary mb-1">Total Trades</p>
              <p className="text-2xl font-bold theme-text">
                {botData.total_trades || 0}
              </p>
              <p className="text-xs theme-text-tertiary mt-1">
                Last: {botData.last_execution_date 
                  ? new Date(botData.last_execution_date).toLocaleTimeString() 
                  : 'Never'}
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Advanced Performance Analytics */}
      {detailedMetrics && (
        <>
          {/* Performance Overview Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <Card className="theme-card border-white/10">
              <CardContent className="p-3">
                <p className="text-xs theme-text-tertiary mb-1">Max Drawdown</p>
                <p className="text-xl font-bold text-red-400">
                  ${detailedMetrics.maxDrawdown.toFixed(2)}
                </p>
              </CardContent>
            </Card>

            <Card className="theme-card border-white/10">
              <CardContent className="p-3">
                <p className="text-xs theme-text-tertiary mb-1">Sharpe Ratio</p>
                <p className={`text-xl font-bold ${
                  detailedMetrics.sharpeRatio > 1 ? 'text-green-400' : 
                  detailedMetrics.sharpeRatio > 0 ? 'text-yellow-400' : 'text-red-400'
                }`}>
                  {detailedMetrics.sharpeRatio.toFixed(2)}
                </p>
              </CardContent>
            </Card>

            <Card className="theme-card border-white/10">
              <CardContent className="p-3">
                <p className="text-xs theme-text-tertiary mb-1">Profit Factor</p>
                <p className={`text-xl font-bold ${
                  detailedMetrics.profitFactor > 2 ? 'text-green-400' : 
                  detailedMetrics.profitFactor > 1 ? 'text-yellow-400' : 'text-red-400'
                }`}>
                  {detailedMetrics.profitFactor > 99 ? '∞' : detailedMetrics.profitFactor.toFixed(2)}
                </p>
              </CardContent>
            </Card>

            <Card className="theme-card border-white/10">
              <CardContent className="p-3">
                <p className="text-xs theme-text-tertiary mb-1">Avg Win</p>
                <p className="text-xl font-bold text-green-400">
                  ${detailedMetrics.avgWin.toFixed(2)}
                </p>
              </CardContent>
            </Card>

            <Card className="theme-card border-white/10">
              <CardContent className="p-3">
                <p className="text-xs theme-text-tertiary mb-1">Avg Loss</p>
                <p className="text-xl font-bold text-red-400">
                  ${detailedMetrics.avgLoss.toFixed(2)}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Cumulative P&L Chart */}
            <Card className="theme-card border-white/10">
              <CardHeader>
                <CardTitle className="text-sm theme-text flex items-center gap-2">
                  <Activity className="w-4 h-4 text-green-500" />
                  Cumulative P&L
                </CardTitle>
              </CardHeader>
              <CardContent>
                {plHistory.length > 0 ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <AreaChart data={plHistory}>
                      <defs>
                        <linearGradient id="plGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={liveMetrics.totalPL >= 0 ? "#10b981" : "#ef4444"} stopOpacity={0.3}/>
                          <stop offset="95%" stopColor={liveMetrics.totalPL >= 0 ? "#10b981" : "#ef4444"} stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} />
                      <XAxis 
                        dataKey="time" 
                        stroke="#4b5563" 
                        style={{ fontSize: '10px' }}
                      />
                      <YAxis 
                        stroke="#4b5563" 
                        style={{ fontSize: '10px' }}
                        tickFormatter={(value) => `$${value.toFixed(0)}`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#111827",
                          border: "1px solid #374151",
                          borderRadius: "6px",
                        }}
                        formatter={(value) => [`$${value.toFixed(2)}`, 'P&L']}
                      />
                      <Area
                        type="monotone"
                        dataKey="pl"
                        stroke={liveMetrics.totalPL >= 0 ? "#10b981" : "#ef4444"}
                        strokeWidth={2}
                        fill="url(#plGradient)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-center py-8">
                    <p className="theme-text-secondary text-sm">No trade data yet</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Win/Loss Distribution */}
            <Card className="theme-card border-white/10">
              <CardHeader>
                <CardTitle className="text-sm theme-text flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-blue-500" />
                  Win/Loss Distribution
                </CardTitle>
              </CardHeader>
              <CardContent>
                {detailedMetrics.totalTrades > 0 ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <RePieChart>
                      <Pie
                        data={[
                          { name: 'Wins', value: detailedMetrics.wins, color: '#10b981' },
                          { name: 'Losses', value: detailedMetrics.losses, color: '#ef4444' }
                        ]}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, value, percent }) => `${name}: ${value} (${(percent * 100).toFixed(0)}%)`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {[
                          { name: 'Wins', value: detailedMetrics.wins, color: '#10b981' },
                          { name: 'Losses', value: detailedMetrics.losses, color: '#ef4444' }
                        ].map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#111827",
                          border: "1px solid #374151",
                          borderRadius: "6px",
                        }}
                      />
                      <Legend />
                    </RePieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-center py-8">
                    <p className="theme-text-secondary text-sm">No trade data yet</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Trade Size Distribution */}
            <Card className="theme-card border-white/10">
              <CardHeader>
                <CardTitle className="text-sm theme-text flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-purple-500" />
                  P&L Distribution
                </CardTitle>
              </CardHeader>
              <CardContent>
                {recentTrades.length > 0 ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={recentTrades.slice(0, 20).reverse()}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} />
                      <XAxis 
                        dataKey="created_date"
                        stroke="#4b5563"
                        style={{ fontSize: '10px' }}
                        tickFormatter={(value) => new Date(value).toLocaleDateString()}
                      />
                      <YAxis 
                        stroke="#4b5563"
                        style={{ fontSize: '10px' }}
                        tickFormatter={(value) => `$${value.toFixed(0)}`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#111827",
                          border: "1px solid #374151",
                          borderRadius: "6px",
                        }}
                        formatter={(value) => [`$${value.toFixed(2)}`, 'P&L']}
                      />
                      <Bar 
                        dataKey="profit_loss"
                        fill="#8884d8"
                        shape={(props) => {
                          const { x, y, width, height, payload } = props;
                          const color = payload.profit_loss >= 0 ? '#10b981' : '#ef4444';
                          return <rect x={x} y={y} width={width} height={height} fill={color} />;
                        }}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-center py-8">
                    <p className="theme-text-secondary text-sm">No trade data yet</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Best & Worst Trades */}
            <Card className="theme-card border-white/10">
              <CardHeader>
                <CardTitle className="text-sm theme-text flex items-center gap-2">
                  <Shield className="w-4 h-4 text-yellow-500" />
                  Performance Highlights
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs theme-text-tertiary">Best Trade</span>
                    <TrendingUp className="w-4 h-4 text-green-400" />
                  </div>
                  <p className="text-2xl font-bold text-green-400">
                    +${detailedMetrics.bestTrade.toFixed(2)}
                  </p>
                </div>

                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs theme-text-tertiary">Worst Trade</span>
                    <TrendingDown className="w-4 h-4 text-red-400" />
                  </div>
                  <p className="text-2xl font-bold text-red-400">
                    ${detailedMetrics.worstTrade.toFixed(2)}
                  </p>
                </div>

                <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs theme-text-tertiary">Total Trades</span>
                    <Activity className="w-4 h-4 text-blue-400" />
                  </div>
                  <p className="text-2xl font-bold text-blue-400">
                    {detailedMetrics.totalTrades}
                  </p>
                  <div className="grid grid-cols-2 gap-2 mt-2 text-xs">
                    <div>
                      <span className="theme-text-tertiary">Wins: </span>
                      <span className="text-green-400 font-bold">{detailedMetrics.wins}</span>
                    </div>
                    <div>
                      <span className="theme-text-tertiary">Losses: </span>
                      <span className="text-red-400 font-bold">{detailedMetrics.losses}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* Trade Marker Chart */}
      <TradeMarkerChart trades={recentTrades} priceData={[]} bot={botData} />

      {/* Bot Control Panel */}
      <BotControlPanel bot={botData} onAlert={onAlert} />

      {/* Discovery Activity Log (for auto-discovery bots) */}
      {botData.strategy_type === 'auto_discovery' && (
        <DiscoveryActivityLog bot={botData} />
      )}

      {/* Discovered Tokens Portfolio (for auto-discovery bots) */}
      {botData.strategy_type === 'auto_discovery' && botData.discovered_tokens && botData.discovered_tokens.length > 0 && (
        <Card className="theme-card border-white/10">
          <CardHeader>
            <CardTitle className="text-sm theme-text flex items-center gap-2">
              <Zap className="w-4 h-4 text-purple-500" />
              Discovered Tokens Portfolio
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {botData.discovered_tokens.map((token, idx) => (
                <div 
                  key={idx}
                  className={`rounded-lg p-3 ${
                    token.status === 'bought' ? 'bg-green-500/10 border border-green-500/30' :
                    token.status === 'skipped' ? 'bg-yellow-500/10 border border-yellow-500/30' :
                    token.status === 'stopped_out' ? 'bg-red-500/10 border border-red-500/30' :
                    token.status === 'profit_taken' ? 'bg-blue-500/10 border border-blue-500/30' :
                    'bg-white/5'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold theme-text">{token.symbol}</span>
                      <Badge className={`text-xs ${
                        token.status === 'bought' ? 'bg-green-500/20 text-green-300' :
                        token.status === 'skipped' ? 'bg-yellow-500/20 text-yellow-300' :
                        token.status === 'stopped_out' ? 'bg-red-500/20 text-red-300' :
                        token.status === 'profit_taken' ? 'bg-blue-500/20 text-blue-300' :
                        'bg-gray-500/20 text-gray-300'
                      }`}>
                        {token.status}
                      </Badge>
                    </div>
                    {token.pnl_percent !== null && token.pnl_percent !== undefined && (
                      <span className={`text-sm font-bold ${token.pnl_percent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {token.pnl_percent >= 0 ? '+' : ''}{token.pnl_percent.toFixed(1)}%
                      </span>
                    )}
                  </div>
                  {token.status === 'bought' && (
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <span className="theme-text-tertiary">Entry: </span>
                        <span className="theme-text">${token.entry_price?.toFixed(8) || '?'}</span>
                      </div>
                      <div>
                        <span className="theme-text-tertiary">Current: </span>
                        <span className="theme-text">${token.current_price?.toFixed(8) || '?'}</span>
                      </div>
                      <div>
                        <span className="theme-text-tertiary">Invested: </span>
                        <span className="theme-text">{token.amount_invested?.toFixed(4) || '?'} SOL</span>
                      </div>
                    </div>
                  )}
                  {token.status === 'skipped' && (
                    <p className="text-xs text-yellow-400">Swap failed - will retry with different token</p>
                  )}
                  <p className="text-xs theme-text-tertiary mt-1">
                    Discovered: {new Date(token.discovered_at).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Trades */}
      <Card className="theme-card border-white/10">
        <CardHeader>
          <CardTitle className="text-sm theme-text">Recent Trades (Live)</CardTitle>
        </CardHeader>
        <CardContent>
          {recentTrades.length > 0 ? (
            <div className="space-y-2">
              {recentTrades.slice(0, 10).map((trade) => (
                <div 
                  key={trade.id}
                  className={`rounded-lg p-3 ${
                    trade.status === 'failed' ? 'bg-red-500/10 border border-red-500/30' : 'bg-white/5'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <Badge className={`${
                        trade.status === 'failed' 
                          ? 'bg-red-500/20 text-red-300 border-red-500/30'
                          : trade.trade_type === 'buy' 
                            ? 'bg-green-500/20 text-green-300 border-green-500/30'
                            : 'bg-red-500/20 text-red-300 border-red-500/30'
                      }`}>
                        {trade.status === 'failed' ? '❌ FAILED' : trade.trade_type}
                      </Badge>
                      <p className="text-xs theme-text-tertiary truncate max-w-[200px]">{trade.strategy_signal}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-bold ${
                        trade.status === 'failed' ? 'text-red-500' :
                        (trade.profit_loss || 0) >= 0 ? 'text-green-500' : 'text-red-500'
                      }`}>
                        {trade.status === 'failed' ? 'Failed' : 
                          `${(trade.profit_loss || 0) >= 0 ? '+' : ''}$${(trade.profit_loss || 0).toFixed(2)}`
                        }
                      </p>
                      <p className="text-xs theme-text-tertiary">
                        {new Date(trade.created_date).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="theme-text font-mono">
                      {trade.from_amount?.toFixed(4)} {trade.from_token_symbol}
                    </span>
                    <span className="text-purple-400">→</span>
                    <span className={`font-mono font-semibold ${trade.status === 'failed' ? 'text-red-400' : 'text-green-400'}`}>
                      {trade.to_amount?.toFixed(4) || '...'} {trade.to_token_symbol}
                    </span>
                    {trade.execution_price > 0 && (
                      <span className="text-xs theme-text-tertiary ml-auto">
                        @ ${trade.execution_price?.toFixed(6)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <AlertCircle className="w-12 h-12 theme-text-tertiary mx-auto mb-3" />
              <p className="theme-text-secondary text-sm">No trades executed yet</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Alert Threshold Config Modal */}
      {showAlertConfig && (
        <AlertThresholdConfig
          thresholds={alertThresholds}
          onSave={setAlertThresholds}
          onClose={() => setShowAlertConfig(false)}
        />
      )}
    </div>
  );
}