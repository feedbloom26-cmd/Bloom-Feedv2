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
    const { post_id, tip_amount } = await req.json();

    if (!post_id) {
      return Response.json({ success: false, error: 'Missing post_id' }, { status: 400 });
    }

    // Get current post using service role
    const posts = await base44.asServiceRole.entities.Post.filter({ id: post_id });
    if (posts.length === 0) {
      return Response.json({ success: false, error: 'Post not found' }, { status: 404 });
    }

    const post = posts[0];

    // Update post tips using service role
    await base44.asServiceRole.entities.Post.update(post_id, {
      tips_received: (post.tips_received || 0) + (tip_amount || 0),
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
    console.error('Error updating post tips:', error);
    return Response.json({ 
      success: false, 
      error: error.message || 'Failed to update tips' 
    }, { 
      status: 500,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
      },
    });
  }
});