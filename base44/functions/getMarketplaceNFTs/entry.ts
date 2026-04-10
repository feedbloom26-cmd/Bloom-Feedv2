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
    
    // Use service role to list NFTs - avoids any User entity permission issues
    const nfts = await base44.asServiceRole.entities.NFT.list("-created_date");

    return Response.json({
      success: true,
      nfts: nfts || [],
    }, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });

  } catch (error) {
    console.error('Error fetching NFTs:', error);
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