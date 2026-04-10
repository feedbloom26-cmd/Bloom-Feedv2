import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Share2, X, CheckCircle } from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";

export default function ShareWatchlistModal({ open, onClose }) {
  const base44 = useBackend();
  const [watchedTokens, setWatchedTokens] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedTags, setSelectedTags] = useState([]);
  const [sharing, setSharing] = useState(false);
  const { connected, publicKey } = useSolanaWallet();

  // Prevent modal movement by disabling body scroll
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
      document.body.style.pointerEvents = 'auto';
    } else {
      document.body.style.overflow = '';
      document.body.style.pointerEvents = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.body.style.pointerEvents = '';
    };
  }, [open]);

  useEffect(() => {
    if (open && connected) {
      loadWatchedTokens();
    }
  }, [open, connected]);

  const loadWatchedTokens = async () => {
    try {
      const watchlist = await base44.entities.TokenWatchlist.filter({
        user_address: publicKey.toString()
      });
      setWatchedTokens(watchlist);
    } catch (error) {
      console.error("Error loading watched tokens:", error);
    }
  };

  const handleShare = async () => {
    if (!title) {
      alert("⚠️ Please enter a title for your watchlist");
      return;
    }

    if (watchedTokens.length === 0) {
      alert("⚠️ No tokens in your watchlist!\n\nPlease:\n1. Close this modal\n2. Go back to Token Marketplace\n3. Click the ⭐ star icon next to tokens you want to add\n4. Then come back here to share");
      return;
    }

    setSharing(true);
    try {
      // Get current user info
      const user = await base44.auth.me();

      await base44.entities.SharedWatchlist.create({
        creator_address: publicKey.toString(),
        creator_name: user?.full_name || "Anonymous",
        title,
        description: description || "",
        tokens: watchedTokens.map(wt => ({
          address: wt.token_address,
          symbol: wt.token_symbol,
          name: wt.token_name,
          logo: wt.token_logo,
          note: ""
        })),
        is_public: true,
        tags: selectedTags
      });

      alert("✅ Watchlist shared successfully!");
      
      // Reset form
      setTitle("");
      setDescription("");
      setSelectedTags([]);
      
      onClose();
    } catch (error) {
      console.error("Error sharing watchlist:", error);
      alert(`Failed to share watchlist: ${error.message}`);
    } finally {
      setSharing(false);
    }
  };

  const availableTags = ["DeFi", "Gaming", "Meme", "Long-term", "Day Trade", "Gems"];

  const toggleTag = (tag) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent 
        className="theme-card border-white/10 max-w-2xl" 
        style={{ 
          transform: 'none !important',
          position: 'fixed',
          top: '50%',
          left: '50%',
          marginLeft: '-384px',
          marginTop: '-300px',
          maxHeight: '90vh',
          overflowY: 'auto'
        }}
      >
        <DialogHeader>
          <DialogTitle className="theme-text flex items-center gap-2">
            <Share2 className="w-5 h-5 text-purple-400" />
            Share Your Watchlist
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Title */}
          <div>
            <label className="text-sm theme-text-secondary mb-2 block">Watchlist Title *</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., 'My Top Gaming Tokens' or 'DeFi Gems Q1 2025'"
              className="theme-card border-white/10 text-white placeholder:text-gray-500"
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-sm theme-text-secondary mb-2 block">Description</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Share your strategy or reasoning..."
              className="theme-card border-white/10 h-24 text-white placeholder:text-gray-500"
            />
          </div>

          {/* Tags */}
          <div>
            <label className="text-sm theme-text-secondary mb-2 block">Tags</label>
            <div className="flex flex-wrap gap-2">
              {availableTags.map(tag => (
                <Badge
                  key={tag}
                  onClick={() => toggleTag(tag)}
                  className={`cursor-pointer ${
                    selectedTags.includes(tag)
                      ? 'bg-purple-500 text-white'
                      : 'bg-white/5 text-gray-400 hover:bg-white/10'
                  }`}
                >
                  {tag}
                </Badge>
              ))}
            </div>
          </div>

          {/* Tokens Preview */}
          <div>
            <label className="text-sm theme-text-secondary mb-2 block">
              Tokens ({watchedTokens.length})
            </label>
            <div className="bg-white/5 rounded-lg p-3 max-h-48 overflow-y-auto">
              {watchedTokens.length === 0 ? (
                <p className="text-sm theme-text-tertiary text-center py-4">
                  No tokens in your watchlist yet
                </p>
              ) : (
                <div className="space-y-2">
                  {watchedTokens.map(wt => (
                    <div key={wt.id} className="flex items-center gap-2 text-sm">
                      {wt.token_logo && (
                        <img src={wt.token_logo} alt={wt.token_symbol} className="w-6 h-6 rounded-full" />
                      )}
                      <span className="theme-text font-semibold">{wt.token_symbol}</span>
                      <span className="theme-text-tertiary text-xs">{wt.token_name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2 pt-4">
            {watchedTokens.length === 0 && (
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 text-sm text-yellow-400">
                <div className="font-semibold mb-1">⚠️ Your watchlist is empty</div>
                <div className="text-xs">Go to Token Marketplace and click ⭐ on tokens to add them to your watchlist first</div>
              </div>
            )}
            <div className="flex gap-3">
              <Button variant="outline" onClick={onClose} className="flex-1 border-white/20">
                Cancel
              </Button>
              <Button 
                onClick={handleShare}
                disabled={sharing || !title}
                className={`flex-1 ${
                  sharing || !title
                    ? 'bg-gray-600 cursor-not-allowed opacity-50'
                    : 'gradient-primary hover:opacity-90 cursor-pointer'
                }`}
              >
                {sharing ? (
                  <>Sharing...</>
                ) : (
                  <>
                    <Share2 className="w-4 h-4 mr-2" />
                    Share Watchlist
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}