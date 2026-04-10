import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Rocket, TrendingUp, Users, DollarSign, Zap } from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";

export default function LaunchReelTokenModal({ open, onClose, reel }) {
  const base44 = useBackend();
  const [tokenName, setTokenName] = useState(`${reel?.creator_name || 'Creator'} Token`);
  const [tokenSymbol, setTokenSymbol] = useState('');
  const [description, setDescription] = useState('');
  const [initialSupply, setInitialSupply] = useState('1000000000');
  const [creatorRoyalty, setCreatorRoyalty] = useState('5');
  const [platformFee, setPlatformFee] = useState('2');
  const [launching, setLaunching] = useState(false);
  const { connected, publicKey, signTransaction } = useSolanaWallet();

  const handleLaunch = async () => {
    if (!connected) {
      alert("Please connect your wallet first");
      return;
    }

    if (!tokenName || !tokenSymbol || !description) {
      alert("Please fill in all required fields");
      return;
    }

    // Open Meteora to create token with Alpha Vault + Stake2Earn
    window.open('https://launch.meteora.ag/', '_blank');

    alert(`🚀 Opening Meteora Launch...\n\n` +
          `Launch your token with Alpha Vault + Stake2Earn!\n\n` +
          `Token: ${tokenName} (${tokenSymbol})\n` +
          `Description: ${description}\n\n` +
          `Copy these details to use on Meteora.`);

    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent 
        className="bg-[#0f1012] border border-white/10 max-w-2xl text-white max-h-[90vh] overflow-y-auto"
        onTouchMove={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
      >
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Rocket className="w-5 h-5 text-purple-400" />
            Launch Community Token
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pb-4">
          {/* Info Banner */}
          <div className="bg-gradient-to-r from-purple-500/20 to-blue-500/20 border border-purple-500/30 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Zap className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-white mb-1">Launch on Meteora!</div>
                <div className="text-sm text-gray-300">
                  Create a token with Alpha Vault + Stake2Earn. Advanced liquidity & staking features!
                </div>
              </div>
            </div>
          </div>

          {/* Token Details */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Token Name *</label>
              <Input
                value={tokenName}
                onChange={(e) => setTokenName(e.target.value)}
                placeholder="e.g., Creator Coin"
                className="bg-[#1a1b1f] border-white/10 text-white placeholder:text-gray-500"
              />
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Symbol *</label>
              <Input
                value={tokenSymbol}
                onChange={(e) => setTokenSymbol(e.target.value.toUpperCase())}
                placeholder="e.g., CREATOR"
                className="bg-[#1a1b1f] border-white/10 text-white placeholder:text-gray-500"
                maxLength={10}
              />
            </div>
          </div>

          <div>
            <label className="text-sm text-gray-400 mb-2 block">Description *</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell your community about this token..."
              className="bg-[#1a1b1f] border-white/10 h-24 text-white placeholder:text-gray-500"
            />
          </div>

          <div>
            <label className="text-sm text-gray-400 mb-2 block">Initial Supply</label>
            <Input
              type="number"
              value={initialSupply}
              onChange={(e) => setInitialSupply(e.target.value)}
              className="bg-[#1a1b1f] border-white/10 text-white"
            />
          </div>

          {/* Revenue Split */}
          <div className="bg-white/5 rounded-lg p-4">
            <h4 className="font-semibold mb-3 flex items-center gap-2 text-white">
              <DollarSign className="w-4 h-4 text-green-400" />
              Revenue Split
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-400 mb-2 block">Creator Royalty (%)</label>
                <Input
                  type="number"
                  value={creatorRoyalty}
                  onChange={(e) => setCreatorRoyalty(e.target.value)}
                  className="bg-[#1a1b1f] border-white/10 text-white"
                  min="0"
                  max="10"
                />
              </div>
              <div>
                <label className="text-sm text-gray-400 mb-2 block">Platform Fee (%)</label>
                <Input
                  type="number"
                  value={platformFee}
                  onChange={(e) => setPlatformFee(e.target.value)}
                  className="bg-[#1a1b1f] border-white/10 text-white"
                  min="0"
                  max="5"
                />
              </div>
            </div>
          </div>

          {/* Benefits Preview */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Users className="w-4 h-4 text-blue-400" />
              <span className="text-gray-300">Token holders get exclusive access to your content</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <TrendingUp className="w-4 h-4 text-green-400" />
              <span className="text-gray-300">Earn {creatorRoyalty}% royalty on all token trades</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Zap className="w-4 h-4 text-yellow-400" />
              <span className="text-gray-300">Powered by Meteora - Alpha Vault + Stake2Earn</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button variant="outline" onClick={onClose} className="flex-1 border-white/20">
              Cancel
            </Button>
            <Button 
              onClick={handleLaunch}
              disabled={launching || !connected}
              className="flex-1 gradient-primary"
            >
              {launching ? (
                <>Launching...</>
              ) : (
                <>
                  <Rocket className="w-4 h-4 mr-2" />
                  Launch on Meteora
                </>
                )}
                </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}