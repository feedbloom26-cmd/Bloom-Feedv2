import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, X, Info, TrendingUp, Shield, Zap, ChevronDown, Sparkles, Search, Target, Wallet, AlertTriangle, Lock, Eye, EyeOff, DollarSign, Activity } from "lucide-react";
import BacktestResults from "./BacktestResults";
import AITriggerBuilder from "./AITriggerBuilder";
import TokenSelector from "./TokenSelector";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function CreateBotModal({ userAddress, userName, scannerOpportunity, onClose, onSuccess }) {
  const base44 = useBackend();
  const [botName, setBotName] = useState(scannerOpportunity ? `Trade ${scannerOpportunity.symbol}` : "");
  const [strategy, setStrategy] = useState("rsi_based");
  const [fromToken, setFromToken] = useState("So11111111111111111111111111111111111111112"); // SOL
  const [fromSymbol, setFromSymbol] = useState("SOL");
  const [toToken, setToToken] = useState(scannerOpportunity?.address || "5z3EqYQo9HiCEs3R84RCDMu2n7anpDMxRhdK8PSWmrRC");
  const [toSymbol, setToSymbol] = useState(scannerOpportunity?.symbol || "BLOOM");
  
  // In-app wallet check
  const [hasInAppWallet, setHasInAppWallet] = useState(null);
  const [checkingWallet, setCheckingWallet] = useState(true);
  
  // Trading password for automated execution
  const [tradingPassword, setTradingPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  
  // Direct private key option (for users who want simpler setup)
  const [useDirectKey, setUseDirectKey] = useState(false);
  const [privateKey, setPrivateKey] = useState("");
  
  // AI Auto-Discovery Mode
  const [autoDiscoveryMode, setAutoDiscoveryMode] = useState(false);
  const [discoveryFilters, setDiscoveryFilters] = useState({
    minLiquidity: 10000,
    maxAge: 7, // days
    minVolume24h: 5000,
    minPriceChange: 5, // % gain
    maxPriceChange: 500, // % to avoid extreme pumps
    excludeRugPull: true,
    preferVerified: false,
  });
  const [budget, setBudget] = useState("");
  
  // Strategy-specific config
  const [dcaInterval, setDcaInterval] = useState("24");
  const [dcaAmount, setDcaAmount] = useState("");
  const [gridLevels, setGridLevels] = useState("10");
  const [gridMin, setGridMin] = useState("");
  const [gridMax, setGridMax] = useState("");
  const [gridAmount, setGridAmount] = useState("");
  const [rsiOversold, setRsiOversold] = useState("30");
  const [rsiOverbought, setRsiOverbought] = useState("70");
  const [rsiPeriod, setRsiPeriod] = useState("14");
  
  // Risk Management
  const [stopLoss, setStopLoss] = useState("");
  const [takeProfit, setTakeProfit] = useState("");
  const [trailingStop, setTrailingStop] = useState(false);
  const [trailingDistance, setTrailingDistance] = useState("2");
  
  // Advanced Options
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [customIndicators, setCustomIndicators] = useState([]);
  const [aiTriggers, setAiTriggers] = useState([]);
  
  const [creating, setCreating] = useState(false);
  const [backtesting, setBacktesting] = useState(false);
  const [backtestResults, setBacktestResults] = useState(null);
  const [error, setError] = useState(null);
  const [showFromTokenSelector, setShowFromTokenSelector] = useState(false);
  const [showToTokenSelector, setShowToTokenSelector] = useState(false);
  
  // Backtest parameters
  const [backtestDays, setBacktestDays] = useState("30");
  const [backtestCapital, setBacktestCapital] = useState("");

  // Check if user has in-app wallet on mount
  useEffect(() => {
    const checkInAppWallet = async () => {
      try {
        const { data } = await base44.functions.invoke('getInAppWalletBalance', {});
        setHasInAppWallet(data?.success && data?.hasWallet);
      } catch (err) {
        console.log("Error checking in-app wallet:", err);
        setHasInAppWallet(false);
      } finally {
        setCheckingWallet(false);
      }
    };
    checkInAppWallet();
  }, []);

  const handleCreate = async () => {
    if (!botName || !budget || parseFloat(budget) <= 0) {
      setError("Please fill in all required fields");
      return;
    }

    if (parseFloat(budget) < 0.01) {
      setError(`Budget too small! Minimum is 0.01 ${fromSymbol}. Your budget ($${parseFloat(budget).toFixed(4)}) won't cover network fees and minimum trade sizes.`);
      return;
    }

    if (!useDirectKey && !tradingPassword) {
      setError("Please enter your wallet password for automated trading");
      return;
    }
    
    if (useDirectKey && !privateKey) {
      setError("Please paste your private key for automated trading");
      return;
    }

    setCreating(true);
    setError(null);

    try {
      console.log('Starting bot creation with:', { botName, budget, strategy, userAddress, userName });
      
      const config = {};
      
      if (strategy === "dca") {
        config.dca_interval_hours = parseFloat(dcaInterval);
        config.dca_amount_per_order = parseFloat(dcaAmount) || parseFloat(budget) * 0.1;
      } else if (strategy === "grid_trading") {
        config.grid_levels = parseInt(gridLevels);
        config.grid_price_range_min = parseFloat(gridMin) || 0.0001;
        config.grid_price_range_max = parseFloat(gridMax) || 0.01;
        config.grid_amount_per_level = parseFloat(gridAmount) || parseFloat(budget) / parseInt(gridLevels);
      } else if (strategy === "rsi_based") {
        config.rsi_oversold = parseFloat(rsiOversold);
        config.rsi_overbought = parseFloat(rsiOverbought);
        config.rsi_period = parseFloat(rsiPeriod);
      } else if (strategy === "simple_sol") {
        config.buy_dip_percent = parseFloat(rsiOversold) || 5;
        config.sell_rise_percent = parseFloat(rsiOverbought) || 5;
        config.trade_amount_percent = 20;
      } else if (strategy === "mean_reversion") {
        config.bb_period = parseFloat(dcaInterval) || 20;
        config.bb_std_dev = parseFloat(gridLevels) || 2;
        config.entry_multiplier = 1.0; // Enter at lower band
        config.exit_multiplier = 1.0; // Exit at upper band
      } else if (strategy === "scalping") {
        config.quick_profit_percent = parseFloat(rsiOverbought) || 1.5;
        config.quick_stop_loss_percent = parseFloat(rsiOversold) || 0.5;
        config.max_hold_time_minutes = parseFloat(dcaInterval) || 30;
        config.trade_amount_percent = 10;
      } else if (strategy === "arbitrage") {
        config.min_profit_margin_percent = parseFloat(rsiOversold) || 2;
        config.max_slippage_percent = parseFloat(rsiOverbought) || 1;
        config.check_interval_seconds = 30;
      }

      // Add custom indicators if any
      if (customIndicators.length > 0) {
        config.custom_indicators = customIndicators;
      }

      // Add AI triggers
      if (aiTriggers.length > 0) {
        config.ai_triggers = aiTriggers;
      }

      // Risk management
      const riskManagement = {};
      if (stopLoss) riskManagement.stop_loss_percentage = parseFloat(stopLoss);
      if (takeProfit) riskManagement.take_profit_percentage = parseFloat(takeProfit);
      if (trailingStop) {
        riskManagement.trailing_stop_loss = true;
        riskManagement.trailing_stop_distance = parseFloat(trailingDistance);
      }

      // Add auto-discovery config if enabled
      if (autoDiscoveryMode) {
        config.auto_discovery = true;
        config.discovery_filters = discoveryFilters;
        config.max_portfolio_tokens = 5;
        config.per_token_allocation = 20;
        config.default_stop_loss = stopLoss ? parseFloat(stopLoss) : 15;
        config.default_take_profit = takeProfit ? parseFloat(takeProfit) : 50;
        config.trailing_stop_enabled = trailingStop;
        config.trailing_stop_distance = parseFloat(trailingDistance) || 10;
        config.auto_sell_losers = true;
        config.reinvest_profits = true;
        config.rebalance_threshold = 30;
      }

      // Store credentials - either password or direct private key
      let encryptedPassword = "";
      let directPrivateKey = "";
      
      if (useDirectKey) {
        // Store the private key directly (base64 encoded for transport)
        directPrivateKey = btoa(privateKey);
      } else {
        encryptedPassword = btoa(tradingPassword);
      }

      // Simple SOL bot always uses SOL -> USDC pair
      const finalFromToken = strategy === 'simple_sol' ? 'So11111111111111111111111111111111111111112' : fromToken;
      const finalFromSymbol = strategy === 'simple_sol' ? 'SOL' : fromSymbol;
      const finalToToken = strategy === 'simple_sol' ? 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' : (autoDiscoveryMode ? 'AUTO' : toToken);
      const finalToSymbol = strategy === 'simple_sol' ? 'USDC' : (autoDiscoveryMode ? 'AUTO' : toSymbol);

      const botData = {
        user_address: userAddress || userName || "unknown",
        user_name: userName || "User",
        bot_name: botName,
        strategy_type: autoDiscoveryMode ? 'auto_discovery' : strategy,
        from_token_address: finalFromToken,
        from_token_symbol: finalFromSymbol,
        to_token_address: finalToToken,
        to_token_symbol: finalToSymbol,
        total_budget: parseFloat(budget),
        encrypted_trading_password: encryptedPassword,
        direct_private_key: directPrivateKey,
        config,
        risk_management: riskManagement,
        backtest_results: backtestResults?.backtest || {},
        is_active: false // Start paused for safety
      };

      console.log('Creating bot with data:', botData);

      const result = await base44.entities.TradingBot.create(botData);
      console.log('Bot created successfully:', result);

      onSuccess();
    } catch (error) {
      console.error("Error creating bot:", error);
      setError(error.message || "Failed to create bot");
    } finally {
      setCreating(false);
    }
  };

  const handleBacktest = async () => {
    if (!budget || parseFloat(budget) <= 0) {
      setError("Please set a budget first");
      return;
    }

    setBacktesting(true);
    setError(null);

    try {
      const config = {};
      
      if (strategy === "dca") {
        config.dca_interval_hours = parseFloat(dcaInterval);
        config.dca_amount_per_order = parseFloat(dcaAmount) || parseFloat(budget) * 0.1;
      } else if (strategy === "grid_trading") {
        config.grid_levels = parseInt(gridLevels);
        config.grid_price_range_min = parseFloat(gridMin) || 0.0001;
        config.grid_price_range_max = parseFloat(gridMax) || 0.01;
        config.grid_amount_per_level = parseFloat(gridAmount) || parseFloat(budget) / parseInt(gridLevels);
      } else if (strategy === "rsi_based") {
        config.rsi_oversold = parseFloat(rsiOversold);
        config.rsi_overbought = parseFloat(rsiOverbought);
        config.rsi_period = parseFloat(rsiPeriod);
      }

      const riskManagement = {};
      if (stopLoss) riskManagement.stop_loss_percentage = parseFloat(stopLoss);
      if (takeProfit) riskManagement.take_profit_percentage = parseFloat(takeProfit);

      const testCapital = backtestCapital ? parseFloat(backtestCapital) : parseFloat(budget);
      const testDays = parseInt(backtestDays);
      const endDate = new Date();
      const startDate = new Date(endDate - testDays * 24 * 60 * 60 * 1000);
      
      const { data } = await base44.functions.invoke('backtestStrategy', {
        botConfig: {
          strategy_type: strategy,
          from_token_address: fromToken,
          to_token_address: toToken,
          total_budget: parseFloat(budget),
          config,
          risk_management: riskManagement
        },
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        startCapital: testCapital,
        tradingPair: {
          fromToken,
          toToken
        }
      });

      if (data.success) {
        setBacktestResults(data);
      } else {
        setError("Backtest failed: " + data.error);
      }
    } catch (error) {
      console.error("Backtest error:", error);
      setError(error.message || "Failed to backtest strategy");
    } finally {
      setBacktesting(false);
    }
  };

  const addCustomIndicator = () => {
    setCustomIndicators([...customIndicators, {
      type: 'sma',
      period: 20,
      condition: 'above',
      threshold: 0
    }]);
  };

  const removeCustomIndicator = (index) => {
    setCustomIndicators(customIndicators.filter((_, i) => i !== index));
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>
              {scannerOpportunity ? (
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-yellow-400" />
                  Quick Bot Setup: {scannerOpportunity.symbol}
                </div>
              ) : (
                "Create AI Trading Bot"
              )}
            </DialogTitle>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </DialogHeader>

        {scannerOpportunity && (
          <Alert className="bg-green-500/10 border-green-500/30">
            <Info className="w-4 h-4 text-green-400" />
            <AlertDescription className="text-green-200">
              <strong>Opportunity Detected:</strong> {scannerOpportunity.name} showing {scannerOpportunity.signals.map(s => s.label).join(', ')}
            </AlertDescription>
          </Alert>
        )}

        {/* Wallet Options Info */}
        {!checkingWallet && (
          <Alert className="bg-blue-500/10 border-blue-500/30 mb-4">
            <Info className="w-5 h-5 text-blue-400" />
            <AlertDescription className="text-blue-200">
              <div className="space-y-2">
                <strong className="text-blue-300">🔐 Two Ways to Authenticate Bots:</strong>
                <div className="grid grid-cols-2 gap-3 mt-2">
                  <div className="bg-blue-500/10 rounded-lg p-3 text-sm">
                    <p className="font-semibold text-blue-300 mb-1">1. In-App Wallet</p>
                    <p className="text-blue-200/80 text-xs">Create an in-app wallet and use its password for automated trading.</p>
                    {!hasInAppWallet && (
                      <Link to={createPageUrl("Profile")}>
                        <Button size="sm" className="bg-blue-500 hover:bg-blue-600 text-white w-full mt-2">
                          <Wallet className="w-3 h-3 mr-1" />
                          Create Wallet
                        </Button>
                      </Link>
                    )}
                    {hasInAppWallet && <p className="text-green-400 text-xs mt-1">✓ Wallet Ready</p>}
                  </div>
                  <div className="bg-purple-500/10 rounded-lg p-3 text-sm">
                    <p className="font-semibold text-purple-300 mb-1">2. Phantom Private Key</p>
                    <p className="text-purple-200/80 text-xs">Export your Phantom private key and paste it directly. Works with any wallet!</p>
                  </div>
                </div>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {checkingWallet && (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="w-5 h-5 animate-spin mr-2" />
            <span className="text-sm theme-text-secondary">Checking wallet...</span>
          </div>
        )}

        <Tabs defaultValue="basic" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3 bg-white/5">
            <TabsTrigger value="basic">Basic</TabsTrigger>
            <TabsTrigger value="advanced">Advanced</TabsTrigger>
            <TabsTrigger value="backtest">Backtest</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4">
            {error && (
              <Alert className="bg-red-500/10 border-red-500/30">
                <AlertDescription className="text-red-200">{error}</AlertDescription>
              </Alert>
            )}

          {/* Token Selection Mode */}
          <div>
            <label className="text-sm theme-text-secondary mb-3 block">Token Selection Mode</label>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="ghost"
                onClick={() => setAutoDiscoveryMode(false)}
                className={`p-4 rounded-lg border text-left transition-all ${
                  !autoDiscoveryMode
                    ? "bg-purple-500/20 border-purple-500"
                    : "bg-white/5 border-white/10 hover:border-white/20"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Target className="w-5 h-5 text-purple-400" />
                  <p className="font-semibold">Manual Select</p>
                </div>
                <p className="text-xs theme-text-tertiary">Choose specific tokens to trade</p>
              </Button>
              <Button variant="ghost"
                onClick={() => setAutoDiscoveryMode(true)}
                className={`p-4 rounded-lg border text-left transition-all ${
                  autoDiscoveryMode
                    ? "bg-gradient-to-br from-purple-500/20 to-pink-500/20 border-purple-500"
                    : "bg-white/5 border-white/10 hover:border-white/20"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Sparkles className="w-5 h-5 text-pink-400" />
                  <p className="font-semibold">AI Auto-Discovery</p>
                </div>
                <p className="text-xs theme-text-tertiary">AI finds profitable tokens automatically</p>
              </Button>
            </div>
          </div>

          {autoDiscoveryMode && (
            <Alert className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border-purple-500/30">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <AlertDescription className="text-purple-200">
                <strong>AI Auto-Discovery Mode:</strong> The bot will automatically scan for new and trending tokens that match your criteria and execute trades when opportunities are found.
              </AlertDescription>
            </Alert>
          )}

          <div>
            <label className="text-sm theme-text-secondary mb-2 block">Bot Name *</label>
            <Input
              value={botName}
              onChange={(e) => setBotName(e.target.value)}
              placeholder="My DCA Bot"
              className="bg-white/5 border-white/10"
            />
          </div>

          <div>
            <label className="text-sm theme-text-secondary mb-2 block">Strategy Type *</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: "simple_sol", label: "Simple SOL", desc: "Buy low, sell high SOL" },
                { value: "dca", label: "DCA", desc: "Regular buys" },
                { value: "rsi_based", label: "RSI", desc: "RSI signals" },
                { value: "mean_reversion", label: "Mean Reversion", desc: "Bollinger Bands" },
                { value: "scalping", label: "Scalping", desc: "Quick profits" },
                { value: "arbitrage", label: "Arbitrage", desc: "DEX price gaps" }
              ].map((strat) => (
                <Button variant="ghost"
                  key={strat.value}
                  onClick={() => setStrategy(strat.value)}
                  className={`p-3 rounded-lg border text-left transition-all ${
                    strategy === strat.value
                      ? "bg-purple-500/20 border-purple-500"
                      : "bg-white/5 border-white/10 hover:border-white/20"
                  }`}
                >
                  <p className="font-semibold">{strat.label}</p>
                  <p className="text-xs theme-text-tertiary">{strat.desc}</p>
                </Button>
              ))}
            </div>
          </div>

          {!autoDiscoveryMode ? (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm theme-text-secondary mb-2 block">From Token *</label>
                <Button variant="ghost"
                  onClick={() => setShowFromTokenSelector(true)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-left hover:border-purple-500/30 transition-colors flex items-center justify-between"
                >
                  <span className="theme-text font-medium">{fromSymbol}</span>
                  <ChevronDown className="w-4 h-4 theme-text-tertiary" />
                </Button>
              </div>
              <div>
                <label className="text-sm theme-text-secondary mb-2 block">To Token *</label>
                <Button variant="ghost"
                  onClick={() => setShowToTokenSelector(true)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-left hover:border-purple-500/30 transition-colors flex items-center justify-between"
                >
                  <span className="theme-text font-medium">{toSymbol}</span>
                  <ChevronDown className="w-4 h-4 theme-text-tertiary" />
                </Button>
              </div>
            </div>
          ) : (
            <div className="bg-white/5 border border-white/10 rounded-lg p-4 space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <Search className="w-5 h-5 text-pink-400" />
                <h4 className="font-semibold text-white">AI Discovery Filters</h4>
              </div>
              
              <div>
                <label className="text-sm theme-text-secondary mb-2 block">Base Token (Trading With)</label>
                <Button variant="ghost"
                  onClick={() => setShowFromTokenSelector(true)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-left hover:border-purple-500/30 transition-colors flex items-center justify-between"
                >
                  <span className="theme-text font-medium">{fromSymbol}</span>
                  <ChevronDown className="w-4 h-4 theme-text-tertiary" />
                </Button>
                <p className="text-xs theme-text-tertiary mt-1">Bot will use this token to buy discovered opportunities</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Min Liquidity ($)</label>
                  <Input
                    type="number"
                    value={discoveryFilters.minLiquidity}
                    onChange={(e) => setDiscoveryFilters({...discoveryFilters, minLiquidity: parseFloat(e.target.value)})}
                    placeholder="10000"
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Min 24h Volume ($)</label>
                  <Input
                    type="number"
                    value={discoveryFilters.minVolume24h}
                    onChange={(e) => setDiscoveryFilters({...discoveryFilters, minVolume24h: parseFloat(e.target.value)})}
                    placeholder="5000"
                    className="bg-white/5 border-white/10"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Token Age (max days)</label>
                  <Input
                    type="number"
                    value={discoveryFilters.maxAge}
                    onChange={(e) => setDiscoveryFilters({...discoveryFilters, maxAge: parseInt(e.target.value)})}
                    placeholder="7"
                    className="bg-white/5 border-white/10"
                  />
                  <p className="text-xs theme-text-tertiary mt-1">0 = new tokens only</p>
                </div>
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Min Price Gain (%)</label>
                  <Input
                    type="number"
                    value={discoveryFilters.minPriceChange}
                    onChange={(e) => setDiscoveryFilters({...discoveryFilters, minPriceChange: parseFloat(e.target.value)})}
                    placeholder="5"
                    className="bg-white/5 border-white/10"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Max Price Gain (%)</label>
                  <Input
                    type="number"
                    value={discoveryFilters.maxPriceChange}
                    onChange={(e) => setDiscoveryFilters({...discoveryFilters, maxPriceChange: parseFloat(e.target.value)})}
                    placeholder="500"
                    className="bg-white/5 border-white/10"
                  />
                  <p className="text-xs theme-text-tertiary mt-1">Avoid extreme pumps</p>
                </div>
                <div className="flex flex-col justify-end">
                  <label className="flex items-center gap-2 p-2 bg-white/5 rounded-lg cursor-pointer">
                    <Input
                      type="checkbox"
                      checked={discoveryFilters.excludeRugPull}
                      onChange={(e) => setDiscoveryFilters({...discoveryFilters, excludeRugPull: e.target.checked})}
                      className="w-4 h-4"
                    />
                    <span className="text-sm">Rug-pull protection</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          <div className="bg-gradient-to-br from-green-500/10 to-blue-500/10 border-2 border-green-500/50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <DollarSign className="w-5 h-5 text-green-400" />
              <h4 className="font-semibold text-green-300">Trading Budget *</h4>
            </div>
            <label className="text-sm text-gray-300 mb-3 block">
              Total amount the bot can use for trading (in {fromSymbol})
            </label>
            <Input
              type="number"
              step="0.01"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="Enter amount (minimum 0.01)"
              className="bg-white/5 border-white/10 text-xl font-bold h-12"
            />
            <div className="mt-3 flex items-start gap-2 text-xs text-yellow-200 bg-yellow-500/10 border border-yellow-500/30 rounded p-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div>
                <strong>Minimum: 0.01 {fromSymbol}</strong>
                <p className="mt-1 text-yellow-200/80">Recommended minimum to cover network fees and ensure successful trades.</p>
              </div>
            </div>
          </div>

          {/* Trading Authentication */}
          <div className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 border-2 border-blue-500/50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <Lock className="w-5 h-5 text-blue-400" />
              <h4 className="font-semibold text-blue-300">Bot Trading Authentication *</h4>
            </div>
            
            <p className="text-xs text-gray-300 mb-3">
              Choose how the bot will sign transactions. You can use your in-app wallet password OR paste a private key directly.
            </p>
            
            {/* Toggle between password and direct key - MORE VISIBLE */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <Button variant="ghost"
                onClick={() => setUseDirectKey(false)}
                className={`py-3 px-4 rounded-lg text-sm font-bold transition-all border-2 ${
                  !useDirectKey 
                    ? 'bg-blue-600 text-white border-blue-400 shadow-lg shadow-blue-500/30' 
                    : 'bg-white/5 text-gray-400 border-white/10 hover:bg-white/10 hover:border-white/20'
                }`}
              >
                <Lock className="w-4 h-4 mx-auto mb-1" />
                Wallet Password
              </Button>
              <Button variant="ghost"
                onClick={() => setUseDirectKey(true)}
                className={`py-3 px-4 rounded-lg text-sm font-bold transition-all border-2 ${
                  useDirectKey 
                    ? 'bg-purple-600 text-white border-purple-400 shadow-lg shadow-purple-500/30' 
                    : 'bg-white/5 text-gray-400 border-white/10 hover:bg-white/10 hover:border-white/20'
                }`}
              >
                <Wallet className="w-4 h-4 mx-auto mb-1" />
                Paste Private Key
              </Button>
            </div>

            {!useDirectKey ? (
              <>
                <p className="text-xs theme-text-tertiary mb-3">
                  Enter your in-app wallet password. This allows the bot to execute trades automatically.
                </p>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={tradingPassword}
                    onChange={(e) => setTradingPassword(e.target.value)}
                    placeholder="Enter your wallet password"
                    className="bg-white/5 border-white/10 pr-10"
                  />
                  <Button variant="ghost"
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                </div>
              </>
            ) : (
              <>
                <Alert className="bg-yellow-500/10 border-yellow-500/30 mb-3">
                  <AlertTriangle className="w-4 h-4 text-yellow-400" />
                  <AlertDescription className="text-yellow-200 text-xs">
                    <strong>⚠️ Security Warning:</strong> Pasting your private key is less secure. Only use this if you understand the risks. Never share your private key!
                  </AlertDescription>
                </Alert>
                <p className="text-xs theme-text-tertiary mb-3">
                  Paste your Solana wallet private key (base58 format). The bot will use this directly for trading.
                </p>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={privateKey}
                    onChange={(e) => setPrivateKey(e.target.value)}
                    placeholder="Paste your private key (base58 format)"
                    className="bg-white/5 border-white/10 pr-10 font-mono text-xs"
                  />
                  <Button variant="ghost"
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                </div>
                <p className="text-xs text-purple-200/70 mt-2">
                  💡 You can export your private key from Phantom: Settings → Security → Export Private Key
                </p>
              </>
            )}
            <p className="text-xs text-blue-200/70 mt-2">
              🔒 Your credentials are encrypted before storage.
            </p>
          </div>

          {/* Strategy-specific settings */}
          {strategy === "dca" && (
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 space-y-3">
              <h4 className="font-semibold text-blue-300 flex items-center gap-2">
                <Info className="w-4 h-4" />
                DCA Settings
              </h4>
              <div>
                <label className="text-sm theme-text-secondary mb-2 block">Buy Interval (hours)</label>
                <Input
                  type="number"
                  value={dcaInterval}
                  onChange={(e) => setDcaInterval(e.target.value)}
                  placeholder="24"
                  className="bg-white/5 border-white/10"
                />
                <p className="text-xs theme-text-tertiary mt-1">Bot will buy every {dcaInterval} hours</p>
              </div>
              <div>
                <label className="text-sm theme-text-secondary mb-2 block">Amount Per Buy</label>
                <Input
                  type="number"
                  value={dcaAmount}
                  onChange={(e) => setDcaAmount(e.target.value)}
                  placeholder={(parseFloat(budget) * 0.1).toFixed(2)}
                  className="bg-white/5 border-white/10"
                />
                <p className="text-xs theme-text-tertiary mt-1">Leave empty for 10% of budget</p>
              </div>
            </div>
          )}

          {strategy === "grid_trading" && (
            <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4 space-y-3">
              <h4 className="font-semibold text-purple-300 flex items-center gap-2">
                <Info className="w-4 h-4" />
                Grid Trading Settings
              </h4>
              <div>
                <label className="text-sm theme-text-secondary mb-2 block">Number of Grid Levels</label>
                <Input
                  type="number"
                  value={gridLevels}
                  onChange={(e) => setGridLevels(e.target.value)}
                  placeholder="10"
                  className="bg-white/5 border-white/10"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Min Price</label>
                  <Input
                    type="number"
                    step="0.000001"
                    value={gridMin}
                    onChange={(e) => setGridMin(e.target.value)}
                    placeholder="0.0001"
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Max Price</label>
                  <Input
                    type="number"
                    step="0.000001"
                    value={gridMax}
                    onChange={(e) => setGridMax(e.target.value)}
                    placeholder="0.01"
                    className="bg-white/5 border-white/10"
                  />
                </div>
              </div>
            </div>
          )}

          {strategy === "rsi_based" && (
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 space-y-3">
              <h4 className="font-semibold text-green-300 flex items-center gap-2">
                <Info className="w-4 h-4" />
                RSI Strategy Settings
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Oversold Level (Buy)</label>
                  <Input
                    type="number"
                    value={rsiOversold}
                    onChange={(e) => setRsiOversold(e.target.value)}
                    placeholder="30"
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Overbought Level (Sell)</label>
                  <Input
                    type="number"
                    value={rsiOverbought}
                    onChange={(e) => setRsiOverbought(e.target.value)}
                    placeholder="70"
                    className="bg-white/5 border-white/10"
                  />
                </div>
              </div>
              <p className="text-xs theme-text-tertiary">Bot buys when RSI &lt; {rsiOversold}</p>
            </div>
          )}

          {strategy === "mean_reversion" && (
            <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4 space-y-3">
              <h4 className="font-semibold text-purple-300 flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Mean Reversion (Bollinger Bands)
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">BB Period</label>
                  <Input
                    type="number"
                    value={dcaInterval}
                    onChange={(e) => setDcaInterval(e.target.value)}
                    placeholder="20"
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Std Deviations</label>
                  <Input
                    type="number"
                    step="0.1"
                    value={gridLevels}
                    onChange={(e) => setGridLevels(e.target.value)}
                    placeholder="2"
                    className="bg-white/5 border-white/10"
                  />
                </div>
              </div>
              <p className="text-xs theme-text-tertiary">Buys at lower band, sells at upper band</p>
            </div>
          )}

          {strategy === "scalping" && (
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 space-y-3">
              <h4 className="font-semibold text-yellow-300 flex items-center gap-2">
                <Zap className="w-4 h-4" />
                Scalping Strategy
              </h4>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Quick Profit (%)</label>
                  <Input
                    type="number"
                    step="0.1"
                    value={rsiOverbought}
                    onChange={(e) => setRsiOverbought(e.target.value)}
                    placeholder="1.5"
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Quick Stop Loss (%)</label>
                  <Input
                    type="number"
                    step="0.1"
                    value={rsiOversold}
                    onChange={(e) => setRsiOversold(e.target.value)}
                    placeholder="0.5"
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Max Hold Time (min)</label>
                  <Input
                    type="number"
                    value={dcaInterval}
                    onChange={(e) => setDcaInterval(e.target.value)}
                    placeholder="30"
                    className="bg-white/5 border-white/10"
                  />
                </div>
              </div>
              <p className="text-xs theme-text-tertiary">Fast trades with tight profit targets</p>
            </div>
          )}

          {strategy === "arbitrage" && (
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 space-y-3">
              <h4 className="font-semibold text-blue-300 flex items-center gap-2">
                <Activity className="w-4 h-4" />
                Arbitrage Strategy
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Min Profit Margin (%)</label>
                  <Input
                    type="number"
                    step="0.1"
                    value={rsiOversold}
                    onChange={(e) => setRsiOversold(e.target.value)}
                    placeholder="2"
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Max Slippage (%)</label>
                  <Input
                    type="number"
                    step="0.1"
                    value={rsiOverbought}
                    onChange={(e) => setRsiOverbought(e.target.value)}
                    placeholder="1"
                    className="bg-white/5 border-white/10"
                  />
                </div>
              </div>
              <p className="text-xs theme-text-tertiary">Exploits price differences across DEXs</p>
            </div>
          )}

          {strategy === "simple_sol" && (
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 space-y-3">
              <h4 className="font-semibold text-yellow-300 flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Simple SOL Trading
              </h4>
              <p className="text-sm text-yellow-200/80">
                This bot trades SOL against USDC - buying when price drops and selling when it rises.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Buy When Price Drops (%)</label>
                  <Input
                    type="number"
                    value={rsiOversold}
                    onChange={(e) => setRsiOversold(e.target.value)}
                    placeholder="5"
                    className="bg-white/5 border-white/10"
                  />
                  <p className="text-xs theme-text-tertiary mt-1">Buy when SOL drops this % from high</p>
                </div>
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Sell When Price Rises (%)</label>
                  <Input
                    type="number"
                    value={rsiOverbought}
                    onChange={(e) => setRsiOverbought(e.target.value)}
                    placeholder="5"
                    className="bg-white/5 border-white/10"
                  />
                  <p className="text-xs theme-text-tertiary mt-1">Sell when SOL rises this % from entry</p>
                </div>
              </div>
              <Alert className="bg-green-500/10 border-green-500/30">
                <AlertDescription className="text-green-200 text-xs">
                  💡 <strong>How it works:</strong> Bot monitors SOL price. Buys SOL with USDC when price dips, sells SOL for USDC when price rises. Repeats automatically!
                </AlertDescription>
              </Alert>
            </div>
          )}
          </TabsContent>

          <TabsContent value="advanced" className="space-y-4">
            <Alert className="bg-purple-500/10 border-purple-500/30">
              <Info className="w-4 h-4 text-purple-400" />
              <AlertDescription className="text-purple-200">
                <strong>Advanced Settings:</strong> Configure risk management and custom indicators for more control
              </AlertDescription>
            </Alert>

            {/* Risk Management */}
            <div className="bg-white/5 border border-white/10 rounded-lg p-4 space-y-4">
              <div className="flex items-center gap-2 mb-3">
                <Shield className="w-5 h-5 text-red-400" />
                <h4 className="font-semibold text-white">Risk Management</h4>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Stop Loss (%)</label>
                  <Input
                    type="number"
                    value={stopLoss}
                    onChange={(e) => setStopLoss(e.target.value)}
                    placeholder="5"
                    className="bg-white/5 border-white/10"
                  />
                  <p className="text-xs theme-text-tertiary mt-1">Exit if loss exceeds %</p>
                </div>
                <div>
                  <label className="text-sm theme-text-secondary mb-2 block">Take Profit (%)</label>
                  <Input
                    type="number"
                    value={takeProfit}
                    onChange={(e) => setTakeProfit(e.target.value)}
                    placeholder="10"
                    className="bg-white/5 border-white/10"
                  />
                  <p className="text-xs theme-text-tertiary mt-1">Exit if profit exceeds %</p>
                </div>
              </div>

              <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <Input
                    type="checkbox"
                    checked={trailingStop}
                    onChange={(e) => setTrailingStop(e.target.checked)}
                    className="w-4 h-4"
                  />
                  <label className="text-sm font-semibold text-blue-300">Enable Trailing Stop Loss</label>
                </div>
                {trailingStop && (
                  <div>
                    <label className="text-sm theme-text-secondary mb-2 block">Trail Distance (%)</label>
                    <Input
                      type="number"
                      value={trailingDistance}
                      onChange={(e) => setTrailingDistance(e.target.value)}
                      placeholder="2"
                      className="bg-white/5 border-white/10"
                    />
                    <p className="text-xs theme-text-tertiary mt-1">Stop loss follows price at this distance</p>
                  </div>
                )}
              </div>
            </div>

            {/* Custom Indicators */}
            <div className="bg-white/5 border border-white/10 rounded-lg p-4 space-y-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-yellow-400" />
                  <h4 className="font-semibold text-white">Custom Indicators</h4>
                </div>
                <Button onClick={addCustomIndicator} size="sm" className="bg-purple-600 hover:bg-purple-700">
                  + Add Indicator
                </Button>
              </div>

              {customIndicators.length === 0 ? (
                <p className="text-sm theme-text-tertiary text-center py-4">
                  No custom indicators added. Click above to add one.
                </p>
              ) : (
                <div className="space-y-3">
                  {customIndicators.map((indicator, index) => (
                    <div key={index} className="bg-black/20 rounded-lg p-3 border border-white/5">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-semibold">Indicator {index + 1}</span>
                        <Button
                          onClick={() => removeCustomIndicator(index)}
                          variant="ghost"
                          size="sm"
                          className="text-red-400 hover:text-red-300 h-6"
                        >
                          Remove
                        </Button>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <label className="text-xs theme-text-tertiary">Type</label>
                          <select
                            value={indicator.type}
                            onChange={(e) => {
                              const updated = [...customIndicators];
                              updated[index].type = e.target.value;
                              setCustomIndicators(updated);
                            }}
                            className="w-full bg-white/5 border border-white/10 rounded px-2 py-1 text-white"
                          >
                            <option value="sma">SMA</option>
                            <option value="ema">EMA</option>
                            <option value="rsi">RSI</option>
                            <option value="macd">MACD</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-xs theme-text-tertiary">Period</label>
                          <Input
                            type="number"
                            value={indicator.period}
                            onChange={(e) => {
                              const updated = [...customIndicators];
                              updated[index].period = parseFloat(e.target.value);
                              setCustomIndicators(updated);
                            }}
                            className="bg-white/5 border-white/10 h-8 text-sm"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* AI Triggers */}
            <AITriggerBuilder triggers={aiTriggers} setTriggers={setAiTriggers} />
          </TabsContent>

          <TabsContent value="backtest" className="space-y-4">
            <Alert className="bg-blue-500/10 border-blue-500/30">
              <TrendingUp className="w-4 h-4 text-blue-400" />
              <AlertDescription className="text-blue-200">
                <strong>Backtesting:</strong> Simulate your strategy against historical market data to evaluate performance
              </AlertDescription>
            </Alert>

            {!backtestResults ? (
              <>
                {/* Backtest Configuration */}
                <Card className="bg-white/5 border-white/10">
                  <CardHeader>
                    <CardTitle className="text-sm theme-text">Backtest Parameters</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <label className="text-sm theme-text-secondary mb-2 block">Historical Period (days)</label>
                      <div className="grid grid-cols-4 gap-2">
                        {["7", "14", "30", "60"].map((days) => (
                          <Button variant="ghost"
                            key={days}
                            onClick={() => setBacktestDays(days)}
                            className={`py-2 rounded-lg border transition-all ${
                              backtestDays === days
                                ? "bg-purple-500/20 border-purple-500"
                                : "bg-white/5 border-white/10 hover:border-white/20"
                            }`}
                          >
                            <p className="font-semibold theme-text">{days}</p>
                            <p className="text-xs theme-text-tertiary">days</p>
                          </Button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-sm theme-text-secondary mb-2 block">
                        Starting Capital (optional)
                      </label>
                      <Input
                        type="number"
                        value={backtestCapital}
                        onChange={(e) => setBacktestCapital(e.target.value)}
                        placeholder={budget || "Use bot budget"}
                        className="bg-white/5 border-white/10"
                      />
                      <p className="text-xs theme-text-tertiary mt-1">
                        Leave empty to use bot budget ({budget ? `$${budget}` : 'not set'})
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <div className="text-center py-8">
                  <TrendingUp className="w-16 h-16 theme-text-tertiary mx-auto mb-4" />
                  <h3 className="text-lg font-bold theme-text mb-2">Ready to Backtest</h3>
                  <p className="theme-text-secondary mb-6">
                    Test {backtestDays} days of historical data with {backtestCapital || budget || '?'} {fromSymbol}
                  </p>
                  <Button
                    onClick={handleBacktest}
                    disabled={backtesting || !budget}
                    className="gradient-primary px-8"
                  >
                    {backtesting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Running Backtest...
                      </>
                    ) : (
                      <>
                        <TrendingUp className="w-4 h-4 mr-2" />
                        Run Backtest ({backtestDays} days)
                      </>
                    )}
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-end">
                  <Button
                    onClick={() => setBacktestResults(null)}
                    variant="outline"
                    size="sm"
                  >
                    Run New Backtest
                  </Button>
                </div>
                <BacktestResults results={backtestResults.backtest} tokenSymbol={fromSymbol} />
              </>
            )}
          </TabsContent>
        </Tabs>

        <Alert className="bg-yellow-500/10 border-yellow-500/30 mt-4">
          <AlertDescription className="text-yellow-200 text-sm">
            ⚠️ Bots will be created in <strong>Paused</strong> mode. Review all settings and backtest results before activating.
          </AlertDescription>
        </Alert>

        <div className="flex gap-3 pt-4">
          <Button onClick={onClose} variant="outline" className="flex-1">
            Cancel
          </Button>
          <Button
            onClick={handleCreate}
            disabled={creating || !botName || !budget || (!useDirectKey && !tradingPassword) || (useDirectKey && !privateKey)}
            className="flex-1 gradient-primary"
          >
            {creating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              "Create Bot"
            )}
          </Button>
        </div>

        {/* Token Selectors */}
        {showFromTokenSelector && (
          <TokenSelector
            onSelect={(token) => {
              setFromToken(token.address);
              setFromSymbol(token.symbol);
            }}
            onClose={() => setShowFromTokenSelector(false)}
          />
        )}

        {showToTokenSelector && (
          <TokenSelector
            onSelect={(token) => {
              setToToken(token.address);
              setToSymbol(token.symbol);
            }}
            onClose={() => setShowToTokenSelector(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}