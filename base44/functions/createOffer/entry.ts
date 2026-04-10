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
    const { nft_id, nft_title, nft_image, from_address, from_name, from_avatar, to_address, amount, message } = await req.json();

    if (!nft_id || !from_address || !to_address || !amount) {
      return Response.json({ success: false, error: 'Missing required fields' }, { status: 400 });
    }

    // Create offer using service role
    await base44.asServiceRole.entities.Offer.create({
      nft_id: nft_id,
      nft_title: nft_title,
      nft_image: nft_image,
      from_address: from_address,
      from_name: from_name || "Anonymous",
      to_address: to_address,
      amount: amount,
      status: "pending",
      message: message || "",
      expiry_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    });

    // Create notification for NFT owner using service role
    await base44.asServiceRole.entities.Notification.create({
      user_address: to_address,
      type: "nft_offer",
      title: "New Offer Received!",
      message: `${from_name || "Someone"} offered ${amount} SOL for "${nft_title}"`,
      from_user: from_address,
      from_user_name: from_name || "Anonymous",
      from_user_avatar: from_avatar || "",
      is_read: false,
      action_url: `/Offers`,
      metadata: {
        nft_id: nft_id,
        offer_amount: amount
      }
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
    console.error('Error creating offer:', error);
    return Response.json({ 
      success: false, 
      error: error.message || 'Failed to create offer' 
    }, { 
      status: 500,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
      },
    });
  }
});