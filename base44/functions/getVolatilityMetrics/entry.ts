Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    });
  }

  try {
    const { historicalData, currentPrice } = await req.json();
    
    if (!historicalData || historicalData.length < 14) {
      return Response.json({
        success: false,
        error: "Insufficient data - need at least 14 candles"
      }, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Content-Type": "application/json",
        },
      });
    }

    // Calculate historical volatility
    const closes = historicalData.map(c => c.close);
    const returns = [];
    for (let i = 1; i < closes.length; i++) {
      returns.push(Math.log(closes[i] / closes[i - 1]));
    }
    
    const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / returns.length;
    const stdDev = Math.sqrt(variance);
    const annualizedVolatility = stdDev * Math.sqrt(252) * 100; // 252 trading days
    
    // Determine volatility regime
    let volatilityRegime = 'normal';
    let recommendedStopLoss = 10;
    let recommendedTakeProfit = 20;
    
    if (annualizedVolatility > 80) {
      volatilityRegime = 'high';
      recommendedStopLoss = 15;
      recommendedTakeProfit = 30;
    } else if (annualizedVolatility < 30) {
      volatilityRegime = 'low';
      recommendedStopLoss = 5;
      recommendedTakeProfit = 10;
    }
    
    return Response.json({
      success: true,
      metrics: {
        historicalVolatility: parseFloat(annualizedVolatility.toFixed(2)),
        volatilityRegime,
        standardDeviation: parseFloat(stdDev.toFixed(6))
      },
      recommendations: {
        stopLossPercent: recommendedStopLoss.toString(),
        takeProfitPercent: recommendedTakeProfit.toString()
      }
    }, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
    });

  } catch (error) {
    console.error('Volatility calculation error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, {
      status: 500,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
    });
  }
});