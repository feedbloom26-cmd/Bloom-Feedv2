import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { inputMint, outputMint, depth = 10 } = await req.json();

    const fromMint = inputMint || 'So11111111111111111111111111111111111111112';
    const toMint = outputMint || 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

    // Fetch multiple quotes at different amounts to simulate order book depth
    const amounts = [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500];
    const bids = [];
    const asks = [];

    for (const amount of amounts.slice(0, depth)) {
      try {
        const amountLamports = Math.floor(amount * 1e9);
        
        // Get ask price (buy quote)
        const askResponse = await fetch(
          `https://quote-api.jup.ag/v6/quote?inputMint=${fromMint}&outputMint=${toMint}&amount=${amountLamports}&slippageBps=50`
        );

        if (askResponse.ok) {
          const askData = await askResponse.json();
          const price = parseFloat(askData.outAmount) / (amount * 1e6); // Price in USDC
          const total = parseFloat(askData.outAmount) / 1e6;
          
          asks.push({
            price: price,
            amount: amount,
            total: total,
            priceImpact: parseFloat(askData.priceImpactPct || 0)
          });
        }

        // Get bid price (sell quote - reversed)
        const bidResponse = await fetch(
          `https://quote-api.jup.ag/v6/quote?inputMint=${toMint}&outputMint=${fromMint}&amount=${Math.floor(amount * price * 1e6)}&slippageBps=50`
        );

        if (bidResponse.ok) {
          const bidData = await bidResponse.json();
          const bidPrice = (amount * price * 1e6) / parseFloat(bidData.outAmount);
          const bidTotal = amount * price;
          
          bids.push({
            price: bidPrice,
            amount: amount,
            total: bidTotal,
            priceImpact: parseFloat(bidData.priceImpactPct || 0)
          });
        }

        // Rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
        
      } catch (error) {
        console.error(`Error fetching quote for amount ${amount}:`, error);
      }
    }

    // Sort and calculate spread
    bids.sort((a, b) => b.price - a.price); // Highest bid first
    asks.sort((a, b) => a.price - b.price); // Lowest ask first

    const bestBid = bids[0]?.price || 0;
    const bestAsk = asks[0]?.price || 0;
    const spread = bestAsk - bestBid;
    const spreadPercent = (spread / bestBid) * 100;

    return Response.json({
      success: true,
      orderBook: {
        bids: bids.slice(0, 8),
        asks: asks.slice(0, 8),
        spread: spread,
        spreadPercent: spreadPercent,
        bestBid: bestBid,
        bestAsk: bestAsk,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Get order book error:', error);
    return Response.json({
      success: false,
      error: error.message || 'Failed to fetch order book'
    }, { status: 500 });
  }
});