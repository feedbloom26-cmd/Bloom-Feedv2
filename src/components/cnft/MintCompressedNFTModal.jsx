import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useBackend } from "@/hooks/useBackend";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Zap, Upload } from "lucide-react";

export default function MintCompressedNFTModal({ open, onClose, onSuccess }) {
  const base44 = useBackend();
  const [minting, setMinting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    image: null,
    imageUrl: "",
    treeAddress: "",
    symbol: "CNFT",
    royalty: 5,
    category: "art",
  });

  // Fetch user's Merkle Trees
  const { data: trees = [] } = useQuery({
    queryKey: ['merkle-trees'],
    queryFn: async () => {
      const user = await base44.auth.me();
      if (!user?.wallet_address) return [];
      return await base44.entities.MerkleTree.filter({ 
        owner: user.wallet_address,
        status: 'active'
      });
    },
    enabled: open,
  });

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const result = await base44.integrations.Core.UploadFile({ file });
      setFormData({ ...formData, image: file, imageUrl: result.file_url });
    } catch (error) {
      alert(`Failed to upload image: ${error.message}`);
    } finally {
      setUploading(false);
    }
  };

  const handleMint = async (e) => {
    e.preventDefault();
    if (!formData.treeAddress) {
      alert('Please select a collection');
      return;
    }

    setMinting(true);
    try {
      // Upload metadata to IPFS
      const metadata = {
        name: formData.name,
        description: formData.description,
        image: formData.imageUrl,
        attributes: [],
      };

      const metadataBlob = new Blob([JSON.stringify(metadata)], { type: 'application/json' });
      const metadataFile = new File([metadataBlob], 'metadata.json', { type: 'application/json' });
      
      const metadataResult = await base44.integrations.Core.UploadFile({ file: metadataFile });
      const metadataUri = metadataResult.file_url;

      // Mint compressed NFT
      const result = await base44.functions.invoke('mintCompressedNFT', {
        treeAddress: formData.treeAddress,
        metadata: {
          name: formData.name,
          symbol: formData.symbol,
          description: formData.description,
          image: formData.imageUrl,
          uri: metadataUri,
          royalty: formData.royalty * 100, // Convert to basis points
          category: formData.category,
        }
      });

      if (result?.data?.success) {
        alert(`✅ Compressed NFT minted!\n\nCost: ~0.0001 SOL\nSignature: ${result.data.signature.slice(0, 20)}...`);
        onSuccess?.();
        onClose();
      } else {
        throw new Error(result?.data?.error || 'Failed to mint');
      }
    } catch (error) {
      console.error('Error minting cNFT:', error);
      alert(`Failed to mint: ${error.message}`);
    } finally {
      setMinting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent 
        className="theme-card border-white/10 max-w-2xl max-h-[90vh] overflow-y-auto" 
        style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', transition: 'none' }}
      >
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold theme-text flex items-center gap-2">
            <Zap className="w-6 h-6 text-yellow-400" />
            Mint Compressed NFT
            <span className="text-sm font-normal text-green-400">(~0.0001 SOL)</span>
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleMint} className="space-y-6">
          <div>
            <Label className="theme-text">Select Collection *</Label>
            <Select value={formData.treeAddress} onValueChange={(value) => setFormData({ ...formData, treeAddress: value })}>
              <SelectTrigger className="theme-card border-white/10 theme-text">
                <SelectValue placeholder="Choose a collection" />
              </SelectTrigger>
              <SelectContent className="theme-card border-white/10">
                {trees.length === 0 ? (
                  <div className="p-4 text-center theme-text-secondary">
                    No collections yet. Create one first!
                  </div>
                ) : (
                  trees.map((tree) => (
                    <SelectItem key={tree.id} value={tree.tree_address}>
                      {tree.collection_name} ({tree.minted_count || 0}/{tree.max_capacity})
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="theme-text">NFT Name *</Label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="My Awesome NFT #1"
              required
              className="theme-card border-white/10 theme-text"
            />
          </div>

          <div>
            <Label className="theme-text">Description</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe your NFT..."
              rows={3}
              className="theme-card border-white/10 theme-text"
            />
          </div>

          <div>
            <Label className="theme-text">Image *</Label>
            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                className="border-white/20"
                onClick={() => document.getElementById('cnft-image-upload').click()}
                disabled={uploading}
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-2" />
                    Upload Image
                  </>
                )}
              </Button>
              <Input
                id="cnft-image-upload"
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              {formData.imageUrl && (
                <img src={formData.imageUrl} alt="Preview" className="w-16 h-16 rounded-lg object-cover border-2 border-purple-500" />
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="theme-text">Category</Label>
              <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
                <SelectTrigger className="theme-card border-white/10 theme-text">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="theme-card border-white/10">
                  <SelectItem value="art">Art</SelectItem>
                  <SelectItem value="collectibles">Collectibles</SelectItem>
                  <SelectItem value="gaming">Gaming</SelectItem>
                  <SelectItem value="pfp">PFP</SelectItem>
                  <SelectItem value="photography">Photography</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="theme-text">Royalty %</Label>
              <Input
                type="number"
                value={formData.royalty}
                onChange={(e) => setFormData({ ...formData, royalty: parseFloat(e.target.value) })}
                min={0}
                max={50}
                step={0.5}
                className="theme-card border-white/10 theme-text"
              />
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 border-white/20 hover:bg-white/5"
              disabled={minting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={minting || !formData.imageUrl || !formData.treeAddress}
              className="flex-1 gradient-primary"
            >
              {minting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Minting...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 mr-2" />
                  Mint for ~0.0001 SOL
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}