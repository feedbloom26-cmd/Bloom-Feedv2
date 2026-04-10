import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Upload, Camera, X } from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function CreateCollectionModal({ open, onClose, onSuccess }) {
  const base44 = useBackend();
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    banner_url: "",
    logo_url: "",
    category: "art",
    floor_price: 0,
    total_volume: 0,
    total_supply: 0,
    royalty_percentage: 5,
    is_verified: false,
  });
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const categories = [
    "art", "photography", "gaming", "music", "collectibles", 
    "sports", "virtual_worlds", "trading_cards", "utility", "pfp"
  ];

  const handleBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingBanner(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData({ ...formData, banner_url: file_url });
    } catch (error) {
      console.error("Error uploading banner:", error);
    }
    setUploadingBanner(false);
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingLogo(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData({ ...formData, logo_url: file_url });
    } catch (error) {
      console.error("Error uploading logo:", error);
    }
    setUploadingLogo(false);
  };

  const handleSubmit = async () => {
    if (!formData.name) {
      alert("Please enter a collection name");
      return;
    }

    try {
      const user = await base44.auth.me();
      
      await base44.entities.Collection.create({
        ...formData,
        creator: user.wallet_address || user.email,
        creator_name: user.full_name,
      });

      onSuccess?.();
    } catch (error) {
      console.error("Error creating collection:", error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Create Collection</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Banner Image */}
          <div>
            <Label>Hero Banner Image (1500x500px recommended)</Label>
            <div className="relative mt-2">
              <div className="h-48 rounded-lg overflow-hidden bg-gradient-to-r from-purple-900 to-pink-900 relative group">
                {formData.banner_url ? (
                  <img src={formData.banner_url} alt="Banner" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-500">
                    <div className="text-center">
                      <Upload className="w-12 h-12 mx-auto mb-2" />
                      <p>Upload banner image</p>
                    </div>
                  </div>
                )}
                
                <Input
                  type="file"
                  accept="image/*"
                  onChange={handleBannerUpload}
                  className="hidden"
                  id="banner-upload"
                />
                
                <label
                  htmlFor="banner-upload"
                  className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  {uploadingBanner ? (
                    <div className="text-white">Uploading...</div>
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-white">
                      <Camera className="w-8 h-8" />
                      <span>Change Banner</span>
                    </div>
                  )}
                </label>

                {formData.banner_url && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setFormData({ ...formData, banner_url: "" })}
                    className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Logo */}
          <div>
            <Label>Collection Logo (Square, 400x400px recommended)</Label>
            <div className="flex items-center gap-4 mt-2">
              <div className="relative group">
                <div className="w-24 h-24 rounded-xl overflow-hidden border-2 border-purple-500">
                  {formData.logo_url ? (
                    <img src={formData.logo_url} alt="Logo" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full gradient-secondary flex items-center justify-center text-white text-2xl font-bold">
                      {formData.name?.[0] || "?"}
                    </div>
                  )}
                </div>

                <Input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                  id="logo-upload"
                />
                
                <label
                  htmlFor="logo-upload"
                  className="absolute inset-0 bg-black/50 rounded-xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  {uploadingLogo ? (
                    <div className="text-white text-xs">...</div>
                  ) : (
                    <Camera className="w-6 h-6 text-white" />
                  )}
                </label>
              </div>

              <div className="flex-1">
                <label htmlFor="logo-upload">
                  <Button variant="outline" className="border-white/20 text-white" asChild>
                    <span>
                      <Upload className="w-4 h-4 mr-2" />
                      Upload Logo
                    </span>
                  </Button>
                </label>
                <p className="text-sm text-gray-400 mt-2">JPG, PNG or GIF. Max 5MB.</p>
              </div>
            </div>
          </div>

          {/* Name */}
          <div>
            <Label htmlFor="name">Collection Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="bg-white/5 border-white/10 text-white mt-2"
              placeholder="My Awesome Collection"
            />
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="bg-white/5 border-white/10 text-white mt-2 min-h-24"
              placeholder="Describe your collection..."
            />
          </div>

          {/* Category */}
          <div>
            <Label htmlFor="category">Category</Label>
            <Select
              value={formData.category}
              onValueChange={(value) => setFormData({ ...formData, category: value })}
            >
              <SelectTrigger className="bg-white/5 border-white/10 text-white mt-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#15161A] border-white/10">
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat} className="text-white">
                    {cat.charAt(0).toUpperCase() + cat.slice(1).replace(/_/g, " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="floor_price">Floor Price (SOL)</Label>
              <Input
                id="floor_price"
                type="number"
                value={formData.floor_price}
                onChange={(e) => setFormData({ ...formData, floor_price: Number(e.target.value) })}
                className="bg-white/5 border-white/10 text-white mt-2"
                min="0"
                step="0.01"
              />
            </div>
            <div>
              <Label htmlFor="total_supply">Total Supply</Label>
              <Input
                id="total_supply"
                type="number"
                value={formData.total_supply}
                onChange={(e) => setFormData({ ...formData, total_supply: Number(e.target.value) })}
                className="bg-white/5 border-white/10 text-white mt-2"
                min="0"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="total_volume">Total Volume (SOL)</Label>
              <Input
                id="total_volume"
                type="number"
                value={formData.total_volume}
                onChange={(e) => setFormData({ ...formData, total_volume: Number(e.target.value) })}
                className="bg-white/5 border-white/10 text-white mt-2"
                min="0"
                step="0.01"
              />
            </div>
            <div>
              <Label htmlFor="royalty">Royalty %</Label>
              <Input
                id="royalty"
                type="number"
                value={formData.royalty_percentage}
                onChange={(e) => setFormData({ ...formData, royalty_percentage: Number(e.target.value) })}
                className="bg-white/5 border-white/10 text-white mt-2"
                min="0"
                max="100"
              />
            </div>
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" onClick={onClose} className="border-white/20 text-white">
              Cancel
            </Button>
            <Button onClick={handleSubmit} className="gradient-primary">
              Create Collection
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}