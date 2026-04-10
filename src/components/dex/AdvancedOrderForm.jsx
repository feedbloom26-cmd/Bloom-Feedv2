import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBackend } from "@/hooks/useBackend";
import { Shield, TrendingUp, AlertCircle, CheckCircle, Target } from "lucide-react";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";

export default function AdvancedOrderForm({ 
  fromToken, 
  toToken, 
  fromAmount, 
  setFromAmount,
  currentPrice 
}) {
  const base44 = useBackend();
  const [orderType, setOrderType] = useState("stop_loss");
  const [triggerPrice, setTriggerPrice] = useState("");
  const [expiresIn, setExpiresIn] = useState("72");
  const [slippage, setSlippage] = useState(0.5);
  const [creating, setCreating] = useState(false);
  const [result, setResult] = useState(null);
  const { publicKey } = useSolanaWallet();
  const [user, setUser] = useState(null);

  React.useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    } catch (error) {
      setUser(null);
    }
  };

  const expectedOutput = fromAmount && triggerPrice ? parseFloat(fromAmount) * parseFloat(triggerPrice) : 0;
  const priceDifference = currentPrice && triggerPrice ? ((parseFloat(triggerPrice) - currentPrice) / currentPrice) * 100 : 0;
  const platformFee = expectedOutput * 0.001;

  // Determine trigger condition based on order type
  const triggerCondition = orderType === "stop_loss" ? "below" : "above";

  const handleCreateOrder = async () => {
    if (!fromAmount || !triggerPrice || !fromToken || !toToken) {
      alert("Please fill in all fields");
      return;
    }

    const orderTypeLabel = orderType === "stop_loss" ? "Stop-Loss" : "Take-Profit";
    const conditionLabel = triggerCondition === "below" ? "falls below" : "rises above";

    const confirmed = window.confirm(
      `🎯 Create ${orderTypeLabel} Order\n\n` +
      `When: ${fromToken.symbol} price ${conditionLabel} $${parseFloat(triggerPrice).toFixed(6)}\n` +
      `Sell: ${fromAmount} ${fromToken.symbol}\n` +
      `Expected: ~${expectedOutput.toFixed(6)} ${toToken.symbol}\n` +
      `Current Price: $${currentPrice.toFixed(6)}\n` +
      `Trigger ${priceDifference > 0 ? 'above' : 'below'} current: ${Math.abs(priceDifference).toFixed(2)}%\n` +
      `Slippage: ${slippage}%\n` +
      `Platform Fee: ~${platformFee.toFixed(6)} ${toToken.symbol} (0.1%)\n` +
      `Expires: ${expiresIn} hours\n\n` +
      `Continue?`
    );

    if (!confirmed) return;

    setCreating(true);
    setResult(null);

    try {
      await base44.entities.AdvancedOrder.create({
        user_address: user?.wallet_address || 'unknown',
        user_name: user?.full_name || 'Unknown',
        order_type: orderType,
        from_token_address: fromToken.address,
        from_token_symbol: fromToken.symbol,
        to_token_address: toToken.address,
        to_token_symbol: toToken.symbol,
        from_amount: parseFloat(fromAmount),
        trigger_price: parseFloat(triggerPrice),
        trigger_condition: triggerCondition,
        min_output_amount: expectedOutput,
        slippage_bps: Math.floor(slippage * 100),
        expires_at: new Date(Date.now() + parseInt(expiresIn) * 60 * 60 * 1000).toISOString()
      });

      setResult({ 
        success: true, 
        message: `${orderTypeLabel} order created! Will execute when price ${conditionLabel} $${parseFloat(triggerPrice).toFixed(6)}` 
      });
      setFromAmount("");
      setTriggerPrice("");
    } catch (error) {
      setResult({ success: false, error: error.message });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Order Type Selector */}
      <div className="grid grid-cols-2 gap-3">
        <Button
          onClick={() => setOrderType("stop_loss")}
          variant={orderType === "stop_loss" ? "default" : "outline"}
          size="sm"
          className={`h-10 ${
            orderType === "stop_loss" 
              ? "bg-red-600 hover:bg-red-700 text-white" 
              : "border-red-500/30 hover:bg-red-500/10 text-red-400"
          }`}
        >
          <Shield className="w-4 h-4 mr-2" />
          <span className="font-semibold">Stop-Loss</span>
        </Button>
        <Button
          onClick={() => setOrderType("take_profit")}
          variant={orderType === "take_profit" ? "default" : "outline"}
          size="sm"
          className={`h-10 ${
            orderType === "take_profit" 
              ? "bg-green-600 hover:bg-green-700 text-white" 
              : "border-green-500/30 hover:bg-green-500/10 text-green-400"
          }`}
        >
          <Target className="w-4 h-4 mr-2" />
          <span className="font-semibold">Take-Profit</span>
        </Button>
      </div>

      {/* Info Alert */}
      <Alert className={orderType === "stop_loss" ? "bg-red-500/10 border-red-500/30" : "bg-green-500/10 border-green-500/30"}>
        <AlertCircle className={`w-4 h-4 ${orderType === "stop_loss" ? "text-red-400" : "text-green-400"}`} />
        <AlertDescription className={orderType === "stop_loss" ? "text-red-200" : "text-green-200"}>
          {orderType === "stop_loss" ? (
            <>🛡️ Automatically sell when price drops to protect your investment</>
          ) : (
            <>🎯 Automatically sell when price rises to lock in profits</>
          )}
        </AlertDescription>
      </Alert>

      {/* Amount Input */}
      <div className="bg-white/5 rounded-xl p-4">
        <label className="text-sm theme-text-tertiary mb-2 block">Amount to Sell</label>
        <Input
          type="number"
          value={fromAmount}
          onChange={(e) => setFromAmount(e.target.value)}
          placeholder="0.00"
          className="bg-transparent border-none text-2xl font-bold theme-text p-0 h-auto"
        />
        <p className="text-xs theme-text-tertiary mt-1">{fromToken?.symbol || 'Token'}</p>
      </div>

      {/* Trigger Price Input */}
      <div className="bg-white/5 rounded-xl p-4">
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm theme-text-tertiary">
            {orderType === "stop_loss" ? "Stop Price" : "Target Price"}
          </label>
          {currentPrice > 0 && (
            <Badge variant="outline" className="text-xs">
              Current: ${currentPrice.toFixed(6)}
            </Badge>
          )}
        </div>
        <Input
          type="number"
          value={triggerPrice}
          onChange={(e) => setTriggerPrice(e.target.value)}
          placeholder="0.00"
          className="bg-transparent border-none text-2xl font-bold theme-text p-0 h-auto"
          step="0.000001"
        />
        <p className="text-xs theme-text-tertiary mt-1">
          Trigger when price {triggerCondition === "below" ? "falls below" : "rises above"} this level
        </p>
      </div>

      {/* Expected Output */}
      {expectedOutput > 0 && (
        <div className="bg-white/5 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="theme-text-tertiary">You'll receive</span>
            <span className="font-bold theme-text">{expectedOutput.toFixed(6)} {toToken?.symbol}</span>
          </div>
          {priceDifference !== 0 && (
            <div className="flex items-center justify-between text-xs">
              <span className="theme-text-tertiary">From current price</span>
              <span className={Math.abs(priceDifference) > 0 ? (priceDifference > 0 ? "text-green-400" : "text-red-400") : "theme-text"}>
                {priceDifference > 0 ? '+' : ''}{priceDifference.toFixed(2)}%
              </span>
            </div>
          )}
          <div className="flex items-center justify-between text-xs">
            <span className="theme-text-tertiary">Platform Fee (0.1%)</span>
            <span className="theme-text">{platformFee.toFixed(6)} {toToken?.symbol}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="theme-text-tertiary">Net Amount</span>
            <span className="font-bold text-green-400">{(expectedOutput - platformFee).toFixed(6)} {toToken?.symbol}</span>
          </div>
        </div>
      )}

      {/* Slippage Tolerance */}
      <div className="bg-white/5 rounded-xl p-4">
        <label className="text-sm theme-text-tertiary mb-2 block">Slippage Tolerance</label>
        <div className="grid grid-cols-4 gap-2">
          {['0.1', '0.5', '1.0', '2.0'].map((slippageValue) => (
            <Button
              key={slippageValue}
              variant={slippage === parseFloat(slippageValue) ? "default" : "outline"}
              size="sm"
              onClick={() => setSlippage(parseFloat(slippageValue))}
              className={slippage === parseFloat(slippageValue) ? "gradient-primary" : "border-white/20"}
            >
              {slippageValue}%
            </Button>
          ))}
        </div>
      </div>

      {/* Expiry Selection */}
      <div className="bg-white/5 rounded-xl p-4">
        <label className="text-sm theme-text-tertiary mb-2 block">Order Expires In</label>
        <div className="grid grid-cols-4 gap-2">
          {['24', '72', '168', '720'].map((hours) => (
            <Button
              key={hours}
              variant={expiresIn === hours ? "default" : "outline"}
              size="sm"
              onClick={() => setExpiresIn(hours)}
              className={expiresIn === hours ? "gradient-primary" : "border-white/20"}
            >
              {hours === '24' ? '1d' : hours === '72' ? '3d' : hours === '168' ? '1w' : '30d'}
            </Button>
          ))}
        </div>
      </div>

      {/* Result Alert */}
      {result && (
        <Alert className={result.success ? "bg-green-500/10 border-green-500/30" : "bg-red-500/10 border-red-500/30"}>
          {result.success ? <CheckCircle className="w-4 h-4 text-green-400" /> : <AlertCircle className="w-4 h-4 text-red-400" />}
          <AlertDescription className={result.success ? "text-green-200" : "text-red-200"}>
            {result.success ? result.message : result.error}
          </AlertDescription>
        </Alert>
      )}

      {/* Create Order Button */}
      <Button
        onClick={handleCreateOrder}
        disabled={!fromAmount || !triggerPrice || creating || !fromToken || !toToken}
        className={`w-full text-lg py-6 ${orderType === "stop_loss" ? "bg-red-600 hover:bg-red-700" : "bg-green-600 hover:bg-green-700"}`}
      >
        {creating ? (
          "Creating Order..."
        ) : (
          <>
            {orderType === "stop_loss" ? <Shield className="w-5 h-5 mr-2" /> : <Target className="w-5 h-5 mr-2" />}
            Create {orderType === "stop_loss" ? "Stop-Loss" : "Take-Profit"} Order
          </>
        )}
      </Button>

      <p className="text-xs theme-text-tertiary text-center">
        ⏰ Order will execute automatically when price {triggerCondition === "below" ? "falls below" : "rises above"} trigger level
      </p>
    </div>
  );
}