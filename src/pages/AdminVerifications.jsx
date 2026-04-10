import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Shield, CheckCircle, XCircle, Clock, User, Image, Users, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function AdminVerifications() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [filter, setFilter] = useState("pending");

  const queryClient = useQueryClient();

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      setIsAdmin(currentUser.role === 'admin');
    } catch (error) {
      console.error("Error loading user:", error);
    }
  };

  const { data: requests, isLoading } = useQuery({
    queryKey: ['verification-requests'],
    queryFn: () => base44.entities.VerificationRequest.list("-created_date"),
    initialData: [],
    enabled: isAdmin,
  });

  const approveMutation = useMutation({
    mutationFn: async (request) => {
      // Update request status
      await base44.entities.VerificationRequest.update(request.id, {
        status: "approved",
        reviewed_by: user.wallet_address || user.email,
        review_date: new Date().toISOString()
      });

      // Update user verification status
      const users = await base44.entities.User.filter({ 
        wallet_address: request.user_address 
      });
      
      if (users.length > 0) {
        await base44.asServiceRole.entities.User.update(users[0].id, {
          is_verified: true
        });
      }

      // Send notification
      await base44.entities.Notification.create({
        user_address: request.user_address,
        type: "achievement",
        title: "🎉 Verification Approved!",
        message: "Congratulations! Your account has been verified. You now have the blue verification badge!",
        from_user: user.wallet_address || user.email,
        from_user_name: "BloomFeed Team",
        is_read: false
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['verification-requests'] });
      alert("✅ Request approved and user verified!");
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ request, reason }) => {
      await base44.entities.VerificationRequest.update(request.id, {
        status: "rejected",
        reviewed_by: user.wallet_address || user.email,
        review_date: new Date().toISOString(),
        rejection_reason: reason
      });

      // Send notification
      await base44.entities.Notification.create({
        user_address: request.user_address,
        type: "achievement",
        title: "Verification Request Update",
        message: `Your verification request was not approved. ${reason ? `Reason: ${reason}` : ''}`,
        from_user: user.wallet_address || user.email,
        from_user_name: "BloomFeed Team",
        is_read: false
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['verification-requests'] });
      setShowRejectModal(false);
      setRejectionReason("");
      setSelectedRequest(null);
      alert("Request rejected and user notified.");
    },
  });

  const handleReject = (request) => {
    setSelectedRequest(request);
    setShowRejectModal(true);
  };

  const handleRejectConfirm = () => {
    if (!rejectionReason.trim()) {
      alert("Please provide a reason for rejection");
      return;
    }
    rejectMutation.mutate({ request: selectedRequest, reason: rejectionReason });
  };

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center">
        <Card className="theme-card p-8">
          <Shield className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold theme-text mb-2 text-center">Access Denied</h2>
          <p className="theme-text-secondary text-center">Admin access required</p>
        </Card>
      </div>
    );
  }

  const filteredRequests = filter === "all" 
    ? requests 
    : requests.filter(r => r.status === filter);

  const stats = {
    pending: requests.filter(r => r.status === "pending").length,
    approved: requests.filter(r => r.status === "approved").length,
    rejected: requests.filter(r => r.status === "rejected").length,
  };

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold theme-text flex items-center gap-3">
              <Shield className="w-8 h-8 text-blue-400" />
              Verification Requests
            </h1>
            <p className="theme-text-secondary mt-1">Review and manage user verification applications</p>
          </div>
          <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/50">
            Admin Panel
          </Badge>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="theme-card p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-yellow-500/20 rounded-xl flex items-center justify-center">
                <Clock className="w-6 h-6 text-yellow-400" />
              </div>
              <div>
                <p className="text-3xl font-bold theme-text">{stats.pending}</p>
                <p className="text-sm theme-text-secondary">Pending Review</p>
              </div>
            </div>
          </Card>

          <Card className="theme-card p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-400" />
              </div>
              <div>
                <p className="text-3xl font-bold theme-text">{stats.approved}</p>
                <p className="text-sm theme-text-secondary">Approved</p>
              </div>
            </div>
          </Card>

          <Card className="theme-card p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center">
                <XCircle className="w-6 h-6 text-red-400" />
              </div>
              <div>
                <p className="text-3xl font-bold theme-text">{stats.rejected}</p>
                <p className="text-sm theme-text-secondary">Rejected</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={filter} onValueChange={setFilter}>
          <TabsList className="bg-white/5 border border-white/10 mb-6">
            <TabsTrigger value="pending">Pending ({stats.pending})</TabsTrigger>
            <TabsTrigger value="approved">Approved ({stats.approved})</TabsTrigger>
            <TabsTrigger value="rejected">Rejected ({stats.rejected})</TabsTrigger>
            <TabsTrigger value="all">All ({requests.length})</TabsTrigger>
          </TabsList>

          <TabsContent value={filter}>
            {isLoading ? (
              <div className="text-center py-20">
                <p className="theme-text-secondary">Loading requests...</p>
              </div>
            ) : filteredRequests.length === 0 ? (
              <Card className="theme-card p-12 text-center">
                <Shield className="w-16 h-16 theme-text-tertiary mx-auto mb-4" />
                <h3 className="text-xl font-semibold theme-text mb-2">No Requests</h3>
                <p className="theme-text-secondary">No {filter} verification requests found</p>
              </Card>
            ) : (
              <div className="space-y-4">
                {filteredRequests.map((request, index) => (
                  <motion.div
                    key={request.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card className={`theme-card overflow-hidden ${
                      request.status === 'pending' ? 'border-yellow-500/30' :
                      request.status === 'approved' ? 'border-green-500/30' :
                      'border-red-500/30'
                    }`}>
                      <CardContent className="p-6">
                        <div className="flex flex-col lg:flex-row gap-6">
                          {/* User Info */}
                          <div className="flex-1">
                            <div className="flex items-start justify-between mb-4">
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-12 gradient-secondary rounded-full flex items-center justify-center text-white font-bold text-lg">
                                  {request.user_name[0]}
                                </div>
                                <div>
                                  <h3 className="text-lg font-bold theme-text">{request.user_name}</h3>
                                  <p className="text-sm theme-text-tertiary">
                                    {request.user_address?.slice(0, 8)}...{request.user_address?.slice(-6)}
                                  </p>
                                </div>
                              </div>
                              <Badge className={
                                request.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
                                request.status === 'approved' ? 'bg-green-500/20 text-green-400' :
                                'bg-red-500/20 text-red-400'
                              }>
                                {request.status}
                              </Badge>
                            </div>

                            {/* Stats */}
                            <div className="grid grid-cols-3 gap-4 mb-4 p-4 bg-white/5 rounded-lg">
                              <div className="text-center">
                                <div className="flex items-center justify-center gap-1 mb-1">
                                  <Image className="w-4 h-4 text-purple-400" />
                                  <p className="font-bold theme-text">{request.nft_count}</p>
                                </div>
                                <p className="text-xs theme-text-tertiary">NFTs</p>
                              </div>
                              <div className="text-center">
                                <div className="flex items-center justify-center gap-1 mb-1">
                                  <Users className="w-4 h-4 text-blue-400" />
                                  <p className="font-bold theme-text">{request.follower_count}</p>
                                </div>
                                <p className="text-xs theme-text-tertiary">Followers</p>
                              </div>
                              <div className="text-center">
                                <div className="flex items-center justify-center gap-1 mb-1">
                                  <Clock className="w-4 h-4 text-gray-400" />
                                  <p className="font-bold theme-text text-sm">
                                    {formatDistanceToNow(new Date(request.created_date), { addSuffix: true })}
                                  </p>
                                </div>
                                <p className="text-xs theme-text-tertiary">Submitted</p>
                              </div>
                            </div>

                            {/* Reason */}
                            <div className="mb-4">
                              <p className="text-sm theme-text-tertiary mb-2">Reason for verification:</p>
                              <p className="theme-text">{request.reason}</p>
                            </div>

                            {/* Social Links */}
                            {(request.social_links.twitter || request.social_links.instagram || request.social_links.website) && (
                              <div className="space-y-2">
                                <p className="text-sm theme-text-tertiary">Social Links:</p>
                                <div className="flex flex-wrap gap-2">
                                  {request.social_links.twitter && (
                                    <a
                                      href={`https://twitter.com/${request.social_links.twitter.replace('@', '')}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex items-center gap-1 text-sm bg-white/5 px-3 py-1 rounded-lg hover:bg-white/10 transition-colors"
                                    >
                                      <ExternalLink className="w-3 h-3" />
                                      Twitter: {request.social_links.twitter}
                                    </a>
                                  )}
                                  {request.social_links.instagram && (
                                    <a
                                      href={`https://instagram.com/${request.social_links.instagram.replace('@', '')}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex items-center gap-1 text-sm bg-white/5 px-3 py-1 rounded-lg hover:bg-white/10 transition-colors"
                                    >
                                      <ExternalLink className="w-3 h-3" />
                                      Instagram: {request.social_links.instagram}
                                    </a>
                                  )}
                                  {request.social_links.website && (
                                    <a
                                      href={request.social_links.website}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex items-center gap-1 text-sm bg-white/5 px-3 py-1 rounded-lg hover:bg-white/10 transition-colors"
                                    >
                                      <ExternalLink className="w-3 h-3" />
                                      Website
                                    </a>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Rejection Reason */}
                            {request.status === 'rejected' && request.rejection_reason && (
                              <div className="mt-4 bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                                <p className="text-sm text-red-400 font-semibold mb-1">Rejection Reason:</p>
                                <p className="text-sm text-white">{request.rejection_reason}</p>
                              </div>
                            )}
                          </div>

                          {/* Actions */}
                          {request.status === 'pending' && (
                            <div className="flex flex-col gap-3 lg:w-48">
                              <Button
                                onClick={() => approveMutation.mutate(request)}
                                disabled={approveMutation.isLoading}
                                className="bg-green-600 hover:bg-green-700 text-white"
                              >
                                <CheckCircle className="w-4 h-4 mr-2" />
                                Approve
                              </Button>
                              <Button
                                onClick={() => handleReject(request)}
                                variant="outline"
                                className="border-red-500/50 text-red-400 hover:bg-red-500/10"
                              >
                                <XCircle className="w-4 h-4 mr-2" />
                                Reject
                              </Button>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Reject Modal */}
      <Dialog open={showRejectModal} onOpenChange={setShowRejectModal}>
        <DialogContent className="bg-[#15161A] border-white/10 text-white">
          <DialogHeader>
            <DialogTitle>Reject Verification Request</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="theme-text-secondary">
              Please provide a reason for rejecting this request. The user will be notified.
            </p>
            <Textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g., Insufficient follower count, no social media presence, etc."
              className="bg-white/5 border-white/10 text-white min-h-32"
            />
            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectionReason("");
                  setSelectedRequest(null);
                }}
                className="border-white/20"
              >
                Cancel
              </Button>
              <Button
                onClick={handleRejectConfirm}
                disabled={!rejectionReason.trim() || rejectMutation.isLoading}
                className="bg-red-600 hover:bg-red-700"
              >
                Confirm Rejection
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}