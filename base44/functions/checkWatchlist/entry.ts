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
    const { user_address, nft_id } = await req.json();

    if (!user_address || !nft_id) {
      return Response.json({ isWatchlisted: false }, {
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    }

    const watchlist = await base44.asServiceRole.entities.Watchlist.filter({
      user_address: user_address,
      nft_id: nft_id
    });

    return Response.json({ 
      success: true,
      isWatchlisted: watchlist.length > 0 
    }, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });

  } catch (error) {
    console.error('Error checking watchlist:', error);
    return Response.json({ 
      success: false,
      isWatchlisted: false 
    }, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }
});