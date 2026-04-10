import React, { useState } from "react";
import { useBackend } from "@/hooks/useBackend";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Loader2, 
  Sparkles, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle, 
  Target,
  Lightbulb,
  Shield
} from "lucide-react";
import { motion } from "framer-motion";

export default function BotPerformanceAdvisor({ bot }) {
  const base44 = useBackend();
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState(null);

  const handleAnalyze = async () => {
    setAnalyzing(true);
    setError(null);

    try {
      const { data } = await base44.functions.invoke('analyzeBotPerformance', {
        botId: bot.id
      });

      if (data.success) {
        setAnalysis(data.analysis);
      } else {
        setError(data.error || "Analysis failed");
      }
    } catch (error) {
      console.error("Analysis error:", error);
      setError(error.message || "Failed to analyze bot");
    } finally {
      setAnalyzing(false);
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity?.toLowerCase()) {
      case 'high': return 'text-red-500 bg-red-500/10 border-red-500/30';
      case 'medium': return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30';
      case 'low': return 'text-blue-500 bg-blue-500/10 border-blue-500/30';
      default: return 'text-gray-500 bg-gray-500/10 border-gray-500/30';
    }
  };

  if (!analysis) {
    return (
      <Card className="theme-card border-white/10">
        <CardHeader>
          <CardTitle className="theme-text flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-500" />
            AI Performance Advisor
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-8">
          <Sparkles className="w-16 h-16 theme-text-tertiary mx-auto mb-4" />
          <h3 className="text-lg font-bold theme-text mb-2">Get AI-Powered Insights</h3>
          <p className="theme-text-secondary mb-6">
            Analyze your bot's performance and get personalized optimization recommendations
          </p>
          {error && (
            <Alert className="bg-red-500/10 border-red-500/30 mb-4">
              <AlertDescription className="text-red-200">{error}</AlertDescription>
            </Alert>
          )}
          <Button
            onClick={handleAnalyze}
            disabled={analyzing}
            className="gradient-primary"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Analyze Performance
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const { metrics, ai_analysis } = analysis;

  return (
    <div className="space-y-4">
      {/* Performance Metrics */}
      <Card className="theme-card border-white/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="theme-text flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-500" />
              AI Performance Analysis
            </CardTitle>
            <Button
              onClick={handleAnalyze}
              disabled={analyzing}
              size="sm"
              variant="outline"
              className="border-purple-500/30"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Summary */}
          <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4">
            <p className="theme-text">{ai_analysis.performance_summary}</p>
            {ai_analysis.confidence_score && (
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs theme-text-tertiary">Confidence:</span>
                <div className="flex-1 bg-white/5 rounded-full h-2">
                  <div 
                    className="bg-purple-500 h-2 rounded-full transition-all"
                    style={{ width: `${ai_analysis.confidence_score}%` }}
                  />
                </div>
                <span className="text-xs theme-text">{ai_analysis.confidence_score}%</span>
              </div>
            )}
          </div>

          {/* Key Metrics */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white/5 rounded-lg p-3 text-center">
              <p className="text-xs theme-text-tertiary mb-1">Win Rate</p>
              <p className={`text-xl font-bold ${
                metrics.winRate >= 60 ? 'text-green-500' : 
                metrics.winRate >= 50 ? 'text-yellow-500' : 'text-red-500'
              }`}>
                {metrics.winRate.toFixed(1)}%
              </p>
            </div>
            <div className="bg-white/5 rounded-lg p-3 text-center">
              <p className="text-xs theme-text-tertiary mb-1">Total P&L</p>
              <p className={`text-xl font-bold ${
                metrics.totalProfitLoss >= 0 ? 'text-green-500' : 'text-red-500'
              }`}>
                ${metrics.totalProfitLoss.toFixed(2)}
              </p>
            </div>
            <div className="bg-white/5 rounded-lg p-3 text-center">
              <p className="text-xs theme-text-tertiary mb-1">ROI</p>
              <p className={`text-xl font-bold ${
                metrics.roi >= 10 ? 'text-green-500' : 
                metrics.roi >= 0 ? 'text-yellow-500' : 'text-red-500'
              }`}>
                {metrics.roi.toFixed(1)}%
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Strengths */}
      {ai_analysis.strengths && ai_analysis.strengths.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="theme-card border-green-500/30 bg-green-500/5">
            <CardHeader>
              <CardTitle className="text-sm theme-text flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                Strengths
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {ai_analysis.strengths.map((strength, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm theme-text">
                    <span className="text-green-500 mt-1">✓</span>
                    <span>{strength}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Concerns & Risk Flags */}
      {((ai_analysis.concerns && ai_analysis.concerns.length > 0) || 
        (ai_analysis.risk_flags && ai_analysis.risk_flags.length > 0)) && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="theme-card border-red-500/30 bg-red-500/5">
            <CardHeader>
              <CardTitle className="text-sm theme-text flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-500" />
                Areas of Concern & Risk Flags
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {ai_analysis.concerns?.map((concern, index) => (
                <div key={index} className="bg-black/20 rounded-lg p-3 border border-white/5">
                  <div className="flex items-start justify-between mb-2">
                    <p className="text-sm font-semibold theme-text">{concern.issue}</p>
                    <Badge className={getSeverityColor(concern.severity)}>
                      {concern.severity}
                    </Badge>
                  </div>
                  <p className="text-xs theme-text-secondary">{concern.recommendation}</p>
                </div>
              ))}
              
              {ai_analysis.risk_flags?.map((flag, index) => (
                <Alert key={index} className="bg-red-500/10 border-red-500/30">
                  <Shield className="w-4 h-4 text-red-400" />
                  <AlertDescription className="text-red-200 text-sm">
                    <strong>Risk:</strong> {flag}
                  </AlertDescription>
                </Alert>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Optimization Suggestions */}
      {ai_analysis.optimization_suggestions && ai_analysis.optimization_suggestions.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="theme-card border-blue-500/30 bg-blue-500/5">
            <CardHeader>
              <CardTitle className="text-sm theme-text flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-blue-500" />
                Optimization Suggestions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {ai_analysis.optimization_suggestions.map((suggestion, index) => (
                <div key={index} className="bg-black/20 rounded-lg p-3 border border-white/5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold theme-text">{suggestion.parameter}</span>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="theme-text-tertiary">{suggestion.current_value}</span>
                      <span className="text-blue-400">→</span>
                      <span className="text-blue-400 font-bold">{suggestion.suggested_value}</span>
                    </div>
                  </div>
                  <p className="text-xs theme-text-secondary">{suggestion.reasoning}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Overall Recommendation */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <Card className={`${
          ai_analysis.overall_recommendation?.toLowerCase().includes('continue')
            ? 'border-green-500/30 bg-green-500/5'
            : ai_analysis.overall_recommendation?.toLowerCase().includes('optimize')
            ? 'border-yellow-500/30 bg-yellow-500/5'
            : 'border-red-500/30 bg-red-500/5'
        }`}>
          <CardHeader>
            <CardTitle className="text-sm theme-text flex items-center gap-2">
              <Target className="w-4 h-4" />
              Overall Recommendation
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm theme-text">{ai_analysis.overall_recommendation}</p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}