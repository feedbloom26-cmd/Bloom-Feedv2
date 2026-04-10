import React, { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, Image, Wallet, AlertCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { useBackend } from "@/hooks/useBackend";
import { useSolanaWallet } from "../components/wallet/SolanaWalletProvider";

import SolanaNFTMinter from "../components/blockchain/SolanaNFTMinter";
import CreateCollectionModal from "../components/cnft/CreateCollectionModal";
import MintCompressedNFTModal from "../components/cnft/MintCompressedNFTModal";

export default function Create() {
  const base44 = useBackend();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("nft");
  const { connected, connectWallet, connecting } = useSolanaWallet();
  const [user, setUser] = useState(null);
  const [showCreateCollection, setShowCreateCollection] = useState(false);
  const [showMintCNFT, setShowMintCNFT] = useState(false);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const isAuth = await base44.auth.isAuthenticated();
      if (isAuth) {
        const currentUser = await base44.auth.me();
        setUser(currentUser);
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error("Error loading user:", error);
      setUser(null);
    }
  };

  const handleMintSuccess = () => {
    navigate(createPageUrl("Marketplace"));
  };

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold theme-text glow-text mb-2">Create on Solana</h1>
          <p className="theme-text-secondary">Mint NFTs on Solana blockchain and share your creativity</p>
        </div>

        {/* Wallet Connection Warning */}
        {user && !connected && (
          <Card className="bg-yellow-500/10 border-yellow-500/20 mb-6">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <AlertCircle className="w-6 h-6 text-yellow-400 flex-shrink-0 mt-1" />
                <div className="flex-1">
                  <h3 className="theme-text font-semibold mb-2">Wallet Not Connected</h3>
                  <p className="theme-text-secondary text-sm mb-4">
                    You need to connect your Phantom wallet to mint NFTs on Solana blockchain.
                  </p>
                  <Button 
                    onClick={connectWallet}
                    disabled={connecting}
                    className="gradient-primary"
                  >
                    {connecting ? (
                      <>Connecting...</>
                    ) : (
                      <>
                        <Wallet className="w-4 h-4 mr-2" />
                        Connect Wallet Now
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-white/5 border border-white/10 mb-8">
            <TabsTrigger value="nft" className="data-[state=active]:bg-purple-500">
              <Sparkles className="w-4 h-4 mr-2" />
              Mint NFT
            </TabsTrigger>
            <TabsTrigger value="compressed" className="data-[state=active]:bg-purple-500">
              <Sparkles className="w-4 h-4 mr-2" />
              Compressed NFTs
            </TabsTrigger>
            {user?.role === 'admin' && (
              <TabsTrigger value="collection" className="data-[state=active]:bg-purple-500">
                <Image className="w-4 h-4 mr-2" />
                Manage Collections
              </TabsTrigger>
            )}
            <TabsTrigger value="post" className="data-[state=active]:bg-purple-500">
              <Image className="w-4 h-4 mr-2" />
              Create Post
            </TabsTrigger>
          </TabsList>

          <TabsContent value="nft">
            <Card className="bg-[#15161A] border-white/10">
              <CardHeader>
                <CardTitle className="theme-text flex items-center gap-2">
                  <Sparkles className="w-6 h-6 text-purple-400" />
                  Mint Your NFT on Solana
                </CardTitle>
                <p className="theme-text-secondary text-sm">
                  Your NFT will be minted on Solana blockchain using Metaplex standard
                </p>
              </CardHeader>
              <CardContent>
                {connected ? (
                  <SolanaNFTMinter onSuccess={handleMintSuccess} />
                ) : (
                  <div className="text-center p-8">
                    <Wallet className="w-12 h-12 mx-auto mb-4 text-gray-500" />
                    <h3 className="text-xl font-semibold theme-text mb-2">Connect Your Wallet to Mint</h3>
                    <p className="theme-text-secondary mb-6">
                      A Solana wallet (e.g., Phantom) is required to mint NFTs.
                    </p>
                    <Button 
                      onClick={connectWallet}
                      disabled={connecting}
                      className="gradient-primary"
                    >
                      {connecting ? (
                        <>Connecting...</>
                      ) : (
                        <>
                          <Wallet className="w-4 h-4 mr-2" />
                          Connect Wallet
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="compressed">
            <Card className="bg-[#15161A] border-white/10">
              <CardHeader>
                <CardTitle className="theme-text flex items-center gap-2">
                  <Sparkles className="w-6 h-6 text-yellow-400" />
                  Compressed NFTs (cNFTs)
                  <span className="text-sm font-normal text-green-400">~1000x Cheaper</span>
                </CardTitle>
                <p className="theme-text-secondary text-sm">
                  Mint at ~0.0001 SOL per NFT - perfect for large collections
                </p>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4">
                  <Card 
                    className="bg-white/5 border-white/10 p-6 hover:border-purple-500 transition-colors cursor-pointer" 
                    onClick={() => connected && setShowCreateCollection(true)}
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 gradient-primary rounded-lg flex items-center justify-center flex-shrink-0">
                        <Image className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-bold text-white mb-1">Create Collection</h3>
                        <p className="text-sm text-gray-400 mb-2">Set up a Merkle Tree for compressed NFTs</p>
                        <p className="text-xs text-purple-300">Cost: ~0.01-0.05 SOL</p>
                      </div>
                    </div>
                  </Card>
                  
                  <Card 
                    className="bg-white/5 border-white/10 p-6 hover:border-green-500 transition-colors cursor-pointer" 
                    onClick={() => connected && setShowMintCNFT(true)}
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Sparkles className="w-6 h-6 text-green-400" />
                      </div>
                      <div>
                        <h3 className="font-bold text-white mb-1">Mint cNFT</h3>
                        <p className="text-sm text-gray-400 mb-2">Mint compressed NFTs to your collection</p>
                        <p className="text-xs text-green-300">Cost: ~0.0001 SOL per mint</p>
                      </div>
                    </div>
                  </Card>
                </div>

                {!connected && (
                  <div className="mt-6 text-center p-6 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                    <p className="text-white mb-4">Connect your wallet to use compressed NFTs</p>
                    <Button onClick={connectWallet} disabled={connecting} className="gradient-primary">
                      {connecting ? 'Connecting...' : 'Connect Wallet'}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {user?.role === 'admin' && (
            <TabsContent value="collection">
              <Card className="bg-[#15161A] border-white/10">
                <CardContent className="p-12 text-center">
                  <Image className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                  <h3 className="text-xl font-semibold theme-text mb-2">Manage Collections</h3>
                  <p className="theme-text-secondary mb-6">
                    Create and manage your NFT collections
                  </p>
                  <Button 
                    onClick={() => navigate(createPageUrl("ManageCollections"))}
                    className="gradient-primary"
                  >
                    Go to Collections Manager
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          <TabsContent value="post">
            <Card className="bg-[#15161A] border-white/10">
              <CardContent className="p-12 text-center">
                <Image className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                <h3 className="text-xl font-semibold theme-text mb-2">Create a Post</h3>
                <p className="theme-text-secondary mb-6">
                  Go to the Explore page to create and share your content
                </p>
                <Button 
                  onClick={() => navigate(createPageUrl("Explore"))}
                  className="gradient-primary"
                >
                  Go to Explore
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Compressed NFT Modals */}
        <CreateCollectionModal 
          open={showCreateCollection} 
          onClose={() => setShowCreateCollection(false)}
          onSuccess={() => {
            setShowCreateCollection(false);
            alert('Collection created! You can now mint compressed NFTs.');
          }}
        />
        <MintCompressedNFTModal 
          open={showMintCNFT} 
          onClose={() => setShowMintCNFT(false)}
          onSuccess={() => {
            setShowMintCNFT(false);
            navigate(createPageUrl("Marketplace"));
          }}
        />
      </div>
    </div>
  );
}