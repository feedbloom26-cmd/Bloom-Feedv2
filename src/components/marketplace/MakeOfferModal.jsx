import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, MessageCircle } from "lucide-react";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";

export default function MakeOfferModal({ open, onClose, nft, onSuccess }) {
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { connected, publicKey } = useSolanaWallet();
  const [user, setUser] = useState(null);

  React.useEffect(() => {
    const loadUser = async () => {
      try {
        const token = localStorage.getItem('bloomfeed_token');
        if (!token) {
          setUser(null);
          return;
        }
        
        const response = await fetch('/api/functions/getCurrentUser', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({}),
        });
        const data = await response.json();
        
        if (data?.success && data?.user) {
          setUser(data.user);
        } else {
          setUser(null);
        }
      } catch (error) {
        console.log("Could not load user");
        setUser(null);
      }
    };
    if (open && !user) {
      loadUser();
    }
  }, [open, user]);

  const handleSubmit = async () => {
    if (!connected || !publicKey) {
      alert("Please connect your wallet first");
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      alert("Please enter a valid offer amount");
      return;
    }

    setSubmitting(true);
    try {
      // Use direct fetch to completely bypass SDK and avoid User permission issues
      const token = localStorage.getItem('bloomfeed_token');
      const response = await fetch('/api/functions/createOffer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          nft_id: nft.id,
          nft_title: nft.title,
          nft_image: nft.image_url,
          from_address: publicKey,
          from_name: user?.full_name || "Anonymous",
          from_avatar: user?.avatar_url || "",
          to_address: nft.owner,
          amount: parseFloat(amount),
          message: message,
        }),
      });
      
      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || "Failed to create offer");
      }

      alert(
        `✅ Offer Submitted!\n\n` +
        `You offered ${amount} SOL for "${nft.title}"\n\n` +
        `The owner will be notified and can accept or reject your offer.\n` +
        `Your offer expires in 7 days.`
      );
      
      onSuccess?.();
      onClose();
      setAmount("");
      setMessage("");
    } catch (error) {
      console.error("Error making offer:", error);
      alert("Failed to submit offer");
    }
    setSubmitting(false);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <MessageCircle className="w-6 h-6 text-purple-400" />
            Make an Offer
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* NFT Info */}
          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
            <img src={nft?.image_url} alt={nft?.title} className="w-16 h-16 rounded-lg object-cover" />
            <div>
              <p className="font-semibold text-white">{nft?.title}</p>
              <p className="text-sm text-gray-400">Current Price: {nft?.price} SOL</p>
            </div>
          </div>

          {/* Offer Amount */}
          <div>
            <Label htmlFor="amount">Offer Amount (SOL)</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.5"
              className="bg-white/5 border-white/10 text-white mt-2"
            />
            <p className="text-xs text-gray-400 mt-1">
              Floor price: {nft?.floor_price || nft?.price} SOL
            </p>
          </div>

          {/* Message */}
          <div>
            <Label htmlFor="message">Message (Optional)</Label>
            <Textarea
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Add a message to the owner..."
              className="bg-white/5 border-white/10 text-white mt-2"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1 border-white/20 text-white"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={submitting || !amount}
              className="flex-1 gradient-primary"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <MessageCircle className="w-4 h-4 mr-2" />
                  Submit Offer
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}