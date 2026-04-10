import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  try {
    const base44 = createClientFromRequest(req);
    
    // Get user via auth.me() which doesn't trigger User.list() permission issues
    const user = await base44.auth.me();
    
    if (!user) {
      return Response.json({ success: false, error: 'Not authenticated' }, { 
        status: 401,
        headers: { 'Access-Control-Allow-Origin': '*' },
      });
    }

    return Response.json({ 
      success: true, 
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        wallet_address: user.wallet_address,
        avatar_url: user.avatar_url,
        cover_url: user.cover_url,
        following: user.following || [],
        followers_count: user.followers_count || 0,
        following_count: user.following_count || 0,
        bloom_balance: user.bloom_balance || 0,
        pending_bloom: user.pending_bloom || 0,
        pending_rewards: user.pending_rewards || 0,
        total_earned: user.total_earned || 0,
        username: user.username,
        bio: user.bio,
        is_verified: user.is_verified,
      }
    }, {
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  } catch (error) {
    console.error('getCurrentUser error:', error);
    return Response.json({ success: false, error: error.message }, { 
      status: 500,
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  }
});