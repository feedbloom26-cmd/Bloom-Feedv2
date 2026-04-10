import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, TrendingUp, Activity, DollarSign } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";

export default function BotPerformance({ bots, trades, loading }) {
  if (loading) {
    return (
      <div className="text-center py-12">
        <Loader2 className="w-8 h-8 animate-spin mx-auto theme-text-tertiary" />
      </div>
    );
  }

  // Aggregate performance data
  const botStats = bots.map(bot => ({
    name: bot.bot_name,
    trades: bot.total_trades || 0,
    spent: bot.budget_spent || 0,
    budget: bot.total_budget || 0,
    utilization: ((bot.budget_spent / bot.total_budget) * 100).toFixed(1)
  }));

  // Trading activity over time (last 7 days)
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    
    const dayTrades = trades.filter(t => 
      t.execution_date && t.execution_date.startsWith(dateStr)
    ).length;
    
    last7Days.push({
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      trades: dayTrades
    });
  }

  return (
    <div className="space-y-6">
      {/* Bot Budget Utilization */}
      <Card className="theme-card border-white/10">
        <CardHeader>
          <CardTitle className="theme-text flex items-center gap-2">
            <DollarSign className="w-5 h-5" />
            Budget Utilization by Bot
          </CardTitle>
        </CardHeader>
        <CardContent>
          {botStats.length === 0 ? (
            <p className="text-center theme-text-secondary py-8">No data available</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={botStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} />
                <XAxis dataKey="name" stroke="#9ca3af" style={{ fontSize: '12px' }} />
                <YAxis stroke="#9ca3af" style={{ fontSize: '12px' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#111827",
                    border: "1px solid #374151",
                    borderRadius: "8px"
                  }}
                  formatter={(value) => `${value}%`}
                />
                <Bar dataKey="utilization" fill="#a855f7" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Trading Activity */}
      <Card className="theme-card border-white/10">
        <CardHeader>
          <CardTitle className="theme-text flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Trading Activity (Last 7 Days)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={last7Days}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} />
              <XAxis dataKey="date" stroke="#9ca3af" style={{ fontSize: '12px' }} />
              <YAxis stroke="#9ca3af" style={{ fontSize: '12px' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#111827",
                  border: "1px solid #374151",
                  borderRadius: "8px"
                }}
              />
              <Line 
                type="monotone" 
                dataKey="trades" 
                stroke="#10b981" 
                strokeWidth={2}
                dot={{ fill: '#10b981', r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Performance Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="theme-card border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-2">
              <TrendingUp className="w-8 h-8 text-green-500" />
              <div>
                <p className="text-sm theme-text-tertiary">Total Trades</p>
                <p className="text-2xl font-bold theme-text">
                  {trades.filter(t => t.status === 'executed').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="theme-card border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-2">
              <Activity className="w-8 h-8 text-blue-500" />
              <div>
                <p className="text-sm theme-text-tertiary">Avg Trades/Day</p>
                <p className="text-2xl font-bold theme-text">
                  {(trades.length / 7).toFixed(1)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="theme-card border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-2">
              <DollarSign className="w-8 h-8 text-purple-500" />
              <div>
                <p className="text-sm theme-text-tertiary">Success Rate</p>
                <p className="text-2xl font-bold text-green-500">
                  {trades.length > 0 
                    ? ((trades.filter(t => t.status === 'executed').length / trades.length) * 100).toFixed(0)
                    : 0}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}