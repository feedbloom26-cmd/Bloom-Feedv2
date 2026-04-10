import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

const JUPITER_API = 'https://lite-api.jup.ag/swap/v1';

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
    const { 
      inputMint, 
      outputMint, 
      totalAmount, 
      splitCount = 3,
      slippageBps = 50,
      prioritizeLiquidity = true
    } = await req.json();

    if (!inputMint || !outputMint || !totalAmount) {
      return Response.json({
        success: false,
        error: 'Missing required parameters'
      });
    }

    // Calculate split amounts
    const splits = [];
    const baseAmount = Math.floor(totalAmount / splitCount);
    let remaining = totalAmount;

    for (let i = 0; i < splitCount; i++) {
      const amount = i === splitCount - 1 ? remaining : baseAmount;
      splits.push(amount);
      remaining -= amount;
    }

    // Get quotes for each split
    const quotes = [];
    let totalOutput = 0;
    let bestRoutes = [];

    for (let i = 0; i < splits.length; i++) {
      const amount = splits[i];
      
      try {
        const quoteUrl = `${JUPITER_API}/quote?inputMint=${inputMint}&outputMint=${outputMint}&amount=${amount}&slippageBps=${slippageBps}&onlyDirectRoutes=false`;
        
        const response = await fetch(quoteUrl);
        if (response.ok) {
          const quote = await response.json();
          
          quotes.push({
            splitIndex: i + 1,
            inputAmount: amount,
            outputAmount: parseInt(quote.outAmount),
            priceImpact: parseFloat(quote.priceImpactPct || 0),
            route: quote.routePlan?.map(r => ({
              dex: r.swapInfo?.label || 'Unknown',
              ammKey: r.swapInfo?.ammKey,
              percent: r.percent
            })) || []
          });
          
          totalOutput += parseInt(quote.outAmount);
          
          if (quote.routePlan) {
            bestRoutes.push(...quote.routePlan);
          }
        }
      } catch (err) {
        console.log(`Error getting quote for split ${i + 1}:`, err.message);
      }
    }

    // Get single order quote for comparison
    let singleOrderQuote = null;
    try {
      const singleQuoteUrl = `${JUPITER_API}/quote?inputMint=${inputMint}&outputMint=${outputMint}&amount=${totalAmount}&slippageBps=${slippageBps}`;
      const singleResponse = await fetch(singleQuoteUrl);
      if (singleResponse.ok) {
        const quote = await singleResponse.json();
        singleOrderQuote = {
          outputAmount: parseInt(quote.outAmount),
          priceImpact: parseFloat(quote.priceImpactPct || 0)
        };
      }
    } catch (err) {
      console.log('Error getting single quote:', err.message);
    }

    // Calculate improvement from splitting
    const improvement = singleOrderQuote 
      ? ((totalOutput - singleOrderQuote.outputAmount) / singleOrderQuote.outputAmount) * 100 
      : 0;

    // Aggregate DEX usage
    const dexUsage = {};
    for (const quote of quotes) {
      for (const route of quote.route) {
        if (!dexUsage[route.dex]) {
          dexUsage[route.dex] = { count: 0, volume: 0 };
        }
        dexUsage[route.dex].count++;
        dexUsage[route.dex].volume += quote.inputAmount * (route.percent / 100);
      }
    }

    // Calculate weighted average price impact
    const totalInputAmount = splits.reduce((a, b) => a + b, 0);
    const weightedPriceImpact = quotes.reduce(
      (sum, q) => sum + (q.priceImpact * (q.inputAmount / totalInputAmount)), 
      0
    );

    return Response.json({
      success: true,
      routing: {
        strategy: 'smart_split',
        splitCount: quotes.length,
        splits: quotes,
        totalInput: totalAmount,
        totalOutput,
        averagePriceImpact: weightedPriceImpact.toFixed(4),
        dexDistribution: dexUsage
      },
      comparison: {
        singleOrderOutput: singleOrderQuote?.outputAmount || 0,
        singleOrderPriceImpact: singleOrderQuote?.priceImpact || 0,
        splitOrderOutput: totalOutput,
        improvement: improvement.toFixed(4),
        recommendSplit: improvement > 0.1 // Recommend split if >0.1% improvement
      },
      recommendation: improvement > 0.1 
        ? `Split order into ${quotes.length} parts for ${improvement.toFixed(2)}% better execution`
        : 'Single order execution is optimal for this size',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Smart order routing error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});