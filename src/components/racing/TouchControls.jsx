import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Zap } from "lucide-react";

export default function TouchControls({ onControlChange, visible = true }) {
  const [activeControls, setActiveControls] = useState({
    forward: false,
    backward: false,
    left: false,
    right: false,
    nitro: false,
  });

  useEffect(() => {
    if (onControlChange) {
      onControlChange(activeControls);
    }
  }, [activeControls, onControlChange]);

  const handleTouchStart = (control) => {
    setActiveControls(prev => ({ ...prev, [control]: true }));
  };

  const handleTouchEnd = (control) => {
    setActiveControls(prev => ({ ...prev, [control]: false }));
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 left-0 right-0 z-50 flex items-end justify-between px-4 pointer-events-auto md:hidden">
      {/* D-Pad Left Side */}
      <div className="relative w-40 h-40">
        {/* Up */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onTouchStart={() => handleTouchStart("forward")}
          onTouchEnd={() => handleTouchEnd("forward")}
          className={`absolute top-0 left-1/2 -translate-x-1/2 w-14 h-14 rounded-full ${
            activeControls.forward ? "bg-purple-500/80" : "bg-white/10"
          } backdrop-blur-sm flex items-center justify-center border border-white/20`}
        >
          <ChevronUp className="w-8 h-8 text-white" />
        </motion.button>

        {/* Down */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onTouchStart={() => handleTouchStart("backward")}
          onTouchEnd={() => handleTouchEnd("backward")}
          className={`absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-14 rounded-full ${
            activeControls.backward ? "bg-purple-500/80" : "bg-white/10"
          } backdrop-blur-sm flex items-center justify-center border border-white/20`}
        >
          <ChevronDown className="w-8 h-8 text-white" />
        </motion.button>

        {/* Left */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onTouchStart={() => handleTouchStart("left")}
          onTouchEnd={() => handleTouchEnd("left")}
          className={`absolute top-1/2 -translate-y-1/2 left-0 w-14 h-14 rounded-full ${
            activeControls.left ? "bg-purple-500/80" : "bg-white/10"
          } backdrop-blur-sm flex items-center justify-center border border-white/20`}
        >
          <ChevronLeft className="w-8 h-8 text-white" />
        </motion.button>

        {/* Right */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onTouchStart={() => handleTouchStart("right")}
          onTouchEnd={() => handleTouchEnd("right")}
          className={`absolute top-1/2 -translate-y-1/2 right-0 w-14 h-14 rounded-full ${
            activeControls.right ? "bg-purple-500/80" : "bg-white/10"
          } backdrop-blur-sm flex items-center justify-center border border-white/20`}
        >
          <ChevronRight className="w-8 h-8 text-white" />
        </motion.button>

        {/* Center indicator */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/10 border border-white/30" />
      </div>

      {/* Nitro Button Right Side */}
      <motion.button
        whileTap={{ scale: 0.9 }}
        onTouchStart={() => handleTouchStart("nitro")}
        onTouchEnd={() => handleTouchEnd("nitro")}
        className={`w-20 h-20 rounded-full ${
          activeControls.nitro 
            ? "bg-gradient-to-br from-cyan-500/80 to-purple-500/80" 
            : "bg-white/10"
        } backdrop-blur-sm flex items-center justify-center border border-white/20 shadow-lg`}
      >
        <Zap className={`w-10 h-10 ${activeControls.nitro ? "text-white" : "text-cyan-400"}`} />
      </motion.button>
    </div>
  );
}