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
    
    // Get current user for auth check
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({
        success: false,
        error: "Authentication required"
      }, {
        status: 401,
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    }

    // Use service role to fetch all users
    const users = await base44.asServiceRole.entities.User.list();
    
    return Response.json({
      success: true,
      users: users || []
    }, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });

  } catch (error) {
    console.error('Error fetching users:', error);
    return Response.json({
      success: false,
      error: error.message
    }, {
      status: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }
});