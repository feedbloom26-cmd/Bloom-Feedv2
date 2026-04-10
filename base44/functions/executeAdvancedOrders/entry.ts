import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);

  try {
    // This is a scheduled job endpoint, can be called by cron
    // Fetch all pending advanced orders
    const orders = await base44.asServiceRole.entities.AdvancedOrder.filter({
      status: 'pending'
    });

    const results = {
      checked: orders.length,
      triggered: 0,
      expired: 0,
      errors: []
    };

    for (const order of orders) {
      try {
        // Check if expired
        if (new Date(order.expires_at) < new Date()) {
          await base44.asServiceRole.entities.AdvancedOrder.update(order.id, {
            status: 'expired'
          });
          results.expired++;
          continue;
        }

        // Get current price from Jupiter
        const quoteResponse = await fetch(
          `https://quote-api.jup.ag/v6/quote?inputMint=${order.from_token_address}&outputMint=${order.to_token_address}&amount=1000000&slippageBps=50`
        );
        const quoteData = await quoteResponse.json();

        if (!quoteData.outAmount) {
          console.log(`No quote available for order ${order.id}`);
          continue;
        }

        // Calculate current price
        const currentPrice = parseFloat(quoteData.outAmount) / 1000000;

        // Check if trigger condition is met
        let shouldTrigger = false;
        if (order.trigger_condition === 'below' && currentPrice <= order.trigger_price) {
          shouldTrigger = true;
        } else if (order.trigger_condition === 'above' && currentPrice >= order.trigger_price) {
          shouldTrigger = true;
        }

        if (shouldTrigger) {
          // Mark as triggered
          await base44.asServiceRole.entities.AdvancedOrder.update(order.id, {
            status: 'triggered',
            triggered_at: new Date().toISOString()
          });

          // Create notification
          await base44.asServiceRole.entities.Notification.create({
            user_address: order.user_address,
            type: 'reward',
            title: `${order.order_type === 'stop_loss' ? 'Stop-Loss' : 'Take-Profit'} Order Triggered!`,
            message: `Your ${order.order_type === 'stop_loss' ? 'stop-loss' : 'take-profit'} order for ${order.from_amount} ${order.from_token_symbol} has been triggered at $${currentPrice.toFixed(6)}`,
            action_url: '/dex',
            metadata: {
              order_id: order.id,
              order_type: order.order_type,
              trigger_price: order.trigger_price,
              current_price: currentPrice
            }
          });

          results.triggered++;
        }
      } catch (error) {
        results.errors.push({
          order_id: order.id,
          error: error.message
        });
      }
    }

    return Response.json({
      success: true,
      results
    });
  } catch (error) {
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});