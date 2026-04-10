import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    });
  }

  try {
    const base44 = createClientFromRequest(req);
    
    // Fetch all active copy trading bots
    const copyBots = await base44.asServiceRole.entities.CopyTradingBot.filter({
      is_active: true
    });

    console.log(`Found ${copyBots.length} active copy trading bots`);

    const results = {
      checked: copyBots.length,
      copied: 0,
      skipped: 0,
      errors: []
    };

    for (const copyBot of copyBots) {
      try {
        // Get recent trades from the leader bot
        const leaderTrades = await base44.asServiceRole.entities.BotTrade.filter({
          bot_id: copyBot.leader_bot_id,
          status: 'executed'
        }, '-created_date', 10);

        if (leaderTrades.length === 0) {
          results.skipped++;
          continue;
        }

        // Get most recent trade
        const latestTrade = leaderTrades[0];
        
        // Check if we already copied this trade
        const existingCopies = await base44.asServiceRole.entities.BotTrade.filter({
          user_address: copyBot.follower_address,
          strategy_signal: `Copy: ${latestTrade.id}`
        });

        if (existingCopies.length > 0) {
          results.skipped++;
          continue;
        }

        // Check if trade is recent enough (within 5 minutes)
        const tradeTime = new Date(latestTrade.created_date).getTime();
        const now = Date.now();
        if (now - tradeTime > 5 * 60 * 1000) {
          results.skipped++;
          continue;
        }

        // Calculate copy amount
        let copyAmount = latestTrade.from_amount * (copyBot.copy_percentage / 100);
        
        // Apply max trade limit
        if (copyBot.max_trade_amount && copyAmount > copyBot.max_trade_amount) {
          copyAmount = copyBot.max_trade_amount;
        }

        // Check budget
        if (copyBot.budget_used + copyAmount > copyBot.total_budget) {
          copyAmount = copyBot.total_budget - copyBot.budget_used;
          if (copyAmount <= 0) {
            results.skipped++;
            continue;
          }
        }

        // Create copied trade record
        await base44.asServiceRole.entities.BotTrade.create({
          bot_id: copyBot.id,
          bot_name: `Copy: ${copyBot.leader_bot_name}`,
          user_address: copyBot.follower_address,
          trade_type: latestTrade.trade_type,
          from_token_address: latestTrade.from_token_address,
          from_token_symbol: latestTrade.from_token_symbol,
          to_token_address: latestTrade.to_token_address,
          to_token_symbol: latestTrade.to_token_symbol,
          from_amount: copyAmount,
          execution_price: latestTrade.execution_price,
          strategy_signal: `Copy: ${latestTrade.id}`,
          status: 'executed',
          execution_date: new Date().toISOString()
        });

        // Update copy bot stats
        await base44.asServiceRole.entities.CopyTradingBot.update(copyBot.id, {
          budget_used: copyBot.budget_used + copyAmount,
          trades_copied: (copyBot.trades_copied || 0) + 1,
          last_copy_date: new Date().toISOString()
        });

        // Create notification
        await base44.asServiceRole.entities.Notification.create({
          user_address: copyBot.follower_address,
          type: 'copy_trade',
          title: '📋 Trade Copied',
          message: `Copied ${latestTrade.trade_type} from ${copyBot.leader_bot_name}: ${copyAmount.toFixed(4)} ${latestTrade.from_token_symbol}`,
          is_read: false
        });

        results.copied++;

      } catch (error) {
        console.error(`Error copying trade for bot ${copyBot.id}:`, error);
        results.errors.push({
          copy_bot_id: copyBot.id,
          error: error.message
        });
      }
    }

    return Response.json({
      success: true,
      results
    });

  } catch (error) {
    console.error('Copy trade execution error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});