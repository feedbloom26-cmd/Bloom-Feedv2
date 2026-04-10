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

export default function EditCollectionModal({ open, onClose, collection, onSuccess }) {
  const base44 = useBackend();
  const [formData, setFormData] = useState({
    name: collection?.name || "",
    description: collection?.description || "",
    banner_url: collection?.banner_url || "",
    logo_url: collection?.logo_url || "",
    category: collection?.category || "art",
    floor_price: collection?.floor_price || 0,
    total_volume: collection?.total_volume || 0,
    total_supply: collection?.total_supply || 0,
    royalty_percentage: collection?.royalty_percentage || 5,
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
    try {
      await base44.entities.Collection.update(collection.id, formData);
      onSuccess?.();
    } catch (error) {
      console.error("Error updating collection:", error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Edit Collection</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Banner Image */}
          <div>
            <Label>Hero Banner Image</Label>
            <div className="relative mt-2">
              <div className="h-48 rounded-lg overflow-hidden bg-gradient-to-r from-purple-900 to-pink-900 relative group">
                {formData.banner_url ? (
                  <img src={formData.banner_url} alt="Banner" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-500">
                    No banner image
                  </div>
                )}
                
                <Input
                  type="file"
                  accept="image/*"
                  onChange={handleBannerUpload}
                  className="hidden"
                  id="banner-upload-edit"
                />
                
                <label
                  htmlFor="banner-upload-edit"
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
            <Label>Collection Logo</Label>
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
                  id="logo-upload-edit"
                />
                
                <label
                  htmlFor="logo-upload-edit"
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
                <label htmlFor="logo-upload-edit">
                  <Button variant="outline" className="border-white/20 text-white" asChild>
                    <span>
                      <Upload className="w-4 h-4 mr-2" />
                      Upload Logo
                    </span>
                  </Button>
                </label>
              </div>
            </div>
          </div>

          {/* Name */}
          <div>
            <Label htmlFor="name-edit">Collection Name</Label>
            <Input
              id="name-edit"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="bg-white/5 border-white/10 text-white mt-2"
            />
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="description-edit">Description</Label>
            <Textarea
              id="description-edit"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="bg-white/5 border-white/10 text-white mt-2 min-h-24"
            />
          </div>

          {/* Category */}
          <div>
            <Label>Category</Label>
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

          {/* Stats */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="floor_price-edit">Floor Price (SOL)</Label>
              <Input
                id="floor_price-edit"
                type="number"
                value={formData.floor_price}
                onChange={(e) => setFormData({ ...formData, floor_price: Number(e.target.value) })}
                className="bg-white/5 border-white/10 text-white mt-2"
                min="0"
                step="0.01"
              />
            </div>
            <div>
              <Label htmlFor="total_supply-edit">Total Supply</Label>
              <Input
                id="total_supply-edit"
                type="number"
                value={formData.total_supply}
                onChange={(e) => setFormData({ ...formData, total_supply: Number(e.target.value) })}
                className="bg-white/5 border-white/10 text-white mt-2"
                min="0"
              />
            </div>
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" onClick={onClose} className="border-white/20 text-white">
              Cancel
            </Button>
            <Button onClick={handleSubmit} className="gradient-primary">
              Save Changes
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}