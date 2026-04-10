import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      }
    });
  }

  try {
    const base44 = createClientFromRequest(req);
    const { nft_id, price, previous_price, price_change_24h } = await req.json();

    if (!nft_id) {
      return Response.json({ success: false, error: 'Missing nft_id' }, { status: 400 });
    }

    // Use asServiceRole to avoid permission issues
    await base44.asServiceRole.entities.NFT.update(nft_id, {
      price: price,
      previous_price: previous_price,
      price_change_24h: price_change_24h,
      last_price_update: new Date().toISOString()
    });

    return Response.json({
      success: true,
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
      },
    });

  } catch (error) {
    console.error('Error updating NFT price:', error);
    return Response.json({ 
      success: false, 
      error: error.message || 'Failed to update price' 
    }, { 
      status: 500,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
      },
    });
  }
});