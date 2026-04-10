import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, 
  ExternalLink, 
  BarChart3, 
  Calendar,
  DollarSign,
  Target
} from "lucide-react";

export default function DealCard({ deal, onScore }) {
  const priorityColors = {
    Low: "bg-blue-500/20 text-blue-300 border-blue-500/30",
    Medium: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
    High: "bg-orange-500/20 text-orange-300 border-orange-500/30",
    Critical: "bg-red-500/20 text-red-300 border-red-500/30"
  };

  const statusColors = {
    New: "bg-blue-500/20 text-blue-300 border-blue-500/30",
    Reviewing: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
    "Due Diligence": "bg-purple-500/20 text-purple-300 border-purple-500/30",
    "Term Sheet": "bg-green-500/20 text-green-300 border-green-500/30",
    Closed: "bg-green-500/20 text-green-300 border-green-500/30",
    Passed: "bg-gray-500/20 text-gray-300 border-gray-500/30"
  };

  return (
    <Card className="theme-card border-white/10 hover:border-purple-500/30 transition-all">
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <div className="flex items-start gap-3 mb-2">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                <Target className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold theme-text">{deal.company_name}</h3>
                <p className="text-sm theme-text-tertiary">{deal.sector} • {deal.stage}</p>
              </div>
            </div>
            <p className="theme-text-secondary text-sm mb-3">{deal.description}</p>
            
            {deal.ai_summary && (
              <div className="bg-purple-500/10 border border-purple-500/20 rounded-lg p-3 mb-3">
                <p className="text-xs font-semibold text-purple-300 mb-1">AI Insight</p>
                <p className="text-sm theme-text-secondary">{deal.ai_summary}</p>
              </div>
            )}
          </div>
          <div className="flex flex-col items-end gap-2 ml-4">
            <Badge className={priorityColors[deal.priority]}>
              {deal.priority}
            </Badge>
            <Badge className={statusColors[deal.status]}>
              {deal.status}
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
          {deal.deal_size && (
            <div>
              <p className="text-xs theme-text-tertiary mb-1">Deal Size</p>
              <p className="font-bold theme-text">${(deal.deal_size / 1000000).toFixed(1)}M</p>
            </div>
          )}
          {deal.valuation && (
            <div>
              <p className="text-xs theme-text-tertiary mb-1">Valuation</p>
              <p className="font-bold theme-text">${(deal.valuation / 1000000).toFixed(1)}M</p>
            </div>
          )}
          <div>
            <p className="text-xs theme-text-tertiary mb-1">Score</p>
            <p className="font-bold text-green-400">{deal.score || 0}/100</p>
          </div>
          <div>
            <p className="text-xs theme-text-tertiary mb-1">Source</p>
            <p className="text-xs theme-text truncate">{deal.source || 'Manual'}</p>
          </div>
        </div>

        {deal.tags && deal.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {deal.tags.map((tag, i) => (
              <Badge key={i} variant="outline" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>
        )}

        <div className="flex gap-2 pt-3 border-t border-white/10">
          <Button onClick={() => onScore(deal)} size="sm" className="gradient-primary">
            <BarChart3 className="w-4 h-4 mr-2" />
            Score Deal
          </Button>
          {deal.website && (
            <Button
              onClick={() => window.open(deal.website, '_blank')}
              variant="outline"
              size="sm"
              className="border-white/20"
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Website
            </Button>
          )}
          {deal.pitch_deck_url && (
            <Button
              onClick={() => window.open(deal.pitch_deck_url, '_blank')}
              variant="outline"
              size="sm"
              className="border-white/20"
            >
              View Deck
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}