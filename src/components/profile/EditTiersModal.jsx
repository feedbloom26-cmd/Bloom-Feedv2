import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Crown, Star, Sparkles, Loader2, Plus, X, Save } from "lucide-react";
import { useBackend } from "@/hooks/useBackend";

const TIER_ICONS = {
  basic: Star,
  premium: Sparkles,
  vip: Crown,
};

const TIER_COLORS = {
  basic: "from-blue-500 to-cyan-500",
  premium: "from-purple-500 to-pink-500",
  vip: "from-yellow-500 to-orange-500",
};

const DEFAULT_BENEFITS = {
  basic: ["Early access to posts", "Exclusive badge", "Support the creator"],
  premium: ["All Basic benefits", "Exclusive content", "Direct messages", "Monthly shoutout"],
  vip: ["All Premium benefits", "1-on-1 video calls", "Behind the scenes", "Vote on content"],
};

export default function EditTiersModal({ isOpen, onClose, creatorAddress, onSuccess }) {
  const base44 = useBackend();
  const [tiers, setTiers] = useState([
    { tier_name: "basic", price: 50, benefits: DEFAULT_BENEFITS.basic, is_enabled: true },
    { tier_name: "premium", price: 150, benefits: DEFAULT_BENEFITS.premium, is_enabled: true },
    { tier_name: "vip", price: 500, benefits: DEFAULT_BENEFITS.vip, is_enabled: true },
  ]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen && creatorAddress) {
      loadExistingTiers();
    }
  }, [isOpen, creatorAddress]);

  const loadExistingTiers = async () => {
    setLoading(true);
    try {
      const existingTiers = await base44.entities.CreatorTier.filter({
        creator_address: creatorAddress,
      });

      if (existingTiers.length > 0) {
        const merged = tiers.map(dt => {
          const existing = existingTiers.find(et => et.tier_name === dt.tier_name);
          return existing ? { ...dt, ...existing } : dt;
        });
        setTiers(merged);
      }
    } catch (e) {
      console.error("Error loading tiers:", e);
    } finally {
      setLoading(false);
    }
  };

  const updateTier = (tierName, field, value) => {
    setTiers(tiers.map(t => 
      t.tier_name === tierName ? { ...t, [field]: value } : t
    ));
  };

  const addBenefit = (tierName) => {
    setTiers(tiers.map(t => 
      t.tier_name === tierName 
        ? { ...t, benefits: [...(t.benefits || []), ""] } 
        : t
    ));
  };

  const updateBenefit = (tierName, index, value) => {
    setTiers(tiers.map(t => {
      if (t.tier_name === tierName) {
        const newBenefits = [...(t.benefits || [])];
        newBenefits[index] = value;
        return { ...t, benefits: newBenefits };
      }
      return t;
    }));
  };

  const removeBenefit = (tierName, index) => {
    setTiers(tiers.map(t => {
      if (t.tier_name === tierName) {
        const newBenefits = (t.benefits || []).filter((_, i) => i !== index);
        return { ...t, benefits: newBenefits };
      }
      return t;
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Get existing tiers to update or create
      const existingTiers = await base44.entities.CreatorTier.filter({
        creator_address: creatorAddress,
      });

      for (const tier of tiers) {
        const existing = existingTiers.find(et => et.tier_name === tier.tier_name);
        const tierData = {
          creator_address: creatorAddress,
          tier_name: tier.tier_name,
          price: tier.price,
          benefits: tier.benefits?.filter(b => b.trim()) || [],
          is_enabled: tier.is_enabled,
        };

        if (existing) {
          await base44.entities.CreatorTier.update(existing.id, tierData);
        } else {
          await base44.entities.CreatorTier.create(tierData);
        }
      }

      onSuccess?.();
      onClose();
    } catch (error) {
      console.error("Error saving tiers:", error);
      alert("Failed to save tiers");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-yellow-400" />
            Edit Subscription Tiers
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="py-12 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
          </div>
        ) : (
          <div className="space-y-6">
            {tiers.map((tier) => {
              const Icon = TIER_ICONS[tier.tier_name];
              const color = TIER_COLORS[tier.tier_name];
              
              return (
                <Card key={tier.tier_name} className="bg-white/5 border-white/10 p-4">
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${color} flex items-center justify-center`}>
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold capitalize text-white">{tier.tier_name} Tier</h4>
                    </div>
                    <label className="flex items-center gap-2 text-sm">
                      <Input
                        type="checkbox"
                        checked={tier.is_enabled}
                        onChange={(e) => updateTier(tier.tier_name, "is_enabled", e.target.checked)}
                        className="w-4 h-4"
                      />
                      Enabled
                    </label>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-sm text-gray-400 mb-1 block">Monthly Price ($BLOOM)</label>
                      <Input
                        type="number"
                        value={tier.price}
                        onChange={(e) => updateTier(tier.tier_name, "price", parseFloat(e.target.value) || 0)}
                        className="bg-white/5 border-white/10"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-sm text-gray-400">Benefits</label>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => addBenefit(tier.tier_name)}
                          className="text-purple-400 hover:text-purple-300 h-7"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Add
                        </Button>
                      </div>
                      <div className="space-y-2">
                        {(tier.benefits || []).map((benefit, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <Input
                              value={benefit}
                              onChange={(e) => updateBenefit(tier.tier_name, i, e.target.value)}
                              placeholder="Benefit description..."
                              className="bg-white/5 border-white/10 flex-1"
                            />
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => removeBenefit(tier.tier_name, i)}
                              className="text-red-400 hover:text-red-300 h-8 w-8"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}

            <div className="flex gap-3 pt-4">
              <Button variant="outline" onClick={onClose} className="flex-1">
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Save Tiers
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}