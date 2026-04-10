
import React, { useState, useEffect, useRef } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Coins, Gift, Smile, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const EMOJIS = ["👍", "❤️", "🔥", "🎉", "😂", "😮", "👏", "🚀"];

export default function LiveStreamChat({ streamId, streamerName }) {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [message, setMessage] = useState("");
  const [isSendingTip, setIsSendingTip] = useState(false);
  const messagesEndRef = useRef(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      
      // Send join message and increment viewer count
      if (currentUser && streamId) {
        await base44.entities.LiveStreamChat.create({
          stream_id: streamId,
          sender: currentUser.wallet_address || currentUser.email,
          sender_name: currentUser.full_name || "Anonymous",
          sender_avatar: currentUser.avatar_url || "",
          message: "joined the stream",
          message_type: "join",
        });

        // Increment viewer count
        const streams = await base44.entities.LiveStream.filter({ id: streamId });
        if (streams.length > 0) {
          await base44.entities.LiveStream.update(streamId, {
            viewers: (streams[0].viewers || 0) + 1,
            total_views: (streams[0].total_views || 0) + 1,
          });
          queryClient.invalidateQueries({ queryKey: ['live-streams'] });
        }
      }
    } catch (error) {
      console.error("Error loading user:", error);
    }
  };

  // Decrement viewer count on unmount
  useEffect(() => {
    return () => {
      if (user && streamId) {
        const handleLeave = async () => {
          try {
            const streams = await base44.entities.LiveStream.filter({ id: streamId });
            if (streams.length > 0) {
              await base44.entities.LiveStream.update(streamId, {
                viewers: Math.max(0, (streams[0].viewers || 0) - 1),
              });
            }
          } catch (error) {
            console.error("Error updating viewer count:", error);
          }
        };
        handleLeave();
      }
    };
  }, [user, streamId]);

  const { data: chatMessages, isLoading } = useQuery({
    queryKey: ['live-chat', streamId],
    queryFn: () => base44.entities.LiveStreamChat.filter({ stream_id: streamId }, "-created_date", 100),
    initialData: [],
    refetchInterval: 2000, // Refresh every 2 seconds for real-time updates
    enabled: !!streamId,
  });

  const sendMessageMutation = useMutation({
    mutationFn: (messageData) => base44.entities.LiveStreamChat.create(messageData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['live-chat', streamId] });
      setMessage("");
    },
  });

  const handleSendMessage = async () => {
    if (!message.trim() || !user) return;

    await sendMessageMutation.mutateAsync({
      stream_id: streamId,
      sender: user.wallet_address || user.email,
      sender_name: user.full_name || "Anonymous",
      sender_avatar: user.avatar_url || "",
      message: message,
      message_type: "message",
    });
  };

  const handleSendEmoji = async (emoji) => {
    if (!user) return;

    await sendMessageMutation.mutateAsync({
      stream_id: streamId,
      sender: user.wallet_address || user.email,
      sender_name: user.full_name || "Anonymous",
      sender_avatar: user.avatar_url || "",
      message: emoji,
      message_type: "reaction",
    });
  };

  const handleSendTip = async (amount) => {
    if (!user) {
      alert("Please log in to send tips");
      return;
    }

    if (!user.wallet_address) {
      alert("Please connect your wallet to send tips");
      return;
    }

    if ((user.bloom_balance || 0) < amount) {
      alert(`Insufficient $BLOOM balance. You have ${user.bloom_balance || 0} $BLOOM`);
      return;
    }

    const confirmed = window.confirm(
      `💸 Send ${amount} $BLOOM Tip?\n\n` +
      `To: ${streamerName}\n\n` +
      `✨ Blockchain transaction\n` +
      `✨ Gas-free (platform covered)\n\n` +
      `Continue?`
    );

    if (!confirmed) return;

    setIsSendingTip(true);
    try {
      // Get stream data to find streamer wallet
      const streams = await base44.entities.LiveStream.filter({ id: streamId });
      if (streams.length === 0) {
        throw new Error("Stream not found");
      }

      const streamerWallet = streams[0].streamer;

      // Transfer $BLOOM tokens on blockchain
      console.log("Sending tip via blockchain...");
      const { data: transferResult } = await base44.functions.invoke('transferBloomTokens', {
        to_address: streamerWallet,
        amount: amount,
        is_internal: false // Real blockchain transfer
      });

      if (!transferResult.success) {
        throw new Error(transferResult.error || "Blockchain transfer failed");
      }

      // Update stream tips
      await base44.entities.LiveStream.update(streamId, {
        tips_received: (streams[0].tips_received || 0) + amount,
      });

      // Update viewing history with tip amount
      if (user.wallet_address) {
        const viewHistory = await base44.entities.StreamViewHistory.filter({
          user_address: user.wallet_address,
          stream_id: streamId,
        });

        if (viewHistory.length > 0) {
          await base44.entities.StreamViewHistory.update(viewHistory[0].id, {
            interacted: true,
            tipped_amount: (viewHistory[0].tipped_amount || 0) + amount,
            engagement_score: (viewHistory[0].engagement_score || 0) + (amount * 2), // Tipping increases engagement
          });
        }
      }

      // Send tip message to chat
      await sendMessageMutation.mutateAsync({
        stream_id: streamId,
        sender: user.wallet_address || user.email,
        sender_name: user.full_name || "Anonymous",
        sender_avatar: user.avatar_url || "",
        message: `sent ${amount} $BLOOM`,
        message_type: "tip",
        tip_amount: amount,
      });

      queryClient.invalidateQueries({ queryKey: ['live-streams'] });

      // Check if this is a significant tip and send notification
      if (amount >= 10) { // Default threshold, can be customized per user
        try {
          const { data: notificationResult } = await base44.functions.invoke('sendCreatorNotifications', {
            notification_type: 'significant_tip',
            user_address: streamerWallet, // Use the streamer's wallet address
            data: {
              amount: amount,
              tipper_address: user.wallet_address || user.email,
              tipper_name: user.full_name || 'Anonymous',
              tipper_avatar: user.avatar_url || '',
              stream_id: streamId
            }
          });
          console.log('Tip notification sent:', notificationResult);
        } catch (notifError) {
          console.error('Failed to send tip notification:', notifError);
          // Don't fail the tip if notification fails
        }
      }

      alert(`✅ Sent ${amount} $BLOOM tip!\n\nThe streamer will be notified.`);

    } catch (error) {
      console.error("Error sending tip:", error);
      alert(`Failed to send tip: ${error.message}`);
    }
    setIsSendingTip(false);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  return (
    <div className="flex flex-col h-full bg-black/30 backdrop-blur-sm">
      {/* Header */}
      <div className="p-4 border-b border-white/10">
        <h3 className="font-semibold text-white">Live Chat</h3>
        <p className="text-sm text-gray-400">{chatMessages.length} messages</p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        <AnimatePresence>
          {chatMessages.slice().reverse().map((msg, index) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
            >
              {msg.message_type === "join" ? (
                <div className="text-center">
                  <span className="text-gray-400 text-sm">
                    <span className="text-purple-400 font-semibold">{msg.sender_name}</span> joined
                  </span>
                </div>
              ) : msg.message_type === "tip" ? (
                <div className="bg-gradient-to-r from-yellow-500/20 to-yellow-600/20 rounded-lg p-3 border border-yellow-500/30 animate-pulse-slow">
                  <div className="flex items-center gap-2 mb-1">
                    <Coins className="w-4 h-4 text-yellow-400" />
                    <span className="font-semibold text-yellow-400">{msg.sender_name}</span>
                  </div>
                  <p className="text-white text-sm font-bold">{msg.message}</p>
                </div>
              ) : msg.message_type === "reaction" ? (
                <div className="flex justify-center">
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: [0, 1.5, 1] }}
                    className="text-4xl"
                  >
                    {msg.message}
                  </motion.span>
                </div>
              ) : (
                <div>
                  <div className="flex items-start gap-2">
                    {msg.sender_avatar ? (
                      <img
                        src={msg.sender_avatar}
                        alt={msg.sender_name}
                        className="w-6 h-6 rounded-full object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className="w-6 h-6 gradient-secondary rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
                        {msg.sender_name[0]?.toUpperCase()}
                      </div>
                    )}
                    
                    <div className="flex-1 min-w-0">
                      <span className="font-semibold text-purple-400 text-sm">{msg.sender_name}</span>
                      <p className="text-white text-sm break-words">{msg.message}</p>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-white/10 space-y-3">
        {/* Quick Reactions */}
        <div className="flex items-center gap-2 pb-2 border-b border-white/10">
          <Smile className="w-4 h-4 text-gray-400" />
          <div className="flex gap-1 flex-wrap">
            {EMOJIS.map((emoji) => (
              <Button
                key={emoji}
                variant="ghost"
                size="sm"
                onClick={() => handleSendEmoji(emoji)}
                disabled={!user}
                className="text-xl hover:scale-125 transition-transform p-1 h-8 w-8"
              >
                {emoji}
              </Button>
            ))}
          </div>
        </div>

        {/* Quick Tips */}
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleSendTip(10)}
            disabled={!user || isSendingTip}
            className="flex-1 border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/10"
          >
            {isSendingTip ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Coins className="w-4 h-4 mr-1" />10</>}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleSendTip(50)}
            disabled={!user || isSendingTip}
            className="flex-1 border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/10"
          >
            {isSendingTip ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Coins className="w-4 h-4 mr-1" />50</>}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleSendTip(100)}
            disabled={!user || isSendingTip}
            className="flex-1 border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/10"
          >
            {isSendingTip ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Coins className="w-4 h-4 mr-1" />100</>}
          </Button>
        </div>

        {/* Message Input */}
        <div className="flex items-center gap-2">
          <Input
            placeholder={user ? "Send a message..." : "Log in to chat"}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
            disabled={!user}
            className="flex-1 bg-white/10 border-white/20 text-white placeholder:text-gray-500"
          />
          <Button 
            onClick={handleSendMessage} 
            disabled={!message.trim() || !user} 
            className="gradient-primary"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>

        {!user && (
          <p className="text-xs text-gray-400 text-center">
            Connect your wallet to chat and send tips
          </p>
        )}
      </div>
    </div>
  );
}
