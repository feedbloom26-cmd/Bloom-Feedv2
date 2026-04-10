import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

// Jupiter Lite API - Free tier, no API key required
const JUPITER_LITE_API = 'https://lite-api.jup.ag/swap/v1';

Deno.serve(async (req) => {
  // Handle CORS preflight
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
    let body;
    try {
      body = await req.json();
    } catch (e) {
      console.error('JSON parse error:', e);
      return Response.json({ 
        success: false,
        error: 'Invalid JSON in request body' 
      });
    }

    const { inputMint, outputMint, amount, slippageBps, dexFilters } = body;

    console.log('Quote request:', { inputMint, outputMint, amount, slippageBps, dexFilters });

    if (!inputMint || !outputMint || !amount) {
      return Response.json({ 
        success: false,
        error: 'Missing required parameters: inputMint, outputMint, amount' 
      }, { status: 400 });
    }

    // Build Jupiter Lite API quote URL with filters
    let quoteUrl = `${JUPITER_LITE_API}/quote?` +
      `inputMint=${inputMint}&` +
      `outputMint=${outputMint}&` +
      `amount=${amount}&` +
      `slippageBps=${slippageBps || 50}&` +
      `restrictIntermediateTokens=true`;
    
    // Apply DEX filters if provided
    if (dexFilters) {
      // Only direct routes (no multi-hop)
      if (dexFilters.onlyDirectRoutes) {
        quoteUrl += '&onlyDirectRoutes=true';
      }
      
      // Exclude specific DEXs
      if (dexFilters.excludedDexs && dexFilters.excludedDexs.length > 0) {
        const excludeLabels = dexFilters.excludedDexs.map(dex => dex.charAt(0).toUpperCase() + dex.slice(1));
        quoteUrl += `&excludeDexes=${excludeLabels.join(',')}`;
      }
      
      // Max price impact filter (will be checked after getting quote)
      // Note: Jupiter doesn't have maxPriceImpact param, we filter results after
      
      console.log('Applied DEX filters:', dexFilters);
    }

    console.log('Fetching quote from Jupiter Lite API:', quoteUrl);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    let quoteResponse;
    try {
      quoteResponse = await fetch(quoteUrl, {
        signal: controller.signal,
        headers: {
          'Accept': 'application/json',
        }
      });
      clearTimeout(timeoutId);
    } catch (fetchError) {
      clearTimeout(timeoutId);
      console.error('Fetch error details:', {
        message: fetchError.message,
        name: fetchError.name,
        cause: fetchError.cause
      });
      
      return Response.json({
        success: false,
        error: 'Unable to reach Jupiter API',
        details: fetchError.message,
        suggestion: 'Network connectivity issue - please contact Base44 support to enable outbound access to lite-api.jup.ag'
      });
    }

    if (!quoteResponse.ok) {
      const errorText = await quoteResponse.text();
      console.error('Jupiter Lite API error:', quoteResponse.status, errorText);
      
      // Parse error for user-friendly message
      let userError = `Jupiter API error: ${quoteResponse.status}`;
      let errorCode = null;
      
      try {
        const errorJson = JSON.parse(errorText);
        errorCode = errorJson.errorCode;
        
        if (errorJson.errorCode === 'TOKEN_NOT_TRADABLE') {
          userError = 'This token is not tradable on Jupiter. It may have no liquidity pools or be a very new token. Try on Raydium or other DEXs.';
        } else if (errorJson.errorCode === 'COULD_NOT_FIND_ANY_ROUTE') {
          userError = 'No swap route found. The token may have very low liquidity or no trading pairs available.';
        } else if (errorJson.error) {
          userError = errorJson.error;
        }
      } catch (e) {
        userError = errorText || 'Unknown Jupiter API error';
      }
      
      // If token not tradable on Jupiter, check DexScreener for available pools and try Raydium
      if (errorCode === 'TOKEN_NOT_TRADABLE' || errorCode === 'COULD_NOT_FIND_ANY_ROUTE') {
        console.log('Jupiter failed, checking DexScreener for available pools...');
        
        // First, check DexScreener to find which DEX has pools for this token
        let tokenPools = [];
        let inputPriceUsd = 0, outputPriceUsd = 0;
        let availableDex = null;
        
        try {
          // Use the token-pairs endpoint for better pool discovery
          const [inputPoolsRes, outputPoolsRes] = await Promise.all([
            fetch(`https://api.dexscreener.com/token-pairs/v1/solana/${inputMint}`),
            fetch(`https://api.dexscreener.com/token-pairs/v1/solana/${outputMint}`)
          ]);
          
          if (inputPoolsRes.ok) {
            const pools = await inputPoolsRes.json();
            if (Array.isArray(pools) && pools.length > 0) {
              // Sort by liquidity and get best pool
              const bestPool = pools.sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0))[0];
              inputPriceUsd = parseFloat(bestPool?.priceUsd) || 0;
              availableDex = bestPool?.dexId;
              tokenPools = pools;
              console.log(`Found ${pools.length} pools for input token on ${availableDex}`);
            }
          }
          
          if (outputPoolsRes.ok) {
            const pools = await outputPoolsRes.json();
            if (Array.isArray(pools) && pools.length > 0) {
              const bestPool = pools.sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0))[0];
              outputPriceUsd = parseFloat(bestPool?.priceUsd) || 0;
            }
          }
        } catch (dexScreenerError) {
          console.log('DexScreener lookup failed:', dexScreenerError.message);
        }

        // Try Raydium if DexScreener shows it's available or as fallback
        if (availableDex === 'raydium' || !availableDex) {
          try {
            const raydiumUrl = `https://api-v3.raydium.io/compute/swap-base-in?` +
              `inputMint=${inputMint}&` +
              `outputMint=${outputMint}&` +
              `amount=${amount}&` +
              `slippageBps=${slippageBps || 50}&` +
              `txVersion=V0`;
            
            const raydiumRes = await fetch(raydiumUrl);
            
            if (raydiumRes.ok) {
              const raydiumData = await raydiumRes.json();
              const data = raydiumData.data || raydiumData;
              
              if (data && (data.outputAmount || data.otherAmountThreshold)) {
                console.log('Raydium quote success:', data);
                return Response.json({
                  success: true,
                  dex: 'raydium',
                  quote: data,
                  inAmount: data.inputAmount || amount,
                  outAmount: data.outputAmount || data.otherAmountThreshold,
                  priceImpactPct: data.priceImpactPct,
                  inputPriceUsd,
                  outputPriceUsd,
                  routePlan: data.routePlan
                });
              }
            }
          } catch (raydiumError) {
            console.log('Raydium fallback failed:', raydiumError.message);
          }
        }
        
        // If we found pools on DexScreener but can't route, provide helpful info
        if (tokenPools.length > 0) {
          const dexList = [...new Set(tokenPools.map(p => p.dexId))].join(', ');
          return Response.json({ 
            success: false,
            error: `Token has pools on ${dexList} but no swap route available. Try trading directly on ${availableDex || dexList}.`,
            errorCode,
            availableDex,
            pools: tokenPools.slice(0, 5).map(p => ({
              dex: p.dexId,
              pairAddress: p.pairAddress,
              liquidity: p.liquidity?.usd,
              price: p.priceUsd
            })),
            suggestion: `This token is available on ${dexList}. Visit the DEX directly to trade.`
          });
        }
      }
      
      return Response.json({ 
        success: false,
        error: userError,
        errorCode,
        suggestion: 'This token may not have any liquidity pools. Check DexScreener to verify.'
      });
    }

    const quoteData = await quoteResponse.json();
    console.log('Jupiter Lite quote success:', quoteData);

    // Apply post-fetch filters
    const priceImpactPct = parseFloat(quoteData.priceImpactPct || 0);
    
    // Check max price impact filter
    if (dexFilters?.maxPriceImpact && Math.abs(priceImpactPct) > dexFilters.maxPriceImpact) {
      return Response.json({
        success: false,
        error: `Price impact (${Math.abs(priceImpactPct).toFixed(2)}%) exceeds your maximum threshold (${dexFilters.maxPriceImpact}%)`,
        errorCode: 'PRICE_IMPACT_TOO_HIGH',
        priceImpact: priceImpactPct,
        suggestion: 'Try a smaller amount or adjust your price impact filter'
      });
    }

    // Calculate accurate USD prices using DexScreener
    let inputPriceUsd = 0;
    let outputPriceUsd = 0;

    try {
      // Fetch prices from DexScreener for accurate USD values
      const [inputPriceRes, outputPriceRes] = await Promise.all([
        fetch(`https://api.dexscreener.com/latest/dex/tokens/${inputMint}`),
        fetch(`https://api.dexscreener.com/latest/dex/tokens/${outputMint}`)
      ]);

      if (inputPriceRes.ok) {
        const inputData = await inputPriceRes.json();
        const bestPair = inputData.pairs?.filter(p => p.chainId === 'solana')
          .sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0))[0];
        inputPriceUsd = parseFloat(bestPair?.priceUsd) || 0;
      }

      if (outputPriceRes.ok) {
        const outputData = await outputPriceRes.json();
        const bestPair = outputData.pairs?.filter(p => p.chainId === 'solana')
          .sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0))[0];
        outputPriceUsd = parseFloat(bestPair?.priceUsd) || 0;
      }

      // Handle stablecoins
      if (inputMint === 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' || 
          inputMint === 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB') {
        inputPriceUsd = 1.0;
      }
      if (outputMint === 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' || 
          outputMint === 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB') {
        outputPriceUsd = 1.0;
      }
    } catch (priceError) {
      console.log('Price fetch error (non-critical):', priceError.message);
    }

    // Extract route info for UI display
    const routeLabels = quoteData.routePlan?.map(step => step.swapInfo?.label || 'Unknown') || [];
    const uniqueDexs = [...new Set(routeLabels)];

    return Response.json({
      success: true,
      quote: quoteData,
      inAmount: quoteData.inAmount,
      outAmount: quoteData.outAmount,
      priceImpactPct: quoteData.priceImpactPct,
      routePlan: quoteData.routePlan,
      inputPriceUsd,
      outputPriceUsd,
      inputValueUsd: inputPriceUsd * (parseFloat(quoteData.inAmount) / 1e9),
      outputValueUsd: outputPriceUsd * (parseFloat(quoteData.outAmount) / 1e9),
      routeInfo: {
        hops: quoteData.routePlan?.length || 1,
        dexsUsed: uniqueDexs,
        isDirect: (quoteData.routePlan?.length || 1) === 1
      },
      appliedFilters: dexFilters || null
    });

  } catch (error) {
    console.error('Jupiter quote error:', error);
    console.error('Error stack:', error.stack);
    return Response.json({ 
      success: false,
      error: error.message || 'Failed to get quote',
      details: error.stack
    });
  }
});