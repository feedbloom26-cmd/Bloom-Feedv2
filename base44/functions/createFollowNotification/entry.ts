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
    const { user_address, from_user, from_user_name, from_user_avatar } = await req.json();
    
    await base44.asServiceRole.entities.Notification.create({
      user_address,
      type: 'follow',
      title: 'New Follower',
      message: `${from_user_name || 'Someone'} started following you`,
      from_user,
      from_user_name,
      from_user_avatar,
      action_url: `/profile?address=${from_user}`,
    });

    return Response.json({
      success: true,
    }, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });

  } catch (error) {
    console.error('Error creating notification:', error);
    return Response.json({
      success: false,
      error: error.message
    }, {
      status: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }
});