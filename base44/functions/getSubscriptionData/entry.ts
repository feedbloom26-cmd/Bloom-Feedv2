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
    const { creator_address, subscriber_address } = await req.json();

    let tiers = [];
    let subscription = null;

    // Get creator's custom tiers using service role
    if (creator_address) {
      try {
        tiers = await base44.asServiceRole.entities.CreatorTier.filter({
          creator_address: creator_address,
          is_enabled: true,
        });
      } catch (e) {
        console.log('Could not load creator tiers:', e);
      }
    }

    // Check existing subscription using service role
    if (creator_address && subscriber_address) {
      try {
        const subs = await base44.asServiceRole.entities.CreatorSubscription.filter({
          creator_address: creator_address,
          subscriber_address: subscriber_address,
          status: "active",
        });
        if (subs.length > 0) {
          subscription = subs[0];
        }
      } catch (e) {
        console.log('Could not check subscription:', e);
      }
    }

    return Response.json({
      success: true,
      tiers: tiers,
      subscription: subscription,
    }, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });

  } catch (error) {
    console.error('Error getting subscription data:', error);
    return Response.json({
      success: false,
      tiers: [],
      subscription: null,
      error: error.message
    }, {
      status: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }
});