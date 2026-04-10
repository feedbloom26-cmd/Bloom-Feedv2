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
    const { wallet_address } = await req.json();

    if (!wallet_address) {
      return Response.json({ success: false, error: 'Missing wallet_address' }, { status: 400 });
    }

    // Use asServiceRole with list().find() instead of filter() to avoid potential issues
    let userData = null;
    try {
      const allUsers = await base44.asServiceRole.entities.User.list();
      userData = allUsers.find(u => u.wallet_address === wallet_address) || null;
    } catch (e) {
      console.log('Could not query User entity:', e.message);
    }

    // Fallback: get NFTs/Posts to build profile if User not found
    const nfts = await base44.asServiceRole.entities.NFT.filter({ creator: wallet_address });
    const posts = await base44.asServiceRole.entities.Post.filter({ creator: wallet_address });

    // Build profile from available data
    const firstNft = nfts.length > 0 ? nfts[0] : null;
    const firstPost = posts.length > 0 ? posts[0] : null;
    
    const publicProfile = {
      id: userData?.id || wallet_address,
      full_name: userData?.full_name || firstNft?.creator_name || firstPost?.creator_name || "Anonymous",
      bio: userData?.bio || "",
      avatar_url: userData?.avatar_url || firstPost?.creator_avatar || "",
      cover_url: userData?.cover_url || "",
      wallet_address: wallet_address,
      is_verified: userData?.is_verified || false,
      followers_count: userData?.followers_count || 0,
      following_count: userData?.following_count || 0,
      bloom_balance: userData?.bloom_balance || 0,
      total_earned: userData?.total_earned || 0,
      following: userData?.following || [],
    };

    return Response.json({
      success: true,
      user: publicProfile,
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
      },
    });

  } catch (error) {
    console.error('Error getting public profile:', error);
    return Response.json({ 
      success: false, 
      error: error.message || 'Failed to get profile' 
    }, { 
      status: 500,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
      },
    });
  }
});