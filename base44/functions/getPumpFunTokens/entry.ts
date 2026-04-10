import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: { "Access-Control-Allow-Origin": "*" } });
  }

  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json();
    const { limit = 500, sortBy = 'created', minLiquidity = 0 } = body;

    console.log('🔥 getPumpFunTokens called with:', { limit, sortBy, minLiquidity });

    // Check if Pump Fun API is enabled
    const pumpFunEnabled = Deno.env.get("PUMP_FUN_API_ENABLED") === 'true';
    
    if (!pumpFunEnabled) {
      console.log('⚠️ Pump Fun API not enabled');
      return Response.json({
        success: false,
        error: 'Pump Fun API not enabled'
      }, { status: 400, headers: { "Access-Control-Allow-Origin": "*" } });
    }

    // Try public Pump.fun API directly (QuickNode add-on may have different method names)
    const publicApiUrl = `https://frontend-api.pump.fun/coins?limit=${limit}&offset=0&sort=${sortBy === 'created' ? 'created_timestamp' : sortBy}&order=DESC&includeNsfw=false`;
    console.log('📡 Fetching from Pump.fun public API:', publicApiUrl);
    
    const response = await fetch(publicApiUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Mozilla/5.0'
      }
    });

    console.log('📡 Response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Pump.fun API error:', response.status, errorText);
      throw new Error(`Pump.fun API returned ${response.status}: ${errorText.substring(0, 100)}`);
    }

    const data = await response.json();
    console.log('📦 Received tokens count:', Array.isArray(data) ? data.length : 'not an array');
    
    if (!Array.isArray(data)) {
      console.error('❌ Invalid response format:', typeof data);
      throw new Error('Invalid Pump.fun API response - expected array');
    }

    const tokens = data
      .filter(token => (token.usd_market_cap || token.marketCap || 0) >= minLiquidity)
      .map(token => ({
      address: token.mint,
      symbol: token.symbol || token.ticker || 'UNKNOWN',
      name: token.name || token.symbol,
      priceUsd: parseFloat(token.usd_price || 0),
      price: parseFloat(token.usd_price || 0),
      priceChange5m: parseFloat(token.price_change_5m || 0),
      priceChange1h: parseFloat(token.price_change_1h || 0),
      priceChange6h: parseFloat(token.price_change_6h || 0),
      priceChange24h: parseFloat(token.price_change_24h || 0),
      volume24h: parseFloat(token.volume_24h || token.usd_market_cap * 0.1 || 0),
      volume: parseFloat(token.volume_24h || token.usd_market_cap * 0.1 || 0),
      liquidity: parseFloat(token.usd_market_cap || 0),
      marketCap: parseFloat(token.usd_market_cap || 0),
      fdv: parseFloat(token.usd_market_cap || 0),
      holders: parseInt(token.holder_count || 0),
      txns: parseInt(token.txn_count_24h || token.txn_count || 0),
      makers: parseInt(token.unique_holders || token.holder_count || 0),
      createdAt: token.created_timestamp ? new Date(token.created_timestamp).toISOString() : new Date().toISOString(),
      creator: token.creator,
      isPumpFun: true,
      bondingCurve: token.bonding_curve,
      graduated: token.complete || false,
      image: token.image_uri,
      logo: token.image_uri,
      logoURI: token.image_uri,
      isNew: true
    }));

    return Response.json({
      success: true,
      tokens,
      count: tokens.length,
      source: 'pump.fun'
    }, { headers: { "Access-Control-Allow-Origin": "*" } });

  } catch (error) {
    console.error('Error fetching Pump Fun tokens:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500, headers: { "Access-Control-Allow-Origin": "*" } });
  }
});