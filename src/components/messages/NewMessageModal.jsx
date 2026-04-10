import React, { useState } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { motion } from "framer-motion";

export default function NewMessageModal({ open, onClose, currentUser, onConversationCreated }) {
  const base44 = useBackend();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);

  const { data: users, isLoading } = useQuery({
    queryKey: ['users-for-messaging'],
    queryFn: () => base44.entities.User.list(),
    initialData: [],
    enabled: open,
  });

  const filteredUsers = users.filter(u => {
    if (u.email === currentUser?.email || u.wallet_address === currentUser?.wallet_address) return false;
    if (!searchQuery) return true;
    return u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
           u.email?.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const handleStartConversation = async (user) => {
    try {
      if (!currentUser) {
        console.error("Current user not available");
        return;
      }

      // Create conversation directly using service role pattern
      const token = localStorage.getItem('bloomfeed_token');
      const response = await fetch('/api/functions/createConversation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          other_user_address: user.wallet_address || user.email,
          other_user_name: user.full_name || "Anonymous",
          other_user_avatar: user.avatar_url || ""
        }),
      });

      const data = await response.json();

      if (data.success && data.conversation) {
        onConversationCreated(data.conversation);
      } else {
        console.error("Failed to create conversation:", data.error);
      }
    } catch (error) {
      console.error("Error creating conversation:", error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">New Message</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
            <Input
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-gray-500"
            />
          </div>

          {/* Users List */}
          <div className="max-h-96 overflow-y-auto space-y-2">
            {isLoading ? (
              <div className="text-center py-8">
                <p className="text-gray-400">Loading users...</p>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-400">No users found</p>
              </div>
            ) : (
              filteredUsers.map((user, index) => (
                <motion.button
                  key={user.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => handleStartConversation(user)}
                  className="w-full p-3 rounded-xl hover:bg-white/5 transition-all text-left"
                >
                  <div className="flex items-center gap-3">
                    {user.avatar_url ? (
                      <img
                        src={user.avatar_url}
                        alt={user.full_name}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 gradient-secondary rounded-full flex items-center justify-center text-white font-bold">
                        {user.full_name?.[0]?.toUpperCase() || "U"}
                      </div>
                    )}
                    
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-white truncate">{user.full_name || "Anonymous"}</p>
                      <p className="text-sm text-gray-400 truncate">{user.email}</p>
                    </div>
                  </div>
                </motion.button>
              ))
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}