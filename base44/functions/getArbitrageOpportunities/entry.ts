import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

const JUPITER_API = 'https://lite-api.jup.ag/swap/v1';

// DEX aggregators to check
const DEX_SOURCES = [
  { name: 'Jupiter', type: 'aggregator' },
  { name: 'Raydium', type: 'amm' },
  { name: 'Orca', type: 'amm' },
  { name: 'Meteora', type: 'dlmm' }
];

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
    const { tokenPairs, minProfitPercent = 0.5 } = await req.json();

    const opportunities = [];

    // Default pairs to check if none provided
    const pairs = tokenPairs || [
      {
        inputMint: 'So11111111111111111111111111111111111111112', // SOL
        outputMint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
        inputSymbol: 'SOL',
        outputSymbol: 'USDC',
        amount: 1000000000 // 1 SOL
      },
      {
        inputMint: 'So11111111111111111111111111111111111111112',
        outputMint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', // USDT
        inputSymbol: 'SOL',
        outputSymbol: 'USDT',
        amount: 1000000000
      }
    ];

    for (const pair of pairs) {
      try {
        // Get quote from Jupiter (aggregates multiple DEXs)
        const quoteUrl = `${JUPITER_API}/quote?inputMint=${pair.inputMint}&outputMint=${pair.outputMint}&amount=${pair.amount}&slippageBps=50`;
        
        const response = await fetch(quoteUrl);
        if (!response.ok) continue;
        
        const quote = await response.json();
        
        if (quote.routePlan && quote.routePlan.length > 0) {
          // Check different routes for price differences
          const routes = quote.routePlan;
          
          // Get reverse quote to check for arbitrage loop
          const reverseQuoteUrl = `${JUPITER_API}/quote?inputMint=${pair.outputMint}&outputMint=${pair.inputMint}&amount=${quote.outAmount}&slippageBps=50`;
          
          const reverseResponse = await fetch(reverseQuoteUrl);
          if (reverseResponse.ok) {
            const reverseQuote = await reverseResponse.json();
            
            // Calculate round-trip profit
            const startAmount = parseFloat(pair.amount);
            const endAmount = parseFloat(reverseQuote.outAmount);
            const profitPercent = ((endAmount - startAmount) / startAmount) * 100;
            
            if (profitPercent > minProfitPercent) {
              opportunities.push({
                type: 'circular_arbitrage',
                path: `${pair.inputSymbol} → ${pair.outputSymbol} → ${pair.inputSymbol}`,
                inputToken: pair.inputSymbol,
                outputToken: pair.outputSymbol,
                startAmount: startAmount / 1e9,
                endAmount: endAmount / 1e9,
                profitPercent: profitPercent.toFixed(4),
                profitAmount: (endAmount - startAmount) / 1e9,
                route1: routes.map(r => r.swapInfo?.label || r.ammKey).join(' → '),
                route2: reverseQuote.routePlan?.map(r => r.swapInfo?.label || r.ammKey).join(' → '),
                estimatedGas: 0.005, // Approximate SOL gas cost
                netProfit: ((endAmount - startAmount) / 1e9) - 0.005,
                confidence: profitPercent > 1 ? 'high' : profitPercent > 0.5 ? 'medium' : 'low',
                timestamp: new Date().toISOString()
              });
            }
          }
        }
      } catch (err) {
        console.log(`Error checking pair ${pair.inputSymbol}/${pair.outputSymbol}:`, err.message);
      }
    }

    // Sort by profit
    opportunities.sort((a, b) => parseFloat(b.profitPercent) - parseFloat(a.profitPercent));

    return Response.json({
      success: true,
      opportunities,
      totalFound: opportunities.length,
      minProfitThreshold: minProfitPercent,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Arbitrage detection error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});