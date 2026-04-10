import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Rocket, AlertCircle } from "lucide-react";
import { createPageUrl } from "@/utils";

export default function LaunchOnBagsModal({ open, onClose }) {


  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="theme-card max-w-md !fixed !top-[50%] !left-[50%] !-translate-x-1/2 !-translate-y-1/2 !transform">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold theme-text flex items-center gap-2">
            <Rocket className="w-6 h-6 text-orange-500" />
            Launch on Bags.fm
          </DialogTitle>
          <DialogDescription className="theme-text-secondary">
            Visit Bags.fm to create tokens with bonding curves
          </DialogDescription>
        </DialogHeader>
        
        <Alert className="bg-yellow-500/10 border-yellow-500/30">
          <AlertCircle className="w-4 h-4 text-yellow-400" />
          <AlertDescription className="text-yellow-200 text-sm">
            Bags.fm requires their SDK for token launches - automated creation isn't supported.
          </AlertDescription>
        </Alert>

        <div className="space-y-4">
          <div className="bg-gradient-to-r from-orange-500/10 to-pink-500/10 border border-orange-500/30 rounded-lg p-6 text-center">
            <h3 className="text-xl font-bold theme-text mb-2">Ready to Launch?</h3>
            <p className="theme-text-secondary text-sm mb-4">
              Visit bags.fm to create your token with their bonding curve mechanism
            </p>
            <Button
              onClick={() => window.open('https://bags.fm/create', '_blank')}
              className="bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 w-full"
            >
              <Rocket className="w-5 h-5 mr-2" />
              Go to Bags.fm
            </Button>
          </div>

          <div className="border-t border-white/10 pt-4">
            <h4 className="font-semibold theme-text mb-2">💡 Alternative</h4>
            <p className="text-sm theme-text-secondary mb-3">
              Create standard SPL tokens on Solana mainnet with our built-in creator
            </p>
            <Button
              onClick={() => {
                onClose();
                window.location.href = createPageUrl('CreateToken');
              }}
              variant="outline"
              className="w-full border-purple-500/30 hover:bg-purple-500/10"
            >
              Use Our Token Creator
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}