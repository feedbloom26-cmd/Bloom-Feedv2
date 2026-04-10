import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  try {
    const body = await req.json();
    const { wallet_address } = body;

    if (!wallet_address) {
      return Response.json({ 
        success: false, 
        error: 'Wallet address required' 
      }, { 
        status: 400,
        headers: { 'Access-Control-Allow-Origin': '*' },
      });
    }

    const bloomMint = Deno.env.get('BLOOM_TOKEN_MINT_ADDRESS');
    const rpcUrl = Deno.env.get('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';
    const decimals = parseInt(Deno.env.get('BLOOM_TOKEN_DECIMALS') || '9');

    if (!bloomMint) {
      return Response.json({ 
        success: true,
        balance: 0,
        message: 'BLOOM token not configured',
      }, {
        headers: { 'Access-Control-Allow-Origin': '*' },
      });
    }

    // Get token accounts for the wallet
    const response = await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'getTokenAccountsByOwner',
        params: [
          wallet_address,
          { mint: bloomMint },
          { encoding: 'jsonParsed' },
        ],
      }),
    });

    const data = await response.json();
    
    if (data.error) {
      throw new Error(data.error.message || 'RPC error');
    }

    let balance = 0;
    const accounts = data.result?.value || [];
    
    if (accounts.length > 0) {
      const tokenAmount = accounts[0]?.account?.data?.parsed?.info?.tokenAmount;
      if (tokenAmount) {
        balance = parseFloat(tokenAmount.uiAmount || 0);
      }
    }

    return Response.json({ 
      success: true,
      balance,
      raw_balance: balance * Math.pow(10, decimals),
    }, {
      headers: { 'Access-Control-Allow-Origin': '*' },
    });

  } catch (error) {
    console.error('getBloomBalance error:', error);
    return Response.json({ 
      success: false, 
      error: error.message,
      balance: 0,
    }, { 
      status: 500,
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  }
});