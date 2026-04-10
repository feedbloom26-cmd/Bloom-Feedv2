import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Target, BarChart3, AlertCircle, DollarSign, Zap, Award } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, BarChart, Bar } from "recharts";

export default function BacktestResults({ results, tokenSymbol = "SOL" }) {
  const isProfit = results.total_return > 0;

  const getPerformanceColor = (value, thresholds) => {
    if (value >= thresholds.good) return "text-green-500";
    if (value >= thresholds.ok) return "text-yellow-500";
    return "text-red-500";
  };

  const getPerformanceBadge = () => {
    if (results.total_return > 15 && results.win_rate > 65) return { text: "Excellent", color: "bg-green-500/20 text-green-300 border-green-500/30" };
    if (results.total_return > 10 && results.win_rate > 60) return { text: "Strong", color: "bg-green-500/20 text-green-300 border-green-500/30" };
    if (results.total_return > 5 && results.win_rate > 50) return { text: "Good", color: "bg-blue-500/20 text-blue-300 border-blue-500/30" };
    if (results.total_return > 0) return { text: "Moderate", color: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30" };
    return { text: "Poor", color: "bg-red-500/20 text-red-300 border-red-500/30" };
  };

  const badge = getPerformanceBadge();

  return (
    <div className="space-y-4">
      {/* Performance Badge */}
      <div className="flex items-center justify-between">
        <Badge className={`${badge.color} px-4 py-2 text-base`}>
          <Award className="w-4 h-4 mr-2" />
          {badge.text} Performance
        </Badge>
        <div className="text-right">
          <p className="text-xs theme-text-tertiary">Tested Period</p>
          <p className="text-sm theme-text font-mono">{results.days_tested} days</p>
        </div>
      </div>

      {/* Primary Metrics */}
      <div className="grid grid-cols-2 gap-3">
        <Card className={`${isProfit ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              {isProfit ? (
                <TrendingUp className="w-5 h-5 text-green-500" />
              ) : (
                <TrendingDown className="w-5 h-5 text-red-500" />
              )}
              <span className="text-sm theme-text-tertiary">Total Return</span>
            </div>
            <p className={`text-3xl font-bold ${isProfit ? 'text-green-500' : 'text-red-500'}`}>
              {isProfit ? '+' : ''}{results.total_return.toFixed(2)}%
            </p>
            <p className="text-xs theme-text-tertiary mt-1">
              {results.initial_capital.toFixed(4)} {tokenSymbol} → {results.final_value.toFixed(4)} {tokenSymbol}
            </p>
            <p className={`text-sm font-bold mt-1 ${isProfit ? 'text-green-400' : 'text-red-400'}`}>
              {isProfit ? '+' : ''}{results.total_profit?.toFixed(4) || '0.0000'} {tokenSymbol}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Target className="w-5 h-5 text-blue-500" />
              <span className="text-sm theme-text-tertiary">Win Rate</span>
            </div>
            <p className={`text-3xl font-bold ${getPerformanceColor(results.win_rate, { good: 65, ok: 55 })}`}>
              {results.win_rate.toFixed(1)}%
            </p>
            <p className="text-xs theme-text-tertiary mt-1">
              {results.wins} wins / {results.losses} losses
            </p>
            <p className="text-sm theme-text mt-1">
              {results.sells} total exits
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Portfolio Value Chart */}
      <Card className="bg-white/5 border-white/10">
        <CardHeader>
          <CardTitle className="text-sm theme-text">Portfolio Value Over Time</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={results.capital_history || []}>
              <defs>
                <linearGradient id="valueGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={isProfit ? "#10b981" : "#ef4444"} stopOpacity={0.3}/>
                  <stop offset="95%" stopColor={isProfit ? "#10b981" : "#ef4444"} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} />
              <XAxis 
                dataKey="date" 
                stroke="#4b5563" 
                style={{ fontSize: '10px' }}
                tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              />
              <YAxis 
                stroke="#4b5563" 
                style={{ fontSize: '10px' }}
                tickFormatter={(value) => `${value.toFixed(2)} ${tokenSymbol}`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#111827",
                  border: "1px solid #374151",
                  borderRadius: "6px",
                }}
                formatter={(value) => [`${value.toFixed(4)} ${tokenSymbol}`, 'Portfolio Value']}
                labelFormatter={(label) => new Date(label).toLocaleString()}
              />
              <Area 
                type="monotone" 
                dataKey="value" 
                stroke={isProfit ? "#10b981" : "#ef4444"}
                strokeWidth={2}
                fill="url(#valueGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Drawdown Chart */}
      <Card className="bg-white/5 border-white/10">
        <CardHeader>
          <CardTitle className="text-sm theme-text">Drawdown Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-xs theme-text-tertiary">Max Drawdown</p>
              <p className={`text-2xl font-bold ${getPerformanceColor(100 - results.max_drawdown, { good: 95, ok: 85 })}`}>
                {results.max_drawdown.toFixed(2)}%
              </p>
            </div>
            <AlertCircle className="w-8 h-8 text-orange-500" />
          </div>
          <ResponsiveContainer width="100%" height={150}>
            <AreaChart data={results.drawdown_history || []}>
              <defs>
                <linearGradient id="drawdownGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f97316" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} />
              <XAxis 
                dataKey="date" 
                stroke="#4b5563" 
                style={{ fontSize: '10px' }}
                tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              />
              <YAxis 
                stroke="#4b5563" 
                style={{ fontSize: '10px' }}
                tickFormatter={(value) => `${value.toFixed(0)}%`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#111827",
                  border: "1px solid #374151",
                  borderRadius: "6px",
                }}
                formatter={(value) => [`${value.toFixed(2)}%`, 'Drawdown']}
              />
              <Area 
                type="monotone" 
                dataKey="drawdown" 
                stroke="#f97316"
                strokeWidth={2}
                fill="url(#drawdownGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Advanced Metrics Grid */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-1">
              <BarChart3 className="w-4 h-4 text-purple-500" />
              <span className="text-xs theme-text-tertiary">Total Trades</span>
            </div>
            <p className="text-xl font-bold theme-text">{results.total_trades}</p>
            <p className="text-xs theme-text-tertiary">
              {results.buys} buys / {results.sells} sells
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-1">
              <Zap className="w-4 h-4 text-yellow-500" />
              <span className="text-xs theme-text-tertiary">Sharpe Ratio</span>
            </div>
            <p className={`text-xl font-bold ${getPerformanceColor(results.sharpe_ratio, { good: 1.5, ok: 1 })}`}>
              {results.sharpe_ratio.toFixed(2)}
            </p>
            <p className="text-xs theme-text-tertiary">Risk-adjusted</p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-1">
              <DollarSign className="w-4 h-4 text-green-500" />
              <span className="text-xs theme-text-tertiary">Profit Factor</span>
            </div>
            <p className={`text-xl font-bold ${getPerformanceColor(results.profit_factor || 0, { good: 2, ok: 1.5 })}`}>
              {(results.profit_factor || 0).toFixed(2)}
            </p>
            <p className="text-xs theme-text-tertiary">Gross P/L ratio</p>
          </CardContent>
        </Card>
      </div>

      {/* Trade Analysis */}
      <Card className="bg-white/5 border-white/10">
        <CardHeader>
          <CardTitle className="text-sm theme-text">Trade Analysis</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="theme-text-tertiary">Average Win</span>
            <span className="text-green-500 font-bold">
              +{(results.avg_win || 0).toFixed(4)} {tokenSymbol}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="theme-text-tertiary">Average Loss</span>
            <span className="text-red-500 font-bold">
              {(results.avg_loss || 0).toFixed(4)} {tokenSymbol}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="theme-text-tertiary">Total Fees Paid</span>
            <span className="theme-text">
              {(results.total_fees || 0).toFixed(4)} {tokenSymbol}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="theme-text-tertiary">Trading Frequency</span>
            <span className="theme-text">
              {(results.total_trades / results.days_tested).toFixed(1)} trades/day
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Recent Trades */}
      {results.trades && results.trades.length > 0 && (
        <Card className="bg-white/5 border-white/10">
          <CardHeader>
            <CardTitle className="text-sm theme-text">Trade History (Last 10)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {results.trades.slice(-10).reverse().map((trade, index) => (
                <div key={index} className="flex items-center justify-between text-sm bg-black/20 rounded p-2">
                  <div className="flex items-center gap-2 flex-1">
                    <Badge className={trade.type === 'buy' ? "bg-green-500/20 text-green-300 border-green-500/30" : "bg-red-500/20 text-red-300 border-red-500/30"}>
                      {trade.type}
                    </Badge>
                    <div className="flex-1">
                      <p className="theme-text-tertiary text-xs">{trade.signal}</p>
                      <p className="theme-text text-xs font-mono">
                        {new Date(trade.date).toLocaleDateString()} {new Date(trade.date).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="theme-text font-mono text-xs">
                      {trade.price.toFixed(6)} {tokenSymbol}
                    </p>
                    {trade.profitLoss !== undefined && (
                      <p className={`text-xs font-bold ${trade.profitLoss >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {trade.profitLoss >= 0 ? '+' : ''}{trade.profitLoss.toFixed(4)} {tokenSymbol}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recommendation */}
      <Card className={`${
        results.total_return > 15 && results.win_rate > 65
          ? "bg-green-500/10 border-green-500/30"
          : results.total_return > 5 && results.win_rate > 55
          ? "bg-blue-500/10 border-blue-500/30"
          : results.total_return > 0
          ? "bg-yellow-500/10 border-yellow-500/30"
          : "bg-red-500/10 border-red-500/30"
      }`}>
        <CardContent className="p-4">
          <p className="text-sm font-bold theme-text mb-2">
            {results.total_return > 15 && results.win_rate > 65
              ? "✅ Excellent Strategy"
              : results.total_return > 5 && results.win_rate > 55
              ? "💚 Strong Strategy"
              : results.total_return > 0
              ? "⚠️ Moderate Strategy"
              : "❌ Needs Optimization"}
          </p>
          <p className="text-xs theme-text-secondary">
            {results.total_return > 15 && results.win_rate > 65
              ? "This strategy shows exceptional historical performance with strong risk-adjusted returns. Recommended for activation."
              : results.total_return > 5 && results.win_rate > 55
              ? "Strategy demonstrates solid performance. Consider activating with proper risk management."
              : results.total_return > 0
              ? "Strategy is profitable but shows room for improvement. Consider optimizing parameters or risk settings."
              : "Strategy underperformed in backtesting. Review and adjust parameters significantly before activation."}
          </p>
          {results.max_drawdown > 20 && (
            <p className="text-xs text-orange-400 mt-2">
              ⚠️ High drawdown detected ({results.max_drawdown.toFixed(1)}%). Consider implementing stricter stop-loss rules.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}