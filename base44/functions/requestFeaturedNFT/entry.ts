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
    const { nft_id, nft_title, nft_image, nft_creator, creator_name, reason } = await req.json();

    if (!nft_id || !reason) {
      return Response.json({ success: false, error: 'Missing required fields' }, { status: 400 });
    }

    // Check if request already exists using service role
    const existingRequests = await base44.asServiceRole.entities.FeaturedNFTRequest.filter({
      nft_id: nft_id,
      status: 'pending'
    });

    if (existingRequests.length > 0) {
      return Response.json({
        success: false,
        already_exists: true,
      }, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Content-Type': 'application/json',
        },
      });
    }

    // Create new request using service role
    await base44.asServiceRole.entities.FeaturedNFTRequest.create({
      nft_id: nft_id,
      nft_title: nft_title,
      nft_image: nft_image,
      nft_creator: nft_creator,
      creator_name: creator_name,
      reason: reason,
      status: 'pending',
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
    console.error('Error requesting featured NFT:', error);
    return Response.json({ 
      success: false, 
      error: error.message || 'Failed to submit request' 
    }, { 
      status: 500,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
      },
    });
  }
});