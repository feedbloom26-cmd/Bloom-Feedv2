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
    
    const { post_id, likes, liker_name, liker_avatar, creator } = await req.json();

    if (!post_id || !likes) {
      return Response.json({ success: false, error: 'Missing required fields' }, {
        status: 400,
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    }

    // Use service role to update post
    await base44.asServiceRole.entities.Post.update(post_id, { likes: likes });

    // Create notification for like if it's a new like
    const liker = likes[likes.length - 1]; // Last person to like
    if (liker && creator && liker !== creator) {
      try {
        await base44.asServiceRole.entities.Notification.create({
          user_address: creator,
          type: 'like',
          title: 'New Like',
          message: `${liker_name || 'Someone'} liked your post`,
          from_user: liker,
          from_user_name: liker_name,
          from_user_avatar: liker_avatar || '',
          action_url: `/post/${post_id}`,
          metadata: { post_id: post_id },
          is_read: false,
        });
      } catch (e) {
        console.log('Could not create notification:', e);
      }
    }

    return Response.json({ success: true }, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });

  } catch (error) {
    console.error('Error updating post likes:', error);
    return Response.json({ 
      success: false,
      error: error.message 
    }, {
      status: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }
});