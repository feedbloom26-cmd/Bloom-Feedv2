import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    });
  }

  try {
    const base44 = createClientFromRequest(req);
    const { tokenSymbol, tokenAddress } = await req.json();

    // Use AI to analyze sentiment from various sources
    const sentimentPrompt = `Analyze the current market sentiment for the cryptocurrency ${tokenSymbol} (${tokenAddress || 'Solana token'}).

Consider:
1. Recent news and announcements
2. Social media trends (Twitter/X, Reddit, Discord)
3. Market conditions and trading volume patterns
4. Developer activity and project updates
5. Whale wallet movements
6. Overall crypto market sentiment

Provide a comprehensive sentiment analysis with:
- Overall sentiment score (0-100, where 0 is extremely bearish, 50 is neutral, 100 is extremely bullish)
- Confidence level (low/medium/high)
- Key factors driving the sentiment
- Recent notable events
- Risk factors
- Trading recommendation (strong_buy, buy, hold, sell, strong_sell)`;

    const analysis = await base44.integrations.Core.InvokeLLM({
      prompt: sentimentPrompt,
      add_context_from_internet: true,
      response_json_schema: {
        type: "object",
        properties: {
          sentiment_score: { type: "number", description: "0-100 sentiment score" },
          sentiment_label: { type: "string", enum: ["very_bearish", "bearish", "neutral", "bullish", "very_bullish"] },
          confidence: { type: "string", enum: ["low", "medium", "high"] },
          key_factors: {
            type: "array",
            items: {
              type: "object",
              properties: {
                factor: { type: "string" },
                impact: { type: "string", enum: ["positive", "negative", "neutral"] },
                weight: { type: "number" }
              }
            }
          },
          recent_events: {
            type: "array",
            items: {
              type: "object",
              properties: {
                event: { type: "string" },
                date: { type: "string" },
                impact: { type: "string" }
              }
            }
          },
          risk_factors: { type: "array", items: { type: "string" } },
          recommendation: { type: "string", enum: ["strong_buy", "buy", "hold", "sell", "strong_sell"] },
          summary: { type: "string" },
          social_metrics: {
            type: "object",
            properties: {
              twitter_sentiment: { type: "number" },
              reddit_sentiment: { type: "number" },
              news_sentiment: { type: "number" },
              fear_greed_index: { type: "number" }
            }
          }
        }
      }
    });

    return Response.json({
      success: true,
      tokenSymbol,
      analysis,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Sentiment analysis error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});