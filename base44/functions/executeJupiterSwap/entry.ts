import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { Connection, PublicKey, VersionedTransaction } from 'npm:@solana/web3.js@1.87.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    // Only check if user is authenticated - wallet address comes from frontend
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { quote, userPublicKey } = await req.json();

    if (!quote || !userPublicKey) {
      return Response.json({ 
        error: 'Missing required parameters: quote, userPublicKey' 
      }, { status: 400 });
    }

    // Platform fee: 0.1% of output amount
    const PLATFORM_FEE_BPS = 10; // 0.1% in basis points
    const platformFeeAmount = Math.floor(parseInt(quote.outAmount) * PLATFORM_FEE_BPS / 10000);

    console.log(`💰 Platform fee: ${platformFeeAmount} tokens (0.1%)`);

    // Get swap transaction from Jupiter Lite API
    const swapResponse = await fetch('https://lite-api.jup.ag/swap/v1/swap', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        quoteResponse: quote,
        userPublicKey: userPublicKey,
        wrapAndUnwrapSol: true,
        dynamicComputeUnitLimit: true,
        prioritizationFeeLamports: 'auto'
      })
    });

    if (!swapResponse.ok) {
      const errorText = await swapResponse.text();
      return Response.json({ 
        error: `Jupiter swap transaction creation failed: ${errorText}` 
      }, { status: 500 });
    }

    const { swapTransaction } = await swapResponse.json();

    // Return the serialized transaction for the client to sign
    return Response.json({
      success: true,
      swapTransaction: swapTransaction,
      message: 'Transaction ready for signing',
      platformFee: platformFeeAmount,
      platformFeeBps: PLATFORM_FEE_BPS
    });

  } catch (error) {
    console.error('Jupiter swap error:', error);
    return Response.json({ 
      error: error.message || 'Failed to execute swap' 
    }, { status: 500 });
  }
});