import React, { useState, useEffect } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Edit, Share2, MoreVertical, Coins, TrendingUp, Users, AlertCircle, Wallet, MessageCircle, UserPlus, UserMinus, Loader2, CheckCircle, Shield, Fingerprint, Lock, User } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocation, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { EmailNotifications } from "@/components/utils/emailNotifications"; 

import { useBackend } from "@/hooks/useBackend";
import NFTCard from "../components/marketplace/NFTCard";
import PostCard from "../components/social/PostCard";
import EditProfileModal from "../components/profile/EditProfileModal";
import { useSolanaWallet } from "../components/wallet/SolanaWalletProvider";
import CreatorTiersSection from "../components/profile/CreatorTiersSection";
import NFTShowcase from "../components/profile/NFTShowcase";

export default function Profile() {
  const base44 = useBackend();
  const location = useLocation();
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [profileUser, setProfileUser] = useState(null);
  const [activeTab, setActiveTab] = useState("nfts");
  const [showEditModal, setShowEditModal] = useState(false);
  const [following, setFollowing] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);
  const { connected, connectWallet, connecting, publicKey } = useSolanaWallet();
  
  const queryClient = useQueryClient();

  // Get wallet address from URL if viewing another user's profile
  const urlParams = new URLSearchParams(location.search);
  const viewingWallet = urlParams.get("user");

  useEffect(() => {
    loadUsers();
  }, [viewingWallet, publicKey, connected]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      let user = null;
      
      // Use SDK directly to get current user
      try {
        user = await base44.auth.me();
        console.log("Loaded user from SDK:", user);
        setCurrentUser(user);
      } catch (e) {
        console.log('Could not get current user:', e);
      }

      // If viewing another user's profile
      if (viewingWallet) {
        try {
          const response = await fetch('/api/functions/getPublicProfile', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ wallet_address: viewingWallet }),
          });
          const data = await response.json();
          if (data?.success && data?.user) {
            setProfileUser(data.user);
            
            // Check if current user follows this profile
            if (user) {
              const followingList = user.following || [];
              setIsFollowing(followingList.includes(viewingWallet));
            }
          }
        } catch (e) {
          console.log('Profile not found');
        }
      } else if (user) {
        // Viewing own profile - set profile user from current user
        console.log("Setting profile user from current user:", user);
        setProfileUser(user);
      } else if (publicKey) {
        // User has wallet connected but no backend profile - create minimal profile view
        setProfileUser({
          wallet_address: publicKey,
          full_name: "Anonymous",
        });
        setCurrentUser({
          wallet_address: publicKey,
        });
      } else if (connected && !publicKey) {
        // Wallet says connected but no public key yet - wait
        setLoading(false);
        return;
      }
    } catch (error) {
      console.error("Error loading users:", error);
    }
    setLoading(false);
  };

  const isOwnProfile = !viewingWallet || viewingWallet === currentUser?.wallet_address;

  // Use backend functions for NFTs and posts to avoid permission issues
  const { data: userNfts, isLoading: nftsLoading } = useQuery({
    queryKey: ['user-nfts', profileUser?.wallet_address],
    queryFn: async () => {
      if (!profileUser?.wallet_address) return [];
      try {
        const response = await fetch('/api/functions/getUserNFTs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ wallet_address: profileUser.wallet_address }),
        });
        const data = await response.json();
        return data?.success ? (data.nfts || []) : [];
      } catch (e) {
        console.log("Error fetching NFTs:", e);
        return [];
      }
    },
    enabled: !!profileUser?.wallet_address,
    initialData: [],
  });

  const { data: userPosts, isLoading: postsLoading } = useQuery({
    queryKey: ['user-posts', profileUser?.wallet_address],
    queryFn: async () => {
      if (!profileUser?.wallet_address) return [];
      try {
        const response = await fetch('/api/functions/getUserPosts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ wallet_address: profileUser.wallet_address }),
        });
        const data = await response.json();
        return data?.success ? (data.posts || []) : [];
      } catch (e) {
        console.log("Error fetching posts:", e);
        return [];
      }
    },
    enabled: !!profileUser?.wallet_address,
    initialData: [],
  });

  const handleFollow = async () => {
    if (!currentUser) {
      alert("Please log in to follow users");
      return;
    }
    
    setFollowing(true);
    const wasFollowing = isFollowing;
    
    try {
      const followingList = currentUser.following || [];
      const newFollowing = isFollowing
        ? followingList.filter(f => f !== profileUser.wallet_address)
        : [...followingList, profileUser.wallet_address];
      
      // Optimistically update UI immediately
      setIsFollowing(!isFollowing);
      
      // Use direct fetch to update following
      const token = localStorage.getItem('bloomfeed_token');
      const response = await fetch('/api/functions/updateUserFollowing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ following: newFollowing }),
      });

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || "Failed to update following");
      }
      
      // Create follow notification via backend
      if (!wasFollowing) {
        await fetch('/api/functions/createFollowNotification', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            user_address: profileUser.wallet_address,
            from_user: currentUser.wallet_address || currentUser.email,
            from_user_name: currentUser.full_name,
            from_user_avatar: currentUser.avatar_url,
          }),
        });
      }

      // Re-fetch user data to update current user state
      const updatedUser = await base44.auth.me();
      setCurrentUser(updatedUser);
    } catch (error) {
      console.error("Error following user:", error);
      // Revert optimistic update on error
      setIsFollowing(wasFollowing);
      alert("Failed to follow user");
    }
    setFollowing(false);
  };

  const handleSendMessage = async () => {
    if (!currentUser) {
      alert("Please log in to send messages");
      return;
    }

    try {
      const myAddress = currentUser.wallet_address || currentUser.email;
      const otherAddress = profileUser.wallet_address || profileUser.email;

      // Check if conversation exists
      const conversations = await base44.entities.Conversation.list();
      const existingConvo = conversations.find(c => 
        c.participants.includes(myAddress) &&
        c.participants.includes(otherAddress)
      );

      if (existingConvo) {
        navigate(createPageUrl("Messages"));
        return;
      }

      // Create new conversation - use SDK client directly since we're authenticated
      const response = await base44.functions.invoke('createConversation', {
        other_user_address: otherAddress,
        other_user_name: profileUser.full_name || "Anonymous",
        other_user_avatar: profileUser.avatar_url || "",
      });
      
      if (response?.data?.success) {
        navigate(createPageUrl("Messages"));
      } else {
        throw new Error(response?.data?.error || "Failed to create conversation");
      }
    } catch (error) {
      console.error("Error creating conversation:", error);
      alert("Failed to create conversation. Please try again.");
    }
  };

  const handleEditSuccess = () => {
    loadUsers();
    queryClient.invalidateQueries({ queryKey: ['user-nfts'] });
    queryClient.invalidateQueries({ queryKey: ['user-posts'] });
  };

  if (loading) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center">
        <div className="text-center">
          <Skeleton className="w-32 h-32 rounded-full mx-auto mb-4 theme-card" />
          <Skeleton className="h-8 w-48 mx-auto theme-card" />
        </div>
      </div>
    );
  }

  // If wallet is connected but profileUser not set yet, show loading or create profile
  if (!profileUser && !loading) {
    // If wallet is connected, show the profile with wallet info
    if (connected && publicKey) {
      // Set minimal profile from wallet
      return (
        <div className="min-h-screen theme-bg">
          {/* Cover Image */}
          <div className="relative h-64 bg-gradient-to-r from-purple-900 via-pink-900 to-purple-900">
            <div className="absolute inset-0 bg-black/30" />
          </div>

          <div className="max-w-6xl mx-auto px-4 md:px-8">
            <div className="relative -mt-20 mb-8">
              <div className="flex flex-col md:flex-row items-center md:items-end gap-6">
                <div className="w-32 h-32 gradient-secondary rounded-full border-4 theme-bg flex items-center justify-center text-4xl font-bold text-white glow-border">
                  ?
                </div>
                <div className="flex-1 text-center md:text-left">
                  <h1 className="text-3xl font-bold text-white mb-2">Anonymous</h1>
                  <p className="text-gray-400 mb-4">
                    {publicKey.slice(0, 8)}...{publicKey.slice(-8)}
                  </p>
                  <p className="text-gray-400">Wallet connected - Complete your profile setup</p>
                </div>
                <Button 
                  onClick={() => setShowEditModal(true)}
                  className="gradient-primary"
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Setup Profile
                </Button>
              </div>
            </div>
          </div>
          
          <EditProfileModal
            open={showEditModal}
            onClose={() => setShowEditModal(false)}
            user={{ wallet_address: publicKey }}
            onSuccess={() => loadUsers()}
          />
        </div>
      );
    }
    
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-400 text-lg mb-4">
            {viewingWallet ? "Profile not found" : "Please connect your wallet to view your profile"}
          </p>
          <Button onClick={() => navigate(createPageUrl("Marketplace"))} className="gradient-primary">
            Go to Marketplace
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-bg">
      {/* Cover Image */}
      <div className="relative h-64 bg-gradient-to-r from-purple-900 via-pink-900 to-purple-900">
        {profileUser.cover_url ? (
          <img src={profileUser.cover_url} alt="Cover" className="w-full h-full object-cover" />
        ) : (
          <div className="absolute inset-0 bg-black/30" />
        )}
      </div>

      {/* Profile Section */}
      <div className="max-w-6xl mx-auto px-4 md:px-8">
        {/* Wallet Connection Warning (only on own profile) */}
        {isOwnProfile && !connected && (
          <div className="relative -mt-8 mb-8">
            <Card className="bg-yellow-500/10 border-yellow-500/20">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <AlertCircle className="w-6 h-6 text-yellow-400 flex-shrink-0 mt-1" />
                  <div className="flex-1">
                    <h3 className="text-white font-semibold mb-2">Connect Your Wallet</h3>
                    <p className="text-gray-400 text-sm mb-4">
                      Connect your Phantom wallet to mint NFTs, earn $BLOOM tokens, and access all features.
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
                          Connect Phantom Wallet
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="relative -mt-20 mb-8">
          <div className="flex flex-col md:flex-row items-center md:items-end gap-6">
            {/* Avatar */}
            <div className="relative">
              {profileUser.avatar_url ? (
                <img
                  src={profileUser.avatar_url}
                  alt="Profile"
                  className="w-32 h-32 rounded-full border-4 theme-bg object-cover"
                />
              ) : (
                <div className="w-32 h-32 gradient-secondary rounded-full border-4 theme-bg flex items-center justify-center text-4xl font-bold text-white glow-border">
                  {profileUser.full_name?.[0] || "U"}
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
                <h1 className="text-3xl font-bold text-white">{profileUser.full_name || "Anonymous"}</h1>
                {profileUser.is_verified && (
                  <img 
                    src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68eb13a81222896c87c279fe/228703cb2_modern--removebg-preview.png"
                    alt="Verified"
                    className="w-6 h-6 flex-shrink-0"
                  />
                )}
              </div>
              <p className="text-gray-400 mb-4">
                {profileUser.wallet_address ? 
                  `${profileUser.wallet_address.slice(0, 8)}...${profileUser.wallet_address.slice(-8)}` 
                  : "No wallet connected"}
              </p>
              {profileUser.bio && <p className="text-white mb-4">{profileUser.bio}</p>}
              
              {/* Stats */}
              <div className="flex flex-wrap justify-center md:justify-start gap-6 mb-4">
                <div>
                  <p className="text-2xl font-bold text-white">{userNfts?.length || 0}</p>
                  <p className="text-sm text-gray-400">NFTs Created</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{profileUser.followers_count || 0}</p>
                  <p className="text-sm text-gray-400">Followers</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{profileUser.following_count || 0}</p>
                  <p className="text-sm text-gray-400">Following</p>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-3 justify-center">
              {isOwnProfile ? (
                <>
                  <Button 
                    onClick={() => setShowEditModal(true)}
                    variant="outline" 
                    className="border-white/20 text-white hover:bg-white/5"
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    Edit Profile
                  </Button>
                  
                  {/* Apply for Verification Button */}
                  {!profileUser.is_verified && (
                    <Button
                      onClick={() => navigate(createPageUrl("ApplyForVerification"))}
                      className="gradient-primary"
                    >
                      <Shield className="w-4 h-4 mr-2" />
                      Get Verified
                    </Button>
                  )}
                  
                  <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white">
                    <Share2 className="w-5 h-5" />
                  </Button>
                </>
              ) : (
                <>
                  <Button 
                    onClick={handleFollow}
                    disabled={following || !currentUser}
                    className={isFollowing ? "bg-gray-600 hover:bg-gray-700" : "gradient-primary"}
                  >
                    {following ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        {isFollowing ? "Unfollowing..." : "Following..."}
                      </>
                    ) : (
                      <>
                        {isFollowing ? (
                          <>
                            <UserMinus className="w-4 h-4 mr-2" />
                            Unfollow
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-4 h-4 mr-2" />
                            Follow
                          </>
                        )}
                      </>
                    )}
                  </Button>
                  
                  {/* MESSAGE BUTTON - NOW VERY VISIBLE */}
                  <Button 
                    onClick={handleSendMessage}
                    disabled={!currentUser}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Send Message
                  </Button>
                  
                  <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white">
                    <Share2 className="w-5 h-5" />
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Earnings Card (only show on own profile) */}
        {isOwnProfile && (
          <div className="grid md:grid-cols-3 gap-4 mb-8">
            <div className="glass-effect rounded-xl p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 gradient-primary rounded-full flex items-center justify-center">
                  <Coins className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm text-gray-400">$BLOOM Balance</p>
                  <p className="text-2xl font-bold text-white">{profileUser.bloom_balance || 0}</p>
                </div>
              </div>
            </div>
            
            <div className="glass-effect rounded-xl p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-green-500/20 rounded-full flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-green-400" />
                </div>
                <div>
                  <p className="text-sm text-gray-400">Total Earned</p>
                  <p className="text-2xl font-bold text-white">{profileUser.total_earned || 0}</p>
                </div>
              </div>
            </div>

            <div className="glass-effect rounded-xl p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-blue-500/20 rounded-full flex items-center justify-center">
                  <Users className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-sm text-gray-400">Community</p>
                  <p className="text-2xl font-bold text-white">{(profileUser.followers_count || 0) + (profileUser.following_count || 0)}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Subscription Tiers & NFT Showcase */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <CreatorTiersSection profileUser={profileUser} isOwnProfile={isOwnProfile} />
          <NFTShowcase profileUser={profileUser} isOwnProfile={isOwnProfile} />
        </div>

        {/* Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-white/5 border border-white/10 mb-8">
            <TabsTrigger value="nfts" className="data-[state=active]:bg-purple-500">
              NFTs ({userNfts.length})
            </TabsTrigger>
            <TabsTrigger value="posts" className="data-[state=active]:bg-purple-500">
              Posts ({userPosts.length})
            </TabsTrigger>
            {isOwnProfile && (
              <TabsTrigger value="wallet" className="data-[state=active]:bg-purple-500">
                <Wallet className="w-4 h-4 mr-2" />
                Wallet
              </TabsTrigger>
            )}
            <TabsTrigger value="activity" className="data-[state=active]:bg-purple-500">
              Activity
            </TabsTrigger>
          </TabsList>

          <TabsContent value="nfts">
            {nftsLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array(6).fill(0).map((_, i) => (
                  <Skeleton key={i} className="h-96 theme-card" />
                ))}
              </div>
            ) : userNfts.length === 0 ? (
              <div className="text-center py-20">
                <p className="text-gray-400">{isOwnProfile ? "No NFTs created yet" : "This user hasn't created any NFTs yet"}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {userNfts.map((nft) => (
                  <NFTCard key={nft.id} nft={nft} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="posts">
            {postsLoading ? (
              <div className="max-w-2xl mx-auto space-y-6">
                {Array(3).fill(0).map((_, i) => (
                  <Skeleton key={i} className="h-96 theme-card" />
                ))}
              </div>
            ) : userPosts.length === 0 ? (
              <div className="text-center py-20">
                <p className="text-gray-400">{isOwnProfile ? "No posts shared yet" : "This user hasn't shared any posts yet"}</p>
              </div>
            ) : (
              <div className="max-w-2xl mx-auto space-y-6">
                {userPosts.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="wallet">
            <div className="max-w-2xl mx-auto">
              <Card className="theme-card border-white/10 p-6">
                <h3 className="text-xl font-bold text-white mb-6">Wallet Settings</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Button
                    variant="outline"
                    className="h-24 flex-col gap-2 border-2 border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/20 text-white"
                  >
                    <Fingerprint className="w-8 h-8 text-purple-400" />
                    <span className="font-semibold">Biometric Auth</span>
                  </Button>
                  
                  <Button
                    variant="outline"
                    className="h-24 flex-col gap-2 border-2 border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-white"
                  >
                    <Lock className="w-8 h-8 text-blue-400" />
                    <span className="font-semibold">Auto-Lock</span>
                  </Button>
                  
                  <Button
                    variant="outline"
                    className="h-24 flex-col gap-2 border-2 border-green-500/30 bg-green-500/10 hover:bg-green-500/20 text-white"
                  >
                    <Shield className="w-8 h-8 text-green-400" />
                    <span className="font-semibold">Settings</span>
                  </Button>
                  
                  <Button
                    variant="outline"
                    className="h-24 flex-col gap-2 border-2 border-orange-500/30 bg-orange-500/10 hover:bg-orange-500/20 text-white"
                  >
                    <User className="w-8 h-8 text-orange-400" />
                    <span className="font-semibold">Manage Account</span>
                  </Button>
                </div>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="activity">
            <div className="text-center py-20">
              <p className="text-gray-400">Activity feed coming soon</p>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Edit Profile Modal (only on own profile) */}
      {isOwnProfile && (
        <EditProfileModal
          open={showEditModal}
          onClose={() => setShowEditModal(false)}
          user={profileUser}
          onSuccess={handleEditSuccess}
        />
      )}
    </div>
  );
}