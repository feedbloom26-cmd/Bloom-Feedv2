import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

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
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401, headers });
    }

    const { poolId, amount } = await req.json();

    if (!poolId || !amount || amount <= 0) {
      return Response.json({ 
        success: false, 
        error: 'Invalid pool ID or amount' 
      }, { headers });
    }

    // Get the farming pool details
    const pools = await base44.asServiceRole.entities.LiquidityPosition.filter({ 
      id: poolId,
      is_farming_pool: true 
    });
    
    const pool = pools[0];
    if (!pool) {
      return Response.json({ 
        success: false, 
        error: 'Farming pool not found' 
      }, { headers });
    }

    // Calculate unlock date if there's a lock period
    let unlockDate = null;
    if (pool.lock_duration_days && pool.lock_duration_days > 0) {
      const unlock = new Date();
      unlock.setDate(unlock.getDate() + pool.lock_duration_days);
      unlockDate = unlock.toISOString();
    }

    // Check if user already has a stake in this pool
    const existingStakes = await base44.entities.Stake.filter({
      user_address: user.wallet_address || user.email,
      pool_id: poolId,
    });

    let stake;
    if (existingStakes.length > 0) {
      // Update existing stake
      stake = existingStakes[0];
      await base44.entities.Stake.update(stake.id, {
        amount: stake.amount + amount,
        last_update_date: new Date().toISOString(),
      });
    } else {
      // Create new stake
      stake = await base44.entities.Stake.create({
        user_address: user.wallet_address || user.email,
        user_name: user.full_name,
        pool_id: poolId,
        pool_name: pool.pool_name || pool.token_pair,
        amount: amount,
        stake_date: new Date().toISOString(),
        last_update_date: new Date().toISOString(),
        rewards_earned: 0,
        pending_rewards: 0,
        is_locked: (pool.lock_duration_days || 0) > 0,
        unlock_date: unlockDate,
      });
    }

    // Update pool stats
    await base44.asServiceRole.entities.LiquidityPosition.update(poolId, {
      total_staked: (pool.total_staked || 0) + amount,
      staker_count: existingStakes.length > 0 ? pool.staker_count : (pool.staker_count || 0) + 1,
    });

    return Response.json({
      success: true,
      stake: stake,
    }, { headers });

  } catch (error) {
    console.error('Stake error:', error);
    return Response.json({
      success: false,
      error: error.message || 'Failed to stake LP tokens',
    }, { status: 500, headers });
  }
});