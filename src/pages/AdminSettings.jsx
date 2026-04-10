import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, Save, Settings as SettingsIcon, Image as ImageIcon } from "lucide-react";
import { motion } from "framer-motion";

export default function AdminSettings() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [currentLogo, setCurrentLogo] = useState("");
  const [logoLetter, setLogoLetter] = useState("B");
  const [platformName, setPlatformName] = useState("BloomFeed");

  const queryClient = useQueryClient();

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      
      if (currentUser.role !== 'admin') {
        window.location.href = '/';
      }
    } catch (error) {
      console.error("Error loading user:", error);
    }
  };

  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => base44.entities.Settings.list(),
    initialData: [],
    onSuccess: (data) => {
      const logoSetting = data.find(s => s.setting_key === 'platform_logo');
      if (logoSetting) {
        setCurrentLogo(logoSetting.setting_value);
      }
      const letterSetting = data.find(s => s.setting_key === 'logo_letter');
      if (letterSetting) {
        setLogoLetter(letterSetting.setting_value);
      }
      const nameSetting = data.find(s => s.setting_key === 'platform_name');
      if (nameSetting) {
        setPlatformName(nameSetting.setting_value);
      }
    }
  });

  const updateSettingMutation = useMutation({
    mutationFn: async ({ key, value, type }) => {
      const existing = settings.find(s => s.setting_key === key);
      
      if (existing) {
        return await base44.entities.Settings.update(existing.id, {
          setting_value: value,
          setting_type: type || 'text'
        });
      } else {
        let description = '';
        if (key === 'platform_logo') {
          description = 'Platform logo image URL';
        } else if (key === 'logo_letter') {
          description = 'Platform logo letter/icon text';
        } else if (key === 'platform_name') {
          description = 'Platform full name';
        }
        
        return await base44.entities.Settings.create({
          setting_key: key,
          setting_value: value,
          setting_type: type || 'text',
          description: description
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      queryClient.invalidateQueries({ queryKey: ['platform-settings'] });
    },
  });

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file (PNG, JPG, JPEG, GIF)');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Image size must be less than 5MB');
      return;
    }

    setLogoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setLogoPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveLogo = async () => {
    if (!logoFile) {
      alert('Please select a logo image first');
      return;
    }

    setUploading(true);
    try {
      // Upload logo to base44
      const { file_url } = await base44.integrations.Core.UploadFile({ file: logoFile });
      
      // Save to settings
      await updateSettingMutation.mutateAsync({
        key: 'platform_logo',
        value: file_url,
        type: 'image'
      });

      setCurrentLogo(file_url);
      setLogoFile(null);
      setLogoPreview(null);
      
      alert('✅ Logo updated successfully! Refresh the page to see changes.');
    } catch (error) {
      console.error('Error uploading logo:', error);
      alert('Failed to upload logo. Please try again.');
    }
    setUploading(false);
  };

  const handleRemoveLogo = () => {
    setLogoFile(null);
    setLogoPreview(null);
  };

  const handleSaveText = async () => {
    try {
      await updateSettingMutation.mutateAsync({
        key: 'logo_letter',
        value: logoLetter,
        type: 'text'
      });
      
      await updateSettingMutation.mutateAsync({
        key: 'platform_name',
        value: platformName,
        type: 'text'
      });
      
      alert('✅ Branding updated! Refresh to see changes.');
    } catch (error) {
      console.error('Error updating branding text:', error);
      alert('Failed to update. Please try again.');
    }
  };

  // This useEffect will update state only if settings data changes from API
  // The initialData and onSuccess in useQuery already handle initial state.
  // This might be redundant if settings.find is happening directly on the data from useQuery.
  // However, it ensures state is synced if settings are fetched AFTER initial component render
  // and useQuery's initialData was used. Let's keep it for robustness.
  useEffect(() => {
    if (settings && settings.length > 0) {
      const logoSetting = settings.find(s => s.setting_key === 'platform_logo');
      if (logoSetting) {
        setCurrentLogo(logoSetting.setting_value);
      }
      const letterSetting = settings.find(s => s.setting_key === 'logo_letter');
      if (letterSetting) {
        setLogoLetter(letterSetting.setting_value);
      }
      const nameSetting = settings.find(s => s.setting_key === 'platform_name');
      if (nameSetting) {
        setPlatformName(nameSetting.setting_value);
      }
    }
  }, [settings]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-[#0A0B0D] flex items-center justify-center">
        <p className="text-white">Access Denied - Admin Only</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0B0D] py-12 px-4 md:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 gradient-primary rounded-xl flex items-center justify-center">
              <SettingsIcon className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Platform Settings</h1>
              <p className="text-gray-400">Customize your platform appearance</p>
            </div>
          </div>
        </motion.div>

        {/* Logo Image Upload Card - MAIN CARD */}
        <Card className="bg-[#15161A] border-white/10 mb-6">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <ImageIcon className="w-5 h-5" />
              Upload Your Logo Image
            </CardTitle>
            <p className="text-sm text-gray-400 mt-2">
              Upload a PNG or JPG file to replace the letter icon with your custom logo
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Current Logo */}
            {currentLogo && !logoPreview && (
              <div>
                <Label className="text-white mb-2 block">Current Logo</Label>
                <div className="flex items-center gap-4 p-4 bg-white/5 rounded-lg">
                  <img
                    src={currentLogo}
                    alt="Current Logo"
                    className="h-16 w-auto object-contain bg-white/10 rounded-lg p-2"
                  />
                  <p className="text-sm text-gray-400">This logo appears in the navigation bar</p>
                </div>
              </div>
            )}

            {/* Upload New Logo */}
            <div>
              <Label className="text-white mb-2 block font-semibold text-lg">
                {currentLogo ? "Upload New Logo" : "Upload Your Logo"}
              </Label>
              
              {!logoPreview ? (
                <div className="border-2 border-dashed border-purple-500/30 rounded-lg p-8 text-center bg-purple-500/5 hover:bg-purple-500/10 transition-colors">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/gif"
                    onChange={handleLogoUpload}
                    className="hidden"
                    id="logo-upload"
                  />
                  <label htmlFor="logo-upload" className="cursor-pointer block">
                    <Upload className="w-12 h-12 mx-auto mb-4 text-purple-400" />
                    <p className="text-white mb-2 font-semibold text-lg">Click to upload logo</p>
                    <p className="text-sm text-gray-400">PNG, JPG, JPEG, GIF up to 5MB</p>
                    <p className="text-xs text-gray-500 mt-2">Recommended: Square format, transparent background</p>
                  </label>
                </div>
              ) : (
                <div className="relative rounded-lg overflow-hidden bg-white/5 p-8 border-2 border-purple-500">
                  <div className="flex flex-col items-center gap-4">
                    <img
                      src={logoPreview}
                      alt="Logo Preview"
                      className="h-32 w-auto object-contain bg-white/10 rounded-lg p-4"
                    />
                    <div className="text-center">
                      <p className="text-white font-semibold mb-1">Preview of new logo</p>
                      <p className="text-sm text-gray-400">This will appear in your navigation bar</p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleRemoveLogo}
                    className="absolute top-2 right-2 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                  >
                    Remove
                  </Button>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            {logoPreview && (
              <div className="flex gap-3">
                <Button
                  onClick={handleSaveLogo}
                  disabled={uploading}
                  className="gradient-primary flex-1 text-lg py-6"
                >
                  {uploading ? (
                    <>
                      <Upload className="w-5 h-5 mr-2 animate-pulse" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Save className="w-5 h-5 mr-2" />
                      Save Logo
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={handleRemoveLogo}
                  className="border-white/20 text-white"
                >
                  Cancel
                </Button>
              </div>
            )}

            {/* Instructions */}
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
              <h4 className="text-white font-semibold mb-2">💡 Logo Guidelines:</h4>
              <ul className="text-sm text-gray-400 space-y-1">
                <li>✓ Use square format (1:1 ratio) for best results</li>
                <li>✓ Transparent background (PNG) recommended</li>
                <li>✓ Keep file size under 5MB</li>
                <li>✓ Minimum resolution: 200x200px</li>
                <li>✓ Logo will be resized to fit navigation bar (~40px height)</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* Platform Name & Logo Letter Card - SECONDARY */}
        <Card className="bg-[#15161A] border-white/10 mb-6">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <SettingsIcon className="w-5 h-5" />
              Platform Name & Letter (Fallback)
            </CardTitle>
            <p className="text-sm text-gray-400 mt-2">
              These show when no logo image is uploaded
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Preview */}
            <div className="p-6 glass-effect rounded-xl">
              <Label className="text-white mb-3 block">Preview (without logo image)</Label>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 gradient-primary rounded-xl flex items-center justify-center glow-border">
                  <span className="text-white font-bold text-2xl">{logoLetter || "B"}</span>
                </div>
                <span className="text-2xl font-bold text-white glow-text">
                  {platformName || "BloomFeed"}
                </span>
              </div>
            </div>

            {/* Logo Letter Input */}
            <div>
              <Label htmlFor="logo-letter" className="text-white mb-2 block">
                Logo
              </Label>
              <Input
                id="logo-letter"
                value={logoLetter}
                onChange={(e) => setLogoLetter(e.target.value.slice(0, 2))}
                maxLength={2}
                className="bg-white/5 border-white/10 text-white text-2xl font-bold text-center h-16"
                placeholder="B"
              />
              <p className="text-xs text-gray-400 mt-2">
                Enter 1-2 characters (e.g., "B", "BF", "🔥")
              </p>
            </div>

            {/* Platform Name Input */}
            <div>
              <Label htmlFor="platform-name" className="text-white mb-2 block">
                Platform Name
              </Label>
              <Input
                id="platform-name"
                value={platformName}
                onChange={(e) => setPlatformName(e.target.value)}
                className="bg-white/5 border-white/10 text-white"
                placeholder="BloomFeed"
              />
              <p className="text-xs text-gray-400 mt-2">
                This appears next to the logo in the navigation
              </p>
            </div>

            {/* Save Button */}
            <Button
              onClick={handleSaveText}
              className="gradient-primary w-full"
            >
              <Save className="w-4 h-4 mr-2" />
              Save Platform Name & Letter
            </Button>
          </CardContent>
        </Card>

        {/* Help Card */}
        <Card className="bg-[#15161A] border-white/10">
          <CardContent className="p-8 text-center">
            <p className="text-gray-400 mb-2">Need help customizing your platform?</p>
            <p className="text-sm text-gray-500">
              Upload your logo image above, then refresh the page to see it in the navigation bar
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}