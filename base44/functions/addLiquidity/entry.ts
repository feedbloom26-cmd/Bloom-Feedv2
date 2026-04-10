import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    console.log('=== Add Liquidity Request ===');
    
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user) {
      return Response.json({ 
        success: false,
        error: 'User not authenticated' 
      }, { status: 401 });
    }

    const body = await req.json();
    const { 
      pool_name = "SOL-BLOOM",
      token_a,
      token_b,
      amount_a,
      amount_b,
      user_address 
    } = body;

    console.log('Add liquidity details:', {
      pool_name,
      token_a,
      token_b,
      amount_a,
      amount_b,
      user_address
    });

    // Validate amounts
    if (!amount_a || !amount_b || amount_a <= 0 || amount_b <= 0) {
      return Response.json({
        success: false,
        error: 'Invalid token amounts'
      }, { status: 400 });
    }

    // Calculate LP tokens (simplified: geometric mean of amounts)
    const lpTokens = Math.sqrt(amount_a * amount_b);
    
    // Get total pool liquidity to calculate share percentage
    const allPositions = await base44.asServiceRole.entities.LiquidityPosition.filter({
      pool_name,
      status: 'active'
    });
    
    const totalLpTokens = allPositions.reduce((sum, pos) => sum + (pos.lp_tokens || 0), 0);
    const poolSharePercentage = totalLpTokens > 0 
      ? (lpTokens / (totalLpTokens + lpTokens)) * 100 
      : 100;

    // Calculate initial USD value (assuming 1 SOL = $120, 1 BLOOM = $0.18)
    const tokenPrices = {
      'SOL': 120,
      'BLOOM': 0.18,
      'USDC': 1
    };
    
    const valueA = amount_a * (tokenPrices[token_a] || 0);
    const valueB = amount_b * (tokenPrices[token_b] || 0);
    const initialValueUsd = valueA + valueB;

    // APY calculation (0.3% trading fee * daily volume / TVL * 365)
    // Simplified: 45% APY for example
    const apy = 45.2;

    // Mock signature (in production, this would be from blockchain)
    const signature = `LP_ADD_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Create liquidity position
    const position = await base44.asServiceRole.entities.LiquidityPosition.create({
      user_address,
      user_name: user.full_name || 'Anonymous',
      pool_name,
      token_a,
      token_b,
      amount_a: parseFloat(amount_a),
      amount_b: parseFloat(amount_b),
      lp_tokens: lpTokens,
      pool_share_percentage: poolSharePercentage,
      initial_value_usd: initialValueUsd,
      fees_earned_a: 0,
      fees_earned_b: 0,
      bloom_rewards_earned: 0,
      status: 'active',
      deposit_signature: signature,
      apy,
      last_reward_claim: new Date().toISOString(),
    });

    console.log('✅ Liquidity added successfully:', position.id);

    // Reward user with 10 $BLOOM for providing liquidity
    console.log('🎁 Rewarding 10 $BLOOM for adding liquidity...');
    try {
      await base44.asServiceRole.functions.invoke('transferBloomTokens', {
        to_address: user_address,
        amount: 10,
        is_internal: true,
      });
      console.log('✅ Reward sent');
    } catch (rewardError) {
      console.warn('⚠️ Reward failed (non-critical):', rewardError.message);
    }

    return Response.json({
      success: true,
      position,
      signature,
      lp_tokens: lpTokens,
      pool_share_percentage: poolSharePercentage.toFixed(4),
      initial_value_usd: initialValueUsd.toFixed(2),
      apy,
      message: `Successfully added liquidity! You received ${lpTokens.toFixed(4)} LP tokens representing ${poolSharePercentage.toFixed(4)}% of the pool.`,
    });

  } catch (error) {
    console.error('❌ Add liquidity error:', error);
    return Response.json({ 
      success: false,
      error: error.message || 'Failed to add liquidity' 
    }, { status: 500 });
  }
});