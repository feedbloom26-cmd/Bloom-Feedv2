const DEXSCREENER_API = 'https://api.dexscreener.com/latest/dex';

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
    const { tokenAddress, tokenAddresses } = await req.json();
    
    // Handle multiple tokens
    const addresses = tokenAddresses || (tokenAddress ? [tokenAddress] : []);
    
    if (addresses.length === 0) {
      return Response.json({ success: false, error: 'No token address provided' }, { status: 400 });
    }

    const prices = {};
    const rpcUrl = Deno.env.get("SOLANA_RPC_URL");

    // Fetch prices for each token
    for (const address of addresses) {
      // Handle stablecoins directly
      if (address === 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' || // USDC
          address === 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB') { // USDT
        prices[address] = {
          priceUsd: 1.0,
          priceChange24h: 0,
          liquidity: 999999999,
          symbol: address === 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' ? 'USDC' : 'USDT'
        };
        continue;
      }

      try {
        // Try QuickNode Coinpaprika API first (accurate prices)
        try {
          const coinpaprikaResponse = await fetch(`${rpcUrl}/addons/coinpaprika/solana/tokens/${address}/price`, {
            headers: { 'Accept': 'application/json' }
          });
          
          if (coinpaprikaResponse.ok) {
            const coinData = await coinpaprikaResponse.json();
            if (coinData?.price) {
              prices[address] = {
                priceUsd: coinData.price,
                priceChange24h: coinData.price_change_24h || 0,
                volume24h: coinData.volume_24h || 0,
                liquidity: coinData.liquidity || 0,
                marketCap: coinData.market_cap || 0,
                symbol: coinData.symbol || 'UNKNOWN',
                source: 'coinpaprika'
              };
              continue;
            }
          }
        } catch (cpError) {
          console.log('Coinpaprika unavailable for', address, cpError.message);
        }
        
        // Fallback to DexScreener
        const response = await fetch(`${DEXSCREENER_API}/tokens/${address}`);
        
        if (response.ok) {
          const data = await response.json();
          const solanaPairs = data.pairs?.filter(p => p.chainId === 'solana') || [];
          
          // Sort by liquidity to get most accurate price
          solanaPairs.sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0));
          
          if (solanaPairs.length > 0) {
            const bestPair = solanaPairs[0];
            
            // Calculate weighted average price from top 3 pairs
            let totalLiquidity = 0;
            let weightedPrice = 0;
            
            for (const pair of solanaPairs.slice(0, 3)) {
              const liquidity = pair.liquidity?.usd || 0;
              const price = parseFloat(pair.priceUsd) || 0;
              if (liquidity > 0 && price > 0) {
                weightedPrice += price * liquidity;
                totalLiquidity += liquidity;
              }
            }
            
            const avgPrice = totalLiquidity > 0 ? weightedPrice / totalLiquidity : parseFloat(bestPair.priceUsd) || 0;
            
            prices[address] = {
              priceUsd: avgPrice,
              priceNative: parseFloat(bestPair.priceNative) || 0,
              priceChange5m: bestPair.priceChange?.m5 || 0,
              priceChange1h: bestPair.priceChange?.h1 || 0,
              priceChange6h: bestPair.priceChange?.h6 || 0,
              priceChange24h: bestPair.priceChange?.h24 || 0,
              volume24h: bestPair.volume?.h24 || 0,
              liquidity: bestPair.liquidity?.usd || 0,
              fdv: bestPair.fdv || 0,
              marketCap: bestPair.marketCap || bestPair.fdv || 0,
              symbol: bestPair.baseToken?.symbol || 'UNKNOWN',
              name: bestPair.baseToken?.name || 'Unknown Token',
              dexId: bestPair.dexId,
              pairAddress: bestPair.pairAddress,
              pairsCount: solanaPairs.length,
              lastUpdated: new Date().toISOString(),
              source: 'dexscreener'
            };
          } else {
            prices[address] = { priceUsd: 0, error: 'No Solana pairs found' };
          }
        } else {
          prices[address] = { priceUsd: 0, error: 'API request failed' };
        }
      } catch (err) {
        prices[address] = { priceUsd: 0, error: err.message };
      }
    }

    // If single token requested, return flat response
    if (tokenAddress && !tokenAddresses) {
      return Response.json({
        success: true,
        ...prices[tokenAddress],
        address: tokenAddress
      }, {
        headers: { 'Access-Control-Allow-Origin': '*' }
      });
    }

    return Response.json({
      success: true,
      prices,
      timestamp: new Date().toISOString()
    }, {
      headers: { 'Access-Control-Allow-Origin': '*' }
    });

  } catch (error) {
    console.error('Price fetch error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { 
      status: 500,
      headers: { 'Access-Control-Allow-Origin': '*' }
    });
  }
});