// Fetch Solana tokens from DexScreener - comprehensive multi-query approach

Deno.serve(async (req) => {
  try {
    console.log('🚀 getDexScreenerTokens starting');
    
    let limit = 1000;
    let searchQuery = '';
    
    try {
      const body = await req.json();
      limit = body.limit || 1000;
      searchQuery = (body.search || '').toLowerCase();
    } catch (e) {
      // defaults
    }

    const allPairs = [];

    // Strategy: Search for common letters/terms to get broad coverage
    const searchTerms = [
      'SOL', 'pump', 'cat', 'dog', 'pepe', 'moon', 'inu', 'doge',
      'ai', 'token', 'coin', 'meme', 'shib', 'elon', 'chad', 'based',
      'frog', 'wojak', 'bonk', 'samo', 'cope', 'giga', 'turbo'
    ];

    console.log(`📡 Fetching from ${searchTerms.length} search queries...`);

    // Fetch from multiple search terms in parallel
    const fetchPromises = searchTerms.map(async (term) => {
      try {
        const url = `https://api.dexscreener.com/latest/dex/search?q=${term}`;
        const response = await fetch(url, {
          headers: { 'Accept': 'application/json' }
        });

        if (response.ok) {
          const data = await response.json();
          const pairs = (data.pairs || []).filter(p => p.chainId === 'solana');
          console.log(`✓ "${term}": ${pairs.length} pairs`);
          return pairs;
        }
        return [];
      } catch (e) {
        console.warn(`✗ "${term}": ${e.message}`);
        return [];
      }
    });

    // Wait for all searches to complete
    const results = await Promise.all(fetchPromises);
    results.forEach(pairs => allPairs.push(...pairs));

    console.log(`✅ Total pairs collected: ${allPairs.length}`);

    // Build unique tokens map (deduplicate by token address)
    const tokensMap = new Map();
    
    for (const pair of allPairs) {
      if (pair.baseToken?.address) {
        const addr = pair.baseToken.address;
        const existing = tokensMap.get(addr);
        const liq = parseFloat(pair.liquidity?.usd || 0);
        
        // Keep the pair with highest liquidity for each token
        if (!existing || liq > (existing.liquidity || 0)) {
          const price = parseFloat(pair.priceUsd || 0);
          
          if (price > 0 && isFinite(price)) {
            tokensMap.set(addr, {
              address: addr,
              symbol: pair.baseToken.symbol || 'UNKNOWN',
              name: pair.baseToken.name || pair.baseToken.symbol || 'Unknown',
              logo: pair.info?.imageUrl || `https://ui-avatars.com/api/?name=${pair.baseToken.symbol}`,
              logoURI: pair.info?.imageUrl,
              priceUsd: price,
              price: price,
              priceChange5m: parseFloat(pair.priceChange?.m5 || 0),
              priceChange1h: parseFloat(pair.priceChange?.h1 || 0),
              priceChange6h: parseFloat(pair.priceChange?.h6 || 0),
              priceChange24h: parseFloat(pair.priceChange?.h24 || 0),
              volume24h: parseFloat(pair.volume?.h24 || 0),
              volume: parseFloat(pair.volume?.h24 || 0),
              liquidity: liq,
              marketCap: parseFloat(pair.fdv || pair.marketCap || 0),
              fdv: parseFloat(pair.fdv || 0),
              txns: (parseFloat(pair.txns?.h24?.buys || 0) + parseFloat(pair.txns?.h24?.sells || 0)),
              makers: parseFloat(pair.txns?.h24?.buyers || 0),
              url: pair.url || `https://dexscreener.com/solana/${pair.pairAddress}`,
              createdAt: pair.pairCreatedAt,
              ageHours: pair.pairCreatedAt ? Math.floor((Date.now() - pair.pairCreatedAt) / 3600000) : null,
            });
          }
        }
      }
    }

    let tokens = Array.from(tokensMap.values());
    console.log(`✅ Unique tokens after deduplication: ${tokens.length}`);

    // Apply user search filter if provided
    if (searchQuery) {
      tokens = tokens.filter(t =>
        t.name?.toLowerCase().includes(searchQuery) ||
        t.symbol?.toLowerCase().includes(searchQuery) ||
        t.address?.toLowerCase().includes(searchQuery)
      );
      console.log(`Filtered to ${tokens.length} tokens matching "${searchQuery}"`);
    }

    // Sort by liquidity (most liquid first)
    tokens.sort((a, b) => (b.liquidity || 0) - (a.liquidity || 0));

    // Return requested limit
    const result = tokens.slice(0, limit);
    
    console.log(`📦 Returning ${result.length} tokens (total available: ${tokens.length})`);

    return Response.json({
      success: true,
      tokens: result,
      total: tokens.length,
      hasMore: tokens.length > limit,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ ERROR:', error.message);
    console.error(error.stack);
    
    return Response.json({
      success: false,
      tokens: [],
      total: 0,
      error: error.message
    }, { status: 500 });
  }
});