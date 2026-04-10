import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Bell, Mail, Radio, ShoppingBag, TrendingUp, Heart, MessageCircle, UserPlus, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export default function NotificationPreferences({ user }) {
  const base44 = useBackend();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, [user]);

  const loadSettings = async () => {
    if (!user) return;

    try {
      const existing = await base44.entities.NotificationSettings.filter({
        user_address: user.wallet_address || user.email
      });

      if (existing.length > 0) {
        setSettings(existing[0]);
      } else {
        // Create default settings
        const newSettings = await base44.entities.NotificationSettings.create({
          user_address: user.wallet_address || user.email,
          email: user.email,
          in_app_enabled: true,
          email_enabled: false,
          email_digest_frequency: "daily",
          stream_tips_threshold: 10,
          stream_viewer_milestone: 100,
          notify_stream_tips: true,
          notify_stream_milestones: true,
          notify_sponsorships: true,
          notify_nft_sales: true,
          notify_nft_offers: true,
          notify_price_drops: true,
          price_drop_threshold: 10,
          notify_follows: true,
          notify_likes: false,
          notify_comments: true,
        });
        setSettings(newSettings);
      }
    } catch (error) {
      console.error("Error loading settings:", error);
    }
    setLoading(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await base44.entities.NotificationSettings.update(settings.id, settings);
      alert("✅ Notification preferences saved!");
    } catch (error) {
      console.error("Error saving settings:", error);
      alert("Failed to save preferences");
    }
    setSaving(false);
  };

  const updateSetting = (key, value) => {
    setSettings({ ...settings, [key]: value });
  };

  if (loading) {
    return (
      <Card className="theme-card">
        <CardContent className="p-12 text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 theme-text-secondary" />
          <p className="theme-text-secondary">Loading preferences...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="theme-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 theme-text">
          <Bell className="w-6 h-6 text-purple-400" />
          Notification Preferences
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="general" className="space-y-6">
          <TabsList className="bg-white/5 border border-white/10">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="streaming">
              <Radio className="w-4 h-4 mr-2" />
              Streaming
            </TabsTrigger>
            <TabsTrigger value="nft">
              <ShoppingBag className="w-4 h-4 mr-2" />
              NFTs
            </TabsTrigger>
            <TabsTrigger value="social">
              <Heart className="w-4 h-4 mr-2" />
              Social
            </TabsTrigger>
          </TabsList>

          {/* General Settings */}
          <TabsContent value="general" className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* In-App Notifications */}
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                <div className="flex items-center gap-3">
                  <Bell className="w-5 h-5 text-purple-400" />
                  <div>
                    <p className="theme-text font-semibold">In-App Notifications</p>
                    <p className="text-sm theme-text-secondary">Show notifications in the app</p>
                  </div>
                </div>
                <Switch
                  checked={settings.in_app_enabled}
                  onCheckedChange={(checked) => updateSetting('in_app_enabled', checked)}
                />
              </div>

              {/* Email Notifications */}
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-blue-400" />
                    <div>
                      <p className="theme-text font-semibold">Email Notifications</p>
                      <p className="text-sm theme-text-secondary">Receive notifications via email</p>
                    </div>
                  </div>
                  <Switch
                    checked={settings.email_enabled}
                    onCheckedChange={(checked) => updateSetting('email_enabled', checked)}
                  />
                </div>

                {settings.email_enabled && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="space-y-4"
                  >
                    <div>
                      <Label>Email Address</Label>
                      <Input
                        type="email"
                        value={settings.email || ''}
                        onChange={(e) => updateSetting('email', e.target.value)}
                        placeholder="your@email.com"
                        className="bg-white/5 border-white/10 theme-text mt-2"
                      />
                    </div>

                    <div>
                      <Label>Digest Frequency</Label>
                      <Select
                        value={settings.email_digest_frequency}
                        onValueChange={(value) => updateSetting('email_digest_frequency', value)}
                      >
                        <SelectTrigger className="bg-white/5 border-white/10 theme-text mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="theme-card border-white/10">
                          <SelectItem value="realtime">Real-time (instant)</SelectItem>
                          <SelectItem value="daily">Daily Digest</SelectItem>
                          <SelectItem value="weekly">Weekly Digest</SelectItem>
                          <SelectItem value="never">Never</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-xs theme-text-tertiary mt-1">
                        {settings.email_digest_frequency === 'realtime' && 'Get emails immediately for each notification'}
                        {settings.email_digest_frequency === 'daily' && 'Receive a daily summary of all notifications'}
                        {settings.email_digest_frequency === 'weekly' && 'Receive a weekly summary every Monday'}
                      </p>
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          </TabsContent>

          {/* Streaming Settings */}
          <TabsContent value="streaming" className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Significant Tips */}
              <div className="space-y-3">
                <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                  <div className="flex items-center gap-3">
                    <TrendingUp className="w-5 h-5 text-yellow-400" />
                    <div>
                      <p className="theme-text font-semibold">Significant Tips</p>
                      <p className="text-sm theme-text-secondary">Get notified for large tips</p>
                    </div>
                  </div>
                  <Switch
                    checked={settings.notify_stream_tips}
                    onCheckedChange={(checked) => updateSetting('notify_stream_tips', checked)}
                  />
                </div>

                {settings.notify_stream_tips && (
                  <div>
                    <Label>Minimum Tip Amount ($BLOOM)</Label>
                    <Input
                      type="number"
                      value={settings.stream_tips_threshold}
                      onChange={(e) => updateSetting('stream_tips_threshold', parseFloat(e.target.value))}
                      className="bg-white/5 border-white/10 theme-text mt-2"
                    />
                    <p className="text-xs theme-text-tertiary mt-1">
                      Only notify for tips above {settings.stream_tips_threshold} $BLOOM
                    </p>
                  </div>
                )}
              </div>

              {/* Viewer Milestones */}
              <div className="space-y-3">
                <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Radio className="w-5 h-5 text-red-400" />
                    <div>
                      <p className="theme-text font-semibold">Viewer Milestones</p>
                      <p className="text-sm theme-text-secondary">Celebrate viewer count achievements</p>
                    </div>
                  </div>
                  <Switch
                    checked={settings.notify_stream_milestones}
                    onCheckedChange={(checked) => updateSetting('notify_stream_milestones', checked)}
                  />
                </div>

                {settings.notify_stream_milestones && (
                  <div>
                    <Label>Milestone Threshold</Label>
                    <Select
                      value={settings.stream_viewer_milestone.toString()}
                      onValueChange={(value) => updateSetting('stream_viewer_milestone', parseInt(value))}
                    >
                      <SelectTrigger className="bg-white/5 border-white/10 theme-text mt-2">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="theme-card border-white/10">
                        <SelectItem value="50">50 viewers</SelectItem>
                        <SelectItem value="100">100 viewers</SelectItem>
                        <SelectItem value="250">250 viewers</SelectItem>
                        <SelectItem value="500">500 viewers</SelectItem>
                        <SelectItem value="1000">1,000 viewers</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              {/* Sponsorship Opportunities */}
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                <div className="flex items-center gap-3">
                  <TrendingUp className="w-5 h-5 text-green-400" />
                  <div>
                    <p className="theme-text font-semibold">Sponsorship Opportunities</p>
                    <p className="text-sm theme-text-secondary">AI-detected sponsorship matches</p>
                  </div>
                </div>
                <Switch
                  checked={settings.notify_sponsorships}
                  onCheckedChange={(checked) => updateSetting('notify_sponsorships', checked)}
                />
              </div>
            </motion.div>
          </TabsContent>

          {/* NFT Settings */}
          <TabsContent value="nft" className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* NFT Sales */}
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                <div className="flex items-center gap-3">
                  <ShoppingBag className="w-5 h-5 text-green-400" />
                  <div>
                    <p className="theme-text font-semibold">NFT Sales</p>
                    <p className="text-sm theme-text-secondary">When your NFTs are sold</p>
                  </div>
                </div>
                <Switch
                  checked={settings.notify_nft_sales}
                  onCheckedChange={(checked) => updateSetting('notify_nft_sales', checked)}
                />
              </div>

              {/* NFT Offers */}
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                <div className="flex items-center gap-3">
                  <TrendingUp className="w-5 h-5 text-orange-400" />
                  <div>
                    <p className="theme-text font-semibold">NFT Offers</p>
                    <p className="text-sm theme-text-secondary">When someone makes an offer</p>
                  </div>
                </div>
                <Switch
                  checked={settings.notify_nft_offers}
                  onCheckedChange={(checked) => updateSetting('notify_nft_offers', checked)}
                />
              </div>

              {/* Price Drops */}
              <div className="space-y-3">
                <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                  <div className="flex items-center gap-3">
                    <TrendingUp className="w-5 h-5 text-blue-400" />
                    <div>
                      <p className="theme-text font-semibold">Price Alerts</p>
                      <p className="text-sm theme-text-secondary">Watchlist price changes</p>
                    </div>
                  </div>
                  <Switch
                    checked={settings.notify_price_drops}
                    onCheckedChange={(checked) => updateSetting('notify_price_drops', checked)}
                  />
                </div>

                {settings.notify_price_drops && (
                  <div>
                    <Label>Price Change Threshold (%)</Label>
                    <Input
                      type="number"
                      value={settings.price_drop_threshold}
                      onChange={(e) => updateSetting('price_drop_threshold', parseFloat(e.target.value))}
                      className="bg-white/5 border-white/10 theme-text mt-2"
                    />
                    <p className="text-xs theme-text-tertiary mt-1">
                      Notify when price changes by {settings.price_drop_threshold}% or more
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </TabsContent>

          {/* Social Settings */}
          <TabsContent value="social" className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* New Followers */}
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                <div className="flex items-center gap-3">
                  <UserPlus className="w-5 h-5 text-purple-400" />
                  <div>
                    <p className="theme-text font-semibold">New Followers</p>
                    <p className="text-sm theme-text-secondary">When someone follows you</p>
                  </div>
                </div>
                <Switch
                  checked={settings.notify_follows}
                  onCheckedChange={(checked) => updateSetting('notify_follows', checked)}
                />
              </div>

              {/* Likes */}
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                <div className="flex items-center gap-3">
                  <Heart className="w-5 h-5 text-pink-400" />
                  <div>
                    <p className="theme-text font-semibold">Likes</p>
                    <p className="text-sm theme-text-secondary">When someone likes your content</p>
                  </div>
                </div>
                <Switch
                  checked={settings.notify_likes}
                  onCheckedChange={(checked) => updateSetting('notify_likes', checked)}
                />
              </div>

              {/* Comments */}
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                <div className="flex items-center gap-3">
                  <MessageCircle className="w-5 h-5 text-blue-400" />
                  <div>
                    <p className="theme-text font-semibold">Comments</p>
                    <p className="text-sm theme-text-secondary">When someone comments</p>
                  </div>
                </div>
                <Switch
                  checked={settings.notify_comments}
                  onCheckedChange={(checked) => updateSetting('notify_comments', checked)}
                />
              </div>
            </motion.div>
          </TabsContent>
        </Tabs>

        {/* Save Button */}
        <div className="mt-8 flex justify-end">
          <Button
            onClick={handleSave}
            disabled={saving}
            className="gradient-primary"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              'Save Preferences'
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}