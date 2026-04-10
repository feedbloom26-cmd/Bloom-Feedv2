import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    });
  }

  try {
    const base44 = createClientFromRequest(req);
    const { wallet_address } = await req.json();
    
    if (!wallet_address) {
      return Response.json({ success: false, nfts: [], error: 'No wallet address' }, { headers: { "Access-Control-Allow-Origin": "*" } });
    }
    
    // Get NFTs the user currently owns
    const nfts = await base44.asServiceRole.entities.NFT.filter({ owner: wallet_address });

    return Response.json({
      success: true,
      nfts: nfts || [],
    }, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });

  } catch (error) {
    console.error('Error fetching user NFTs:', error);
    return Response.json({
      success: false,
      nfts: [],
      error: error.message
    }, {
      status: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }
});