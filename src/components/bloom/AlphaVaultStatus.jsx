import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Users, Clock, Zap, ExternalLink } from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { Button } from "@/components/ui/button";

export default function AlphaVaultStatus({ vaultAddress }) {
  const base44 = useBackend();
  const { data: vaultStatus, isLoading } = useQuery({
    queryKey: ['alpha-vault-status', vaultAddress],
    queryFn: async () => {
      const response = await base44.functions.invoke('getAlphaVaultStatus', {
        vaultAddress,
      });
      return response?.data || null;
    },
    refetchInterval: 10000, // Refresh every 10 seconds
    enabled: !!vaultAddress,
  });

  if (!vaultAddress) {
    return (
      <Card className="bg-yellow-500/10 border border-yellow-500/30">
        <CardContent className="p-6 text-center">
          <Clock className="w-12 h-12 text-yellow-400 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-white mb-2">Vault Not Launched Yet</h3>
          <p className="text-sm text-gray-300">
            The $BLOOM Alpha Vault hasn't been launched. Check back soon!
          </p>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card className="bg-[#0f1012] border border-white/10">
        <CardContent className="p-6">
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-white/10 rounded w-3/4" />
            <div className="h-8 bg-white/10 rounded" />
            <div className="h-4 bg-white/10 rounded w-1/2" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!vaultStatus?.success) {
    return null;
  }

  const vault = vaultStatus.vault;
  const percentFilled = vaultStatus.percentFilled;
  const tokensRemaining = vaultStatus.tokensRemaining;

  return (
    <Card className="bg-gradient-to-br from-purple-500/10 to-blue-500/10 border border-purple-500/30">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-yellow-400" />
            Alpha Vault Live Status
          </span>
          <Badge className="bg-green-500/20 text-green-400 border-0">
            <span className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse" />
            Active
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Progress */}
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-300">Vault Fill Progress</span>
            <span className="text-white font-semibold">{percentFilled.toFixed(1)}%</span>
          </div>
          <Progress value={percentFilled} className="h-3" />
          <p className="text-xs text-gray-400 mt-2">
            {tokensRemaining.toLocaleString()} $BLOOM tokens remaining
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white/5 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="w-4 h-4 text-green-400" />
              <span className="text-xs text-gray-400">Total Deposited</span>
            </div>
            <p className="text-lg font-bold text-white">
              {vault.totalDeposited.toLocaleString()} SOL
            </p>
            <p className="text-xs text-gray-500">
              ≈ ${(vault.totalDeposited * 200).toLocaleString()} USD
            </p>
          </div>

          <div className="bg-white/5 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <Users className="w-4 h-4 text-blue-400" />
              <span className="text-xs text-gray-400">Participants</span>
            </div>
            <p className="text-lg font-bold text-white">
              {vault.participantCount}
            </p>
            <p className="text-xs text-gray-500">
              Max {vault.maxDepositPerWallet} SOL each
            </p>
          </div>
        </div>

        {/* Vesting Info */}
        <div className="bg-purple-500/10 border border-purple-500/20 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-4 h-4 text-purple-400" />
            <span className="text-sm font-semibold text-white">Vesting Schedule</span>
          </div>
          <p className="text-xs text-gray-300">
            Starts: {new Date(vault.vestingStartTime).toLocaleDateString()}
          </p>
          <p className="text-xs text-gray-300">
            Ends: {new Date(vault.vestingEndTime).toLocaleDateString()}
          </p>
        </div>

        {/* CTA */}
        <Button
          onClick={() => window.open(`https://app.meteora.ag/vaults/${vault.address}`, '_blank')}
          className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
        >
          <ExternalLink className="w-4 h-4 mr-2" />
          Participate on Meteora
        </Button>
      </CardContent>
    </Card>
  );
}