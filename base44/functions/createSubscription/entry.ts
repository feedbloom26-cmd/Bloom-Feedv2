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

    const { creator_address, creator_name, subscriber_address, tier, price } = await req.json();

    if (!creator_address || !subscriber_address || !tier || !price) {
      return Response.json({ success: false, error: 'Missing required fields' }, {
        status: 400,
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    }

    const now = new Date();
    const endDate = new Date(now);
    endDate.setMonth(endDate.getMonth() + 1);

    // Create subscription using service role
    await base44.asServiceRole.entities.CreatorSubscription.create({
      creator_address: creator_address,
      creator_name: creator_name,
      subscriber_address: subscriber_address,
      subscriber_name: user.full_name || "Subscriber",
      tier: tier,
      price_per_month: price,
      status: "active",
      start_date: now.toISOString(),
      end_date: endDate.toISOString(),
      auto_renew: true,
    });

    // Create notification for creator
    try {
      await base44.asServiceRole.entities.Notification.create({
        user_address: creator_address,
        type: "subscription",
        title: "New Subscriber! 🎉",
        message: `${user.full_name || "Someone"} subscribed to your ${tier} tier!`,
        from_user: subscriber_address,
        from_user_name: user.full_name,
        metadata: { tier: tier, price: price },
        is_read: false,
      });
    } catch (e) {
      console.log('Could not create notification:', e);
    }

    return Response.json({ success: true }, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });

  } catch (error) {
    console.error('Error creating subscription:', error);
    return Response.json({
      success: false,
      error: error.message
    }, {
      status: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }
});