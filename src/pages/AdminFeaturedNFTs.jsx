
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
  Clock,
  Filter,
} from "lucide-react";
import { motion } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import { EmailNotifications } from "@/components/utils/emailNotifications";

export default function AdminFeaturedNFTs() {
  const base44 = useBackend();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const queryClient = useQueryClient();

  // Fetch all NFTs
  const { data: allNFTs, isLoading: nftsLoading } = useQuery({
    queryKey: ['admin-all-nfts'],
    queryFn: () => base44.entities.NFT.list('-created_date'),
    initialData: [],
  });

  // Fetch featured requests
  const { data: requests, isLoading: requestsLoading } = useQuery({
    queryKey: ['featured-requests'],
    queryFn: () => base44.entities.FeaturedNFTRequest.list('-created_date'),
    initialData: [],
  });

  // Toggle featured status
  const toggleFeaturedMutation = useMutation({
    mutationFn: async ({ nftId, isFeatured }) => {
      await base44.entities.NFT.update(nftId, { featured: !isFeatured });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-all-nfts'] });
    },
  });

  // Approve featured request
  const approveRequestMutation = useMutation({
    mutationFn: async (requestId) => {
      const request = requests.find(r => r.id === requestId);
      
      // Update NFT to featured
      await base44.entities.NFT.update(request.nft_id, { featured: true });
      
      // Update request status
      const user = await base44.auth.me();
      await base44.entities.FeaturedNFTRequest.update(requestId, {
        status: 'approved',
        reviewed_by: user.email,
        review_date: new Date().toISOString(),
        featured_until: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
      });

      // Send in-app notification to creator
      await base44.entities.Notification.create({
        user_address: request.nft_creator,
        type: 'achievement',
        title: '⭐ NFT Featured!',
        message: `Your NFT "${request.nft_title}" has been featured on the marketplace!`,
        from_user: user.email,
        from_user_name: 'BloomFeed Team',
        action_url: `/nft/${request.nft_id}`,
        metadata: { nft_id: request.nft_id },
      });

      // Get creator's email
      const creators = await base44.entities.User.filter({ 
        wallet_address: request.nft_creator 
      });
      
      if (creators.length > 0 && creators[0].email) {
        // Check if user wants email notifications
        const shouldSend = await EmailNotifications.shouldSendEmail(
          request.nft_creator,
          'achievement'
        );

        if (shouldSend) {
          // Send email notification
          await EmailNotifications.sendFeaturedApproval({
            recipientEmail: creators[0].email,
            nftTitle: request.nft_title,
            nftUrl: `${window.location.origin}/nft?id=${request.nft_id}`,
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['featured-requests'] });
      queryClient.invalidateQueries({ queryKey: ['admin-all-nfts'] });
    },
  });

  // Reject featured request
  const rejectRequestMutation = useMutation({
    mutationFn: async ({ requestId, reason }) => {
      const request = requests.find(r => r.id === requestId);
      const user = await base44.auth.me();
      
      await base44.entities.FeaturedNFTRequest.update(requestId, {
        status: 'rejected',
        reviewed_by: user.email,
        review_date: new Date().toISOString(),
        rejection_reason: reason,
      });

      // Send in-app notification to creator
      await base44.entities.Notification.create({
        user_address: request.nft_creator,
        type: 'message',
        title: 'Featured Request Update',
        message: `Your featured request for "${request.nft_title}" was not approved. ${reason}`,
        from_user: user.email,
        from_user_name: 'BloomFeed Team',
      });

      // Get creator's email and send email notification
      const creators = await base44.entities.User.filter({ 
        wallet_address: request.nft_creator 
      });
      
      if (creators.length > 0 && creators[0].email) {
        const shouldSend = await EmailNotifications.shouldSendEmail(
          request.nft_creator,
          'message'
        );

        if (shouldSend) {
          await EmailNotifications.sendFeaturedRejection({
            recipientEmail: creators[0].email,
            nftTitle: request.nft_title,
            reason: reason,
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['featured-requests'] });
    },
  });

  const handleApproveRequest = (requestId) => {
    const confirmed = window.confirm('Approve this featured NFT request? The NFT will be featured for 30 days.');
    if (confirmed) {
      approveRequestMutation.mutate(requestId);
    }
  };

  const handleRejectRequest = (requestId) => {
    const reason = window.prompt('Rejection reason (will be sent to creator):');
    if (reason) {
      rejectRequestMutation.mutate({ requestId, reason });
    }
  };

  const handleToggleFeatured = (nftId, isFeatured) => {
    const action = isFeatured ? 'remove from' : 'add to';
    const confirmed = window.confirm(`Are you sure you want to ${action} featured?`);
    if (confirmed) {
      toggleFeaturedMutation.mutate({ nftId, isFeatured });
    }
  };

  // Filter NFTs
  const featuredNFTs = allNFTs.filter(nft => nft.featured);
  const searchedNFTs = allNFTs.filter(nft => 
    nft.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    nft.creator_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Filter requests
  const filteredRequests = requests.filter(req => 
    filterStatus === 'all' || req.status === filterStatus
  );

  const pendingCount = requests.filter(r => r.status === 'pending').length;

  return (
    <div className="min-h-screen theme-bg p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold theme-text mb-2">Featured NFTs Management</h1>
            <p className="theme-text-secondary">Control which NFTs appear in featured sections</p>
          </div>
          <Badge className="gradient-primary text-white px-4 py-2">
            <Star className="w-4 h-4 mr-2" />
            {featuredNFTs.length} Featured
          </Badge>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">Featured NFTs</span>
                <Star className="w-4 h-4 text-yellow-500" />
              </div>
              <p className="text-2xl font-bold theme-text">{featuredNFTs.length}</p>
              <p className="text-xs theme-text-tertiary">Currently active</p>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">Pending Requests</span>
                <Clock className="w-4 h-4 text-orange-500" />
              </div>
              <p className="text-2xl font-bold theme-text">{pendingCount}</p>
              <p className="text-xs theme-text-tertiary">Awaiting review</p>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">Approved</span>
                <Check className="w-4 h-4 text-green-500" />
              </div>
              <p className="text-2xl font-bold theme-text">
                {requests.filter(r => r.status === 'approved').length}
              </p>
              <p className="text-xs theme-text-tertiary">All time</p>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">Rejected</span>
                <X className="w-4 h-4 text-red-500" />
              </div>
              <p className="text-2xl font-bold theme-text">
                {requests.filter(r => r.status === 'rejected').length}
              </p>
              <p className="text-xs theme-text-tertiary">All time</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="requests" className="space-y-6">
          <TabsList className="theme-card border-white/10">
            <TabsTrigger value="requests" className="data-[state=active]:gradient-primary">
              <Clock className="w-4 h-4 mr-2" />
              Feature Requests ({pendingCount})
            </TabsTrigger>
            <TabsTrigger value="manage" className="data-[state=active]:gradient-primary">
              <Star className="w-4 h-4 mr-2" />
              Manage Featured
            </TabsTrigger>
            <TabsTrigger value="all" className="data-[state=active]:gradient-primary">
              <Search className="w-4 h-4 mr-2" />
              All NFTs
            </TabsTrigger>
          </TabsList>

          {/* REQUESTS TAB */}
          <TabsContent value="requests">
            <Card className="theme-card border-white/10">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="theme-text">Featured Requests</CardTitle>
                  <div className="flex items-center gap-2">
                    <Filter className="w-4 h-4 theme-text-tertiary" />
                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="bg-white/5 border border-white/10 rounded-lg px-3 py-1 theme-text text-sm"
                    >
                      <option value="all">All Status</option>
                      <option value="pending">Pending</option>
                      <option value="approved">Approved</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {requestsLoading ? (
                  <div className="text-center py-8">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto theme-text-tertiary" />
                  </div>
                ) : filteredRequests.length === 0 ? (
                  <div className="text-center py-8">
                    <Clock className="w-12 h-12 mx-auto theme-text-tertiary mb-3" />
                    <p className="theme-text-secondary">No requests found</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredRequests.map((request, index) => (
                      <motion.div
                        key={request.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="bg-white/5 rounded-xl p-4 border border-white/10"
                      >
                        <div className="flex items-start gap-4">
                          <img
                            src={request.nft_image}
                            alt={request.nft_title}
                            className="w-24 h-24 rounded-lg object-cover"
                          />
                          
                          <div className="flex-1">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <h4 className="font-bold theme-text text-lg">{request.nft_title}</h4>
                                <p className="text-sm theme-text-tertiary">by {request.creator_name}</p>
                              </div>
                              <Badge className={
                                request.status === 'pending' ? 'bg-orange-500/20 text-orange-300' :
                                request.status === 'approved' ? 'bg-green-500/20 text-green-300' :
                                'bg-red-500/20 text-red-300'
                              }>
                                {request.status}
                              </Badge>
                            </div>

                            <div className="bg-black/20 rounded-lg p-3 mb-3">
                              <p className="text-sm theme-text-tertiary mb-1">Reason:</p>
                              <p className="text-sm theme-text">{request.reason}</p>
                            </div>

                            <div className="flex items-center justify-between">
                              <p className="text-xs theme-text-tertiary">
                                Requested {formatDistanceToNow(new Date(request.created_date), { addSuffix: true })}
                              </p>

                              {request.status === 'pending' && (
                                <div className="flex gap-2">
                                  <Button
                                    onClick={() => handleApproveRequest(request.id)}
                                    disabled={approveRequestMutation.isPending}
                                    size="sm"
                                    className="bg-green-500/20 hover:bg-green-500/30 text-green-300"
                                  >
                                    <Check className="w-4 h-4 mr-2" />
                                    Approve
                                  </Button>
                                  <Button
                                    onClick={() => handleRejectRequest(request.id)}
                                    disabled={rejectRequestMutation.isPending}
                                    variant="outline"
                                    size="sm"
                                    className="border-red-500/30 hover:bg-red-500/10 text-red-400"
                                  >
                                    <X className="w-4 h-4 mr-2" />
                                    Reject
                                  </Button>
                                </div>
                              )}

                              {request.status === 'rejected' && request.rejection_reason && (
                                <p className="text-xs text-red-400">
                                  Reason: {request.rejection_reason}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* MANAGE FEATURED TAB */}
          <TabsContent value="manage">
            <Card className="theme-card border-white/10">
              <CardHeader>
                <CardTitle className="theme-text">Currently Featured NFTs</CardTitle>
              </CardHeader>
              <CardContent>
                {nftsLoading ? (
                  <div className="text-center py-8">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto theme-text-tertiary" />
                  </div>
                ) : featuredNFTs.length === 0 ? (
                  <div className="text-center py-8">
                    <Star className="w-12 h-12 mx-auto theme-text-tertiary mb-3" />
                    <p className="theme-text-secondary">No featured NFTs yet</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {featuredNFTs.map((nft, index) => (
                      <motion.div
                        key={nft.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.05 }}
                        className="bg-white/5 rounded-xl border border-white/10 overflow-hidden"
                      >
                        <div className="relative">
                          <img
                            src={nft.image_url}
                            alt={nft.title}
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
                          <h4 className="font-bold theme-text mb-1">{nft.title}</h4>
                          <p className="text-sm theme-text-tertiary mb-3">by {nft.creator_name}</p>
                          
                          <div className="flex gap-2">
                            <Button
                              onClick={() => handleToggleFeatured(nft.id, true)}
                              disabled={toggleFeaturedMutation.isPending}
                              size="sm"
                              variant="outline"
                              className="flex-1 border-red-500/30 hover:bg-red-500/10 text-red-400"
                            >
                              <X className="w-4 h-4 mr-2" />
                              Remove
                            </Button>
                            <Button
                              onClick={() => window.open(`/nft/${nft.id}`, '_blank')}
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

          {/* ALL NFTs TAB */}
          <TabsContent value="all">
            <Card className="theme-card border-white/10">
              <CardHeader>
                <div className="flex items-center gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 theme-text-tertiary" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search NFTs by title or creator..."
                      className="pl-10 bg-white/5 border-white/10 theme-text"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {nftsLoading ? (
                  <div className="text-center py-8">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto theme-text-tertiary" />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {searchedNFTs.slice(0, 30).map((nft, index) => (
                      <motion.div
                        key={nft.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.02 }}
                        className="bg-white/5 rounded-xl border border-white/10 overflow-hidden"
                      >
                        <div className="relative">
                          <img
                            src={nft.image_url}
                            alt={nft.title}
                            className="w-full h-48 object-cover"
                          />
                          {nft.featured && (
                            <div className="absolute top-2 right-2">
                              <Badge className="bg-yellow-500/90 text-white">
                                <Star className="w-3 h-3 mr-1 fill-white" />
                                Featured
                              </Badge>
                            </div>
                          )}
                        </div>
                        
                        <div className="p-4">
                          <h4 className="font-bold theme-text mb-1">{nft.title}</h4>
                          <p className="text-sm theme-text-tertiary mb-3">by {nft.creator_name}</p>
                          
                          <Button
                            onClick={() => handleToggleFeatured(nft.id, nft.featured)}
                            disabled={toggleFeaturedMutation.isPending}
                            size="sm"
                            className={nft.featured ? 
                              "w-full border-red-500/30 hover:bg-red-500/10 text-red-400" :
                              "w-full gradient-primary"
                            }
                            variant={nft.featured ? "outline" : "default"}
                          >
                            {nft.featured ? (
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
