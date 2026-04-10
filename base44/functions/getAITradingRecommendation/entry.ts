import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  try {
    const base44 = createClientFromRequest(req);
    const { bot, currentMarketData, sentimentData, pricePredict } = await req.json();

    // Combine all AI insights to generate comprehensive trading recommendation
    const recommendationPrompt = `You are an AI trading strategist. Analyze the following data for bot "${bot.bot_name}" (${bot.strategy_type} strategy):

BOT CONFIGURATION:
- Trading Pair: ${bot.from_token_symbol} → ${bot.to_token_symbol}
- Total Budget: $${bot.total_budget}
- Budget Used: $${bot.budget_spent || 0}
- Total Trades: ${bot.total_trades || 0}
- P&L: $${bot.total_profit_loss || 0}
${bot.risk_management ? `- Stop Loss: ${bot.risk_management.stop_loss_percentage}%
- Take Profit: ${bot.risk_management.take_profit_percentage}%` : ''}

CURRENT MARKET:
- Current Price: $${currentMarketData?.current_price || 'N/A'}
- 24h Change: ${currentMarketData?.price_change_24h || 'N/A'}%
- Volume: $${currentMarketData?.volume_24h || 'N/A'}
- Volatility: ${currentMarketData?.volatility || 'N/A'}

SENTIMENT ANALYSIS:
${sentimentData ? `- Overall: ${sentimentData.overall_sentiment} (score: ${sentimentData.sentiment_score})
- Confidence: ${sentimentData.confidence}%
- Trading Recommendation: ${sentimentData.trading_recommendation}
- Risk Level: ${sentimentData.risk_level}
- Key Factors: ${sentimentData.key_factors?.join(', ')}` : '- No sentiment data available'}

PRICE PREDICTION:
${pricePredict ? `- 24h Prediction: $${pricePredict.predicted_price_24h}
- Trend: ${pricePredict.trend}
- Confidence: ${pricePredict.confidence_level}%
- Support: $${pricePredict.support_level}
- Resistance: $${pricePredict.resistance_level}` : '- No prediction data available'}

Based on ALL this data, provide actionable trading recommendations:

{
  "action": "buy|sell|hold|adjust_strategy",
  "confidence": (0-100),
  "reasoning": "2-3 sentence explanation",
  "suggested_adjustments": {
    "stop_loss": (recommended stop loss % or null),
    "take_profit": (recommended take profit % or null),
    "position_size": (recommended % of budget per trade or null),
    "risk_level": "conservative|moderate|aggressive"
  },
  "market_conditions": "favorable|neutral|unfavorable",
  "key_risks": ["risk 1", "risk 2"],
  "opportunities": ["opportunity 1", "opportunity 2"],
  "next_actions": ["action 1", "action 2", "action 3"]
}`;

    const recommendation = await base44.integrations.Core.InvokeLLM({
      prompt: recommendationPrompt,
      response_json_schema: {
        type: "object",
        properties: {
          action: { type: "string" },
          confidence: { type: "number" },
          reasoning: { type: "string" },
          suggested_adjustments: {
            type: "object",
            properties: {
              stop_loss: { type: "number" },
              take_profit: { type: "number" },
              position_size: { type: "number" },
              risk_level: { type: "string" }
            }
          },
          market_conditions: { type: "string" },
          key_risks: { type: "array", items: { type: "string" } },
          opportunities: { type: "array", items: { type: "string" } },
          next_actions: { type: "array", items: { type: "string" } }
        }
      }
    });

    return Response.json({
      success: true,
      recommendation,
      timestamp: new Date().toISOString()
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
      },
    });

  } catch (error) {
    console.error('Error getting AI recommendation:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { 
      status: 500,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
      },
    });
  }
});