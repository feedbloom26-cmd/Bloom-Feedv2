import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  try {
    const base44 = createClientFromRequest(req);

    // Get all active DCA schedules that are due
    const schedules = await base44.asServiceRole.entities.DCASchedule.list();
    const now = new Date();
    
    const dueSchedules = schedules.filter(s => {
      if (!s.is_active) return false;
      if (s.budget_spent >= s.total_budget) return false;
      if (!s.next_purchase_date) return false;
      
      const nextDate = new Date(s.next_purchase_date);
      return nextDate <= now;
    });

    console.log(`Found ${dueSchedules.length} DCA schedules due for execution`);

    const results = [];

    for (const schedule of dueSchedules) {
      try {
        // Check if we have enough budget
        if ((schedule.budget_spent || 0) + schedule.amount_per_purchase > schedule.total_budget) {
          // Deactivate schedule - budget exhausted
          await base44.asServiceRole.entities.DCASchedule.update(schedule.id, {
            is_active: false
          });
          results.push({
            schedule_id: schedule.id,
            status: 'completed',
            message: 'Budget exhausted'
          });
          continue;
        }

        // Decrypt password (reverse base64 - in production use proper decryption)
        const password = atob(schedule.encrypted_trading_password);

        // Execute the swap using in-app wallet
        const swapResponse = await base44.asServiceRole.functions.invoke('executeBotSwap', {
          user_address: schedule.user_address,
          from_token: schedule.from_token_address,
          to_token: schedule.to_token_address,
          amount: schedule.amount_per_purchase,
          slippage: schedule.slippage_tolerance,
          password: password
        });

        if (swapResponse?.data?.success) {
          // Calculate next purchase date
          const nextDate = new Date(schedule.next_purchase_date);
          switch (schedule.frequency) {
            case 'hourly':
              nextDate.setHours(nextDate.getHours() + 1);
              break;
            case 'daily':
              nextDate.setDate(nextDate.getDate() + 1);
              break;
            case 'weekly':
              nextDate.setDate(nextDate.getDate() + 7);
              break;
            case 'biweekly':
              nextDate.setDate(nextDate.getDate() + 14);
              break;
            case 'monthly':
              nextDate.setMonth(nextDate.getMonth() + 1);
              break;
          }

          const tokensAcquired = swapResponse.data.output_amount || 0;
          const newTotalTokens = (schedule.total_tokens_acquired || 0) + tokensAcquired;
          const newBudgetSpent = (schedule.budget_spent || 0) + schedule.amount_per_purchase;
          const newPurchases = (schedule.purchases_made || 0) + 1;
          const newAveragePrice = newBudgetSpent / newTotalTokens;

          // Update schedule
          await base44.asServiceRole.entities.DCASchedule.update(schedule.id, {
            next_purchase_date: nextDate.toISOString(),
            budget_spent: newBudgetSpent,
            purchases_made: newPurchases,
            total_tokens_acquired: newTotalTokens,
            average_price: newAveragePrice,
            is_active: newBudgetSpent < schedule.total_budget
          });

          results.push({
            schedule_id: schedule.id,
            status: 'success',
            tokens_acquired: tokensAcquired,
            tx_signature: swapResponse.data.signature
          });
        } else {
          results.push({
            schedule_id: schedule.id,
            status: 'failed',
            error: swapResponse?.data?.error || 'Swap failed'
          });
        }
      } catch (error) {
        console.error(`Error executing DCA for schedule ${schedule.id}:`, error);
        results.push({
          schedule_id: schedule.id,
          status: 'error',
          error: error.message
        });
      }
    }

    return Response.json({
      success: true,
      executed: results.length,
      results
    });

  } catch (error) {
    console.error('Execute DCA orders error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});