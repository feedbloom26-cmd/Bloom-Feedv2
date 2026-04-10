import React, { useState } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bell, Heart, MessageCircle, UserPlus, ShoppingBag, Award, Gift, CheckCheck } from "lucide-react";
import { motion } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import { useNavigate } from "react-router-dom";

export default function Notifications() {
  const base44 = useBackend();
  const [filter, setFilter] = useState("all");
  const [user, setUser] = useState(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  React.useEffect(() => {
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

  const { data: notifications, isLoading } = useQuery({
    queryKey: ['notifications', user?.wallet_address],
    queryFn: () => base44.entities.Notification.filter(
      { user_address: user.wallet_address || user.email }, 
      "-created_date"
    ),
    enabled: !!user,
    initialData: [],
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId) => {
      return base44.entities.Notification.update(notificationId, { is_read: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      const unreadNotifications = notifications.filter(n => !n.is_read);
      await Promise.all(
        unreadNotifications.map(n => 
          base44.entities.Notification.update(n.id, { is_read: true })
        )
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const handleNotificationClick = (notification) => {
    if (!notification.is_read) {
      markAsReadMutation.mutate(notification.id);
    }
    if (notification.action_url) {
      navigate(notification.action_url);
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case "like": return <Heart className="w-5 h-5 text-pink-500" />;
      case "comment": return <MessageCircle className="w-5 h-5 text-blue-500" />;
      case "follow": return <UserPlus className="w-5 h-5 text-purple-500" />;
      case "tip": return <Gift className="w-5 h-5 text-yellow-500" />;
      case "nft_sold": return <ShoppingBag className="w-5 h-5 text-green-500" />;
      case "nft_offer": return <ShoppingBag className="w-5 h-5 text-orange-500" />;
      case "achievement": return <Award className="w-5 h-5 text-gold-500" />;
      case "reward": return <Gift className="w-5 h-5 text-purple-500" />;
      default: return <Bell className="w-5 h-5 text-gray-500" />;
    }
  };

  const filteredNotifications = filter === "all" 
    ? notifications 
    : filter === "unread"
    ? notifications.filter(n => !n.is_read)
    : notifications.filter(n => n.type === filter);

  const unreadCount = notifications.filter(n => !n.is_read).length;

  if (!user) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center">
        <p className="theme-text-secondary">Please log in to view notifications</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold theme-text flex items-center gap-3">
              <Bell className="w-8 h-8" />
              Notifications
              {unreadCount > 0 && (
                <Badge className="bg-red-500">{unreadCount}</Badge>
              )}
            </h1>
            <p className="theme-text-secondary mt-1">Stay updated with your activity</p>
          </div>
          {unreadCount > 0 && (
            <Button
              variant="outline"
              onClick={() => markAllAsReadMutation.mutate()}
              disabled={markAllAsReadMutation.isLoading}
              className="border-white/20 theme-text"
            >
              <CheckCheck className="w-4 h-4 mr-2" />
              Mark all as read
            </Button>
          )}
        </div>

        <Tabs value={filter} onValueChange={setFilter} className="mb-6">
          <TabsList className="bg-white/5 border border-white/10">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="unread">Unread ({unreadCount})</TabsTrigger>
            <TabsTrigger value="like">Likes</TabsTrigger>
            <TabsTrigger value="follow">Follows</TabsTrigger>
            <TabsTrigger value="nft_sold">Sales</TabsTrigger>
          </TabsList>
        </Tabs>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-20 theme-card rounded-lg animate-pulse" />
            ))}
          </div>
        ) : filteredNotifications.length === 0 ? (
          <Card className="theme-card p-12 text-center">
            <Bell className="w-16 h-16 mx-auto mb-4 text-gray-500" />
            <h3 className="text-xl font-semibold theme-text mb-2">No Notifications</h3>
            <p className="theme-text-secondary">You're all caught up!</p>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredNotifications.map((notification, index) => (
              <motion.div
                key={notification.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card
                  onClick={() => handleNotificationClick(notification)}
                  className={`theme-card p-4 cursor-pointer transition-all hover:border-purple-500/50 ${
                    !notification.is_read ? "bg-purple-500/5 border-purple-500/20" : ""
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0">
                      {notification.from_user_avatar ? (
                        <img
                          src={notification.from_user_avatar}
                          alt={notification.from_user_name}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 gradient-secondary rounded-full flex items-center justify-center">
                          {getNotificationIcon(notification.type)}
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="theme-text font-semibold mb-1">{notification.title}</p>
                          <p className="theme-text-secondary text-sm">{notification.message}</p>
                        </div>
                        {!notification.is_read && (
                          <div className="w-2 h-2 bg-purple-500 rounded-full flex-shrink-0 mt-2" />
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant="secondary" className="bg-white/5 text-xs">
                          {notification.type}
                        </Badge>
                        <span className="text-xs theme-text-tertiary">
                          {formatDistanceToNow(new Date(notification.created_date), { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}