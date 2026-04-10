import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user || !user.wallet_address) {
      return Response.json({ error: 'User not authenticated or wallet not connected' }, { status: 401 });
    }

    const { nft_id, price } = await req.json();

    if (!nft_id || !price) {
      return Response.json({ error: 'Missing nft_id or price' }, { status: 400 });
    }

    // Get NFT
    const nfts = await base44.asServiceRole.entities.NFT.list();
    const nft = nfts.find(n => n.id === nft_id);

    if (!nft) {
      return Response.json({ error: 'NFT not found' }, { status: 404 });
    }

    if (nft.owner !== user.wallet_address) {
      return Response.json({ error: 'You do not own this NFT' }, { status: 403 });
    }

    // List NFT
    await base44.asServiceRole.entities.NFT.update(nft_id, {
      price: parseFloat(price),
      is_listed: true,
      status: "listed",
    });

    return Response.json({
      success: true,
      message: 'NFT listed successfully',
      nft_id,
      price: parseFloat(price),
    });

  } catch (error) {
    console.error('Error listing NFT:', error);
    return Response.json({ 
      error: 'Failed to list NFT', 
      details: error.message 
    }, { status: 500 });
  }
});