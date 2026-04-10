import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

// This function should be called periodically (e.g., every hour) to update pending rewards
// It can be triggered via a cron job or scheduled task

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

  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    const base44 = createClientFromRequest(req);

    // Get all active stakes
    const stakes = await base44.asServiceRole.entities.Stake.list();

    let updatedCount = 0;

    for (const stake of stakes) {
      // Get the farming pool details
      const pools = await base44.asServiceRole.entities.LiquidityPosition.filter({ 
        id: stake.pool_id 
      });
      
      if (pools.length === 0) continue;
      const pool = pools[0];

      // Calculate time since last update (in days)
      const lastUpdate = new Date(stake.last_update_date || stake.stake_date);
      const now = new Date();
      const daysSinceUpdate = (now - lastUpdate) / (1000 * 60 * 60 * 24);

      if (daysSinceUpdate < 0.01) continue; // Skip if less than ~15 minutes

      // Calculate new rewards
      // rewards = stake_amount * daily_reward_rate * days_since_update
      const dailyRate = pool.daily_reward_rate || 0.1;
      const newRewards = stake.amount * dailyRate * daysSinceUpdate;

      if (newRewards > 0) {
        // Update stake with new pending rewards
        await base44.asServiceRole.entities.Stake.update(stake.id, {
          pending_rewards: (stake.pending_rewards || 0) + newRewards,
          last_update_date: now.toISOString(),
        });
        updatedCount++;
      }
    }

    return Response.json({
      success: true,
      updatedStakes: updatedCount,
      message: `Updated rewards for ${updatedCount} stakes`,
    }, { headers });

  } catch (error) {
    console.error('Update farming rewards error:', error);
    return Response.json({
      success: false,
      error: error.message || 'Failed to update farming rewards',
    }, { status: 500, headers });
  }
});