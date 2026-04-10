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
    const { tokenSymbol, tokenAddress, historicalData, indicators } = await req.json();

    // Format historical data for AI analysis
    const dataPoints = historicalData?.slice(-50) || [];
    const formattedData = dataPoints.map(d => ({
      time: d.time,
      open: d.open,
      high: d.high,
      low: d.low,
      close: d.close,
      volume: d.volume
    }));

    const mlPrompt = `You are an advanced trading AI analyzing ${tokenSymbol} price data to generate ML-based trading signals.

Historical Data (last ${formattedData.length} periods):
${JSON.stringify(formattedData.slice(-20), null, 2)}

Current Indicators:
${JSON.stringify(indicators || {}, null, 2)}

Analyze the data using these ML/AI techniques:
1. Pattern Recognition (head & shoulders, double tops/bottoms, triangles, flags)
2. Support/Resistance level detection
3. Trend strength and momentum analysis
4. Volume profile analysis
5. Price action prediction
6. Optimal entry/exit point calculation
7. Risk/Reward ratio assessment

Generate precise trading signals with entry/exit points and confidence levels.`;

    const signals = await base44.integrations.Core.InvokeLLM({
      prompt: mlPrompt,
      response_json_schema: {
        type: "object",
        properties: {
          signal: { type: "string", enum: ["strong_buy", "buy", "hold", "sell", "strong_sell"] },
          confidence: { type: "number", description: "0-100 confidence score" },
          predicted_direction: { type: "string", enum: ["up", "down", "sideways"] },
          predicted_change_percent: { type: "number" },
          timeframe: { type: "string", description: "Prediction timeframe" },
          entry_point: {
            type: "object",
            properties: {
              price: { type: "number" },
              type: { type: "string", enum: ["market", "limit"] },
              reason: { type: "string" }
            }
          },
          exit_points: {
            type: "object",
            properties: {
              take_profit_1: { type: "number" },
              take_profit_2: { type: "number" },
              stop_loss: { type: "number" }
            }
          },
          patterns_detected: {
            type: "array",
            items: {
              type: "object",
              properties: {
                pattern: { type: "string" },
                reliability: { type: "number" },
                implication: { type: "string" }
              }
            }
          },
          support_levels: { type: "array", items: { type: "number" } },
          resistance_levels: { type: "array", items: { type: "number" } },
          trend: {
            type: "object",
            properties: {
              direction: { type: "string" },
              strength: { type: "number" },
              duration: { type: "string" }
            }
          },
          risk_reward_ratio: { type: "number" },
          position_size_recommendation: { type: "number", description: "Percentage of portfolio" },
          reasoning: { type: "string" }
        }
      }
    });

    return Response.json({
      success: true,
      tokenSymbol,
      signals,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('ML signals error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});