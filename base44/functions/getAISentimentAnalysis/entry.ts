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
    const { tokenSymbol, tokenAddress } = await req.json();

    // Use LLM to analyze social media sentiment for the token
    const sentimentPrompt = `Analyze current market sentiment for cryptocurrency ${tokenSymbol} (${tokenAddress}).

Search the web for:
- Recent Twitter/X posts about ${tokenSymbol}
- Reddit discussions on r/CryptoCurrency, r/SolanaTrading
- News articles mentioning ${tokenSymbol}
- Price trends and community sentiment

Provide a detailed JSON analysis with this structure:
{
  "overall_sentiment": "bullish|bearish|neutral",
  "sentiment_score": (number -100 to +100, where -100 is extremely bearish, +100 is extremely bullish),
  "confidence": (0-100, how confident you are in this analysis),
  "social_mentions": (number of mentions found),
  "key_factors": ["factor 1", "factor 2", "factor 3"],
  "price_prediction_24h": "up|down|sideways",
  "trading_recommendation": "buy|sell|hold",
  "risk_level": "low|medium|high",
  "summary": "2-3 sentence summary of current sentiment"
}`;

    const sentimentResult = await base44.integrations.Core.InvokeLLM({
      prompt: sentimentPrompt,
      add_context_from_internet: true,
      response_json_schema: {
        type: "object",
        properties: {
          overall_sentiment: { type: "string" },
          sentiment_score: { type: "number" },
          confidence: { type: "number" },
          social_mentions: { type: "number" },
          key_factors: { type: "array", items: { type: "string" } },
          price_prediction_24h: { type: "string" },
          trading_recommendation: { type: "string" },
          risk_level: { type: "string" },
          summary: { type: "string" }
        }
      }
    });

    return Response.json({
      success: true,
      sentiment: sentimentResult,
      timestamp: new Date().toISOString()
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
      },
    });

  } catch (error) {
    console.error('Error getting AI sentiment:', error);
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