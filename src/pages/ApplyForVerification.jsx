
import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Clock, XCircle, Shield, Star, TrendingUp, Users, Image } from "lucide-react";
import { motion } from "framer-motion";

export default function ApplyForVerification() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    reason: "",
    twitter: "",
    instagram: "",
    website: "",
    discord: "",
    portfolio_url: ""
  });

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    } catch (error) {
      console.error("Error loading user:", error);
    }
  };

  const { data: existingRequest, refetch } = useQuery({
    queryKey: ['verification-request', user?.wallet_address],
    queryFn: async () => {
      if (!user) return null;
      const requests = await base44.entities.VerificationRequest.filter({
        user_address: user.wallet_address || user.email
      });
      return requests[0] || null;
    },
    enabled: !!user,
  });

  const { data: userNfts } = useQuery({
    queryKey: ['user-nfts', user?.wallet_address],
    queryFn: async () => {
      if (!user?.wallet_address) return [];
      return base44.entities.NFT.filter({ creator: user.wallet_address });
    },
    enabled: !!user?.wallet_address,
    initialData: [],
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!user) {
      alert("Please log in to apply for verification");
      return;
    }

    if (!formData.reason.trim()) {
      alert("Please explain why you want to be verified");
      return;
    }

    setSubmitting(true);
    try {
      await base44.entities.VerificationRequest.create({
        user_address: user.wallet_address || user.email,
        user_name: user.full_name || "Anonymous",
        user_email: user.email,
        reason: formData.reason,
        social_links: {
          twitter: formData.twitter,
          instagram: formData.instagram,
          website: formData.website,
          discord: formData.discord
        },
        portfolio_url: formData.portfolio_url,
        follower_count: user.followers_count || 0,
        nft_count: userNfts.length,
        status: "pending"
      });

      alert("✅ Verification request submitted!\n\nOur team will review your application within 2-3 business days.");
      refetch();
      
      // Reset form
      setFormData({
        reason: "",
        twitter: "",
        instagram: "",
        website: "",
        discord: "",
        portfolio_url: ""
      });
    } catch (error) {
      console.error("Error submitting request:", error);
      alert("Failed to submit verification request. Please try again.");
    }
    setSubmitting(false);
  };

  if (!user) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center p-4">
        <Card className="theme-card max-w-md w-full p-8 text-center">
          <Shield className="w-16 h-16 text-blue-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold theme-text mb-2">Login Required</h2>
          <p className="theme-text-secondary">Please log in to apply for verification</p>
        </Card>
      </div>
    );
  }

  if (user.is_verified) {
    return (
      <div className="min-h-screen theme-bg p-4 md:p-8">
        <div className="max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="theme-card p-12 text-center">
              <div className="w-24 h-24 mx-auto mb-6">
                <img 
                  src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68eb13a81222896c87c279fe/228703cb2_modern--removebg-preview.png"
                  alt="Verified"
                  className="w-full h-full"
                />
              </div>
              <h1 className="text-3xl font-bold theme-text mb-4">You're Already Verified!</h1>
              <p className="theme-text-secondary text-lg mb-6">
                Your account has the golden verification badge. Thank you for being a verified member of BloomFeed!
              </p>
              <div className="inline-flex items-center gap-3 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border border-yellow-500/50 rounded-full px-6 py-3">
                <img 
                  src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68eb13a81222896c87c279fe/228703cb2_modern--removebg-preview.png"
                  alt="Verified"
                  className="w-6 h-6"
                />
                <span className="text-yellow-400 font-semibold">Verified User</span>
              </div>
            </Card>
          </motion.div>
        </div>
      </div>
    );
  }

  if (existingRequest) {
    return (
      <div className="min-h-screen theme-bg p-4 md:p-8">
        <div className="max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className={`theme-card p-8 ${
              existingRequest.status === 'pending' ? 'border-yellow-500/50' :
              existingRequest.status === 'approved' ? 'border-green-500/50' :
              'border-red-500/50'
            }`}>
              <div className="text-center mb-8">
                {existingRequest.status === 'pending' && (
                  <>
                    <div className="w-24 h-24 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Clock className="w-12 h-12 text-yellow-400 animate-pulse" />
                    </div>
                    <h1 className="text-3xl font-bold theme-text mb-2">Application Under Review</h1>
                    <p className="theme-text-secondary">
                      We're reviewing your verification request. This usually takes 2-3 business days.
                    </p>
                  </>
                )}
                
                {existingRequest.status === 'approved' && (
                  <>
                    <div className="w-24 h-24 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                      <CheckCircle className="w-12 h-12 text-green-400" />
                    </div>
                    <h1 className="text-3xl font-bold theme-text mb-2">Congratulations! 🎉</h1>
                    <p className="theme-text-secondary mb-4">
                      Your verification request has been approved!
                    </p>
                    <Badge className="bg-green-500 text-white text-lg px-6 py-2">
                      <CheckCircle className="w-5 h-5 mr-2" />
                      Approved
                    </Badge>
                  </>
                )}
                
                {existingRequest.status === 'rejected' && (
                  <>
                    <div className="w-24 h-24 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                      <XCircle className="w-12 h-12 text-red-400" />
                    </div>
                    <h1 className="text-3xl font-bold theme-text mb-2">Application Not Approved</h1>
                    <p className="theme-text-secondary mb-4">
                      Unfortunately, your verification request was not approved.
                    </p>
                    {existingRequest.rejection_reason && (
                      <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mb-6">
                        <p className="text-red-400 font-semibold mb-2">Reason:</p>
                        <p className="text-white">{existingRequest.rejection_reason}</p>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="bg-white/5 rounded-lg p-6 mb-6">
                <h3 className="font-semibold theme-text mb-4">Your Application Details:</h3>
                <div className="space-y-3 text-sm">
                  <div>
                    <p className="theme-text-tertiary">Submitted</p>
                    <p className="theme-text">{new Date(existingRequest.created_date).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="theme-text-tertiary">Reason</p>
                    <p className="theme-text">{existingRequest.reason}</p>
                  </div>
                  {existingRequest.social_links.twitter && (
                    <div>
                      <p className="theme-text-tertiary">Twitter</p>
                      <p className="theme-text">{existingRequest.social_links.twitter}</p>
                    </div>
                  )}
                </div>
              </div>

              {existingRequest.status === 'rejected' && (
                <Button
                  onClick={async () => {
                    await base44.entities.VerificationRequest.delete(existingRequest.id);
                    refetch();
                  }}
                  className="w-full gradient-primary"
                >
                  Apply Again
                </Button>
              )}
            </Card>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="w-20 h-20 gradient-primary rounded-2xl flex items-center justify-center mx-auto mb-6 glow-border">
            <Shield className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold theme-text mb-4">Apply for Verification</h1>
          <p className="theme-text-secondary text-lg max-w-2xl mx-auto">
            Get the blue verified badge to show you're an authentic creator on BloomFeed
          </p>
        </motion.div>

        {/* Benefits */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <Card className="theme-card p-6 text-center">
            <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-6 h-6 text-blue-400" />
            </div>
            <h3 className="font-semibold theme-text mb-2">Authenticity</h3>
            <p className="text-sm theme-text-secondary">Prove you're the real creator</p>
          </Card>

          <Card className="theme-card p-6 text-center">
            <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center mx-auto mb-4">
              <TrendingUp className="w-6 h-6 text-purple-400" />
            </div>
            <h3 className="font-semibold theme-text mb-2">Visibility</h3>
            <p className="text-sm theme-text-secondary">Get featured in search results</p>
          </Card>

          <Card className="theme-card p-6 text-center">
            <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center mx-auto mb-4">
              <Users className="w-6 h-6 text-green-400" />
            </div>
            <h3 className="font-semibold theme-text mb-2">Trust</h3>
            <p className="text-sm theme-text-secondary">Build credibility with collectors</p>
          </Card>
        </div>

        {/* Your Stats */}
        <Card className="theme-card p-6 mb-8">
          <h2 className="text-xl font-bold theme-text mb-4">Your Account Stats</h2>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Image className="w-5 h-5 text-purple-400" />
                <p className="text-2xl font-bold theme-text">{userNfts.length}</p>
              </div>
              <p className="text-sm theme-text-secondary">NFTs Created</p>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Users className="w-5 h-5 text-blue-400" />
                <p className="text-2xl font-bold theme-text">{user.followers_count || 0}</p>
              </div>
              <p className="text-sm theme-text-secondary">Followers</p>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Star className="w-5 h-5 text-yellow-400" />
                <p className="text-2xl font-bold theme-text">{user.total_earned || 0}</p>
              </div>
              <p className="text-sm theme-text-secondary">$BLOOM Earned</p>
            </div>
          </div>
        </Card>

        {/* Application Form */}
        <Card className="theme-card p-8">
          <h2 className="text-2xl font-bold theme-text mb-6">Verification Application</h2>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Reason */}
            <div>
              <Label htmlFor="reason" className="text-lg">
                Why do you want to be verified? *
              </Label>
              <Textarea
                id="reason"
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                placeholder="Explain why you deserve the verified badge (e.g., notable creator, large following, authentic artist, etc.)"
                className="bg-white/5 border-white/10 theme-text min-h-32 mt-2"
                required
              />
            </div>

            {/* Social Links */}
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="twitter">Twitter/X Handle</Label>
                <Input
                  id="twitter"
                  value={formData.twitter}
                  onChange={(e) => setFormData({ ...formData, twitter: e.target.value })}
                  placeholder="@username"
                  className="bg-white/5 border-white/10 theme-text mt-2"
                />
              </div>

              <div>
                <Label htmlFor="instagram">Instagram Handle</Label>
                <Input
                  id="instagram"
                  value={formData.instagram}
                  onChange={(e) => setFormData({ ...formData, instagram: e.target.value })}
                  placeholder="@username"
                  className="bg-white/5 border-white/10 theme-text mt-2"
                />
              </div>

              <div>
                <Label htmlFor="website">Website</Label>
                <Input
                  id="website"
                  value={formData.website}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  placeholder="https://yourwebsite.com"
                  className="bg-white/5 border-white/10 theme-text mt-2"
                />
              </div>

              <div>
                <Label htmlFor="discord">Discord Username</Label>
                <Input
                  id="discord"
                  value={formData.discord}
                  onChange={(e) => setFormData({ ...formData, discord: e.target.value })}
                  placeholder="username#1234"
                  className="bg-white/5 border-white/10 theme-text mt-2"
                />
              </div>
            </div>

            {/* Portfolio */}
            <div>
              <Label htmlFor="portfolio">Portfolio Link (Optional)</Label>
              <Input
                id="portfolio"
                value={formData.portfolio_url}
                onChange={(e) => setFormData({ ...formData, portfolio_url: e.target.value })}
                placeholder="Link to your work, gallery, or portfolio"
                className="bg-white/5 border-white/10 theme-text mt-2"
              />
            </div>

            {/* Submit */}
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-6">
              <h4 className="font-semibold text-blue-400 mb-2">📝 Before You Submit</h4>
              <ul className="text-sm theme-text-secondary space-y-2">
                <li>• Make sure all information is accurate</li>
                <li>• Provide active social media links if possible</li>
                <li>• Review time: 2-3 business days</li>
                <li>• We'll notify you via email when reviewed</li>
              </ul>
            </div>

            <Button
              type="submit"
              disabled={submitting || !formData.reason.trim()}
              className="w-full gradient-primary text-lg py-6"
            >
              {submitting ? (
                "Submitting..."
              ) : (
                <>
                  <Shield className="w-5 h-5 mr-2" />
                  Submit Verification Request
                </>
              )}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
