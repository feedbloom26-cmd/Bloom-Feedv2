import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Rocket, Zap, TrendingUp, Shield, Users, AlertCircle } from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";

export default function LaunchBloomModal({ open, onClose }) {
  const base44 = useBackend();
  const [totalTokens, setTotalTokens] = useState('1000000000'); // 1B default
  const [pricePerTokenUSD, setPricePerTokenUSD] = useState('0.001'); // $0.001 USD
  const [maxDepositPerWallet, setMaxDepositPerWallet] = useState('10'); // 10 SOL
  const [vestingDays, setVestingDays] = useState('30'); // 30 days
  const [mode, setMode] = useState('pro-rata'); // pro-rata or fcfs
  const [launching, setLaunching] = useState(false);
  const [launchResult, setLaunchResult] = useState(null);
  
  // Fetch real-time SOL price
  const { data: solPriceData } = useQuery({
    queryKey: ['sol-price'],
    queryFn: async () => {
      const response = await base44.functions.invoke('getSolPrice', {});
      return response?.data || { price: 200 };
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const SOL_PRICE_USD = solPriceData?.price || 200;
  const pricePerTokenSOL = (parseFloat(pricePerTokenUSD) || 0) / SOL_PRICE_USD;

  const handleLaunch = async () => {
    setLaunching(true);
    setLaunchResult(null);

    try {
      const response = await base44.functions.invoke('launchBloomOnMeteora', {
        totalTokensToSell: parseInt(totalTokens),
        pricePerTokenUSD: parseFloat(pricePerTokenUSD),
        maxDepositPerWallet: parseFloat(maxDepositPerWallet),
        vestingPeriodDays: parseInt(vestingDays),
        mode,
      });

      if (response?.data?.success) {
        setLaunchResult(response.data);
      } else {
        throw new Error(response?.data?.error || 'Launch failed');
      }
    } catch (error) {
      console.error('❌ Launch error:', error);
      alert(`Failed to configure launch: ${error.message}`);
    } finally {
      setLaunching(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-[#0f1012] border border-white/10 max-w-2xl text-white max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Rocket className="w-5 h-5 text-purple-400" />
            Launch $BLOOM Liquidity on Meteora
          </DialogTitle>
        </DialogHeader>

        {!launchResult ? (
          <div className="space-y-6 pb-4">
            {/* Info Banner */}
            <div className="bg-gradient-to-r from-purple-500/20 to-blue-500/20 border border-purple-500/30 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <Zap className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white mb-1">Alpha Vault + Stake2Earn Launch</div>
                  <div className="text-sm text-gray-300">
                    Community fills liquidity via Alpha Vault → Auto-deploy to Jupiter with Stake2Earn rewards!
                  </div>
                </div>
              </div>
            </div>

            {/* Configuration */}
            <div className="space-y-4">
              <div>
                <Label className="text-gray-300 mb-2">Total $BLOOM to Sell</Label>
                <Input
                  type="number"
                  value={totalTokens}
                  onChange={(e) => setTotalTokens(e.target.value)}
                  className="bg-[#1a1b1f] border-white/10 text-white"
                  placeholder="50000000"
                />
                <p className="text-xs text-gray-500 mt-1">
                  {(parseInt(totalTokens) || 0).toLocaleString()} $BLOOM tokens
                </p>
              </div>

              <div>
                <Label className="text-gray-300 mb-2">Price per $BLOOM (in USD)</Label>
                <Input
                  type="number"
                  step="0.001"
                  value={pricePerTokenUSD}
                  onChange={(e) => setPricePerTokenUSD(e.target.value)}
                  className="bg-[#1a1b1f] border-white/10 text-white"
                  placeholder="0.01"
                />
                <p className="text-xs text-gray-400 mt-1">
                  ≈ {pricePerTokenSOL.toFixed(6)} SOL per $BLOOM (at ${SOL_PRICE_USD}/SOL)
                </p>
                <p className="text-xs text-gray-500">
                  Fixed buy price during Alpha Vault phase
                </p>
              </div>

              <div>
                <Label className="text-gray-300 mb-2">Max Deposit per Wallet (SOL)</Label>
                <Input
                  type="number"
                  value={maxDepositPerWallet}
                  onChange={(e) => setMaxDepositPerWallet(e.target.value)}
                  className="bg-[#1a1b1f] border-white/10 text-white"
                  placeholder="10"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Anti-whale protection
                </p>
              </div>

              <div>
                <Label className="text-gray-300 mb-2">Vesting Period (days)</Label>
                <Input
                  type="number"
                  value={vestingDays}
                  onChange={(e) => setVestingDays(e.target.value)}
                  className="bg-[#1a1b1f] border-white/10 text-white"
                  placeholder="30"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Optional token unlock delay after vault fills (0 = instant)
                </p>
              </div>

              <div>
                <Label className="text-gray-300 mb-2">Allocation Mode</Label>
                <div className="flex gap-3">
                  <Button
                    variant={mode === 'pro-rata' ? 'default' : 'outline'}
                    onClick={() => setMode('pro-rata')}
                    className={mode === 'pro-rata' ? 'gradient-primary' : 'border-white/20'}
                  >
                    Pro-Rata (Fair)
                  </Button>
                  <Button
                    variant={mode === 'fcfs' ? 'default' : 'outline'}
                    onClick={() => setMode('fcfs')}
                    className={mode === 'fcfs' ? 'gradient-primary' : 'border-white/20'}
                  >
                    FCFS (First Come)
                  </Button>
                </div>
              </div>
            </div>

            {/* Features */}
            <div className="space-y-2 bg-white/5 rounded-lg p-4">
              <h4 className="font-semibold text-white mb-2">Launch Features:</h4>
              <div className="flex items-center gap-2 text-sm">
                <Shield className="w-4 h-4 text-green-400" />
                <span className="text-gray-300">Anti-sniper protection via Alpha Vault</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Users className="w-4 h-4 text-blue-400" />
                <span className="text-gray-300">Community-funded liquidity (no creator seed needed)</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <TrendingUp className="w-4 h-4 text-purple-400" />
                <span className="text-gray-300">Auto-live on Jupiter after vault fills</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Zap className="w-4 h-4 text-yellow-400" />
                <span className="text-gray-300">Stake2Earn rewards for holders</span>
              </div>
            </div>

            {/* Summary */}
            <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4">
              <div className="text-sm space-y-1">
                <p className="text-gray-300">
                  <strong className="text-white">Total Raise:</strong> ${((parseInt(totalTokens) || 0) * (parseFloat(pricePerTokenUSD) || 0)).toLocaleString()} USD (≈{((parseInt(totalTokens) || 0) * pricePerTokenSOL).toFixed(2)} SOL)
                </p>
                <p className="text-gray-300">
                  <strong className="text-white">Participants Needed:</strong> ~{Math.ceil(((parseInt(totalTokens) || 0) * pricePerTokenSOL) / (parseFloat(maxDepositPerWallet) || 1))} people
                </p>
                <p className="text-gray-300">
                  <strong className="text-white">Launch Cost:</strong> ~0.2 SOL (tx fees only)
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <Button 
                variant="outline" 
                onClick={onClose} 
                className="flex-1 border-white/20"
              >
                Cancel
              </Button>
              <Button
                onClick={handleLaunch}
                disabled={launching}
                className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
              >
                {launching ? (
                  <>Preparing Launch...</>
                ) : (
                  <>
                    <Rocket className="w-4 h-4 mr-2" />
                    Generate Launch Config
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : (
          /* Launch Result */
          <div className="space-y-4 pb-4">
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <Rocket className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white mb-1">✅ Launch Configuration Ready!</div>
                  <div className="text-sm text-gray-300">
                    Follow the steps below to complete the launch.
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold text-white">Setup Steps:</h4>
              {launchResult.setupSteps?.map((step, i) => (
                <div key={i} className="flex items-start gap-2 text-sm text-gray-300">
                  <Badge className="bg-purple-500/20 text-purple-400 border-0 mt-0.5">
                    {i + 1}
                  </Badge>
                  <span>{step}</span>
                </div>
              ))}
            </div>

            {launchResult.quickCommand && (
              <div className="bg-[#1a1b1f] rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-white text-sm">Quick Setup Commands:</h4>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      navigator.clipboard.writeText(launchResult.quickCommand);
                      alert('Copied to clipboard!');
                    }}
                    className="text-purple-400 hover:text-purple-300"
                  >
                    Copy All
                  </Button>
                </div>
                <pre className="text-xs text-gray-300 overflow-x-auto whitespace-pre-wrap">
                  {launchResult.quickCommand}
                </pre>
              </div>
            )}

            {launchResult.configFile && (
              <div className="bg-[#1a1b1f] rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-white text-sm">dlmm_config.jsonc:</h4>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      navigator.clipboard.writeText(launchResult.configFile);
                      alert('Config copied!');
                    }}
                    className="text-purple-400 hover:text-purple-300"
                  >
                    Copy
                  </Button>
                </div>
                <pre className="text-xs text-gray-300 overflow-x-auto whitespace-pre-wrap max-h-64">
                  {launchResult.configFile}
                </pre>
              </div>
            )}

            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-gray-300">
                  <p className="font-semibold text-white mb-1">Need Help?</p>
                  <p>Join Meteora Discord (#dev-support) for guidance on completing the vault setup.</p>
                </div>
              </div>
            </div>

            <Button
              onClick={onClose}
              className="w-full gradient-primary"
            >
              Close
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}