import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Upload, Camera, X, Sparkles, Loader2, User, Briefcase, Heart, Zap } from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { Badge } from "@/components/ui/badge";

export default function EditProfileModal({ open, onClose, user, onSuccess }) {
  const base44 = useBackend();
  // Re-initialize formData when user changes or modal opens
  const [formData, setFormData] = useState({
    full_name: user?.full_name || "",
    bio: user?.bio || "",
    avatar_url: user?.avatar_url || "",
    cover_url: user?.cover_url || "",
  });
  
  // Update formData when user prop changes
  React.useEffect(() => {
    if (user) {
      setFormData({
        full_name: user.full_name || "",
        bio: user.bio || "",
        avatar_url: user.avatar_url || "",
        cover_url: user.cover_url || "",
      });
    }
  }, [user, open]);
  const [uploading, setUploading] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [generatingBio, setGeneratingBio] = useState(false);
  const [bioStyle, setBioStyle] = useState("professional");
  const [customBioPrompt, setCustomBioPrompt] = useState("");
  const [activeTab, setActiveTab] = useState("basic");

  const bioStyles = [
    { value: "professional", label: "Professional", icon: Briefcase, desc: "Business focused" },
    { value: "creative", label: "Creative", icon: Sparkles, desc: "Artistic & unique" },
    { value: "friendly", label: "Friendly", icon: Heart, desc: "Warm & personal" },
    { value: "bold", label: "Bold", icon: Zap, desc: "Confident & edgy" },
  ];

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData({ ...formData, avatar_url: file_url });
    } catch (error) {
      console.error("Error uploading avatar:", error);
    }
    setUploading(false);
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingCover(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData({ ...formData, cover_url: file_url });
    } catch (error) {
      console.error("Error uploading cover:", error);
    }
    setUploadingCover(false);
  };

  const handleGenerateBio = async () => {
    if (!formData.full_name) {
      alert("Please enter your name first");
      return;
    }

    setGeneratingBio(true);
    try {
      const currentBio = formData.bio ? `\nCurrent bio: "${formData.bio}"` : "";
      const customInstructions = customBioPrompt ? `\nSpecial focus: ${customBioPrompt}` : "";

      const prompt = `Generate a ${bioStyle} bio for a user named "${formData.full_name}" on BloomFeed, a Web3/NFT social platform.${currentBio}${customInstructions}

Requirements:
- Style: ${bioStyle}
- Length: 2-3 sentences (max 160 characters)
- Engaging and authentic
- Web3/NFT/crypto themed
- Include relevant emojis
- Make it memorable

Generate only the bio text, nothing else.`;

      const result = await base44.integrations.Core.InvokeLLM({
        prompt,
        add_context_from_internet: false,
      });

      const generatedBio = result.trim();
      setFormData({ ...formData, bio: generatedBio });
      alert("✨ Bio generated! You can edit it before saving.");
    } catch (error) {
      console.error("Error generating bio:", error);
      setFormData({ 
        ...formData, 
        bio: `${bioStyle === "professional" ? "Web3 enthusiast" : "NFT creator"} | Building the future of digital art 🎨 | ${formData.full_name}` 
      });
    }
    setGeneratingBio(false);
  };

  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    setSaving(true);
    try {
      // Include wallet_address if user has one
      const dataToSave = {
        full_name: formData.full_name,
        bio: formData.bio,
        avatar_url: formData.avatar_url,
        cover_url: formData.cover_url,
        ...(user?.wallet_address ? { wallet_address: user.wallet_address } : {}),
      };
      
      console.log("Saving profile data:", dataToSave);
      
      // Use SDK directly
      await base44.auth.updateMe(dataToSave);
      
      console.log("Save completed via SDK");
      
      // Verify the save worked by fetching fresh data
      const updatedUser = await base44.auth.me();
      console.log("Updated user from server:", updatedUser);
      
      console.log("Profile saved successfully");
      alert("✅ Profile saved successfully!");
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error("Error updating profile:", error);
      alert("❌ Failed to save profile: " + (error.message || "Unknown error"));
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <User className="w-6 h-6 text-purple-500" />
            Edit Profile
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="bg-white/5 border-white/10">
            <TabsTrigger value="basic">Basic Info</TabsTrigger>
            <TabsTrigger value="bio" className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              AI Bio Generator
            </TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-6">
            {/* Cover Image */}
            <div>
              <Label>Cover Image</Label>
              <div className="relative mt-2">
                <div className="h-48 rounded-lg overflow-hidden bg-gradient-to-r from-purple-900 to-pink-900 relative group">
                  {formData.cover_url ? (
                    <img src={formData.cover_url} alt="Cover" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-500">
                      No cover image
                    </div>
                  )}
                  
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    className="hidden"
                    id="cover-upload"
                  />
                  
                  <label
                    htmlFor="cover-upload"
                    className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    {uploadingCover ? (
                      <div className="text-white">Uploading...</div>
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-white">
                        <Camera className="w-8 h-8" />
                        <span>Change Cover</span>
                      </div>
                    )}
                  </label>

                  {formData.cover_url && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setFormData({ ...formData, cover_url: "" })}
                      className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Avatar */}
            <div>
              <Label>Profile Picture</Label>
              <div className="flex items-center gap-4 mt-2">
                <div className="relative group">
                  <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-purple-500">
                    {formData.avatar_url ? (
                      <img src={formData.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full gradient-secondary flex items-center justify-center text-white text-2xl font-bold">
                        {formData.full_name?.[0] || "U"}
                      </div>
                    )}
                  </div>

                  <Input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                    id="avatar-upload"
                  />
                  
                  <label
                    htmlFor="avatar-upload"
                    className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    {uploading ? (
                      <div className="text-white text-xs">...</div>
                    ) : (
                      <Camera className="w-6 h-6 text-white" />
                    )}
                  </label>
                </div>

                <div className="flex-1">
                  <label htmlFor="avatar-upload">
                    <Button variant="outline" className="border-white/20 text-white" asChild>
                      <span>
                        <Upload className="w-4 h-4 mr-2" />
                        Upload Picture
                      </span>
                    </Button>
                  </label>
                  <p className="text-sm text-gray-400 mt-2">JPG, PNG or GIF. Max 5MB.</p>
                </div>
              </div>
            </div>

            {/* Name */}
            <div>
              <Label htmlFor="name">Display Name</Label>
              <Input
                id="name"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                className="bg-white/5 border-white/10 text-white mt-2"
                placeholder="Enter your name"
              />
            </div>

            {/* Bio */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label htmlFor="bio">Bio</Label>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setActiveTab("bio")}
                  className="border-purple-500/30 hover:bg-purple-500/10 text-purple-400"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  AI Generator
                </Button>
              </div>
              <Textarea
                id="bio"
                value={formData.bio}
                onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                className="bg-white/5 border-white/10 text-white min-h-24"
                placeholder="Tell us about yourself..."
              />
              <p className="text-xs text-gray-500 mt-1">
                {formData.bio.length}/160 characters
              </p>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4">
              <Button variant="outline" onClick={onClose} disabled={saving} className="border-white/20 text-white">
                Cancel
              </Button>
              <Button onClick={handleSubmit} disabled={saving} className="gradient-primary">
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Changes"
                )}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="bio" className="space-y-4">
            <div className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-purple-500/30 rounded-lg p-4">
              <h3 className="font-bold text-white mb-2 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-400" />
                AI Bio Generator
              </h3>
              <p className="text-sm text-gray-300">
                Let AI craft the perfect bio for your profile. Choose your style and customize as needed!
              </p>
            </div>

            {/* Current Name */}
            <div className="bg-white/5 border border-white/10 rounded-lg p-3">
              <p className="text-sm text-gray-400">Your Name:</p>
              <p className="text-white font-semibold">{formData.full_name || "Not set"}</p>
              {!formData.full_name && (
                <p className="text-xs text-yellow-400 mt-1">⚠️ Please enter your name in the Basic Info tab first</p>
              )}
            </div>

            {/* Bio Style Selection */}
            <div>
              <Label className="mb-2 block">Bio Style</Label>
              <div className="grid grid-cols-2 gap-3">
                {bioStyles.map((style) => {
                  const Icon = style.icon;
                  return (
                    <Button
                      key={style.value}
                      variant={bioStyle === style.value ? "default" : "outline"}
                      onClick={() => setBioStyle(style.value)}
                      className={bioStyle === style.value ? "gradient-secondary h-auto py-3" : "border-white/20 h-auto py-3"}
                    >
                      <div className="flex flex-col items-center gap-1 w-full">
                        <Icon className="w-5 h-5" />
                        <span className="font-semibold">{style.label}</span>
                        <span className="text-xs opacity-70">{style.desc}</span>
                      </div>
                    </Button>
                  );
                })}
              </div>
            </div>

            {/* Custom Instructions */}
            <div>
              <Label>Custom Focus (optional)</Label>
              <Textarea
                value={customBioPrompt}
                onChange={(e) => setCustomBioPrompt(e.target.value)}
                placeholder="E.g., 'Mention I'm an NFT artist' or 'Focus on my love for photography'"
                className="bg-white/5 border-white/10 text-white text-sm h-20 mt-2"
              />
            </div>

            {/* Current Bio Preview */}
            {formData.bio && (
              <div className="bg-white/5 border border-white/10 rounded-lg p-3">
                <p className="text-sm text-gray-400 mb-1">Current Bio:</p>
                <p className="text-white text-sm">{formData.bio}</p>
              </div>
            )}

            {/* Generate Button */}
            <Button
              onClick={handleGenerateBio}
              disabled={generatingBio || !formData.full_name}
              className="w-full gradient-primary"
            >
              {generatingBio ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating Bio...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate {bioStyle.charAt(0).toUpperCase() + bioStyle.slice(1)} Bio
                </>
              )}
            </Button>

            {/* Example Bios */}
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
              <p className="text-sm font-semibold text-blue-300 mb-2">Example Bios:</p>
              <div className="space-y-2 text-xs">
                <div className="flex items-start gap-2">
                  <Briefcase className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
                  <p className="text-blue-200">
                    <strong>Professional:</strong> "Web3 builder & NFT strategist | Helping creators monetize digital art 🎨 | Passionate about decentralized communities"
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-purple-400 flex-shrink-0 mt-0.5" />
                  <p className="text-purple-200">
                    <strong>Creative:</strong> "Digital dreamer painting the metaverse ✨ | 1/1 NFT artist | Where blockchain meets imagination 🚀"
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <Heart className="w-4 h-4 text-pink-400 flex-shrink-0 mt-0.5" />
                  <p className="text-pink-200">
                    <strong>Friendly:</strong> "Just a regular human exploring Web3! 👋 | Love connecting with fellow NFT enthusiasts | Coffee & crypto ☕"
                  </p>
                </div>
              </div>
            </div>

            {/* Back Button */}
            <div className="flex justify-end">
              <Button
                variant="outline"
                onClick={() => setActiveTab("basic")}
                className="border-white/20"
              >
                Back to Basic Info
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}