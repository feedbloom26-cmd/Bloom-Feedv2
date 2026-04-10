import React, { useState } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Star,
  Check,
  X,
  Search,
  Loader2,
  ExternalLink,
} from "lucide-react";
import { motion } from "framer-motion";

export default function AdminFeaturedCollections() {
  const base44 = useBackend();
  const [searchQuery, setSearchQuery] = useState("");
  const queryClient = useQueryClient();

  // Fetch all collections
  const { data: allCollections, isLoading: collectionsLoading } = useQuery({
    queryKey: ['admin-all-collections'],
    queryFn: () => base44.entities.Collection.list('-created_date'),
    initialData: [],
  });

  // Toggle featured status
  const toggleFeaturedMutation = useMutation({
    mutationFn: async ({ collectionId, isFeatured }) => {
      await base44.entities.Collection.update(collectionId, { featured: !isFeatured });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-all-collections'] });
    },
  });

  const handleToggleFeatured = (collectionId, isFeatured) => {
    const action = isFeatured ? 'remove from' : 'add to';
    const confirmed = window.confirm(`Are you sure you want to ${action} featured?`);
    if (confirmed) {
      toggleFeaturedMutation.mutate({ collectionId, isFeatured });
    }
  };

  // Filter collections
  const featuredCollections = allCollections.filter(col => col.featured);
  const searchedCollections = allCollections.filter(col => 
    col.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    col.creator_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen theme-bg p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold theme-text mb-2">Featured Collections Management</h1>
            <p className="theme-text-secondary">Control which collections appear in the hero carousel</p>
          </div>
          <Badge className="gradient-primary text-white px-4 py-2">
            <Star className="w-4 h-4 mr-2" />
            {featuredCollections.length} Featured
          </Badge>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">Featured Collections</span>
                <Star className="w-4 h-4 text-yellow-500" />
              </div>
              <p className="text-2xl font-bold theme-text">{featuredCollections.length}</p>
              <p className="text-xs theme-text-tertiary">Currently active</p>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">Total Collections</span>
                <Check className="w-4 h-4 text-green-500" />
              </div>
              <p className="text-2xl font-bold theme-text">{allCollections.length}</p>
              <p className="text-xs theme-text-tertiary">In marketplace</p>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">Verified</span>
                <Check className="w-4 h-4 text-blue-500" />
              </div>
              <p className="text-2xl font-bold theme-text">
                {allCollections.filter(c => c.is_verified).length}
              </p>
              <p className="text-xs theme-text-tertiary">Verified collections</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="manage" className="space-y-6">
          <TabsList className="theme-card border-white/10">
            <TabsTrigger value="manage" className="data-[state=active]:gradient-primary">
              <Star className="w-4 h-4 mr-2" />
              Manage Featured
            </TabsTrigger>
            <TabsTrigger value="all" className="data-[state=active]:gradient-primary">
              <Search className="w-4 h-4 mr-2" />
              All Collections
            </TabsTrigger>
          </TabsList>

          {/* MANAGE FEATURED TAB */}
          <TabsContent value="manage">
            <Card className="theme-card border-white/10">
              <CardHeader>
                <CardTitle className="theme-text">Currently Featured Collections</CardTitle>
              </CardHeader>
              <CardContent>
                {collectionsLoading ? (
                  <div className="text-center py-8">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto theme-text-tertiary" />
                  </div>
                ) : featuredCollections.length === 0 ? (
                  <div className="text-center py-8">
                    <Star className="w-12 h-12 mx-auto theme-text-tertiary mb-3" />
                    <p className="theme-text-secondary">No featured collections yet</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {featuredCollections.map((collection, index) => (
                      <motion.div
                        key={collection.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.05 }}
                        className="bg-white/5 rounded-xl border border-white/10 overflow-hidden"
                      >
                        <div className="relative">
                          <img
                            src={collection.banner_url || collection.logo_url}
                            alt={collection.name}
                            className="w-full h-48 object-cover"
                          />
                          <div className="absolute top-2 right-2">
                            <Badge className="bg-yellow-500/90 text-white">
                              <Star className="w-3 h-3 mr-1 fill-white" />
                              Featured
                            </Badge>
                          </div>
                        </div>
                        
                        <div className="p-4">
                          <h4 className="font-bold theme-text mb-1">{collection.name}</h4>
                          <p className="text-sm theme-text-tertiary mb-3">by {collection.creator_name}</p>
                          
                          <div className="flex gap-2 mb-3">
                            <div className="flex-1">
                              <p className="text-xs theme-text-tertiary">Floor</p>
                              <p className="font-bold theme-text">{collection.floor_price} SOL</p>
                            </div>
                            <div className="flex-1">
                              <p className="text-xs theme-text-tertiary">Items</p>
                              <p className="font-bold theme-text">{collection.total_supply || 0}</p>
                            </div>
                          </div>
                          
                          <div className="flex gap-2">
                            <Button
                              onClick={() => handleToggleFeatured(collection.id, true)}
                              disabled={toggleFeaturedMutation.isPending}
                              size="sm"
                              variant="outline"
                              className="flex-1 border-red-500/30 hover:bg-red-500/10 text-red-400"
                            >
                              <X className="w-4 h-4 mr-2" />
                              Remove
                            </Button>
                            <Button
                              onClick={() => window.open(`/collection?id=${collection.id}`, '_blank')}
                              size="sm"
                              variant="outline"
                              className="border-white/20"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ALL COLLECTIONS TAB */}
          <TabsContent value="all">
            <Card className="theme-card border-white/10">
              <CardHeader>
                <div className="flex items-center gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 theme-text-tertiary" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search collections by name or creator..."
                      className="pl-10 bg-white/5 border-white/10 theme-text"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {collectionsLoading ? (
                  <div className="text-center py-8">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto theme-text-tertiary" />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {searchedCollections.map((collection, index) => (
                      <motion.div
                        key={collection.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.02 }}
                        className="bg-white/5 rounded-xl border border-white/10 overflow-hidden"
                      >
                        <div className="relative">
                          <img
                            src={collection.banner_url || collection.logo_url}
                            alt={collection.name}
                            className="w-full h-48 object-cover"
                          />
                          {collection.featured && (
                            <div className="absolute top-2 right-2">
                              <Badge className="bg-yellow-500/90 text-white">
                                <Star className="w-3 h-3 mr-1 fill-white" />
                                Featured
                              </Badge>
                            </div>
                          )}
                        </div>
                        
                        <div className="p-4">
                          <h4 className="font-bold theme-text mb-1">{collection.name}</h4>
                          <p className="text-sm theme-text-tertiary mb-3">by {collection.creator_name}</p>
                          
                          <div className="flex gap-2 mb-3">
                            <div className="flex-1">
                              <p className="text-xs theme-text-tertiary">Floor</p>
                              <p className="font-bold theme-text">{collection.floor_price} SOL</p>
                            </div>
                            <div className="flex-1">
                              <p className="text-xs theme-text-tertiary">Items</p>
                              <p className="font-bold theme-text">{collection.total_supply || 0}</p>
                            </div>
                          </div>
                          
                          <Button
                            onClick={() => handleToggleFeatured(collection.id, collection.featured)}
                            disabled={toggleFeaturedMutation.isPending}
                            size="sm"
                            className={collection.featured ? 
                              "w-full border-red-500/30 hover:bg-red-500/10 text-red-400" :
                              "w-full gradient-primary"
                            }
                            variant={collection.featured ? "outline" : "default"}
                          >
                            {collection.featured ? (
                              <>
                                <X className="w-4 h-4 mr-2" />
                                Remove from Featured
                              </>
                            ) : (
                              <>
                                <Star className="w-4 h-4 mr-2" />
                                Add to Featured
                              </>
                            )}
                          </Button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}