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

    // Fetch all farming pools (liquidity positions marked as farming pools)
    const pools = await base44.asServiceRole.entities.LiquidityPosition.filter({
      is_farming_pool: true,
    });

    // Calculate and add APY for each pool
    const farmsWithAPY = pools.map(pool => {
      // APY calculation based on daily reward rate and pool size
      // APY = (daily_reward_rate * 365 * 100) / total_staked
      const dailyRate = pool.daily_reward_rate || 0.1; // Default 0.1 $BLOOM per day per LP
      const totalStaked = pool.total_staked || 1; // Avoid division by zero
      const apy = (dailyRate * 365 * 100) / totalStaked;

      // Calculate TVL if we have token prices
      const tvl = pool.token_a_amount && pool.token_b_amount && pool.token_a_price && pool.token_b_price
        ? (pool.token_a_amount * pool.token_a_price) + (pool.token_b_amount * pool.token_b_price)
        : null;

      return {
        ...pool,
        apy: Math.min(apy, 1000), // Cap at 1000% APY for display
        daily_reward_rate: dailyRate,
        tvl: tvl,
      };
    });

    // Sort by APY descending
    farmsWithAPY.sort((a, b) => b.apy - a.apy);

    return Response.json({
      success: true,
      farms: farmsWithAPY,
    }, { headers });

  } catch (error) {
    console.error('Get farming pools error:', error);
    return Response.json({
      success: false,
      error: error.message || 'Failed to fetch farming pools',
      farms: [],
    }, { status: 500, headers });
  }
});