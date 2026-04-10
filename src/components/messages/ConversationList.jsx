
import React from "react";
import { motion } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import { Badge } from "@/components/ui/badge";

export default function ConversationList({ conversations, selectedConversation, onSelectConversation, currentUser }) {
  return (
    <div className="space-y-1 p-2">
      {conversations.map((conversation) => {
        const otherParticipantIndex = conversation.participants.findIndex(
          p => p !== (currentUser?.wallet_address || currentUser?.email)
        );
        const otherParticipantName = conversation.participant_names[otherParticipantIndex] || "Unknown User";
        const otherParticipantAvatar = conversation.participant_avatars[otherParticipantIndex];
        const otherParticipantVerified = conversation.participant_verified?.[otherParticipantIndex] || false;
        const unreadCount = conversation.unread_count?.[currentUser?.wallet_address || currentUser?.email] || 0;
        const isSelected = selectedConversation?.id === conversation.id;

        return (
          <motion.button
            key={conversation.id}
            onClick={() => onSelectConversation(conversation)}
            whileHover={{ scale: 1.02 }}
            className={`w-full p-3 rounded-xl transition-all text-left ${
              isSelected
                ? "bg-purple-500/20 border border-purple-500/50"
                : "hover:bg-white/5"
            }`}
          >
            <div className="flex items-center gap-3">
              {/* Avatar */}
              <div className="relative">
                {otherParticipantAvatar ? (
                  <img
                    src={otherParticipantAvatar}
                    alt={otherParticipantName}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 gradient-secondary rounded-full flex items-center justify-center text-white font-bold">
                    {otherParticipantName[0]?.toUpperCase()}
                  </div>
                )}
                {unreadCount > 0 && (
                  <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-xs font-bold text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5">
                    <p className="font-semibold text-white truncate">{otherParticipantName}</p>
                    {otherParticipantVerified && (
                      <img 
                        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68eb13a81222896c87c279fe/228703cb2_modern--removebg-preview.png"
                        alt="Verified"
                        className="w-3.5 h-3.5 flex-shrink-0"
                      />
                    )}
                  </div>
                  {conversation.last_message_time && (
                    <span className="text-xs text-gray-500">
                      {formatDistanceToNow(new Date(conversation.last_message_time), { addSuffix: true })}
                    </span>
                  )}
                </div>
                {conversation.last_message && (
                  <p className={`text-sm truncate ${unreadCount > 0 ? "text-white font-semibold" : "text-gray-400"}`}>
                    {conversation.last_message_sender === (currentUser?.wallet_address || currentUser?.email) && "You: "}
                    {conversation.last_message}
                  </p>
                )}
              </div>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}
