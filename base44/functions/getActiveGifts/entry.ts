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
    
    // Use service role to query Gift entity (avoid User entity permission issues)
    const gifts = await base44.asServiceRole.entities.Gift.filter({ is_active: true });

    return Response.json({
      success: true,
      gifts: gifts || [],
    }, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });

  } catch (error) {
    console.error('Error fetching gifts:', error);
    return Response.json({
      success: false,
      gifts: [],
      error: error.message
    }, {
      status: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }
});