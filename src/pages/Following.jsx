import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { UserPlus, UserMinus, Users, Search } from "lucide-react";
import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";

export default function Following() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("following");

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const isAuth = await base44.auth.isAuthenticated();
      if (isAuth) {
        const currentUser = await base44.auth.me();
        setUser(currentUser);
      }
    } catch (error) {
      console.error("Error loading user:", error);
    }
  };

  // Get all users except current user
  const { data: allUsers, isLoading: usersLoading } = useQuery({
    queryKey: ['all-users'],
    queryFn: async () => {
      // Use direct fetch to get all users
      const token = localStorage.getItem('bloomfeed_token');
      const response = await fetch('/api/functions/getAllUsers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({}),
      });
      const data = await response.json();
      return data?.success ? data.users : [];
    },
    enabled: !!user,
    initialData: [],
  });

  const following = user?.following || [];
  const followers = allUsers.filter(u => 
    (u.following || []).includes(user?.wallet_address || user?.email)
  );

  // Filter users for discovery
  const suggestedUsers = allUsers.filter(u => {
    const userKey = user?.wallet_address || user?.email;
    const uKey = u.wallet_address || u.email;
    return uKey !== userKey && !following.includes(uKey);
  });

  // Search functionality
  const filterUsers = (users) => {
    if (!searchQuery) return users;
    return users.filter(u => 
      u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  };

  const followingUsers = allUsers.filter(u => 
    following.includes(u.wallet_address || u.email)
  );

  const handleFollow = async (targetUserKey) => {
    if (!user) return;
    
    try {
      const newFollowing = [...following, targetUserKey];
      
      const token = localStorage.getItem('bloomfeed_token');
      await fetch('/api/functions/updateUserFollowing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ following: newFollowing }),
      });
      
      setUser({ ...user, following: newFollowing });
    } catch (error) {
      console.error("Follow error:", error);
    }
  };

  const handleUnfollow = async (targetUserKey) => {
    if (!user) return;
    
    try {
      const newFollowing = following.filter(f => f !== targetUserKey);
      
      const token = localStorage.getItem('bloomfeed_token');
      await fetch('/api/functions/updateUserFollowing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ following: newFollowing }),
      });
      
      setUser({ ...user, following: newFollowing });
    } catch (error) {
      console.error("Unfollow error:", error);
    }
  };

  const UserCard = ({ targetUser, showFollowButton = true }) => {
    const targetUserKey = targetUser.wallet_address || targetUser.email;
    const isFollowing = following.includes(targetUserKey);

    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="theme-card p-4 rounded-xl border border-white/10 hover:border-purple-500/30 transition-all"
      >
        <div className="flex items-center gap-4">
          <Link to={`${createPageUrl("Profile")}?user=${targetUserKey}`}>
            {targetUser.avatar_url ? (
              <img 
                src={targetUser.avatar_url} 
                alt={targetUser.full_name}
                className="w-14 h-14 rounded-full object-cover"
              />
            ) : (
              <div className="w-14 h-14 gradient-primary rounded-full flex items-center justify-center text-white font-bold text-xl">
                {targetUser.full_name?.[0]?.toUpperCase() || "U"}
              </div>
            )}
          </Link>
          
          <div className="flex-1 min-w-0">
            <Link 
              to={`${createPageUrl("Profile")}?user=${targetUserKey}`}
              className="hover:text-purple-400 transition-colors"
            >
              <h3 className="font-semibold theme-text truncate">{targetUser.full_name || "Anonymous"}</h3>
            </Link>
            <p className="text-sm theme-text-tertiary truncate">{targetUser.email}</p>
          </div>
          
          {showFollowButton && (
            <Button
              onClick={() => isFollowing ? handleUnfollow(targetUserKey) : handleFollow(targetUserKey)}
              variant={isFollowing ? "outline" : "default"}
              className={isFollowing ? "border-white/20" : "gradient-primary"}
            >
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
            </Button>
          )}
        </div>
      </motion.div>
    );
  };

  if (!user) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center">
        <p className="theme-text">Please log in to view followers and following</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center gap-3 mb-8">
            <Users className="w-8 h-8 text-purple-400" />
            <h1 className="text-3xl font-bold theme-text glow-text">Community</h1>
          </div>

          {/* Search Bar */}
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 theme-text-tertiary" />
            <Input
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 theme-card border-white/10"
            />
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="glass-effect rounded-xl p-4 text-center">
              <div className="text-3xl font-bold text-purple-400">{following.length}</div>
              <div className="text-sm theme-text-secondary">Following</div>
            </div>
            <div className="glass-effect rounded-xl p-4 text-center">
              <div className="text-3xl font-bold text-pink-400">{followers.length}</div>
              <div className="text-sm theme-text-secondary">Followers</div>
            </div>
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="theme-card grid w-full grid-cols-3 mb-6">
              <TabsTrigger value="following" className="data-[state=active]:gradient-primary data-[state=active]:text-white">
                Following ({following.length})
              </TabsTrigger>
              <TabsTrigger value="followers" className="data-[state=active]:gradient-primary data-[state=active]:text-white">
                Followers ({followers.length})
              </TabsTrigger>
              <TabsTrigger value="discover" className="data-[state=active]:gradient-primary data-[state=active]:text-white">
                Discover
              </TabsTrigger>
            </TabsList>

            {/* Following Tab */}
            <TabsContent value="following" className="space-y-3">
              {usersLoading ? (
                Array(5).fill(0).map((_, i) => (
                  <Skeleton key={i} className="h-20 theme-card" />
                ))
              ) : filterUsers(followingUsers).length === 0 ? (
                <div className="text-center py-12">
                  <Users className="w-16 h-16 mx-auto mb-4 theme-text-tertiary" />
                  <p className="theme-text-secondary">
                    {searchQuery ? "No users found" : "Not following anyone yet"}
                  </p>
                </div>
              ) : (
                filterUsers(followingUsers).map(u => (
                  <UserCard key={u.email} targetUser={u} />
                ))
              )}
            </TabsContent>

            {/* Followers Tab */}
            <TabsContent value="followers" className="space-y-3">
              {usersLoading ? (
                Array(5).fill(0).map((_, i) => (
                  <Skeleton key={i} className="h-20 theme-card" />
                ))
              ) : filterUsers(followers).length === 0 ? (
                <div className="text-center py-12">
                  <Users className="w-16 h-16 mx-auto mb-4 theme-text-tertiary" />
                  <p className="theme-text-secondary">
                    {searchQuery ? "No users found" : "No followers yet"}
                  </p>
                </div>
              ) : (
                filterUsers(followers).map(u => (
                  <UserCard key={u.email} targetUser={u} />
                ))
              )}
            </TabsContent>

            {/* Discover Tab */}
            <TabsContent value="discover" className="space-y-3">
              {usersLoading ? (
                Array(5).fill(0).map((_, i) => (
                  <Skeleton key={i} className="h-20 theme-card" />
                ))
              ) : filterUsers(suggestedUsers).length === 0 ? (
                <div className="text-center py-12">
                  <Users className="w-16 h-16 mx-auto mb-4 theme-text-tertiary" />
                  <p className="theme-text-secondary">
                    {searchQuery ? "No users found" : "No new users to discover"}
                  </p>
                </div>
              ) : (
                filterUsers(suggestedUsers).map(u => (
                  <UserCard key={u.email} targetUser={u} />
                ))
              )}
            </TabsContent>
          </Tabs>
        </motion.div>
      </div>
    </div>
  );
}