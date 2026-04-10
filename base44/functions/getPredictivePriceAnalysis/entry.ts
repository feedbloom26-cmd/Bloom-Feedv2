import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { tokenSymbol, tokenAddress, historicalData } = await req.json();

    if (!historicalData || historicalData.length < 14) {
      return Response.json({
        success: false,
        error: 'Insufficient historical data for prediction (need at least 14 data points)'
      }, { status: 400 });
    }

    // Prepare historical data summary for AI analysis
    const recent = historicalData.slice(-30); // Last 30 periods
    const priceChanges = recent.map((d, i) => {
      if (i === 0) return 0;
      return ((d.close - recent[i-1].close) / recent[i-1].close) * 100;
    });

    const avgChange = priceChanges.reduce((a, b) => a + b, 0) / priceChanges.length;
    const volatility = Math.sqrt(
      priceChanges.reduce((sum, change) => sum + Math.pow(change - avgChange, 2), 0) / priceChanges.length
    );

    const currentPrice = historicalData[historicalData.length - 1].close;
    const priceHigh = Math.max(...recent.map(d => d.high));
    const priceLow = Math.min(...recent.map(d => d.low));

    // Use AI to predict price movements
    const predictionPrompt = `You are an expert cryptocurrency technical analyst. Analyze the following data for ${tokenSymbol}:

Current Price: $${currentPrice}
30-period High: $${priceHigh}
30-period Low: $${priceLow}
Average Price Change: ${avgChange.toFixed(2)}%
Volatility: ${volatility.toFixed(2)}%

Recent Price History (last 10 periods):
${recent.slice(-10).map((d, i) => `${i+1}. Open: $${d.open}, Close: $${d.close}, High: $${d.high}, Low: $${d.low}`).join('\n')}

Based on this technical data and current market conditions, provide a detailed price prediction:

{
  "predicted_price_24h": (predicted price in 24 hours),
  "predicted_price_7d": (predicted price in 7 days),
  "confidence_level": (0-100),
  "trend": "bullish|bearish|sideways",
  "support_level": (key support price level),
  "resistance_level": (key resistance price level),
  "breakout_probability": (0-100, chance of significant price movement),
  "recommended_entry": (ideal entry price),
  "recommended_exit": (ideal exit price),
  "key_patterns": ["pattern 1", "pattern 2"],
  "analysis": "Detailed 2-3 sentence technical analysis"
}`;

    const prediction = await base44.integrations.Core.InvokeLLM({
      prompt: predictionPrompt,
      add_context_from_internet: true,
      response_json_schema: {
        type: "object",
        properties: {
          predicted_price_24h: { type: "number" },
          predicted_price_7d: { type: "number" },
          confidence_level: { type: "number" },
          trend: { type: "string" },
          support_level: { type: "number" },
          resistance_level: { type: "number" },
          breakout_probability: { type: "number" },
          recommended_entry: { type: "number" },
          recommended_exit: { type: "number" },
          key_patterns: { type: "array", items: { type: "string" } },
          analysis: { type: "string" }
        }
      }
    });

    return Response.json({
      success: true,
      prediction,
      market_stats: {
        current_price: currentPrice,
        avg_change: avgChange,
        volatility: volatility,
        price_high: priceHigh,
        price_low: priceLow
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error getting price prediction:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});