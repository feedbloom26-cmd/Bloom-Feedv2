
import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Plus, Edit, Trash2, Star, Upload } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";

import CreateCollectionModal from "../components/collections/CreateCollectionModal";
import EditCollectionModal from "../components/collections/EditCollectionModal";

export default function ManageCollections() {
  const base44 = useBackend();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCollection, setEditingCollection] = useState(null);
  const [user, setUser] = useState(null);
  
  const queryClient = useQueryClient();

  // Load current user to check if admin
  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    } catch (error) {
      console.error("Error loading user:", error);
    }
  };

  const { data: collections, isLoading } = useQuery({
    queryKey: ['collections'],
    queryFn: () => base44.entities.Collection.list("-created_date"),
    initialData: [],
  });

  const deleteCollectionMutation = useMutation({
    mutationFn: (collectionId) => base44.entities.Collection.delete(collectionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] });
    },
  });

  const toggleFeaturedMutation = useMutation({
    mutationFn: ({ id, is_verified }) => 
      base44.entities.Collection.update(id, { is_verified }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] });
    },
  });

  const handleDelete = async (collectionId) => {
    if (confirm("Are you sure you want to delete this collection?")) {
      deleteCollectionMutation.mutate(collectionId);
    }
  };

  const toggleFeatured = (collection) => {
    // Only admins can feature collections
    if (user?.role !== 'admin') {
      alert("Only admins can feature collections. Please contact support.");
      return;
    }
    
    toggleFeaturedMutation.mutate({
      id: collection.id,
      is_verified: !collection.is_verified,
    });
  };

  return (
    <div className="min-h-screen bg-[#0A0B0D] p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white glow-text">Manage Collections</h1>
            <p className="text-gray-400 mt-1">
              Create and manage your NFT collections. 
              {user?.role === 'admin' && " Mark collections as featured to show them in the hero carousel."}
            </p>
          </div>
          <Button
            onClick={() => setShowCreateModal(true)}
            className="gradient-primary glow-border"
          >
            <Plus className="w-5 h-5 mr-2" />
            Create Collection
          </Button>
        </div>

        {/* Featured Collections Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
            <Star className="w-6 h-6 text-yellow-400" />
            Featured in Hero Carousel
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {collections.filter(c => c.is_verified).map((collection) => (
              <CollectionCard
                key={collection.id}
                collection={collection}
                onEdit={() => setEditingCollection(collection)}
                onDelete={() => handleDelete(collection.id)}
                onToggleFeatured={() => toggleFeatured(collection)}
                isFeatured={true}
              />
            ))}
            {collections.filter(c => c.is_verified).length === 0 && (
              <div className="col-span-full text-center py-8 glass-effect rounded-xl">
                <Star className="w-12 h-12 text-gray-500 mx-auto mb-3" />
                <p className="text-gray-400">No featured collections yet</p>
                <p className="text-gray-500 text-sm">Click the star icon on any collection to feature it</p>
              </div>
            )}
          </div>
        </div>

        {/* All Collections */}
        <div>
          <h2 className="text-2xl font-bold text-white mb-4">All Collections</h2>
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array(6).fill(0).map((_, i) => (
                <Skeleton key={i} className="h-64 bg-white/5 rounded-xl" />
              ))}
            </div>
          ) : collections.length === 0 ? (
            <div className="text-center py-20 glass-effect rounded-xl">
              <Upload className="w-16 h-16 text-gray-500 mx-auto mb-4" />
              <p className="text-gray-400 text-lg mb-2">No collections yet</p>
              <p className="text-gray-500 mb-6">Create your first collection to get started</p>
              <Button onClick={() => setShowCreateModal(true)} className="gradient-primary">
                <Plus className="w-5 h-5 mr-2" />
                Create Collection
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {collections.map((collection, index) => (
                <motion.div
                  key={collection.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <CollectionCard
                    collection={collection}
                    onEdit={() => setEditingCollection(collection)}
                    onDelete={() => handleDelete(collection.id)}
                    onToggleFeatured={() => toggleFeatured(collection)}
                    isFeatured={collection.is_verified}
                  />
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <CreateCollectionModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['collections'] });
          setShowCreateModal(false);
        }}
      />

      {editingCollection && (
        <EditCollectionModal
          open={!!editingCollection}
          onClose={() => setEditingCollection(null)}
          collection={editingCollection}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['collections'] });
            setEditingCollection(null);
          }}
        />
      )}
    </div>
  );
}

function CollectionCard({ collection, onEdit, onDelete, onToggleFeatured, isFeatured }) {
  const [user, setUser] = useState(null);
  
  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    } catch (error) {
      console.error("Error loading user:", error);
    }
  };

  const isAdmin = user?.role === 'admin';

  return (
    <Card className="bg-[#15161A] border-white/10 overflow-hidden hover:border-purple-500/50 transition-all group">
      {/* Banner */}
      <div className="relative h-32 bg-gradient-to-r from-purple-900 to-pink-900">
        {collection.banner_url ? (
          <img src={collection.banner_url} alt={collection.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-500">
            No banner
          </div>
        )}
        
        {/* Featured Badge */}
        {isFeatured && (
          <Badge className="absolute top-2 left-2 bg-yellow-500/20 text-yellow-400 border-yellow-500/50">
            <Star className="w-3 h-3 mr-1" />
            Featured
          </Badge>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="flex items-start gap-3 mb-3">
          <div className="w-12 h-12 rounded-xl overflow-hidden border-2 border-purple-500 flex-shrink-0">
            {collection.logo_url ? (
              <img src={collection.logo_url} alt="Logo" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full gradient-secondary flex items-center justify-center text-white font-bold">
                {collection.name[0]}
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-white truncate">{collection.name}</h3>
            <p className="text-sm text-gray-400 truncate">{collection.creator_name || "Creator"}</p>
          </div>
        </div>

        <p className="text-sm text-gray-400 line-clamp-2 mb-4">
          {collection.description || "No description"}
        </p>

        <div className="grid grid-cols-3 gap-2 mb-4 text-center">
          <div>
            <p className="text-xs text-gray-500">Floor</p>
            <p className="text-sm font-semibold text-white">{collection.floor_price || 0} SOL</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Volume</p>
            <p className="text-sm font-semibold text-white">{collection.total_volume || 0}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Items</p>
            <p className="text-sm font-semibold text-white">{collection.total_supply || 0}</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          {isAdmin && (
            <Button
              variant="outline"
              size="sm"
              onClick={onToggleFeatured}
              className={isFeatured 
                ? "border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/10 flex-1" 
                : "border-white/20 text-white hover:bg-white/5 flex-1"
              }
              title={isAdmin ? (isFeatured ? "Remove from featured" : "Mark as featured") : "Admin only"}
            >
              <Star className={`w-4 h-4 mr-1 ${isFeatured ? "fill-yellow-400" : ""}`} />
              {isFeatured ? "Featured" : "Feature"}
            </Button>
          )}
          <Button
            variant="outline"
            size="icon"
            onClick={onEdit}
            className="border-white/20 text-white hover:bg-white/5"
          >
            <Edit className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={onDelete}
            className="border-red-500/50 text-red-400 hover:bg-red-500/10"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
