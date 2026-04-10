import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MessageCircle, Send, X, Smile, ChevronDown, ChevronUp } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useBackend } from "@/hooks/useBackend";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";

const EMOJIS = ["👍", "😂", "🔥", "💯", "🏎️", "⚡", "🎉", "😎", "👏", "💪"];

export default function RaceChat({ channel = "lobby", raceId = null, compact = false }) {
  const base44 = useBackend();
  const [message, setMessage] = useState("");
  const [isOpen, setIsOpen] = useState(true);
  const [showEmojis, setShowEmojis] = useState(false);
  const { publicKey } = useSolanaWallet();
  const queryClient = useQueryClient();
  const messagesEndRef = useRef(null);

  const { data: messages = [] } = useQuery({
    queryKey: ['chat-messages', channel, raceId],
    queryFn: async () => {
      try {
        const filters = { channel };
        if (raceId) filters.race_id = raceId;
        
        const msgs = await base44.entities.ChatMessage.filter(filters, '-created_date', 50);
        return (msgs || []).reverse();
      } catch (error) {
        console.error('Error loading chat messages:', error);
        return [];
      }
    },
    refetchInterval: 2000,
    initialData: [],
    enabled: !!channel,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (messageText) => {
      try {
        const user = await base44.auth.me();
        if (!user) throw new Error('Not authenticated');

        return await base44.entities.ChatMessage.create({
          channel,
          sender_address: publicKey || user.email,
          sender_name: user.full_name || user.email?.split('@')[0] || 'Anonymous',
          message: messageText,
          race_id: raceId || undefined,
        });
      } catch (error) {
        console.error('Error sending message:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['chat-messages']);
      setMessage("");
    },
  });

  const handleSend = () => {
    if (!message.trim()) return;
    sendMessageMutation.mutate(message);
  };

  const handleEmojiClick = (emoji) => {
    setMessage(prev => prev + emoji);
    setShowEmojis(false);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (compact && !isOpen) {
    return (
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className="absolute bottom-4 right-4 z-40 pointer-events-auto"
      >
        <Button
          onClick={() => setIsOpen(true)}
          size="lg"
          className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-full w-14 h-14 shadow-2xl"
        >
          <MessageCircle className="w-6 h-6" />
        </Button>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className={`${
        compact 
          ? "absolute bottom-4 right-4 w-80 h-96 z-40 pointer-events-auto" 
          : "w-full h-full"
      } bg-black/80 backdrop-blur-md border border-white/20 rounded-xl overflow-hidden flex flex-col`}
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageCircle className="w-5 h-5 text-white" />
          <span className="font-bold text-white">
            {channel === "lobby" ? "Lobby Chat" : "Race Chat"}
          </span>
        </div>
        {compact && (
          <Button
            onClick={() => setIsOpen(false)}
            variant="ghost"
            size="icon"
            className="text-white hover:bg-white/20"
          >
            <X className="w-4 h-4" />
          </Button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        <AnimatePresence>
          {messages.map((msg, idx) => (
            <motion.div
              key={msg.id || idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-2 rounded-lg ${
                msg.sender_address === publicKey
                  ? "bg-purple-600/40 ml-auto max-w-[80%]"
                  : "bg-white/10 mr-auto max-w-[80%]"
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-semibold text-purple-300">
                  {msg.sender_name}
                </span>
                <span className="text-xs text-gray-400">
                  {new Date(msg.created_date).toLocaleTimeString([], { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}
                </span>
              </div>
              <p className="text-sm text-white break-words">{msg.message}</p>
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-white/10">
        {showEmojis && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-2 bg-black/60 rounded-lg p-2 grid grid-cols-5 gap-2"
          >
            {EMOJIS.map((emoji) => (
              <Button variant="ghost"
                key={emoji}
                onClick={() => handleEmojiClick(emoji)}
                className="text-2xl hover:scale-125 transition-transform"
              >
                {emoji}
              </Button>
            ))}
          </motion.div>
        )}
        <div className="flex gap-2">
          <Button
            onClick={() => setShowEmojis(!showEmojis)}
            variant="ghost"
            size="icon"
            className="text-yellow-400 hover:bg-white/10"
          >
            <Smile className="w-5 h-5" />
          </Button>
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
            placeholder="Type a message..."
            className="flex-1 bg-white/10 border-white/20 text-white placeholder:text-gray-400"
          />
          <Button
            onClick={handleSend}
            disabled={!message.trim() || sendMessageMutation.isPending}
            className="bg-gradient-to-r from-purple-500 to-pink-500"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}