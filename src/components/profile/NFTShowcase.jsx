import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Image, Palette, ExternalLink, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useBackend } from "@/hooks/useBackend";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function NFTShowcase({ profileUser, isOwnProfile }) {
  const base44 = useBackend();
  const [activeTab, setActiveTab] = useState("created");

  const { data: createdNfts = [], isLoading: createdLoading } = useQuery({
    queryKey: ['profile-created-nfts', profileUser?.wallet_address],
    queryFn: () => base44.entities.NFT.filter({ creator: profileUser.wallet_address }),
    enabled: !!profileUser?.wallet_address,
  });

  const { data: ownedNfts = [], isLoading: ownedLoading } = useQuery({
    queryKey: ['profile-owned-nfts', profileUser?.wallet_address],
    queryFn: () => base44.entities.NFT.filter({ owner: profileUser.wallet_address }),
    enabled: !!profileUser?.wallet_address,
  });

  const loading = createdLoading || ownedLoading;
  const displayNfts = activeTab === "created" ? createdNfts : ownedNfts;

  const NFTMiniCard = ({ nft }) => (
    <Link to={`${createPageUrl("NFTDetail")}?id=${nft.id}`}>
      <div className="group relative aspect-square rounded-lg overflow-hidden bg-white/5 border border-white/10 hover:border-purple-500/50 transition-all">
        <img
          src={nft.image_url}
          alt={nft.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="absolute bottom-2 left-2 right-2">
            <p className="text-white text-sm font-semibold truncate">{nft.title}</p>
            <p className="text-purple-400 text-xs">{nft.price} SOL</p>
          </div>
        </div>
        {nft.is_verified && (
          <Badge className="absolute top-2 right-2 bg-purple-500 text-[10px]">Verified</Badge>
        )}
      </div>
    </Link>
  );

  return (
    <Card className="theme-card border-white/10">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg theme-text">
            <Image className="w-5 h-5 text-purple-400" />
            NFT Collection
          </CardTitle>
          <Link to={createPageUrl("Marketplace")}>
            <Button variant="ghost" size="sm" className="text-purple-400 hover:text-purple-300">
              View All
              <ExternalLink className="w-3 h-3 ml-1" />
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="w-full bg-white/5 mb-4">
            <TabsTrigger value="created" className="flex-1 data-[state=active]:bg-purple-500">
              <Palette className="w-3 h-3 mr-1" />
              Created ({createdNfts.length})
            </TabsTrigger>
            <TabsTrigger value="owned" className="flex-1 data-[state=active]:bg-purple-500">
              <Image className="w-3 h-3 mr-1" />
              Owned ({ownedNfts.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-0">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-purple-400" />
              </div>
            ) : displayNfts.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-400 text-sm">
                  {activeTab === "created" 
                    ? (isOwnProfile ? "You haven't created any NFTs yet" : "No NFTs created")
                    : (isOwnProfile ? "You don't own any NFTs yet" : "No NFTs owned")
                  }
                </p>
                {isOwnProfile && activeTab === "created" && (
                  <Link to={createPageUrl("Create")}>
                    <Button size="sm" className="mt-3 bg-purple-500 hover:bg-purple-600">
                      Create NFT
                    </Button>
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {displayNfts.slice(0, 6).map((nft) => (
                  <NFTMiniCard key={nft.id} nft={nft} />
                ))}
              </div>
            )}
            
            {displayNfts.length > 6 && (
              <p className="text-center text-xs text-gray-500 mt-3">
                +{displayNfts.length - 6} more NFTs
              </p>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}