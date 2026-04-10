import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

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
    const body = await req.json();
    const { nft_id } = body;

    console.log('[getNFTById] Request body:', body);
    console.log('[getNFTById] NFT ID:', nft_id);

    if (!nft_id) {
      console.error('[getNFTById] No NFT ID provided');
      return Response.json({
        success: false,
        error: 'NFT ID is required'
      }, {
        status: 400,
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    }

    const base44 = createClientFromRequest(req);
    
    console.log('[getNFTById] Fetching NFT with ID:', nft_id);
    
    // Fetch NFT by ID using service role - use filter with id
    const nfts = await base44.asServiceRole.entities.NFT.filter({ id: nft_id });
    const nft = nfts && nfts.length > 0 ? nfts[0] : null;

    console.log('[getNFTById] NFT result:', nft ? 'Found' : 'Not found');

    if (!nft) {
      return Response.json({
        success: false,
        error: 'NFT not found'
      }, {
        status: 404,
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    }

    return Response.json({
      success: true,
      nft
    }, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });

  } catch (error) {
    console.error('[getNFTById] Error fetching NFT:', error);
    return Response.json({
      success: false,
      error: error.message || 'Failed to fetch NFT'
    }, {
      status: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }
});