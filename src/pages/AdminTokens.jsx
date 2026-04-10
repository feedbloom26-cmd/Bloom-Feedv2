import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useBackend } from "@/hooks/useBackend";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Check, X, ExternalLink, Clock, CheckCircle, XCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function AdminTokens() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [statusFilter, setStatusFilter] = useState("pending");
  const queryClient = useQueryClient();

  React.useEffect(() => {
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

  const { data: tokens, isLoading } = useQuery({
    queryKey: ['admin-tokens', statusFilter],
    queryFn: async () => {
      const allTokens = await base44.entities.Token.list();
      return allTokens.filter(t => t.status === statusFilter);
    },
    enabled: !!user,
  });

  const approveMutation = useMutation({
    mutationFn: async (tokenId) => {
      await base44.entities.Token.update(tokenId, { status: "approved" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tokens'] });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async (tokenId) => {
      await base44.entities.Token.update(tokenId, { status: "rejected" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tokens'] });
    },
  });

  if (!user) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center p-4">
        <Card className="theme-card max-w-md w-full">
          <CardContent className="p-6 text-center">
            <p className="theme-text-secondary">Loading...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (user.role !== 'admin') {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center p-4">
        <Card className="theme-card max-w-md w-full">
          <CardContent className="p-6 text-center">
            <p className="theme-text">Access Denied</p>
            <p className="theme-text-secondary mt-2">Admin access required</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const stats = {
    pending: tokens?.filter(t => t.status === 'pending').length || 0,
    approved: tokens?.filter(t => t.status === 'approved').length || 0,
    rejected: tokens?.filter(t => t.status === 'rejected').length || 0,
  };

  return (
    <div className="min-h-screen theme-bg p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold theme-text mb-2">Token Submissions</h1>
          <p className="theme-text-secondary">Review and approve user-submitted tokens</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card className="theme-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <Clock className="w-8 h-8 text-yellow-500" />
                <div>
                  <p className="text-2xl font-bold theme-text">{stats.pending}</p>
                  <p className="text-sm theme-text-tertiary">Pending Review</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="theme-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-8 h-8 text-green-500" />
                <div>
                  <p className="text-2xl font-bold theme-text">{stats.approved}</p>
                  <p className="text-sm theme-text-tertiary">Approved</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="theme-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <XCircle className="w-8 h-8 text-red-500" />
                <div>
                  <p className="text-2xl font-bold theme-text">{stats.rejected}</p>
                  <p className="text-sm theme-text-tertiary">Rejected</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={statusFilter} onValueChange={setStatusFilter}>
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="approved">Approved</TabsTrigger>
            <TabsTrigger value="rejected">Rejected</TabsTrigger>
          </TabsList>

          <TabsContent value={statusFilter} className="mt-6">
            {isLoading ? (
              <div className="text-center py-12">
                <p className="theme-text-secondary">Loading tokens...</p>
              </div>
            ) : tokens?.length === 0 ? (
              <Alert>
                <AlertDescription>
                  No {statusFilter} tokens found
                </AlertDescription>
              </Alert>
            ) : (
              <div className="grid gap-4">
                {tokens?.map((token) => (
                  <Card key={token.id} className="theme-card">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        {token.logo && (
                          <img
                            src={token.logo}
                            alt={token.symbol}
                            className="w-16 h-16 rounded-full"
                          />
                        )}
                        
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="text-xl font-bold theme-text">{token.symbol}</h3>
                            <Badge variant="outline">{token.status}</Badge>
                          </div>
                          
                          <p className="theme-text mb-2">{token.name}</p>
                          
                          {token.description && (
                            <p className="theme-text-secondary text-sm mb-3">
                              {token.description}
                            </p>
                          )}

                          <div className="space-y-1 text-sm">
                            <div className="flex items-center gap-2 theme-text-tertiary">
                              <span className="font-medium">Address:</span>
                              <code className="bg-white/5 px-2 py-1 rounded text-xs">
                                {token.address.slice(0, 8)}...{token.address.slice(-8)}
                              </code>
                              <a
                                href={`https://solscan.io/token/${token.address}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-purple-500 hover:text-purple-400"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            </div>
                            
                            {token.submitted_by && (
                              <p className="theme-text-tertiary">
                                <span className="font-medium">Submitted by:</span>{' '}
                                {token.submitted_by.slice(0, 8)}...{token.submitted_by.slice(-8)}
                              </p>
                            )}

                            {token.created_date && (
                              <p className="theme-text-tertiary">
                                <span className="font-medium">Submitted:</span>{' '}
                                {new Date(token.created_date).toLocaleDateString()}
                              </p>
                            )}
                          </div>

                          {/* Social Links */}
                          {(token.website || token.twitter || token.telegram || token.discord) && (
                            <div className="flex gap-2 mt-3">
                              {token.website && (
                                <a
                                  href={token.website}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs theme-text-tertiary hover:text-purple-500"
                                >
                                  Website
                                </a>
                              )}
                              {token.twitter && (
                                <a
                                  href={`https://twitter.com/${token.twitter.replace('@', '')}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs theme-text-tertiary hover:text-purple-500"
                                >
                                  Twitter
                                </a>
                              )}
                              {token.telegram && (
                                <a
                                  href={token.telegram}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs theme-text-tertiary hover:text-purple-500"
                                >
                                  Telegram
                                </a>
                              )}
                              {token.discord && (
                                <a
                                  href={token.discord}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs theme-text-tertiary hover:text-purple-500"
                                >
                                  Discord
                                </a>
                              )}
                            </div>
                          )}
                        </div>

                        {statusFilter === 'pending' && (
                          <div className="flex gap-2">
                            <Button
                              onClick={() => approveMutation.mutate(token.id)}
                              disabled={approveMutation.isPending}
                              size="sm"
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <Check className="w-4 h-4 mr-1" />
                              Approve
                            </Button>
                            <Button
                              onClick={() => rejectMutation.mutate(token.id)}
                              disabled={rejectMutation.isPending}
                              size="sm"
                              variant="destructive"
                            >
                              <X className="w-4 h-4 mr-1" />
                              Reject
                            </Button>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}