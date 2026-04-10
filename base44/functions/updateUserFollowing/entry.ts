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
    
    const isAuth = await base44.auth.isAuthenticated();
    if (!isAuth) {
      return Response.json({ success: false, error: 'Not authenticated' }, {
        status: 401,
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    }
    
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ success: false, error: 'User not found' }, {
        status: 401,
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    }

    const { following } = await req.json();

    // Update user's following list using auth.updateMe which is allowed
    await base44.auth.updateMe({ following: following });

    return Response.json({ 
      success: true,
      following: following
    }, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });

  } catch (error) {
    console.error('Error updating following:', error);
    return Response.json({ 
      success: false,
      error: error.message 
    }, {
      status: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }
});