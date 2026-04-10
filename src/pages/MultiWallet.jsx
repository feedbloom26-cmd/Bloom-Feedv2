import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Wallet, Plus, RefreshCw, TrendingUp, Eye, Trash2, Edit2 } from "lucide-react";
import { useSolanaWallet } from "../components/wallet/SolanaWalletProvider";
import AddWalletModal from "../components/portfolio/AddWalletModal";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function MultiWallet() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const { connected, publicKey } = useSolanaWallet();
  const queryClient = useQueryClient();

  useEffect(() => {
    loadUser();
  }, [connected]);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    } catch (error) {
      console.log("User not authenticated");
    }
  };

  const { data: wallets, isLoading } = useQuery({
    queryKey: ['watched-wallets', user?.wallet_address],
    queryFn: () => base44.entities.WatchedWallet.filter({ 
      user_address: user?.wallet_address 
    }),
    enabled: !!user?.wallet_address,
    initialData: [],
  });

  const { data: portfolioData, isLoading: portfolioLoading } = useQuery({
    queryKey: ['multi-wallet-portfolio', wallets?.map(w => w.watched_wallet_address)],
    queryFn: async () => {
      if (!wallets || wallets.length === 0) return null;
      
      const response = await base44.functions.invoke('getMultiWalletPortfolio', {
        wallet_addresses: wallets.map(w => w.watched_wallet_address)
      });
      
      return response.data;
    },
    enabled: wallets && wallets.length > 0,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const syncWalletsMutation = useMutation({
    mutationFn: async () => {
      setSyncing(true);
      const response = await base44.functions.invoke('syncWatchedWallets', {
        wallet_addresses: wallets.map(w => w.watched_wallet_address)
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['multi-wallet-portfolio'] });
      queryClient.invalidateQueries({ queryKey: ['watched-wallets'] });
      setSyncing(false);
    },
    onError: () => {
      setSyncing(false);
    }
  });

  const deleteWalletMutation = useMutation({
    mutationFn: async (id) => {
      return base44.entities.WatchedWallet.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['watched-wallets'] });
      queryClient.invalidateQueries({ queryKey: ['multi-wallet-portfolio'] });
    },
  });

  const totalValue = portfolioData?.total_value_usd || 0;
  const totalSOL = portfolioData?.total_sol || 0;
  const totalBLOOM = portfolioData?.total_bloom || 0;

  if (!connected) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center p-6">
        <Card className="theme-card max-w-md w-full">
          <CardContent className="p-8 text-center">
            <Wallet className="w-16 h-16 mx-auto mb-4 text-purple-500" />
            <h2 className="text-2xl font-bold theme-text mb-2">Multi-Wallet Portfolio</h2>
            <p className="theme-text-secondary mb-6">
              Connect your wallet to track multiple addresses in one dashboard
            </p>
            <Button className="gradient-primary">
              Connect Wallet
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold theme-text mb-2">Multi-Wallet Portfolio</h1>
            <p className="theme-text-secondary">
              Track and manage multiple wallets from a single dashboard
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => syncWalletsMutation.mutate()}
              disabled={syncing || wallets.length === 0}
              variant="outline"
              className="border-white/20"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${syncing ? 'animate-spin' : ''}`} />
              Sync All
            </Button>
            <Button
              onClick={() => setShowAddModal(true)}
              className="gradient-primary"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Wallet
            </Button>
          </div>
        </div>

        {/* Info Alert */}
        <Alert className="mb-6 bg-blue-500/10 border-blue-500/30">
          <Eye className="w-4 h-4 text-blue-400" />
          <AlertDescription className="theme-text-secondary">
            Add any Solana wallet address to monitor its holdings in real-time. Perfect for tracking family wallets, cold storage, or investment accounts.
          </AlertDescription>
        </Alert>

        {/* Portfolio Overview */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Card className="theme-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 gradient-primary rounded-full flex items-center justify-center">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm theme-text-tertiary">Tracked Wallets</p>
                  <p className="text-2xl font-bold theme-text">{wallets.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="theme-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-500/20 rounded-full flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-green-400" />
                </div>
                <div>
                  <p className="text-sm theme-text-tertiary">Total Value</p>
                  <p className="text-2xl font-bold theme-text">
                    ${totalValue.toFixed(2)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="theme-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-500/20 rounded-full flex items-center justify-center">
                  <img 
                    src="https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/So11111111111111111111111111111111111111112/logo.png"
                    className="w-6 h-6"
                    alt="SOL"
                  />
                </div>
                <div>
                  <p className="text-sm theme-text-tertiary">Total SOL</p>
                  <p className="text-2xl font-bold theme-text">{totalSOL.toFixed(4)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="theme-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-500/20 rounded-full flex items-center justify-center">
                  <img 
                    src="https://img.icons8.com/color/96/flower.png"
                    className="w-6 h-6"
                    alt="BLOOM"
                  />
                </div>
                <div>
                  <p className="text-sm theme-text-tertiary">Total $BLOOM</p>
                  <p className="text-2xl font-bold theme-text">{totalBLOOM.toFixed(2)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Wallets List */}
        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full mx-auto"></div>
          </div>
        ) : wallets.length === 0 ? (
          <Card className="theme-card">
            <CardContent className="p-12 text-center">
              <Wallet className="w-16 h-16 mx-auto mb-4 theme-text-tertiary" />
              <h3 className="text-xl font-semibold theme-text mb-2">No Wallets Added</h3>
              <p className="theme-text-secondary mb-6">
                Add wallet addresses to start tracking your complete portfolio
              </p>
              <Button onClick={() => setShowAddModal(true)} className="gradient-primary">
                <Plus className="w-4 h-4 mr-2" />
                Add First Wallet
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {wallets.map((wallet) => {
              const walletData = portfolioData?.wallets?.find(
                w => w.address === wallet.watched_wallet_address
              );
              
              return (
                <Card 
                  key={wallet.id} 
                  className="theme-card hover:shadow-lg transition-shadow"
                  style={{ borderLeft: `4px solid ${wallet.color}` }}
                >
                  <CardHeader className="pb-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-12 h-12 rounded-full flex items-center justify-center"
                          style={{ backgroundColor: wallet.color + '20' }}
                        >
                          <Wallet className="w-6 h-6" style={{ color: wallet.color }} />
                        </div>
                        <div>
                          <CardTitle className="theme-text">{wallet.wallet_label}</CardTitle>
                          <p className="text-xs theme-text-tertiary mt-1">
                            {wallet.watched_wallet_address.slice(0, 8)}...
                            {wallet.watched_wallet_address.slice(-8)}
                          </p>
                          {wallet.is_primary && (
                            <Badge className="mt-1 bg-yellow-500/20 text-yellow-400 border-yellow-500/30">
                              Primary
                            </Badge>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          if (confirm('Remove this wallet from tracking?')) {
                            deleteWalletMutation.mutate(wallet.id);
                          }
                        }}
                        className="text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {portfolioLoading ? (
                      <div className="text-center py-4">
                        <div className="animate-spin w-6 h-6 border-4 border-purple-500 border-t-transparent rounded-full mx-auto"></div>
                      </div>
                    ) : walletData ? (
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-sm theme-text-tertiary">Total Value</span>
                          <span className="font-bold theme-text text-lg">
                            ${walletData.total_value_usd?.toFixed(2) || '0.00'}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm theme-text-tertiary">SOL Balance</span>
                          <span className="font-semibold theme-text">
                            {walletData.sol_balance?.toFixed(4) || '0.0000'} SOL
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm theme-text-tertiary">$BLOOM Balance</span>
                          <span className="font-semibold theme-text">
                            {walletData.bloom_balance?.toFixed(2) || '0.00'} BLOOM
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm theme-text-tertiary">Token Count</span>
                          <span className="font-semibold theme-text">
                            {walletData.token_count || 0} tokens
                          </span>
                        </div>
                        <div className="pt-2 border-t border-white/10">
                          <span className="text-xs theme-text-tertiary">
                            Last synced: {wallet.last_synced 
                              ? new Date(wallet.last_synced).toLocaleString()
                              : 'Never'}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-center theme-text-tertiary py-4">No data available</p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <AddWalletModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['watched-wallets'] });
          setShowAddModal(false);
        }}
      />
    </div>
  );
}