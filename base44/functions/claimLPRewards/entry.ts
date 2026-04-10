import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
  try {
    console.log('=== Claim LP Rewards Request ===');
    
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user || !user.wallet_address) {
      return Response.json({ 
        success: false,
        error: 'User not authenticated or wallet not connected' 
      }, { status: 401 });
    }

    const body = await req.json();
    const { position_id } = body;

    console.log('Claim rewards for position:', position_id);

    if (!position_id) {
      return Response.json({
        success: false,
        error: 'Position ID required'
      }, { status: 400 });
    }

    // Get the liquidity position
    const positions = await base44.asServiceRole.entities.LiquidityPosition.filter({
      id: position_id
    });

    if (positions.length === 0) {
      return Response.json({
        success: false,
        error: 'Position not found'
      }, { status: 404 });
    }

    const position = positions[0];

    // Verify ownership
    if (position.user_address !== user.wallet_address) {
      return Response.json({
        success: false,
        error: 'You do not own this position'
      }, { status: 403 });
    }

    if (position.status !== 'active') {
      return Response.json({
        success: false,
        error: 'Position is not active'
      }, { status: 400 });
    }

    // Calculate rewards since last claim
    const now = new Date();
    const lastClaim = new Date(position.last_reward_claim || position.created_date);
    const daysSinceLastClaim = (now - lastClaim) / (1000 * 60 * 60 * 24);

    // Calculate trading fees earned (0.3% of volume * pool share)
    // Simplified: assume daily volume is $100k, LP gets their share of 0.3% fee
    const dailyVolume = 100000;
    const totalFees = dailyVolume * 0.003;
    const userFees = totalFees * (position.pool_share_percentage / 100);
    
    // Split fees between both tokens (50/50)
    const feesA = (userFees / 2) / 120; // Assuming SOL at $120
    const feesB = (userFees / 2) / 0.18; // Assuming BLOOM at $0.18
    
    const totalFeesA = feesA * daysSinceLastClaim;
    const totalFeesB = feesB * daysSinceLastClaim;

    // Calculate BLOOM rewards (additional incentive)
    // Example: 1 $BLOOM per $100 liquidity per day
    const bloomRewardsPerDay = position.initial_value_usd / 100;
    const bloomRewards = bloomRewardsPerDay * daysSinceLastClaim;

    // Update position with earned fees and rewards
    await base44.asServiceRole.entities.LiquidityPosition.update(position_id, {
      fees_earned_a: (position.fees_earned_a || 0) + totalFeesA,
      fees_earned_b: (position.fees_earned_b || 0) + totalFeesB,
      bloom_rewards_earned: (position.bloom_rewards_earned || 0) + bloomRewards,
      last_reward_claim: now.toISOString(),
    });

    // Transfer BLOOM rewards to user immediately
    if (bloomRewards > 0) {
      console.log(`🎁 Transferring ${bloomRewards} $BLOOM rewards...`);
      try {
        await base44.asServiceRole.functions.invoke('transferBloomTokens', {
          to_address: user.wallet_address,
          amount: bloomRewards,
          is_internal: true,
        });
        console.log('✅ Rewards transferred');
      } catch (rewardError) {
        console.warn('⚠️ Reward transfer failed:', rewardError.message);
      }
    }

    console.log('✅ Rewards claimed successfully');

    return Response.json({
      success: true,
      rewards: {
        fees_earned: {
          [position.token_a]: totalFeesA,
          [position.token_b]: totalFeesB,
        },
        bloom_rewards: bloomRewards,
      },
      total_fees_usd: userFees * daysSinceLastClaim,
      days_since_last_claim: daysSinceLastClaim.toFixed(2),
      message: `Successfully claimed rewards! Earned ${totalFeesA.toFixed(4)} ${position.token_a}, ${totalFeesB.toFixed(2)} ${position.token_b}, and ${bloomRewards.toFixed(2)} $BLOOM.`,
    });

  } catch (error) {
    console.error('❌ Claim rewards error:', error);
    return Response.json({ 
      success: false,
      error: error.message || 'Failed to claim rewards' 
    }, { status: 500 });
  }
});