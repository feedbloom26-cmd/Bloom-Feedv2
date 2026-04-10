import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useBackend } from "@/hooks/useBackend";
import { AlertTriangle, CheckCircle, XCircle, Loader2, RefreshCw, Clock, Wallet, Key } from "lucide-react";

export default function BotExecutionDebug({ bot }) {
  const base44 = useBackend();
  const [debugInfo, setDebugInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);

  const checkBotStatus = async () => {
    setLoading(true);
    try {
      // Get wallet balance - try in-app wallet first
      let walletBalance = 0;
      try {
        const inAppBalanceData = await base44.functions.invoke('getInAppWalletBalance', {});
        walletBalance = inAppBalanceData?.data?.solBalance || 0;
        console.log('In-app wallet balance:', walletBalance);
      } catch (balErr) {
        console.log('Could not fetch in-app balance:', balErr?.message);
      }

      // Check bot credentials
      const hasPassword = !!bot.encrypted_trading_password;
      const hasPrivateKey = !!bot.direct_private_key;

      // Get discovered tokens if auto-discovery bot
      const discoveredTokens = bot.discovered_tokens || [];
      const activePositions = discoveredTokens.filter(t => t.status === 'bought');

      const info = {
        balance: walletBalance,
        hasCredentials: hasPassword || hasPrivateKey,
        credentialType: hasPrivateKey ? 'Private Key' : hasPassword ? 'Password' : 'None',
        budgetAvailable: (bot.total_budget || 0) - (bot.budget_spent || 0),
        activePositions: activePositions.length,
        maxPositions: bot.config?.max_portfolio_tokens || 5,
        discoveredCount: discoveredTokens.length,
        lastExecution: bot.last_execution_date,
        totalTrades: bot.total_trades || 0,
      };

      setDebugInfo(info);
      setLastUpdate(new Date());
    } catch (error) {
      console.error('Debug check failed:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkBotStatus();
    const interval = setInterval(checkBotStatus, 30000); // Check every 30s
    return () => clearInterval(interval);
  }, [bot.id]);

  if (!debugInfo) {
    return (
      <Card className="theme-card border-white/10">
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin theme-text-tertiary" />
        </CardContent>
      </Card>
    );
  }

  const issues = [];
  
  // Check for issues
  if (debugInfo.balance < 0.003) {
    issues.push({
      severity: 'critical',
      message: `Insufficient wallet balance: ${debugInfo.balance.toFixed(4)} SOL (need at least 0.003 SOL = ~$0.60)`,
      fix: 'Add more SOL to your wallet'
    });
  }

  if (!debugInfo.hasCredentials) {
    issues.push({
      severity: 'critical',
      message: 'No trading credentials configured',
      fix: 'Edit bot and set a trading password or import private key'
    });
  }

  if (debugInfo.budgetAvailable < 0.003) {
    issues.push({
      severity: 'warning',
      message: `Low available budget: ${debugInfo.budgetAvailable.toFixed(4)} SOL`,
      fix: 'Increase bot budget or wait for positions to close'
    });
  }

  if (bot.strategy_type === 'auto_discovery' && debugInfo.activePositions >= debugInfo.maxPositions) {
    issues.push({
      severity: 'info',
      message: 'Portfolio full - bot is monitoring positions',
      fix: 'Positions will auto-sell when targets hit'
    });
  }

  if (debugInfo.totalTrades === 0 && debugInfo.lastExecution) {
    const hoursSinceLastRun = (new Date() - new Date(debugInfo.lastExecution)) / (1000 * 60 * 60);
    if (hoursSinceLastRun < 1) {
      issues.push({
        severity: 'info',
        message: 'Bot is scanning but finding no trading opportunities',
        fix: 'Lower discovery filters or wait for better market conditions'
      });
    }
  }

  return (
    <Card className="theme-card border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg theme-text flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-400" />
            Bot Diagnostic
          </CardTitle>
          <div className="flex items-center gap-2">
            {lastUpdate && (
              <span className="text-xs theme-text-tertiary">
                Updated {lastUpdate.toLocaleTimeString()}
              </span>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={checkBotStatus}
              disabled={loading}
              className="border-white/20"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Status Overview */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white/5 rounded-lg p-3 border border-white/10">
            <div className="flex items-center gap-2 mb-1">
              <Wallet className="w-4 h-4 theme-text-tertiary" />
              <span className="text-xs theme-text-tertiary">Wallet Balance</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold theme-text">
                {debugInfo.balance.toFixed(4)} SOL
              </span>
              {debugInfo.balance >= 0.003 ? (
                <CheckCircle className="w-4 h-4 text-green-400" />
              ) : (
                <XCircle className="w-4 h-4 text-red-400" />
              )}
            </div>
          </div>

          <div className="bg-white/5 rounded-lg p-3 border border-white/10">
            <div className="flex items-center gap-2 mb-1">
              <Key className="w-4 h-4 theme-text-tertiary" />
              <span className="text-xs theme-text-tertiary">Credentials</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold theme-text">
                {debugInfo.credentialType}
              </span>
              {debugInfo.hasCredentials ? (
                <CheckCircle className="w-4 h-4 text-green-400" />
              ) : (
                <XCircle className="w-4 h-4 text-red-400" />
              )}
            </div>
          </div>

          <div className="bg-white/5 rounded-lg p-3 border border-white/10">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="w-4 h-4 theme-text-tertiary" />
              <span className="text-xs theme-text-tertiary">Last Execution</span>
            </div>
            <span className="text-sm theme-text">
              {debugInfo.lastExecution 
                ? new Date(debugInfo.lastExecution).toLocaleTimeString()
                : 'Never'}
            </span>
          </div>

          <div className="bg-white/5 rounded-lg p-3 border border-white/10">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs theme-text-tertiary">Total Trades</span>
            </div>
            <span className="text-lg font-bold theme-text">
              {debugInfo.totalTrades}
            </span>
          </div>
        </div>

        {/* Issues & Fixes */}
        {issues.length > 0 ? (
          <div className="space-y-2">
            <h4 className="text-sm font-semibold theme-text">Issues Found:</h4>
            {issues.map((issue, i) => (
              <Alert 
                key={i} 
                className={
                  issue.severity === 'critical' 
                    ? 'bg-red-500/10 border-red-500/30' 
                    : issue.severity === 'warning'
                    ? 'bg-yellow-500/10 border-yellow-500/30'
                    : 'bg-blue-500/10 border-blue-500/30'
                }
              >
                <AlertDescription className="text-sm">
                  <div className="flex items-start gap-2">
                    {issue.severity === 'critical' ? (
                      <XCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                    ) : issue.severity === 'warning' ? (
                      <AlertTriangle className="w-4 h-4 text-yellow-400 flex-shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-semibold theme-text">{issue.message}</p>
                      <p className="text-xs theme-text-tertiary mt-1">
                        💡 Fix: {issue.fix}
                      </p>
                    </div>
                  </div>
                </AlertDescription>
              </Alert>
            ))}
          </div>
        ) : (
          <Alert className="bg-green-500/10 border-green-500/30">
            <CheckCircle className="w-4 h-4 text-green-400" />
            <AlertDescription className="text-green-200">
              <strong>Bot is healthy!</strong> All checks passed. If not trading, it may be waiting for better opportunities.
            </AlertDescription>
          </Alert>
        )}

        {/* Auto-discovery specific info */}
        {bot.strategy_type === 'auto_discovery' && (
          <div className="bg-purple-500/10 rounded-lg p-3 border border-purple-500/30">
            <h4 className="text-sm font-semibold text-purple-300 mb-2">Portfolio Status</h4>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <span className="theme-text-tertiary">Active Positions:</span>
                <span className="ml-2 font-bold theme-text">{debugInfo.activePositions}/{debugInfo.maxPositions}</span>
              </div>
              <div>
                <span className="theme-text-tertiary">Discovered:</span>
                <span className="ml-2 font-bold theme-text">{debugInfo.discoveredCount}</span>
              </div>
              <div>
                <span className="theme-text-tertiary">Available Budget:</span>
                <span className="ml-2 font-bold theme-text">{debugInfo.budgetAvailable.toFixed(4)} SOL</span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}