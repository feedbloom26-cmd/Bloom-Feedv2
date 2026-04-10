import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Send, Image as ImageIcon, Plus, X, ArrowLeft } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { formatDistanceToNow } from "date-fns";

import ConversationList from "../components/messages/ConversationList";
import ChatWindow from "../components/messages/ChatWindow";
import NewMessageModal from "../components/messages/NewMessageModal";

export default function Messages() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [showNewMessage, setShowNewMessage] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  
  const queryClient = useQueryClient();

  useEffect(() => {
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

  const { data: conversations, isLoading } = useQuery({
    queryKey: ['conversations', user?.wallet_address || user?.email],
    queryFn: async () => {
      if (!user) return [];
      const userKey = user.wallet_address || user.email;
      const allConvos = await base44.entities.Conversation.list("-last_message_time");
      return allConvos.filter(c => c.participants.includes(userKey));
    },
    enabled: !!user,
    initialData: [],
    refetchInterval: 5000, // Refresh every 5 seconds for new messages
  });

  const filteredConversations = conversations.filter(convo => {
    if (!searchQuery) return true;
    const otherParticipantName = convo.participant_names.find(
      (name, i) => convo.participants[i] !== (user?.wallet_address || user?.email)
    );
    return otherParticipantName?.toLowerCase().includes(searchQuery.toLowerCase());
  });

  // Calculate total unread messages
  const totalUnread = conversations.reduce((sum, c) => {
    const userKey = user?.wallet_address || user?.email;
    return sum + (c.unread_count?.[userKey] || 0);
  }, 0);

  return (
    <div className="h-screen theme-bg flex">
      {/* Sidebar - Conversations List */}
      <div className={`w-full md:w-96 border-r border-white/10 flex flex-col ${selectedConversation ? 'hidden md:flex' : 'flex'}`}>
        {/* Header */}
        <div className="p-4 border-b border-white/10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-white">Messages</h1>
              {totalUnread > 0 && (
                <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full font-bold">
                  {totalUnread}
                </span>
              )}
            </div>
            <Button
              onClick={() => setShowNewMessage(true)}
              size="icon"
              className="gradient-primary rounded-full"
            >
              <Plus className="w-5 h-5" />
            </Button>
          </div>
          
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
            <Input
              placeholder="Search messages..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-gray-500"
            />
          </div>
        </div>

        {/* Conversations List */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="p-4 space-y-4">
              {Array(5).fill(0).map((_, i) => (
                <div key={i} className="h-16 bg-white/5 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-8">
              <div className="w-16 h-16 gradient-secondary rounded-full flex items-center justify-center mb-4">
                <Send className="w-8 h-8 text-white" />
              </div>
              <p className="text-gray-400 text-lg mb-2">No messages yet</p>
              <p className="text-gray-500 text-sm mb-4">Start a conversation with other users</p>
              <Button onClick={() => setShowNewMessage(true)} className="gradient-primary">
                <Plus className="w-4 h-4 mr-2" />
                New Message
              </Button>
            </div>
          ) : (
            <ConversationList
              conversations={filteredConversations}
              selectedConversation={selectedConversation}
              onSelectConversation={setSelectedConversation}
              currentUser={user}
            />
          )}
        </div>
      </div>

      {/* Chat Window */}
      <div className={`flex-1 flex-col ${selectedConversation ? 'flex' : 'hidden md:flex'}`}>
        {selectedConversation ? (
          <ChatWindow
            conversation={selectedConversation}
            currentUser={user}
            onBack={() => setSelectedConversation(null)}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="w-24 h-24 gradient-primary rounded-full flex items-center justify-center mx-auto mb-6 glow-border">
                <Send className="w-12 h-12 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">Your Messages</h2>
              <p className="text-gray-400 mb-6">Select a conversation to start chatting</p>
            </div>
          </div>
        )}
      </div>

      {/* New Message Modal */}
      <NewMessageModal
        open={showNewMessage}
        onClose={() => setShowNewMessage(false)}
        currentUser={user}
        onConversationCreated={(convo) => {
          setSelectedConversation(convo);
          setShowNewMessage(false);
          queryClient.invalidateQueries({ queryKey: ['conversations'] });
        }}
      />
    </div>
  );
}