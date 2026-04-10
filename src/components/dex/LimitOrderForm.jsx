import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { useBackend } from "@/hooks/useBackend";
import { Clock, Target, AlertCircle, CheckCircle } from "lucide-react";

export default function LimitOrderForm({ 
  fromToken, 
  toToken, 
  fromAmount, 
  setFromAmount,
  currentPrice 
}) {
  const base44 = useBackend();
  const [targetPrice, setTargetPrice] = useState("");
  const [expiresIn, setExpiresIn] = useState("24");
  const [slippage, setSlippage] = useState(0.5);
  const [creating, setCreating] = useState(false);
  const [result, setResult] = useState(null);

  const expectedOutput = fromAmount && targetPrice ? parseFloat(fromAmount) * parseFloat(targetPrice) : 0;
  const priceDifference = currentPrice && targetPrice ? ((parseFloat(targetPrice) - currentPrice) / currentPrice) * 100 : 0;
  const platformFee = expectedOutput * 0.001; // 0.1% platform fee

  const handleCreateOrder = async () => {
    if (!fromAmount || !targetPrice || !fromToken || !toToken) {
      alert("Please fill in all fields");
      return;
    }

    const confirmed = window.confirm(
      `🎯 Create Limit Order\n\n` +
      `When: ${toToken.symbol} reaches ${parseFloat(targetPrice).toFixed(6)} per ${fromToken.symbol}\n` +
      `Swap: ${fromAmount} ${fromToken.symbol}\n` +
      `Expected: ~${expectedOutput.toFixed(6)} ${toToken.symbol}\n` +
      `Slippage Tolerance: ${slippage}%\n` +
      `Platform Fee: ~${platformFee.toFixed(6)} ${toToken.symbol} (0.1%)\n` +
      `Expires: ${expiresIn} hours\n\n` +
      `Price difference: ${priceDifference > 0 ? '+' : ''}${priceDifference.toFixed(2)}% from current\n\n` +
      `Continue?`
    );

    if (!confirmed) return;

    setCreating(true);
    setResult(null);

    try {
      const { data } = await base44.functions.invoke('createLimitOrder', {
        from_token_address: fromToken.address,
        from_token_symbol: fromToken.symbol,
        to_token_address: toToken.address,
        to_token_symbol: toToken.symbol,
        from_amount: parseFloat(fromAmount),
        target_price: parseFloat(targetPrice),
        expires_in_hours: parseInt(expiresIn),
        slippage_bps: Math.floor(slippage * 100)
      });

      if (data.success) {
        setResult({ success: true, message: data.message });
        setFromAmount("");
        setTargetPrice("");
      } else {
        setResult({ success: false, error: data.error });
      }
    } catch (error) {
      setResult({ success: false, error: error.message });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Amount Input */}
      <div className="bg-white/5 rounded-xl p-4">
        <label className="text-sm theme-text-tertiary mb-2 block">Amount to Swap</label>
        <Input
          type="number"
          value={fromAmount}
          onChange={(e) => setFromAmount(e.target.value)}
          placeholder="0.00"
          className="bg-transparent border-none text-2xl font-bold theme-text p-0 h-auto"
        />
        <p className="text-xs theme-text-tertiary mt-1">{fromToken?.symbol || 'Token'}</p>
      </div>

      {/* Target Price Input */}
      <div className="bg-white/5 rounded-xl p-4">
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm theme-text-tertiary">Target Price</label>
          {currentPrice > 0 && (
            <Badge variant="outline" className="text-xs">
              Current: {currentPrice.toFixed(6)}
            </Badge>
          )}
        </div>
        <Input
          type="number"
          value={targetPrice}
          onChange={(e) => setTargetPrice(e.target.value)}
          placeholder="0.00"
          className="bg-transparent border-none text-2xl font-bold theme-text p-0 h-auto"
          step="0.000001"
        />
        <p className="text-xs theme-text-tertiary mt-1">
          {toToken?.symbol || 'Token'} per {fromToken?.symbol || 'Token'}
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
              <span className="theme-text-tertiary">Price difference</span>
              <span className={priceDifference > 0 ? "text-green-400" : "text-red-400"}>
                {priceDifference > 0 ? '+' : ''}{priceDifference.toFixed(2)}%
              </span>
            </div>
          )}
          <div className="flex items-center justify-between text-xs">
            <span className="theme-text-tertiary">Platform Fee (0.1%)</span>
            <span className="theme-text">{platformFee.toFixed(6)} {toToken?.symbol}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="theme-text-tertiary">Slippage Tolerance</span>
            <span className="theme-text">{slippage}%</span>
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
          {['6', '12', '24', '72'].map((hours) => (
            <Button
              key={hours}
              variant={expiresIn === hours ? "default" : "outline"}
              size="sm"
              onClick={() => setExpiresIn(hours)}
              className={expiresIn === hours ? "gradient-primary" : "border-white/20"}
            >
              {hours}h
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
        disabled={!fromAmount || !targetPrice || creating || !fromToken || !toToken}
        className="w-full gradient-primary text-lg py-6"
      >
        {creating ? (
          "Creating Order..."
        ) : (
          <>
            <Target className="w-5 h-5 mr-2" />
            Create Limit Order
          </>
        )}
      </Button>

      <p className="text-xs theme-text-tertiary text-center">
        ⏰ Order will execute automatically when target price is reached
      </p>
    </div>
  );
}