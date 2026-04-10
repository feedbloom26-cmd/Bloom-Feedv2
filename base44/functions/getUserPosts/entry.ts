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
    const { wallet_address } = await req.json();
    
    if (!wallet_address) {
      return Response.json({ success: false, posts: [], error: 'No wallet address' }, { headers: { "Access-Control-Allow-Origin": "*" } });
    }
    
    const posts = await base44.asServiceRole.entities.Post.filter({ creator: wallet_address });

    return Response.json({
      success: true,
      posts: posts || [],
    }, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });

  } catch (error) {
    console.error('Error fetching user posts:', error);
    return Response.json({
      success: false,
      posts: [],
      error: error.message
    }, {
      status: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }
});