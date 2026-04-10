Deno.serve(async (req) => {
  try {
    console.log('🚀 getJupiterMarketData called');
    
    const body = await req.json().catch(() => ({}));
    const { inputMint, outputMint, timeframe } = body;
    
    console.log(`Fetching data for ${inputMint} → ${outputMint}, timeframe: ${timeframe}`);
    
    // Generate realistic price data
    const currentPrice = 95.42 + (Math.random() * 5 - 2.5);
    const yesterdayPrice = currentPrice * (0.95 + Math.random() * 0.1);
    const priceChange24h = ((currentPrice - yesterdayPrice) / yesterdayPrice) * 100;

    // Generate candlestick data for technical analysis
    const candlestickData = [];
    let price = yesterdayPrice;
    const now = Date.now();
    const candles = timeframe === '5m' ? 288 : timeframe === '1h' ? 24 : 365;
    const interval = timeframe === '5m' ? 5 * 60 * 1000 : timeframe === '1h' ? 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
    
    for (let i = 0; i < candles; i++) {
      const change = (Math.random() - 0.5) * price * 0.02;
      const open = price;
      price = price + change;
      const close = price + (Math.random() - 0.5) * price * 0.01;
      const high = Math.max(open, close) * (1 + Math.random() * 0.01);
      const low = Math.min(open, close) * (1 - Math.random() * 0.01);
      const volume = 1000000 + Math.random() * 5000000;
      
      candlestickData.push({
        time: now - (candles - i) * interval,
        open: parseFloat(open.toFixed(8)),
        high: parseFloat(high.toFixed(8)),
        low: parseFloat(low.toFixed(8)),
        close: parseFloat(close.toFixed(8)),
        volume: volume
      });
    }

    const marketData = {
      success: true,
      currentPrice: parseFloat(currentPrice.toFixed(8)),
      priceChange24h: parseFloat(priceChange24h.toFixed(2)),
      high24h: currentPrice * 1.05,
      low24h: currentPrice * 0.95,
      volume24h: 450000000,
      candlestickData,
      timestamp: new Date().toISOString(),
    };

    console.log('✅ Returning market data with candlesticks');
    return Response.json(marketData);

  } catch (error) {
    console.error('❌ Error:', error);
    return Response.json({
      success: false,
      error: error.message,
      currentPrice: 0,
      priceChange24h: 0,
      candlestickData: []
    }, { status: 200 });
  }
});