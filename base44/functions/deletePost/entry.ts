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
    
    // Verify user is authenticated
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ success: false, error: 'Not authenticated' }, {
        status: 401,
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    }

    const { post_id } = await req.json();

    if (!post_id) {
      return Response.json({ success: false, error: 'Missing post_id' }, {
        status: 400,
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    }

    // Get post to verify ownership
    const posts = await base44.asServiceRole.entities.Post.filter({ id: post_id });
    if (posts.length === 0) {
      return Response.json({ success: false, error: 'Post not found' }, {
        status: 404,
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    }

    const post = posts[0];
    const userIdentifier = user.wallet_address || user.email;
    
    // Check if user owns the post
    if (post.creator !== userIdentifier) {
      return Response.json({ success: false, error: 'Not authorized to delete this post' }, {
        status: 403,
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    }

    // Delete the post using service role
    await base44.asServiceRole.entities.Post.delete(post_id);

    return Response.json({ success: true }, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });

  } catch (error) {
    console.error('Error deleting post:', error);
    return Response.json({ 
      success: false,
      error: error.message 
    }, {
      status: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }
});