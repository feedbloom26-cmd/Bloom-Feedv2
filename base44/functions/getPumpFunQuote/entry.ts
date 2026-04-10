import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: { "Access-Control-Allow-Origin": "*" } });
  }

  try {
    const base44 = createClientFromRequest(req);
    const { mint, amount, slippageBps = 500, action = 'buy' } = await req.json();

    if (!mint || !amount) {
      return Response.json({
        success: false,
        error: 'Missing required parameters: mint and amount'
      }, { status: 400, headers: { "Access-Control-Allow-Origin": "*" } });
    }

    const pumpFunEnabled = Deno.env.get("PUMP_FUN_API_ENABLED") === 'true';
    
    if (!pumpFunEnabled) {
      return Response.json({
        success: false,
        error: 'Pump Fun API not enabled'
      }, { status: 400, headers: { "Access-Control-Allow-Origin": "*" } });
    }

    const rpcUrl = Deno.env.get("SOLANA_RPC_URL");
    
    // Get quote from Pump.fun
    const response = await fetch(rpcUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'pump-fun/quote',
        params: {
          mint,
          amount: amount.toString(),
          slippageBps,
          action
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Pump Fun quote error: ${response.status}`);
    }

    const data = await response.json();
    
    if (data.error) {
      throw new Error(data.error.message || 'Failed to get quote');
    }

    return Response.json({
      success: true,
      quote: data.result,
      inputAmount: amount,
      outputAmount: data.result?.outAmount || 0,
      priceImpact: data.result?.priceImpact || 0,
      fee: data.result?.fee || 0
    }, { headers: { "Access-Control-Allow-Origin": "*" } });

  } catch (error) {
    console.error('Error getting Pump Fun quote:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500, headers: { "Access-Control-Allow-Origin": "*" } });
  }
});