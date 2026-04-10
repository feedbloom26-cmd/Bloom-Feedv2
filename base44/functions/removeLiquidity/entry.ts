import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    console.log('=== Remove Liquidity Request ===');
    
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user) {
      return Response.json({ 
        success: false,
        error: 'User not authenticated' 
      }, { status: 401 });
    }

    const body = await req.json();
    const { position_id, percentage = 100, user_address } = body;
    
    // Use provided user_address or fallback to user.wallet_address
    const walletAddress = user_address || user.wallet_address;

    console.log('Remove liquidity details:', { position_id, percentage });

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
    if (position.user_address !== walletAddress) {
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

    // Calculate amounts to return (including any accumulated fees)
    const removalPercentage = parseFloat(percentage) / 100;
    const returnAmountA = position.amount_a * removalPercentage + (position.fees_earned_a || 0) * removalPercentage;
    const returnAmountB = position.amount_b * removalPercentage + (position.fees_earned_b || 0) * removalPercentage;
    
    // Calculate unclaimed BLOOM rewards
    const unclaimedBloomRewards = position.bloom_rewards_earned || 0;

    // Mock signature
    const signature = `LP_REMOVE_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Update position status
    if (percentage >= 100) {
      // Full withdrawal - mark as removed
      await base44.asServiceRole.entities.LiquidityPosition.update(position_id, {
        status: 'removed',
        withdraw_signature: signature,
      });
    } else {
      // Partial withdrawal - update amounts
      await base44.asServiceRole.entities.LiquidityPosition.update(position_id, {
        amount_a: position.amount_a * (1 - removalPercentage),
        amount_b: position.amount_b * (1 - removalPercentage),
        lp_tokens: position.lp_tokens * (1 - removalPercentage),
        fees_earned_a: (position.fees_earned_a || 0) * (1 - removalPercentage),
        fees_earned_b: (position.fees_earned_b || 0) * (1 - removalPercentage),
        withdraw_signature: signature,
      });
    }

    console.log('✅ Liquidity removed successfully');

    // Transfer unclaimed BLOOM rewards to user
    if (unclaimedBloomRewards > 0) {
      console.log(`🎁 Transferring ${unclaimedBloomRewards} unclaimed $BLOOM rewards...`);
      try {
        await base44.asServiceRole.functions.invoke('transferBloomTokens', {
          to_address: walletAddress,
          amount: unclaimedBloomRewards,
          is_internal: true,
        });
        console.log('✅ Rewards transferred');
      } catch (rewardError) {
        console.warn('⚠️ Reward transfer failed:', rewardError.message);
      }
    }

    return Response.json({
      success: true,
      signature,
      returned_amounts: {
        [position.token_a]: returnAmountA,
        [position.token_b]: returnAmountB,
      },
      bloom_rewards_claimed: unclaimedBloomRewards,
      message: `Successfully removed ${percentage}% of your liquidity! Received ${returnAmountA.toFixed(4)} ${position.token_a} and ${returnAmountB.toFixed(4)} ${position.token_b}${unclaimedBloomRewards > 0 ? ` + ${unclaimedBloomRewards.toFixed(2)} $BLOOM rewards` : ''}.`,
    });

  } catch (error) {
    console.error('❌ Remove liquidity error:', error);
    return Response.json({ 
      success: false,
      error: error.message || 'Failed to remove liquidity' 
    }, { status: 500 });
  }
});