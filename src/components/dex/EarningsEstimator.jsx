import React, { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Calculator,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  DollarSign,
  Clock,
  Percent,
  Info,
  Coins,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export default function EarningsEstimator({ 
  tokenA = 'SOL', 
  tokenB = 'BLOOM',
  tokenAPrice = 120,
  tokenBPrice = 0.18,
  poolAPY = 45.2,
  poolVolume24h = 150000,
}) {
  const [amountA, setAmountA] = useState('');
  const [amountB, setAmountB] = useState('');
  const [holdingPeriod, setHoldingPeriod] = useState('30'); // days
  const [priceChangeA, setPriceChangeA] = useState('0');
  const [priceChangeB, setPriceChangeB] = useState('0');

  const calculations = useMemo(() => {
    const numAmountA = parseFloat(amountA) || 0;
    const numAmountB = parseFloat(amountB) || 0;
    const days = parseInt(holdingPeriod) || 30;
    const changeA = parseFloat(priceChangeA) || 0;
    const changeB = parseFloat(priceChangeB) || 0;

    if (numAmountA === 0 || numAmountB === 0) {
      return null;
    }

    // Initial values
    const initialValueA = numAmountA * tokenAPrice;
    const initialValueB = numAmountB * tokenBPrice;
    const initialTotalValue = initialValueA + initialValueB;

    // Future prices after change
    const futurePrice_A = tokenAPrice * (1 + changeA / 100);
    const futurePrice_B = tokenBPrice * (1 + changeB / 100);

    // --- HODL Strategy ---
    const hodlValueA = numAmountA * futurePrice_A;
    const hodlValueB = numAmountB * futurePrice_B;
    const hodlTotalValue = hodlValueA + hodlValueB;
    const hodlPnL = hodlTotalValue - initialTotalValue;
    const hodlPnLPercent = (hodlPnL / initialTotalValue) * 100;

    // --- LP Strategy with Impermanent Loss ---
    // Using constant product formula: x * y = k
    // IL = 2 * sqrt(priceRatio) / (1 + priceRatio) - 1
    const priceRatioA = futurePrice_A / tokenAPrice;
    const priceRatioB = futurePrice_B / tokenBPrice;
    
    // Relative price change between assets
    const relativePriceChange = priceRatioA / priceRatioB;
    
    // Impermanent Loss calculation
    const sqrtRatio = Math.sqrt(relativePriceChange);
    const ilFactor = (2 * sqrtRatio) / (1 + relativePriceChange) - 1;
    const impermanentLoss = initialTotalValue * Math.abs(ilFactor);
    const ilPercent = Math.abs(ilFactor) * 100;

    // LP value after IL
    const lpValueBeforeFees = hodlTotalValue * (1 + ilFactor);

    // Trading fees earned (0.3% of volume * pool share approximation)
    const dailyVolumeShare = (initialTotalValue / 1000000) * poolVolume24h; // Simplified
    const dailyFees = dailyVolumeShare * 0.003;
    const totalFees = dailyFees * days;

    // APY earnings
    const dailyAPY = poolAPY / 365;
    const apyEarnings = initialTotalValue * (dailyAPY / 100) * days;

    // BLOOM rewards (estimated 0.1 BLOOM per day per $100)
    const dailyBloomReward = (initialTotalValue / 100) * 0.1;
    const totalBloomRewards = dailyBloomReward * days;
    const bloomRewardsValue = totalBloomRewards * tokenBPrice;

    // Total LP value
    const lpTotalValue = lpValueBeforeFees + totalFees + bloomRewardsValue;
    const lpPnL = lpTotalValue - initialTotalValue;
    const lpPnLPercent = (lpPnL / initialTotalValue) * 100;

    // Net benefit of LP vs HODL
    const netBenefit = lpTotalValue - hodlTotalValue;
    const netBenefitPercent = (netBenefit / initialTotalValue) * 100;

    // Break-even analysis
    const feesNeededToBreakeven = impermanentLoss - bloomRewardsValue;
    const daysToBreakeven = feesNeededToBreakeven > 0 ? feesNeededToBreakeven / dailyFees : 0;

    return {
      initialTotalValue,
      hodl: {
        totalValue: hodlTotalValue,
        pnl: hodlPnL,
        pnlPercent: hodlPnLPercent,
      },
      lp: {
        valueBeforeFees: lpValueBeforeFees,
        totalValue: lpTotalValue,
        pnl: lpPnL,
        pnlPercent: lpPnLPercent,
        tradingFees: totalFees,
        apyEarnings,
        bloomRewards: totalBloomRewards,
        bloomRewardsValue,
      },
      impermanentLoss: {
        amount: impermanentLoss,
        percent: ilPercent,
      },
      netBenefit,
      netBenefitPercent,
      daysToBreakeven: daysToBreakeven > 0 ? Math.ceil(daysToBreakeven) : null,
    };
  }, [amountA, amountB, holdingPeriod, priceChangeA, priceChangeB, tokenAPrice, tokenBPrice, poolAPY, poolVolume24h]);

  const formatUSD = (amount) => {
    if (!amount && amount !== 0) return '-';
    return `$${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatPercent = (percent) => {
    if (!percent && percent !== 0) return '-';
    const sign = percent >= 0 ? '+' : '';
    return `${sign}${percent.toFixed(2)}%`;
  };

  return (
    <Card className="theme-card border-white/10">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg theme-text">
          <Calculator className="w-5 h-5 text-purple-400" />
          Earnings & IL Estimator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Input Section */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label className="text-sm theme-text-tertiary mb-2 block">
              {tokenA} Amount
            </Label>
            <Input
              type="number"
              placeholder="0.0"
              value={amountA}
              onChange={(e) => setAmountA(e.target.value)}
              className="bg-white/5 border-white/10"
            />
            <p className="text-xs theme-text-tertiary mt-1">
              ≈ {formatUSD(parseFloat(amountA || 0) * tokenAPrice)}
            </p>
          </div>
          <div>
            <Label className="text-sm theme-text-tertiary mb-2 block">
              {tokenB} Amount
            </Label>
            <Input
              type="number"
              placeholder="0.0"
              value={amountB}
              onChange={(e) => setAmountB(e.target.value)}
              className="bg-white/5 border-white/10"
            />
            <p className="text-xs theme-text-tertiary mt-1">
              ≈ {formatUSD(parseFloat(amountB || 0) * tokenBPrice)}
            </p>
          </div>
        </div>

        {/* Simulation Parameters */}
        <div className="p-4 rounded-xl bg-white/5 space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-4 h-4 text-purple-400" />
            <span className="text-sm font-semibold">Simulation Parameters</span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label className="text-xs theme-text-tertiary">Holding Period</Label>
              <select
                value={holdingPeriod}
                onChange={(e) => setHoldingPeriod(e.target.value)}
                className="w-full mt-1 px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm"
              >
                <option value="7">7 days</option>
                <option value="30">30 days</option>
                <option value="90">90 days</option>
                <option value="180">180 days</option>
                <option value="365">1 year</option>
              </select>
            </div>
            <div>
              <Label className="text-xs theme-text-tertiary">{tokenA} Price Change</Label>
              <div className="relative mt-1">
                <Input
                  type="number"
                  value={priceChangeA}
                  onChange={(e) => setPriceChangeA(e.target.value)}
                  className="bg-white/5 border-white/10 pr-8"
                />
                <Percent className="absolute right-3 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-500" />
              </div>
            </div>
            <div>
              <Label className="text-xs theme-text-tertiary">{tokenB} Price Change</Label>
              <div className="relative mt-1">
                <Input
                  type="number"
                  value={priceChangeB}
                  onChange={(e) => setPriceChangeB(e.target.value)}
                  className="bg-white/5 border-white/10 pr-8"
                />
                <Percent className="absolute right-3 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-500" />
              </div>
            </div>
          </div>
        </div>

        {/* Results */}
        {calculations && (
          <div className="space-y-4">
            {/* Comparison Cards */}
            <div className="grid grid-cols-2 gap-4">
              {/* HODL Result */}
              <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/30">
                <div className="flex items-center gap-2 mb-3">
                  <DollarSign className="w-4 h-4 text-blue-400" />
                  <span className="font-semibold text-blue-400">HODL Strategy</span>
                </div>
                <p className="text-2xl font-bold mb-1">
                  {formatUSD(calculations.hodl.totalValue)}
                </p>
                <p className={`text-sm font-semibold ${calculations.hodl.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {formatPercent(calculations.hodl.pnlPercent)} ({formatUSD(calculations.hodl.pnl)})
                </p>
              </div>

              {/* LP Result */}
              <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/30">
                <div className="flex items-center gap-2 mb-3">
                  <Coins className="w-4 h-4 text-purple-400" />
                  <span className="font-semibold text-purple-400">LP Strategy</span>
                </div>
                <p className="text-2xl font-bold mb-1">
                  {formatUSD(calculations.lp.totalValue)}
                </p>
                <p className={`text-sm font-semibold ${calculations.lp.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {formatPercent(calculations.lp.pnlPercent)} ({formatUSD(calculations.lp.pnl)})
                </p>
              </div>
            </div>

            {/* Detailed Breakdown */}
            <Tabs defaultValue="earnings" className="w-full">
              <TabsList className="w-full bg-white/5">
                <TabsTrigger value="earnings" className="flex-1 text-xs">Earnings</TabsTrigger>
                <TabsTrigger value="il" className="flex-1 text-xs">Impermanent Loss</TabsTrigger>
                <TabsTrigger value="comparison" className="flex-1 text-xs">Comparison</TabsTrigger>
              </TabsList>

              <TabsContent value="earnings" className="mt-4 space-y-3">
                <div className="p-3 rounded-lg bg-white/5 flex items-center justify-between">
                  <span className="text-sm theme-text-tertiary">Trading Fees</span>
                  <span className="font-mono text-green-400">+{formatUSD(calculations.lp.tradingFees)}</span>
                </div>
                <div className="p-3 rounded-lg bg-white/5 flex items-center justify-between">
                  <span className="text-sm theme-text-tertiary">APY Earnings ({poolAPY}%)</span>
                  <span className="font-mono text-green-400">+{formatUSD(calculations.lp.apyEarnings)}</span>
                </div>
                <div className="p-3 rounded-lg bg-purple-500/10 flex items-center justify-between">
                  <span className="text-sm text-purple-400">$BLOOM Rewards</span>
                  <div className="text-right">
                    <span className="font-mono text-purple-400">+{calculations.lp.bloomRewards.toFixed(2)} BLOOM</span>
                    <p className="text-xs text-purple-400/70">≈ {formatUSD(calculations.lp.bloomRewardsValue)}</p>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="il" className="mt-4">
                <div className="p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/30">
                  <div className="flex items-start gap-3 mb-4">
                    <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-yellow-400">Impermanent Loss</p>
                      <p className="text-sm text-yellow-400/70 mt-1">
                        IL occurs when the price ratio of your deposited tokens changes compared to when you deposited them.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 rounded-lg bg-black/20 text-center">
                      <p className="text-xs text-yellow-400/70 mb-1">IL Amount</p>
                      <p className="text-xl font-bold text-yellow-400">
                        -{formatUSD(calculations.impermanentLoss.amount)}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-black/20 text-center">
                      <p className="text-xs text-yellow-400/70 mb-1">IL Percentage</p>
                      <p className="text-xl font-bold text-yellow-400">
                        -{calculations.impermanentLoss.percent.toFixed(2)}%
                      </p>
                    </div>
                  </div>

                  {calculations.daysToBreakeven && (
                    <div className="mt-3 p-2 rounded-lg bg-black/20 text-center">
                      <p className="text-xs text-yellow-400/70">
                        Estimated time to break even from fees:
                      </p>
                      <p className="font-semibold text-yellow-400">
                        ~{calculations.daysToBreakeven} days
                      </p>
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="comparison" className="mt-4">
                <div className={`p-4 rounded-xl ${calculations.netBenefit >= 0 ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'} border`}>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-semibold">LP vs HODL</span>
                    {calculations.netBenefit >= 0 ? (
                      <Badge className="bg-green-500/20 text-green-400">
                        <TrendingUp className="w-3 h-3 mr-1" />
                        LP Wins
                      </Badge>
                    ) : (
                      <Badge className="bg-red-500/20 text-red-400">
                        <TrendingDown className="w-3 h-3 mr-1" />
                        HODL Wins
                      </Badge>
                    )}
                  </div>

                  <p className={`text-2xl font-bold ${calculations.netBenefit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {calculations.netBenefit >= 0 ? '+' : ''}{formatUSD(calculations.netBenefit)}
                  </p>
                  <p className={`text-sm ${calculations.netBenefit >= 0 ? 'text-green-400/70' : 'text-red-400/70'}`}>
                    {formatPercent(calculations.netBenefitPercent)} difference
                  </p>
                </div>

                <div className="mt-4 p-3 rounded-lg bg-white/5">
                  <div className="flex items-start gap-2">
                    <Info className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-gray-400">
                      {calculations.netBenefit >= 0 
                        ? "Based on these parameters, providing liquidity would be more profitable than simply holding the tokens."
                        : "Based on these parameters, simply holding (HODL) would be more profitable. Consider a longer holding period to offset IL with fees."}
                    </p>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        )}

        {/* Empty State */}
        {!calculations && (
          <div className="py-8 text-center">
            <Calculator className="w-12 h-12 mx-auto mb-4 text-gray-600" />
            <p className="theme-text-tertiary">Enter amounts to see earnings estimates</p>
            <p className="text-sm text-gray-500 mt-1">
              Compare LP strategy vs holding tokens
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}