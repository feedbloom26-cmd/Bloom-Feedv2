import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function MessageNotification({ message, onClose, onView }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 5000);
    return () => clearTimeout(timer);
  }, [onClose]);

  if (!message) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -100, scale: 0.8 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -100, scale: 0.8 }}
        className="fixed top-4 right-4 z-50 w-80 max-w-[calc(100vw-2rem)]"
      >
        <div className="glass-effect rounded-xl p-4 border border-purple-500/30 shadow-2xl">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 gradient-primary rounded-full flex items-center justify-center flex-shrink-0">
              <MessageCircle className="w-5 h-5 text-white" />
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between mb-1">
                <p className="font-semibold text-white text-sm">New Message</p>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onClose}
                  className="h-6 w-6 -mt-1 -mr-2 text-gray-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              
              <p className="text-purple-300 text-sm font-medium mb-1">
                {message.sender_name}
              </p>
              
              <p className="text-white text-sm line-clamp-2">
                {message.content}
              </p>
              
              <Button
                onClick={onView}
                size="sm"
                className="gradient-primary mt-3 w-full"
              >
                View Message
              </Button>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}