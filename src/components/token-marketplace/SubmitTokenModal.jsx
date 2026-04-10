import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Upload } from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";

export default function SubmitTokenModal({ open, onClose, onSuccess }) {
  const base44 = useBackend();
  const [formData, setFormData] = useState({
    address: "",
    symbol: "",
    name: "",
    logo: "",
    description: "",
    website: "",
    twitter: "",
    telegram: "",
    discord: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const { publicKey } = useSolanaWallet();

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.address || !formData.symbol || !formData.name) {
      setError("Please fill in all required fields");
      return;
    }

    if (!publicKey) {
      setError("Please connect your wallet");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await base44.entities.Token.create({
        ...formData,
        submitted_by: publicKey.toString(),
        status: "pending",
      });

      onSuccess?.();
      onClose();
      
      // Reset form
      setFormData({
        address: "",
        symbol: "",
        name: "",
        logo: "",
        description: "",
        website: "",
        twitter: "",
        telegram: "",
        discord: "",
      });
    } catch (err) {
      console.error("Error submitting token:", err);
      setError(err.message || "Failed to submit token");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="theme-card max-w-2xl max-h-[85vh] overflow-y-auto !fixed !top-[50%] !left-[50%] !-translate-x-1/2 !-translate-y-1/2 !transform">
        <DialogHeader>
          <DialogTitle className="text-2xl theme-text flex items-center gap-2">
            <Upload className="w-6 h-6 text-purple-500" />
            Submit Token for Listing
          </DialogTitle>
          <p className="text-sm theme-text-secondary mt-2">
            Your submission will be reviewed by our team before appearing on the marketplace
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          {/* Required Fields */}
          <div className="space-y-4">
            <div>
              <Label className="theme-text-secondary">
                Token Address <span className="text-red-500">*</span>
              </Label>
              <Input
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Token mint address on Solana"
                className="theme-card border-white/10 mt-1"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="theme-text-secondary">
                  Symbol <span className="text-red-500">*</span>
                </Label>
                <Input
                  value={formData.symbol}
                  onChange={(e) => setFormData({ ...formData, symbol: e.target.value.toUpperCase() })}
                  placeholder="e.g., SOL"
                  className="theme-card border-white/10 mt-1"
                  required
                />
              </div>

              <div>
                <Label className="theme-text-secondary">
                  Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Solana"
                  className="theme-card border-white/10 mt-1"
                  required
                />
              </div>
            </div>

            <div>
              <Label className="theme-text-secondary">Logo URL</Label>
              <Input
                value={formData.logo}
                onChange={(e) => setFormData({ ...formData, logo: e.target.value })}
                placeholder="https://..."
                className="theme-card border-white/10 mt-1"
              />
            </div>

            <div>
              <Label className="theme-text-secondary">Description</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Tell us about this token..."
                className="theme-card border-white/10 mt-1 h-24"
              />
            </div>
          </div>

          {/* Social Links */}
          <div className="border-t border-white/10 pt-4">
            <h3 className="font-bold theme-text mb-3">Social Links (Optional)</h3>
            <div className="space-y-3">
              <div>
                <Label className="theme-text-secondary">Website</Label>
                <Input
                  value={formData.website}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  placeholder="https://..."
                  className="theme-card border-white/10 mt-1"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label className="theme-text-secondary">Twitter</Label>
                  <Input
                    value={formData.twitter}
                    onChange={(e) => setFormData({ ...formData, twitter: e.target.value })}
                    placeholder="@handle"
                    className="theme-card border-white/10 mt-1"
                  />
                </div>

                <div>
                  <Label className="theme-text-secondary">Telegram</Label>
                  <Input
                    value={formData.telegram}
                    onChange={(e) => setFormData({ ...formData, telegram: e.target.value })}
                    placeholder="t.me/..."
                    className="theme-card border-white/10 mt-1"
                  />
                </div>

                <div>
                  <Label className="theme-text-secondary">Discord</Label>
                  <Input
                    value={formData.discord}
                    onChange={(e) => setFormData({ ...formData, discord: e.target.value })}
                    placeholder="discord.gg/..."
                    className="theme-card border-white/10 mt-1"
                  />
                </div>
              </div>
            </div>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={submitting}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="flex-1 gradient-primary"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Submit Token
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}