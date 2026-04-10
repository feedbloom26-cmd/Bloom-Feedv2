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
    const { user_address, nft_id, nft_title, nft_image, nft_price, action } = await req.json();

    if (!user_address || !nft_id) {
      return Response.json({ success: false, error: 'Missing required fields' }, {
        status: 400,
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    }

    if (action === 'remove') {
      // Find and remove from watchlist
      const watchlist = await base44.asServiceRole.entities.Watchlist.filter({
        user_address: user_address,
        nft_id: nft_id
      });
      
      if (watchlist.length > 0) {
        await base44.asServiceRole.entities.Watchlist.delete(watchlist[0].id);
      }
      
      return Response.json({ success: true, action: 'removed' }, {
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    } else {
      // Add to watchlist
      await base44.asServiceRole.entities.Watchlist.create({
        user_address: user_address,
        nft_id: nft_id,
        nft_title: nft_title,
        nft_image: nft_image,
        nft_price: nft_price
      });
      
      return Response.json({ success: true, action: 'added' }, {
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    }

  } catch (error) {
    console.error('Error toggling watchlist:', error);
    return Response.json({ 
      success: false,
      error: error.message 
    }, {
      status: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }
});