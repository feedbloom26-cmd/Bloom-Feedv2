import React, { useState, useEffect, useRef } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Image as ImageIcon, ArrowLeft, MoreVertical, Coins, X, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import TypingIndicator from "./TypingIndicator";

export default function ChatWindow({ conversation, currentUser, onBack }) {
  const base44 = useBackend();
  const [messageText, setMessageText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [attachedFile, setAttachedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const queryClient = useQueryClient();

  const otherParticipantIndex = conversation.participants.findIndex(
    p => p !== (currentUser?.wallet_address || currentUser?.email)
  );
  const otherParticipantName = conversation.participant_names[otherParticipantIndex] || "Unknown User";
  const otherParticipantAvatar = conversation.participant_avatars[otherParticipantIndex];

  const { data: messages, isLoading } = useQuery({
    queryKey: ['messages', conversation.id],
    queryFn: () => base44.entities.Message.filter({ conversation_id: conversation.id }, "-created_date"),
    initialData: [],
    refetchInterval: 1000, // Real-time: refresh every 1 second
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (messageData) => {
      // Use backend function to send message with notifications
      const response = await base44.functions.invoke('sendMessage', {
        conversation_id: conversation.id,
        content: messageData.content,
        message_type: messageData.message_type,
        attachment_url: messageData.attachment_url,
      });
      
      if (!response?.data?.success) {
        throw new Error(response?.data?.error || 'Failed to send message');
      }
      
      return response.data.message;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', conversation.id] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      setMessageText("");
      setAttachedFile(null);
      setFilePreview(null);
    },
  });

  // Mark messages as read when opening conversation
  useEffect(() => {
    const markRead = async () => {
      if (conversation?.id && currentUser) {
        try {
          await base44.functions.invoke('markMessagesRead', { conversation_id: conversation.id });
          queryClient.invalidateQueries({ queryKey: ['conversations'] });
        } catch (e) {
          console.log('Error marking messages read:', e);
        }
      }
    };
    markRead();
  }, [conversation?.id, currentUser]);

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check file size (max 50MB)
      if (file.size > 50 * 1024 * 1024) {
        alert("File size must be less than 50MB");
        return;
      }

      setAttachedFile(file);
      
      // Create preview for images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setFilePreview(reader.result);
        };
        reader.readAsDataURL(file);
      } else {
        setFilePreview(null);
      }
    }
  };

  const handleRemoveFile = () => {
    setAttachedFile(null);
    setFilePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSendMessage = async () => {
    if ((!messageText.trim() && !attachedFile) || isSending) return;

    setIsSending(true);
    setIsTyping(false);
    try {
      let attachmentUrl = null;
      let messageType = "text";
      let finalMessageText = messageText;

      // Upload file if attached
      if (attachedFile) {
        setIsUploadingFile(true);
        try {
          const { file_url } = await base44.integrations.Core.UploadFile({ file: attachedFile });
          attachmentUrl = file_url;
          messageType = attachedFile.type.startsWith('image/') ? "image" : "file";
          
          // If no text, use filename as message
          if (!messageText.trim()) {
            finalMessageText = attachedFile.name;
          }
        } catch (error) {
          console.error("Error uploading file:", error);
          alert("Failed to upload file. Please try again.");
          setIsSending(false);
          setIsUploadingFile(false);
          return;
        }
        setIsUploadingFile(false);
      }

      await sendMessageMutation.mutateAsync({
        content: finalMessageText,
        message_type: messageType,
        attachment_url: attachmentUrl,
      });
    } catch (error) {
      console.error("Error sending message:", error);
      alert("Failed to send message. Please try again.");
    }
    setIsSending(false);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-white/10 flex items-center justify-between bg-[#15161A]">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="md:hidden text-white"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          
          {otherParticipantAvatar ? (
            <img
              src={otherParticipantAvatar}
              alt={otherParticipantName}
              className="w-10 h-10 rounded-full object-cover"
            />
          ) : (
            <div className="w-10 h-10 gradient-secondary rounded-full flex items-center justify-center text-white font-bold">
              {otherParticipantName[0]?.toUpperCase()}
            </div>
          )}
          
          <div>
            <h2 className="font-semibold text-white">{otherParticipantName}</h2>
            <p className="text-sm text-gray-400">Active now</p>
          </div>
        </div>

        <Button variant="ghost" size="icon" className="text-gray-400">
          <MoreVertical className="w-5 h-5" />
        </Button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-400">Loading messages...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <p className="text-gray-400 mb-2">No messages yet</p>
            <p className="text-gray-500 text-sm">Start the conversation!</p>
          </div>
        ) : (
          <>
            {messages.slice().reverse().map((message, index) => {
              const isOwnMessage = message.sender === (currentUser?.wallet_address || currentUser?.email);
              
              return (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}
                >
                  <div className={`flex gap-2 max-w-[70%] ${isOwnMessage ? "flex-row-reverse" : ""}`}>
                    {!isOwnMessage && (
                      message.sender_avatar ? (
                        <img
                          src={message.sender_avatar}
                          alt={message.sender_name}
                          className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 gradient-secondary rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                          {message.sender_name[0]?.toUpperCase()}
                        </div>
                      )
                    )}
                    
                    <div>
                      <div className={`rounded-2xl p-3 ${
                        isOwnMessage
                          ? "gradient-primary text-white"
                          : "bg-white/10 text-white"
                      }`}>
                        {/* Image attachment */}
                        {message.message_type === "image" && message.attachment_url && (
                          <img 
                            src={message.attachment_url} 
                            alt="Attachment"
                            className="rounded-lg mb-2 max-w-full cursor-pointer hover:opacity-80"
                            onClick={() => window.open(message.attachment_url, '_blank')}
                          />
                        )}
                        
                        {/* File attachment */}
                        {message.message_type === "file" && message.attachment_url && (
                          <a 
                            href={message.attachment_url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 mb-2 hover:underline"
                          >
                            <ImageIcon className="w-4 h-4" />
                            <span className="text-sm">View File</span>
                          </a>
                        )}
                        
                        <p className="break-words whitespace-pre-wrap">{message.content}</p>
                        </div>
                        <div className={`flex items-center gap-2 mt-1 ${isOwnMessage ? "justify-end" : ""}`}>
                        <p className="text-xs text-gray-500">
                         {formatDistanceToNow(new Date(message.created_date), { addSuffix: true })}
                        </p>
                        {isOwnMessage && (
                         <span className="text-xs text-gray-500">
                           {message.is_read ? "✓✓" : "✓"}
                         </span>
                        )}
                        </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
            
            {/* Typing Indicator */}
            <AnimatePresence>
              {isTyping && (
                <TypingIndicator userName={otherParticipantName} />
              )}
            </AnimatePresence>
            
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input Area - Enhanced */}
      <div className="p-4 border-t border-purple-500/20 bg-gradient-to-b from-[#15161A] to-[#1a1b1f]">
        {/* File Preview */}
        {attachedFile && (
          <div className="mb-3">
            <div className="flex items-center gap-3 bg-purple-500/10 border border-purple-500/20 rounded-xl p-3">
              {filePreview ? (
                <img src={filePreview} alt="Preview" className="w-16 h-16 rounded-lg object-cover" />
              ) : (
                <div className="w-16 h-16 bg-purple-500/20 rounded-lg flex items-center justify-center">
                  <ImageIcon className="w-8 h-8 text-purple-400" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-semibold truncate">{attachedFile.name}</p>
                <p className="text-purple-300 text-xs">
                  {(attachedFile.size / 1024).toFixed(1)} KB
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleRemoveFile}
                className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>
          </div>
        )}

        {/* Message Input Row */}
        <div className="flex items-end gap-3">
          <Input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            accept="image/*,video/*,.pdf,.doc,.docx"
            className="hidden"
            id="message-file-upload"
          />
          
          {/* Attach Button */}
          <Button 
            variant="ghost" 
            size="icon" 
            className="text-purple-400 hover:text-purple-300 hover:bg-purple-500/10 rounded-xl h-12 w-12 flex-shrink-0"
            onClick={() => fileInputRef.current?.click()}
            disabled={isSending || isUploadingFile}
          >
            <ImageIcon className="w-6 h-6" />
          </Button>
          
          {/* Message Input */}
          <div className="flex-1 relative">
            <Input
              placeholder="Type your message here..."
              value={messageText}
              onChange={(e) => {
                setMessageText(e.target.value);
                setIsTyping(e.target.value.length > 0);
                if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
                typingTimeoutRef.current = setTimeout(() => setIsTyping(false), 1000);
              }}
              onKeyPress={(e) => e.key === "Enter" && !e.shiftKey && handleSendMessage()}
              className="h-12 bg-white/5 border-purple-500/20 text-white placeholder:text-gray-500 rounded-xl px-4 focus:border-purple-500/40 focus:ring-purple-500/20 text-base"
              disabled={isSending || isUploadingFile}
            />
          </div>
          
          {/* Send Button - Always Visible */}
          <Button
            onClick={handleSendMessage}
            disabled={(!messageText.trim() && !attachedFile) || isSending || isUploadingFile}
            className="gradient-primary h-12 px-6 rounded-xl font-semibold text-base flex-shrink-0 shadow-lg hover:shadow-purple-500/50 transition-all"
          >
            {isSending || isUploadingFile ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="w-5 h-5 mr-2" />
                Send
              </>
            )}
          </Button>
        </div>

        {/* Status Messages */}
        {isUploadingFile && (
          <div className="flex items-center gap-2 mt-3">
            <Loader2 className="w-4 h-4 text-purple-400 animate-spin" />
            <p className="text-sm text-purple-400 font-medium">Uploading file...</p>
          </div>
        )}
        
        {!messageText && !attachedFile && !isUploadingFile && (
          <p className="text-xs text-gray-500 mt-2">Press Enter to send • Shift+Enter for new line</p>
        )}
      </div>
    </div>
  );
}