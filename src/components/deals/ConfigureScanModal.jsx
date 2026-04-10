import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Loader2, Plus, X } from "lucide-react";

export default function ConfigureScanModal({ open, onClose }) {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [formData, setFormData] = useState({
    config_name: "",
    sectors: [],
    stages: [],
    min_deal_size: "",
    max_deal_size: "",
    keywords: [],
    exclude_keywords: []
  });
  const [keywordInput, setKeywordInput] = useState("");
  const [excludeInput, setExcludeInput] = useState("");

  const queryClient = useQueryClient();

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

  const createMutation = useMutation({
    mutationFn: async (data) => {
      return await base44.entities.DealSourcingConfig.create({
        ...data,
        user_email: user?.email,
        min_deal_size: data.min_deal_size ? parseFloat(data.min_deal_size) : null,
        max_deal_size: data.max_deal_size ? parseFloat(data.max_deal_size) : null,
        is_active: true
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['deal-configs']);
      onClose();
      resetForm();
    }
  });

  const resetForm = () => {
    setFormData({
      config_name: "",
      sectors: [],
      stages: [],
      min_deal_size: "",
      max_deal_size: "",
      keywords: [],
      exclude_keywords: []
    });
    setKeywordInput("");
    setExcludeInput("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  const toggleSector = (sector) => {
    setFormData(prev => ({
      ...prev,
      sectors: prev.sectors.includes(sector)
        ? prev.sectors.filter(s => s !== sector)
        : [...prev.sectors, sector]
    }));
  };

  const toggleStage = (stage) => {
    setFormData(prev => ({
      ...prev,
      stages: prev.stages.includes(stage)
        ? prev.stages.filter(s => s !== stage)
        : [...prev.stages, stage]
    }));
  };

  const addKeyword = () => {
    if (keywordInput.trim() && !formData.keywords.includes(keywordInput.trim())) {
      setFormData(prev => ({
        ...prev,
        keywords: [...prev.keywords, keywordInput.trim()]
      }));
      setKeywordInput("");
    }
  };

  const addExclude = () => {
    if (excludeInput.trim() && !formData.exclude_keywords.includes(excludeInput.trim())) {
      setFormData(prev => ({
        ...prev,
        exclude_keywords: [...prev.exclude_keywords, excludeInput.trim()]
      }));
      setExcludeInput("");
    }
  };

  const sectors = ["DeFi", "NFT", "Gaming", "Infrastructure", "AI", "Social"];
  const stages = ["Pre-Seed", "Seed", "Series A", "Series B", "Later Stage"];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-purple-400" />
            Configure AI Deal Scan
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label>Config Name *</Label>
            <Input
              value={formData.config_name}
              onChange={(e) => setFormData({ ...formData, config_name: e.target.value })}
              placeholder="e.g., DeFi Seed Deals"
              required
              className="bg-white/5 border-white/10"
            />
          </div>

          <div>
            <Label className="mb-3 block">Target Sectors</Label>
            <div className="flex flex-wrap gap-2">
              {sectors.map(sector => (
                <Badge
                  key={sector}
                  onClick={() => toggleSector(sector)}
                  className={`cursor-pointer ${
                    formData.sectors.includes(sector)
                      ? 'bg-purple-500 hover:bg-purple-600'
                      : 'bg-white/10 hover:bg-white/20'
                  }`}
                >
                  {sector}
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <Label className="mb-3 block">Target Stages</Label>
            <div className="flex flex-wrap gap-2">
              {stages.map(stage => (
                <Badge
                  key={stage}
                  onClick={() => toggleStage(stage)}
                  className={`cursor-pointer ${
                    formData.stages.includes(stage)
                      ? 'bg-blue-500 hover:bg-blue-600'
                      : 'bg-white/10 hover:bg-white/20'
                  }`}
                >
                  {stage}
                </Badge>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label>Min Deal Size (USD)</Label>
              <Input
                type="number"
                value={formData.min_deal_size}
                onChange={(e) => setFormData({ ...formData, min_deal_size: e.target.value })}
                placeholder="100000"
                className="bg-white/5 border-white/10"
              />
            </div>
            <div>
              <Label>Max Deal Size (USD)</Label>
              <Input
                type="number"
                value={formData.max_deal_size}
                onChange={(e) => setFormData({ ...formData, max_deal_size: e.target.value })}
                placeholder="5000000"
                className="bg-white/5 border-white/10"
              />
            </div>
          </div>

          <div>
            <Label>Keywords to Include</Label>
            <div className="flex gap-2 mt-2">
              <Input
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addKeyword())}
                placeholder="e.g., blockchain, web3"
                className="bg-white/5 border-white/10"
              />
              <Button type="button" onClick={addKeyword} size="icon" variant="outline" className="border-white/20">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {formData.keywords.map((keyword, i) => (
                <Badge key={i} variant="outline" className="gap-1">
                  {keyword}
                  <X
                    className="w-3 h-3 cursor-pointer"
                    onClick={() => setFormData(prev => ({
                      ...prev,
                      keywords: prev.keywords.filter((_, idx) => idx !== i)
                    }))}
                  />
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <Label>Keywords to Exclude</Label>
            <div className="flex gap-2 mt-2">
              <Input
                value={excludeInput}
                onChange={(e) => setExcludeInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addExclude())}
                placeholder="e.g., scam, ponzi"
                className="bg-white/5 border-white/10"
              />
              <Button type="button" onClick={addExclude} size="icon" variant="outline" className="border-white/20">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {formData.exclude_keywords.map((keyword, i) => (
                <Badge key={i} variant="outline" className="gap-1 bg-red-500/10 border-red-500/30">
                  {keyword}
                  <X
                    className="w-3 h-3 cursor-pointer"
                    onClick={() => setFormData(prev => ({
                      ...prev,
                      exclude_keywords: prev.exclude_keywords.filter((_, idx) => idx !== i)
                    }))}
                  />
                </Badge>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 border-white/20"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="flex-1 gradient-primary"
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Create Config
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}