import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Loader2, TrendingUp, DollarSign, Users, Zap, Target, Lightbulb } from "lucide-react";
import { motion } from "framer-motion";

export default function MonetizationAssistant({ streamId, streamerWallet, isStreamer }) {
  const base44 = useBackend();
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState(null);

  const generateMonetizationSuggestions = async () => {
    setLoading(true);
    try {
      // Get stream data
      const streams = await base44.entities.LiveStream.filter({ id: streamId });
      if (streams.length === 0) {
        throw new Error("Stream not found");
      }
      const stream = streams[0];

      // Get chat messages
      const chatMessages = await base44.entities.LiveStreamChat.filter({ 
        stream_id: streamId 
      }, "-created_date", 100);

      // Get viewing history
      const viewHistory = await base44.entities.StreamViewHistory.filter({
        stream_id: streamId
      });

      // Get all streamer's streams for historical data
      const allStreams = await base44.entities.LiveStream.filter({
        streamer: streamerWallet
      }, "-created_date", 10);

      const prompt = `Analyze this live stream and provide AI-driven monetization strategies:

Stream Data:
- Title: "${stream.title}"
- Category: ${stream.category}
- Current Viewers: ${stream.viewers}
- Tips Received: ${stream.tips_received} $BLOOM
- Total Messages: ${chatMessages.length}
- Average Engagement: ${viewHistory.length > 0 ? (viewHistory.reduce((sum, v) => sum + (v.engagement_score || 0), 0) / viewHistory.length).toFixed(2) : 0}

Historical Performance:
- Total Streams: ${allStreams.length}
- Average Tips per Stream: ${allStreams.length > 0 ? (allStreams.reduce((sum, s) => sum + (s.tips_received || 0), 0) / allStreams.length).toFixed(2) : 0}
- Average Viewers: ${allStreams.length > 0 ? (allStreams.reduce((sum, s) => sum + (s.viewers || 0), 0) / allStreams.length).toFixed(0) : 0}

Chat Sentiment:
${chatMessages.slice(0, 20).map(m => `- ${m.sender_name}: ${m.message}`).join('\n')}

Provide:
1. Immediate tip optimization tactics (3-4 specific actions)
2. Content strategy improvements (3-4 recommendations)
3. Audience engagement tactics (3-4 methods)
4. Sponsorship opportunities (2-3 potential sponsors based on category)
5. Revenue forecast (potential earnings increase %)

Return as structured JSON.`;

      const { data: aiResponse } = await base44.functions.invoke('invokeAI', {
        prompt: prompt,
        response_json_schema: {
          type: "object",
          properties: {
            tip_optimization: {
              type: "array",
              items: { type: "string" }
            },
            content_strategy: {
              type: "array",
              items: { type: "string" }
            },
            engagement_tactics: {
              type: "array",
              items: { type: "string" }
            },
            sponsorship_opportunities: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  company: { type: "string" },
                  reason: { type: "string" },
                  estimated_value: { type: "string" }
                }
              }
            },
            revenue_forecast: {
              type: "object",
              properties: {
                current_rate: { type: "string" },
                potential_rate: { type: "string" },
                increase_percentage: { type: "number" }
              }
            }
          }
        }
      });

      setSuggestions(aiResponse);
    } catch (error) {
      console.error("Error generating suggestions:", error);
      alert("Failed to generate monetization suggestions. Please try again.");
    }
    setLoading(false);
  };

  if (!isStreamer) {
    return null;
  }

  return (
    <Card className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-green-500/30">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <DollarSign className="w-6 h-6 text-green-400" />
          AI Monetization Assistant
          <Badge className="bg-green-500/20 text-green-400 ml-auto">
            <Sparkles className="w-3 h-3 mr-1" />
            Powered by AI
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!suggestions ? (
          <div className="text-center py-8">
            <DollarSign className="w-16 h-16 mx-auto mb-4 text-green-400 opacity-50" />
            <p className="text-white mb-4">Get AI-powered strategies to increase your earnings</p>
            <Button
              onClick={generateMonetizationSuggestions}
              disabled={loading}
              className="bg-green-600 hover:bg-green-700"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate Monetization Plan
                </>
              )}
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Revenue Forecast */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-green-500/20 border border-green-500/50 rounded-lg p-4"
            >
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="w-5 h-5 text-green-400" />
                <h3 className="font-bold text-white">Revenue Forecast</h3>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-3">
                <div>
                  <p className="text-sm text-gray-300">Current Rate</p>
                  <p className="text-xl font-bold text-white">{suggestions.revenue_forecast?.current_rate}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-300">Potential Rate</p>
                  <p className="text-xl font-bold text-green-400">{suggestions.revenue_forecast?.potential_rate}</p>
                </div>
              </div>
              <Badge className="bg-green-500 text-white">
                +{suggestions.revenue_forecast?.increase_percentage}% potential increase
              </Badge>
            </motion.div>

            {/* Tip Optimization */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Zap className="w-5 h-5 text-yellow-400" />
                <h3 className="font-bold text-white">Immediate Tip Optimization</h3>
              </div>
              <div className="space-y-2">
                {suggestions.tip_optimization?.map((tip, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-start gap-2 p-3 bg-white/5 rounded-lg"
                  >
                    <div className="w-6 h-6 bg-yellow-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-yellow-400 font-bold text-sm">{index + 1}</span>
                    </div>
                    <p className="text-white text-sm">{tip}</p>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Content Strategy */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Target className="w-5 h-5 text-purple-400" />
                <h3 className="font-bold text-white">Content Strategy</h3>
              </div>
              <div className="space-y-2">
                {suggestions.content_strategy?.map((strategy, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-start gap-2 p-3 bg-white/5 rounded-lg"
                  >
                    <Lightbulb className="w-5 h-5 text-purple-400 flex-shrink-0" />
                    <p className="text-white text-sm">{strategy}</p>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Engagement Tactics */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Users className="w-5 h-5 text-blue-400" />
                <h3 className="font-bold text-white">Engagement Tactics</h3>
              </div>
              <div className="space-y-2">
                {suggestions.engagement_tactics?.map((tactic, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-start gap-2 p-3 bg-white/5 rounded-lg"
                  >
                    <div className="w-6 h-6 bg-blue-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-blue-400 font-bold text-sm">{index + 1}</span>
                    </div>
                    <p className="text-white text-sm">{tactic}</p>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Sponsorship Opportunities */}
            {suggestions.sponsorship_opportunities && suggestions.sponsorship_opportunities.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <DollarSign className="w-5 h-5 text-green-400" />
                  <h3 className="font-bold text-white">Sponsorship Opportunities</h3>
                </div>
                <div className="space-y-3">
                  {suggestions.sponsorship_opportunities.map((sponsor, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.1 }}
                      className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30 rounded-lg p-4"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-bold text-white">{sponsor.company}</h4>
                        <Badge className="bg-green-500/20 text-green-400">
                          {sponsor.estimated_value}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-300">{sponsor.reason}</p>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* Regenerate Button */}
            <Button
              onClick={generateMonetizationSuggestions}
              disabled={loading}
              variant="outline"
              className="w-full border-green-500/50 text-green-400 hover:bg-green-500/10"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Regenerating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Refresh Suggestions
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}