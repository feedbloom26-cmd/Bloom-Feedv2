import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const {
      from_token_address,
      from_token_symbol,
      to_token_address,
      to_token_symbol,
      from_amount,
      target_price,
      slippage_bps = 50,
      expires_in_hours = 24
    } = await req.json();

    if (!from_token_address || !to_token_address || !from_amount || !target_price) {
      return Response.json({
        success: false,
        error: 'Missing required parameters'
      }, { status: 400 });
    }

    // Calculate minimum output amount based on target price and slippage
    const min_output_amount = from_amount * target_price * (1 - slippage_bps / 10000);

    // Calculate expiry date
    const expires_at = new Date();
    expires_at.setHours(expires_at.getHours() + expires_in_hours);

    // Create limit order
    const limitOrder = await base44.asServiceRole.entities.LimitOrder.create({
      user_address: user.wallet_address,
      user_name: user.full_name || user.email,
      from_token_address,
      from_token_symbol,
      to_token_address,
      to_token_symbol,
      from_amount,
      target_price,
      min_output_amount,
      slippage_bps,
      status: 'pending',
      expires_at: expires_at.toISOString()
    });

    console.log(`✅ Limit order created: ${limitOrder.id}`);

    return Response.json({
      success: true,
      order: limitOrder,
      message: `Limit order created! Will execute when ${to_token_symbol} reaches ${target_price.toFixed(6)} per ${from_token_symbol}`
    });

  } catch (error) {
    console.error('Create limit order error:', error);
    return Response.json({
      success: false,
      error: error.message || 'Failed to create limit order'
    }, { status: 500 });
  }
});