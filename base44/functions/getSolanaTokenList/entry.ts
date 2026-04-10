import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch popular Solana tokens from Jupiter's token list
    const response = await fetch('https://token.jup.ag/strict');
    
    if (!response.ok) {
      throw new Error('Failed to fetch token list');
    }

    const tokens = await response.json();

    // Filter to top tokens + BLOOM
    const popularTokens = tokens.filter(token => 
      ['SOL', 'USDC', 'USDT', 'BONK', 'JTO', 'JUP', 'PYTH', 'WIF', 'RAY', 'ORCA'].includes(token.symbol) ||
      token.address === Deno.env.get('BLOOM_TOKEN_MINT_ADDRESS')
    );

    // Add BLOOM if not in list
    const bloomMint = Deno.env.get('BLOOM_TOKEN_MINT_ADDRESS');
    const hasBloom = popularTokens.some(t => t.address === bloomMint);
    
    if (!hasBloom && bloomMint) {
      popularTokens.unshift({
        address: bloomMint,
        symbol: 'BLOOM',
        name: 'BloomFeed Token',
        decimals: parseInt(Deno.env.get('BLOOM_TOKEN_DECIMALS') || '9'),
        logoURI: 'https://i.imgur.com/your-bloom-logo.png'
      });
    }

    return Response.json({
      success: true,
      tokens: popularTokens,
      count: popularTokens.length
    });

  } catch (error) {
    console.error('Token list error:', error);
    return Response.json({ 
      error: error.message || 'Failed to fetch token list' 
    }, { status: 500 });
  }
});