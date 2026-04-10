import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Users, 
  Copy, 
  Gift, 
  TrendingUp, 
  CheckCircle,
  Share2,
  Coins,
  UserPlus
} from "lucide-react";
import { motion } from "framer-motion";

export default function Referrals() {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      
      // Generate referral code if user doesn't have one
      if (!currentUser.referral_code) {
        const code = generateReferralCode();
        await base44.auth.updateMe({ referral_code: code });
        setUser({ ...currentUser, referral_code: code });
      }
    } catch (error) {
      console.error("Error loading user:", error);
    }
  };

  const generateReferralCode = () => {
    return 'REF' + Math.random().toString(36).substring(2, 10).toUpperCase();
  };

  const { data: referredUsers = [] } = useQuery({
    queryKey: ['referred-users', user?.referral_code],
    queryFn: async () => {
      if (!user?.referral_code) return [];
      const users = await base44.entities.User.filter({ 
        referred_by: user.referral_code 
      });
      return users;
    },
    enabled: !!user?.referral_code,
  });

  const referralUrl = user?.referral_code 
    ? `${window.location.origin}?ref=${user.referral_code}`
    : '';

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareReferral = async () => {
    const shareData = {
      title: 'Join BloomFeed - Earn $BLOOM Tokens!',
      text: `Use my referral code to get bonus $BLOOM tokens when you join BloomFeed!`,
      url: referralUrl,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        copyToClipboard(referralUrl);
      }
    } else {
      copyToClipboard(referralUrl);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center p-4">
        <Card className="theme-card border-white/10 max-w-md">
          <CardContent className="p-8 text-center">
            <Users className="w-16 h-16 mx-auto mb-4 text-purple-500" />
            <h2 className="text-2xl font-bold theme-text mb-2">Sign In Required</h2>
            <p className="theme-text-secondary">Sign in to access your referral dashboard.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-bg p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 gradient-primary rounded-full flex items-center justify-center">
            <Users className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-4xl font-bold theme-text">Referral Program</h1>
            <p className="theme-text-secondary">Earn $BLOOM by inviting friends</p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-3 gap-6">
          <Card className="theme-card border-white/10">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm theme-text-tertiary flex items-center gap-2">
                <UserPlus className="w-4 h-4" />
                Total Referrals
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold theme-text">{user.referral_count || 0}</p>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm theme-text-tertiary flex items-center gap-2">
                <Coins className="w-4 h-4" />
                Referral Earnings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-yellow-400">
                {(user.referral_rewards_earned || 0).toFixed(2)}
              </p>
              <p className="text-sm theme-text-tertiary">$BLOOM</p>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm theme-text-tertiary flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Active Referrals
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold theme-text">
                {referredUsers.filter(u => u.first_claim_completed).length}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* How it Works */}
        <Alert className="border-blue-500/30 bg-blue-500/10">
          <Gift className="h-4 w-4 text-blue-400" />
          <AlertDescription className="text-blue-300">
            <strong>How it works:</strong> Share your referral link. When someone signs up and claims their first reward:
            <br />• They get <strong>5 $BLOOM</strong> signup bonus
            <br />• You get <strong>10 $BLOOM</strong> referral bonus
            <br />• Both bonuses are awarded automatically!
          </AlertDescription>
        </Alert>

        {/* Share Referral */}
        <Card className="theme-card border-white/10">
          <CardHeader>
            <CardTitle className="theme-text flex items-center gap-2">
              <Share2 className="w-5 h-5" />
              Your Referral Link
            </CardTitle>
            <CardDescription className="theme-text-secondary">
              Share this link with friends to earn rewards
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                value={referralUrl}
                readOnly
                className="bg-white/5 border-white/10 theme-text font-mono"
              />
              <Button
                onClick={() => copyToClipboard(referralUrl)}
                variant="outline"
                className="border-white/20 flex-shrink-0"
              >
                {copied ? (
                  <>
                    <CheckCircle className="w-4 h-4 mr-2 text-green-400" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 mr-2" />
                    Copy
                  </>
                )}
              </Button>
            </div>

            <div className="flex gap-2">
              <Input
                value={user.referral_code || ''}
                readOnly
                className="bg-white/5 border-white/10 theme-text font-mono text-center text-xl font-bold"
              />
              <Button
                onClick={() => copyToClipboard(user.referral_code)}
                variant="outline"
                className="border-white/20 flex-shrink-0"
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>

            <Button
              onClick={shareReferral}
              className="w-full gradient-primary"
            >
              <Share2 className="w-4 h-4 mr-2" />
              Share Referral Link
            </Button>
          </CardContent>
        </Card>

        {/* Referred Users */}
        <Card className="theme-card border-white/10">
          <CardHeader>
            <CardTitle className="theme-text flex items-center gap-2">
              <Users className="w-5 h-5" />
              Your Referrals ({referredUsers.length})
            </CardTitle>
            <CardDescription className="theme-text-secondary">
              Users who joined using your referral code
            </CardDescription>
          </CardHeader>
          <CardContent>
            {referredUsers.length === 0 ? (
              <div className="text-center py-8">
                <Users className="w-12 h-12 mx-auto mb-3 theme-text-tertiary" />
                <p className="theme-text-secondary">No referrals yet. Start sharing your link!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {referredUsers.map((referredUser, index) => (
                  <motion.div
                    key={referredUser.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={referredUser.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${referredUser.wallet_address}`}
                        alt=""
                        className="w-10 h-10 rounded-full"
                      />
                      <div>
                        <p className="font-semibold theme-text">
                          {referredUser.full_name || `User ${referredUser.wallet_address?.slice(0, 6)}`}
                        </p>
                        <p className="text-sm theme-text-tertiary">
                          {new Date(referredUser.created_date).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div>
                      {referredUser.first_claim_completed ? (
                        <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Claimed
                        </Badge>
                      ) : (
                        <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
                          Pending
                        </Badge>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}