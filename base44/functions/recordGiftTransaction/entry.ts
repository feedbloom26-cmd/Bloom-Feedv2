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
    const {
      sender_address,
      sender_name,
      receiver_address,
      receiver_name,
      gift_id,
      gift_name,
      gift_icon,
      amount,
      quantity,
      creator_earnings,
      platform_fee,
      context_type,
      context_id,
      message,
    } = await req.json();

    // Create gift transaction using service role
    await base44.asServiceRole.entities.GiftTransaction.create({
      sender_address,
      sender_name,
      receiver_address,
      receiver_name,
      gift_id,
      gift_name,
      gift_icon,
      amount,
      quantity,
      creator_earnings,
      platform_fee,
      context_type: context_type || "post",
      context_id,
      message: message || "",
    });

    // Create notification for creator using service role
    await base44.asServiceRole.entities.Notification.create({
      user_address: receiver_address,
      type: "gift",
      title: "New Gift Received! 🎁",
      message: `${sender_name} sent you ${quantity}x ${gift_icon} ${gift_name}${message ? `: "${message}"` : ""}`,
      from_user: sender_address,
      from_user_name: sender_name,
      metadata: { gift_icon, amount },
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
    console.error('Error recording gift transaction:', error);
    return Response.json({ 
      success: false, 
      error: error.message || 'Failed to record gift' 
    }, { 
      status: 500,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
      },
    });
  }
});