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

    console.log('🔍 getSolanaBalance called for:', wallet_address);

    if (!wallet_address) {
      return Response.json({ 
        success: false, 
        error: 'Wallet address required' 
      }, { 
        status: 400,
        headers: { 'Access-Control-Allow-Origin': '*' },
      });
    }

    // Use reliable public RPC with fallback
    const rpcUrls = [
      'https://api.mainnet-beta.solana.com',
      'https://solana-api.projectserum.com',
      'https://rpc.ankr.com/solana'
    ];
    
    let lastError = null;
    
    for (const rpcUrl of rpcUrls) {
      try {
        console.log('📡 Trying RPC:', rpcUrl);
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);
        
        const response = await fetch(rpcUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'getBalance',
            params: [wallet_address],
          }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        const data = await response.json();
        console.log('📊 RPC response:', data);
        
        if (data.error) {
          throw new Error(data.error.message || 'RPC error');
        }

        const lamports = data.result?.value || 0;
        const balance_sol = lamports / 1_000_000_000;

        console.log(`✅ Balance: ${balance_sol} SOL (${lamports} lamports)`);

        return Response.json({ 
          success: true,
          balance_sol,
          lamports,
          wallet_address,
        }, {
          headers: { 'Access-Control-Allow-Origin': '*' },
        });
      } catch (err) {
        console.error(`❌ RPC ${rpcUrl} failed:`, err.message);
        lastError = err;
        continue;
      }
    }
    
    throw lastError || new Error('All RPC endpoints failed');

  } catch (error) {
    console.error('❌ getSolanaBalance final error:', error);
    return Response.json({ 
      success: false, 
      error: error.message,
      balance_sol: 0,
    }, { 
      status: 500,
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  }
});