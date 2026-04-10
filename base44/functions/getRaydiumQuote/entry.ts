const RAYDIUM_API = 'https://api-v3.raydium.io';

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
    const { inputMint, outputMint, amount, slippageBps = 50 } = await req.json();

    if (!inputMint || !outputMint || !amount) {
      return Response.json({ 
        success: false,
        error: 'Missing required parameters' 
      }, { status: 400 });
    }

    console.log('Raydium quote request:', { inputMint, outputMint, amount });

    // Get swap quote from Raydium
    const quoteUrl = `${RAYDIUM_API}/compute/swap-base-in?` +
      `inputMint=${inputMint}&` +
      `outputMint=${outputMint}&` +
      `amount=${amount}&` +
      `slippageBps=${slippageBps}&` +
      `txVersion=V0`;

    const quoteResponse = await fetch(quoteUrl, {
      headers: { 'Accept': 'application/json' }
    });

    if (!quoteResponse.ok) {
      const errorText = await quoteResponse.text();
      console.error('Raydium API error:', errorText);
      
      // Try alternative endpoint for newer tokens
      const altUrl = `${RAYDIUM_API}/compute/swap-base-in?` +
        `inputMint=${inputMint}&` +
        `outputMint=${outputMint}&` +
        `amount=${amount}&` +
        `slippageBps=${slippageBps}`;
      
      const altResponse = await fetch(altUrl);
      if (!altResponse.ok) {
        return Response.json({ 
          success: false,
          error: 'Token not found on Raydium. This token may only be tradable on its native DEX.',
          dex: 'raydium'
        });
      }
      
      const altData = await altResponse.json();
      return Response.json({
        success: true,
        dex: 'raydium',
        ...altData
      });
    }

    const quoteData = await quoteResponse.json();
    
    if (!quoteData.success && quoteData.data) {
      // Raydium returns data even when success is false sometimes
    }

    // Fetch accurate prices from DexScreener
    let inputPriceUsd = 0;
    let outputPriceUsd = 0;

    try {
      const [inputRes, outputRes] = await Promise.all([
        fetch(`https://api.dexscreener.com/latest/dex/tokens/${inputMint}`),
        fetch(`https://api.dexscreener.com/latest/dex/tokens/${outputMint}`)
      ]);

      if (inputRes.ok) {
        const data = await inputRes.json();
        const best = data.pairs?.filter(p => p.chainId === 'solana')
          .sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0))[0];
        inputPriceUsd = parseFloat(best?.priceUsd) || 0;
      }

      if (outputRes.ok) {
        const data = await outputRes.json();
        const best = data.pairs?.filter(p => p.chainId === 'solana')
          .sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0))[0];
        outputPriceUsd = parseFloat(best?.priceUsd) || 0;
      }

      // Stablecoins
      if (inputMint === 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' || 
          inputMint === 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB') {
        inputPriceUsd = 1.0;
      }
      if (outputMint === 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' || 
          outputMint === 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB') {
        outputPriceUsd = 1.0;
      }
    } catch (e) {
      console.log('Price fetch failed:', e.message);
    }

    const responseData = quoteData.data || quoteData;

    return Response.json({
      success: true,
      dex: 'raydium',
      quote: responseData,
      inAmount: responseData.inputAmount || amount,
      outAmount: responseData.outputAmount || responseData.otherAmountThreshold,
      priceImpactPct: responseData.priceImpactPct,
      inputPriceUsd,
      outputPriceUsd,
      routeInfo: responseData.routePlan || responseData.route
    });

  } catch (error) {
    console.error('Raydium quote error:', error);
    return Response.json({ 
      success: false,
      error: error.message,
      dex: 'raydium'
    });
  }
});