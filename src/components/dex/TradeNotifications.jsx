import { Button } from "@/components/ui/button";
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle, AlertCircle, TrendingUp, Shield, Target, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function TradeNotifications({ notifications, onDismiss }) {
  return (
    <div className="fixed top-20 right-6 z-50 space-y-3 max-w-md">
      <AnimatePresence>
        {notifications.map((notification) => (
          <motion.div
            key={notification.id}
            initial={{ opacity: 0, x: 300, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 300, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className={`rounded-xl border backdrop-blur-xl shadow-2xl overflow-hidden ${
              notification.type === 'success' 
                ? 'bg-green-500/10 border-green-500/30' 
                : notification.type === 'error'
                ? 'bg-red-500/10 border-red-500/30'
                : 'bg-blue-500/10 border-blue-500/30'
            }`}
          >
            <div className="p-4">
              <div className="flex items-start gap-3">
                {/* Icon */}
                <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                  notification.type === 'success' 
                    ? 'bg-green-500/20' 
                    : notification.type === 'error'
                    ? 'bg-red-500/20'
                    : 'bg-blue-500/20'
                }`}>
                  {notification.type === 'success' ? (
                    <CheckCircle className="w-5 h-5 text-green-400" />
                  ) : notification.type === 'error' ? (
                    <AlertCircle className="w-5 h-5 text-red-400" />
                  ) : notification.orderType === 'stop_loss' ? (
                    <Shield className="w-5 h-5 text-blue-400" />
                  ) : notification.orderType === 'take_profit' ? (
                    <Target className="w-5 h-5 text-blue-400" />
                  ) : (
                    <TrendingUp className="w-5 h-5 text-blue-400" />
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <h4 className={`font-bold mb-1 ${
                    notification.type === 'success' 
                      ? 'text-green-200' 
                      : notification.type === 'error'
                      ? 'text-red-200'
                      : 'text-blue-200'
                  }`}>
                    {notification.title}
                  </h4>
                  <p className="text-sm text-white/80 mb-2">{notification.message}</p>
                  
                  {notification.details && (
                    <div className="bg-black/30 rounded-lg p-2 text-xs space-y-1">
                      {notification.details.map((detail, idx) => (
                        <div key={idx} className="flex items-center justify-between">
                          <span className="text-white/60">{detail.label}:</span>
                          <span className="text-white font-mono">{detail.value}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Close Button */}
                <Button variant="ghost"
                  onClick={() => onDismiss(notification.id)}
                  className="text-white/40 hover:text-white/80 transition-colors"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              {/* Progress Bar */}
              {notification.autoClose && (
                <motion.div
                  initial={{ width: "100%" }}
                  animate={{ width: "0%" }}
                  transition={{ duration: 5, ease: "linear" }}
                  className={`h-1 mt-3 rounded-full ${
                    notification.type === 'success' 
                      ? 'bg-green-500' 
                      : notification.type === 'error'
                      ? 'bg-red-500'
                      : 'bg-blue-500'
                  }`}
                />
              )}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}