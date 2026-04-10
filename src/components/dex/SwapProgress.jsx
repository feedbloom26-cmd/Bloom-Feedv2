import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle, Loader2, AlertCircle, ExternalLink, Wallet, FileSignature, Send, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const steps = [
  { id: "quote", label: "Getting Quote", icon: Clock },
  { id: "prepare", label: "Preparing Transaction", icon: FileSignature },
  { id: "sign", label: "Waiting for Signature", icon: Wallet },
  { id: "send", label: "Sending Transaction", icon: Send },
  { id: "confirm", label: "Confirming", icon: CheckCircle },
];

export default function SwapProgress({ currentStep, status, txSignature, error }) {
  const currentIndex = steps.findIndex(s => s.id === currentStep);
  
  if (!currentStep && status !== "error") return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: "auto" }}
        exit={{ opacity: 0, height: 0 }}
        className="bg-white/5 rounded-xl p-4 border border-white/10"
      >
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-semibold theme-text text-sm">Swap Progress</h4>
          {status === "success" && (
            <Badge className="bg-green-500/20 text-green-300 text-xs">Complete</Badge>
          )}
          {status === "error" && (
            <Badge className="bg-red-500/20 text-red-300 text-xs">Failed</Badge>
          )}
        </div>

        <div className="space-y-3">
          {steps.map((step, index) => {
            const isComplete = index < currentIndex || status === "success";
            const isCurrent = index === currentIndex && status !== "success" && status !== "error";
            const isPending = index > currentIndex;
            const isFailed = status === "error" && index === currentIndex;

            return (
              <motion.div
                key={step.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`flex items-center gap-3 p-2 rounded-lg transition-colors ${
                  isCurrent ? "bg-blue-500/10 border border-blue-500/30" :
                  isComplete ? "bg-green-500/5" :
                  isFailed ? "bg-red-500/10 border border-red-500/30" :
                  "opacity-50"
                }`}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  isComplete ? "bg-green-500/20" :
                  isCurrent ? "bg-blue-500/20" :
                  isFailed ? "bg-red-500/20" :
                  "bg-white/10"
                }`}>
                  {isComplete ? (
                    <CheckCircle className="w-4 h-4 text-green-400" />
                  ) : isCurrent ? (
                    <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
                  ) : isFailed ? (
                    <AlertCircle className="w-4 h-4 text-red-400" />
                  ) : (
                    <step.icon className="w-4 h-4 theme-text-tertiary" />
                  )}
                </div>
                <div className="flex-1">
                  <p className={`text-sm ${
                    isComplete ? "theme-text" :
                    isCurrent ? "text-blue-300" :
                    isFailed ? "text-red-300" :
                    "theme-text-tertiary"
                  }`}>
                    {step.label}
                  </p>
                  {isCurrent && (
                    <p className="text-xs theme-text-tertiary mt-0.5">
                      {step.id === "sign" && "Please confirm in your wallet..."}
                      {step.id === "send" && "Broadcasting to Solana network..."}
                      {step.id === "confirm" && "Waiting for confirmation..."}
                    </p>
                  )}
                </div>
                {isComplete && (
                  <CheckCircle className="w-4 h-4 text-green-400" />
                )}
              </motion.div>
            );
          })}
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg"
          >
            <p className="text-sm text-red-300 font-medium mb-1">Transaction Failed</p>
            <p className="text-xs text-red-200/80">{error}</p>
          </motion.div>
        )}

        {txSignature && status === "success" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-4"
          >
            <a
              href={`https://solscan.io/tx/${txSignature}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 p-3 bg-green-500/10 border border-green-500/30 rounded-lg text-green-300 hover:bg-green-500/20 transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              View on Solscan
            </a>
          </motion.div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}