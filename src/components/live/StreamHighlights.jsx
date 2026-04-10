import React, { useState } from "react";
import { useBackend } from "@/hooks/useBackend";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Loader2, Clock, Star, TrendingUp } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function StreamHighlights({ streamId, streamTitle, streamCategory }) {
  const base44 = useBackend();
  const [generating, setGenerating] = useState(false);
  const [highlights, setHighlights] = useState(null);

  const generateHighlights = async () => {
    setGenerating(true);
    try {
      // Get chat messages and stream data
      const chatMessages = await base44.entities.LiveStreamChat.filter({
        stream_id: streamId
      }, "-created_date", 100);

      const stream = await base44.entities.LiveStream.filter({ id: streamId });
      const streamData = stream[0];

      // Analyze with AI
      const { data: aiResponse } = await base44.functions.invoke('invokeAI', {
        prompt: `Analyze this live stream and generate highlights:

Stream Title: ${streamTitle}
Category: ${streamCategory}
Duration: ${streamData?.started_at ? formatDistanceToNow(new Date(streamData.started_at)) : 'Unknown'}
Total Messages: ${chatMessages.length}
Tips Received: ${streamData?.tips_received || 0} $BLOOM
Peak Viewers: ${streamData?.viewers || 0}

Chat Activity Sample (recent messages):
${chatMessages.slice(0, 20).map(m => `${m.sender_name}: ${m.message}`).join('\n')}

Generate:
1. 3-5 key moments/highlights from the stream
2. Best engagement periods
3. Top interactions (tips, active chat periods)
4. Recommended clips timestamps (estimate based on activity)
5. Overall sentiment and stream quality

Return as structured JSON.`,
        response_json_schema: {
          type: "object",
          properties: {
            key_moments: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  timestamp: { type: "string" },
                  description: { type: "string" },
                  importance: { type: "string", enum: ["high", "medium", "low"] }
                }
              }
            },
            engagement_peaks: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  time: { type: "string" },
                  activity: { type: "string" }
                }
              }
            },
            top_interactions: {
              type: "array",
              items: { type: "string" }
            },
            sentiment: { type: "string" },
            stream_quality: { type: "string" },
            recommendations: {
              type: "array",
              items: { type: "string" }
            }
          }
        }
      });

      setHighlights(aiResponse);
    } catch (error) {
      console.error("Error generating highlights:", error);
      alert("Failed to generate highlights. Please try again.");
    }
    setGenerating(false);
  };

  return (
    <div className="space-y-4">
      {!highlights ? (
        <Card className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border-purple-500/30">
          <CardContent className="p-6 text-center">
            <Sparkles className="w-12 h-12 mx-auto mb-4 text-purple-400" />
            <h3 className="text-xl font-bold text-white mb-2">AI Stream Highlights</h3>
            <p className="text-gray-300 mb-6">
              Let AI analyze your stream and generate key moments, engagement peaks, and recommendations!
            </p>
            <Button
              onClick={generateHighlights}
              disabled={generating}
              className="gradient-primary"
            >
              {generating ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Analyzing Stream...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 mr-2" />
                  Generate Highlights
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* Key Moments */}
          <Card className="bg-[#15161A] border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <Star className="w-5 h-5 text-yellow-400" />
                <h3 className="text-lg font-bold text-white">Key Moments</h3>
              </div>
              <div className="space-y-3">
                {highlights.key_moments?.map((moment, index) => (
                  <div
                    key={index}
                    className={`p-3 rounded-lg ${
                      moment.importance === 'high'
                        ? 'bg-red-500/10 border border-red-500/30'
                        : moment.importance === 'medium'
                        ? 'bg-yellow-500/10 border border-yellow-500/30'
                        : 'bg-blue-500/10 border border-blue-500/30'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Clock className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-400">{moment.timestamp}</span>
                      <Badge
                        className={
                          moment.importance === 'high'
                            ? 'bg-red-500/20 text-red-400'
                            : moment.importance === 'medium'
                            ? 'bg-yellow-500/20 text-yellow-400'
                            : 'bg-blue-500/20 text-blue-400'
                        }
                      >
                        {moment.importance}
                      </Badge>
                    </div>
                    <p className="text-white">{moment.description}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Engagement Peaks */}
          {highlights.engagement_peaks && highlights.engagement_peaks.length > 0 && (
            <Card className="bg-[#15161A] border-white/10">
              <CardContent className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="w-5 h-5 text-green-400" />
                  <h3 className="text-lg font-bold text-white">Engagement Peaks</h3>
                </div>
                <div className="space-y-2">
                  {highlights.engagement_peaks.map((peak, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-white/5 rounded-lg">
                      <span className="text-gray-400 text-sm">{peak.time}</span>
                      <span className="text-white text-sm">{peak.activity}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Stream Analysis */}
          <Card className="bg-[#15161A] border-white/10">
            <CardContent className="p-6">
              <h3 className="text-lg font-bold text-white mb-4">Stream Analysis</h3>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-gray-400">Overall Sentiment</p>
                  <p className="text-white font-semibold">{highlights.sentiment}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-400">Stream Quality</p>
                  <p className="text-white font-semibold">{highlights.stream_quality}</p>
                </div>
                {highlights.top_interactions && highlights.top_interactions.length > 0 && (
                  <div>
                    <p className="text-sm text-gray-400 mb-2">Top Interactions</p>
                    <div className="flex flex-wrap gap-2">
                      {highlights.top_interactions.map((interaction, index) => (
                        <Badge key={index} className="bg-purple-500/20 text-purple-400">
                          {interaction}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Recommendations */}
          {highlights.recommendations && highlights.recommendations.length > 0 && (
            <Card className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 border-blue-500/30">
              <CardContent className="p-6">
                <h3 className="text-lg font-bold text-white mb-3">💡 AI Recommendations</h3>
                <ul className="space-y-2">
                  {highlights.recommendations.map((rec, index) => (
                    <li key={index} className="flex items-start gap-2 text-gray-300 text-sm">
                      <span className="text-blue-400 mt-0.5">•</span>
                      {rec}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Regenerate Button */}
          <Button
            onClick={generateHighlights}
            disabled={generating}
            variant="outline"
            className="w-full border-white/20 text-white"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Regenerating...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Regenerate Highlights
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}