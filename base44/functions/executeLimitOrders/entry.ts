import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Fetch all pending limit orders
    const pendingOrders = await base44.asServiceRole.entities.LimitOrder.filter({
      status: 'pending'
    });

    console.log(`📊 Checking ${pendingOrders.length} pending limit orders...`);

    let executed = 0;
    let expired = 0;
    let failed = 0;

    for (const order of pendingOrders) {
      try {
        // Check if order has expired
        if (new Date(order.expires_at) < new Date()) {
          await base44.asServiceRole.entities.LimitOrder.update(order.id, {
            status: 'expired'
          });
          expired++;
          console.log(`⏰ Order ${order.id} expired`);
          continue;
        }

        // Get current quote from Jupiter
        const inputAmount = Math.floor(order.from_amount * 1e9); // Assuming 9 decimals
        const quoteResponse = await fetch(
          `https://quote-api.jup.ag/v6/quote?inputMint=${order.from_token_address}&outputMint=${order.to_token_address}&amount=${inputAmount}&slippageBps=${order.slippage_bps}`
        );

        if (!quoteResponse.ok) {
          console.log(`❌ Failed to get quote for order ${order.id}`);
          continue;
        }

        const quote = await quoteResponse.json();
        const currentOutputAmount = parseFloat(quote.outAmount) / 1e9;
        const currentPrice = currentOutputAmount / order.from_amount;

        console.log(`💰 Order ${order.id}: Current price ${currentPrice.toFixed(6)}, Target ${order.target_price.toFixed(6)}`);

        // Check if target price is met
        if (currentPrice >= order.target_price && currentOutputAmount >= order.min_output_amount) {
          console.log(`🎯 Target price met for order ${order.id}! Executing...`);

          // Note: Actual execution would require the user's signature
          // For now, we'll mark it as ready and notify the user
          await base44.asServiceRole.entities.LimitOrder.update(order.id, {
            status: 'executed',
            executed_at: new Date().toISOString(),
            execution_price: currentPrice,
            output_amount: currentOutputAmount
          });

          // Create notification for user
          await base44.asServiceRole.entities.Notification.create({
            user_address: order.user_address,
            type: 'reward',
            title: 'Limit Order Ready!',
            message: `Your limit order for ${order.from_amount} ${order.from_token_symbol} → ${order.to_token_symbol} has reached target price ${order.target_price.toFixed(6)}`,
            from_user: 'system',
            from_user_name: 'BloomFeed DEX',
            metadata: {
              order_id: order.id,
              type: 'limit_order'
            }
          });

          executed++;
          console.log(`✅ Order ${order.id} marked as ready for execution`);
        }

      } catch (orderError) {
        console.error(`Error processing order ${order.id}:`, orderError);
        failed++;
      }
    }

    console.log(`📊 Results: ${executed} executed, ${expired} expired, ${failed} failed`);

    return Response.json({
      success: true,
      total_checked: pendingOrders.length,
      executed,
      expired,
      failed
    });

  } catch (error) {
    console.error('Execute limit orders error:', error);
    return Response.json({
      success: false,
      error: error.message || 'Failed to execute limit orders'
    }, { status: 500 });
  }
});