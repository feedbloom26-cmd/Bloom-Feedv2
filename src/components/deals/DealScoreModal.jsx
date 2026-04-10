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
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { BarChart3, Loader2, Users, TrendingUp, Box, Target } from "lucide-react";

export default function DealScoreModal({ open, onClose, deal }) {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [scores, setScores] = useState({
    team_score: deal?.team_score || 0,
    market_score: deal?.market_score || 0,
    product_score: deal?.product_score || 0,
    traction_score: deal?.traction_score || 0
  });
  const [notes, setNotes] = useState("");

  const queryClient = useQueryClient();

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    if (deal) {
      setScores({
        team_score: deal.team_score || 0,
        market_score: deal.market_score || 0,
        product_score: deal.product_score || 0,
        traction_score: deal.traction_score || 0
      });
    }
  }, [deal]);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    } catch (error) {
      console.error("Error loading user:", error);
    }
  };

  const updateMutation = useMutation({
    mutationFn: async (data) => {
      const overallScore = (
        (data.team_score + data.market_score + data.product_score + data.traction_score) / 4
      ) * 10; // Convert to 0-100 scale

      return await base44.entities.Deal.update(deal.id, {
        ...data,
        score: Math.round(overallScore),
        last_activity_date: new Date().toISOString()
      });
    },
    onSuccess: async () => {
      // Log activity
      await base44.entities.DealActivity.create({
        deal_id: deal.id,
        deal_company_name: deal.company_name,
        activity_type: "Score Update",
        content: notes || `Deal scored: Team ${scores.team_score}/10, Market ${scores.market_score}/10, Product ${scores.product_score}/10, Traction ${scores.traction_score}/10`,
        user_email: user?.email,
        user_name: user?.full_name
      });

      queryClient.invalidateQueries(['deals']);
      queryClient.invalidateQueries(['deal-activities']);
      onClose();
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    updateMutation.mutate(scores);
  };

  const overallScore = Math.round(
    ((scores.team_score + scores.market_score + scores.product_score + scores.traction_score) / 4) * 10
  );

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Score Deal: {deal?.company_name}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Overall Score Display */}
          <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 rounded-lg p-6 text-center">
            <p className="text-sm text-gray-400 mb-2">Overall Score</p>
            <p className="text-5xl font-bold text-white mb-2">{overallScore}</p>
            <p className="text-sm text-gray-400">out of 100</p>
          </div>

          {/* Scoring Sliders */}
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <Label className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-400" />
                  Team Quality
                </Label>
                <span className="text-2xl font-bold text-blue-400">{scores.team_score}/10</span>
              </div>
              <Slider
                value={[scores.team_score]}
                onValueChange={([value]) => setScores({ ...scores, team_score: value })}
                max={10}
                step={1}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <Label className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-green-400" />
                  Market Opportunity
                </Label>
                <span className="text-2xl font-bold text-green-400">{scores.market_score}/10</span>
              </div>
              <Slider
                value={[scores.market_score]}
                onValueChange={([value]) => setScores({ ...scores, market_score: value })}
                max={10}
                step={1}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <Label className="flex items-center gap-2">
                  <Box className="w-4 h-4 text-purple-400" />
                  Product/Technology
                </Label>
                <span className="text-2xl font-bold text-purple-400">{scores.product_score}/10</span>
              </div>
              <Slider
                value={[scores.product_score]}
                onValueChange={([value]) => setScores({ ...scores, product_score: value })}
                max={10}
                step={1}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <Label className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-orange-400" />
                  Traction/Metrics
                </Label>
                <span className="text-2xl font-bold text-orange-400">{scores.traction_score}/10</span>
              </div>
              <Slider
                value={[scores.traction_score]}
                onValueChange={([value]) => setScores({ ...scores, traction_score: value })}
                max={10}
                step={1}
                className="w-full"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <Label>Scoring Notes</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add context for your scores..."
              className="bg-white/5 border-white/10 resize-none h-24 mt-2"
            />
          </div>

          {/* Actions */}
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
              disabled={updateMutation.isPending}
              className="flex-1 gradient-primary"
            >
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <BarChart3 className="w-4 h-4 mr-2" />
                  Save Score
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}