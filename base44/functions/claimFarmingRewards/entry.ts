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

    const { stakeIds } = await req.json();

    if (!stakeIds || !Array.isArray(stakeIds) || stakeIds.length === 0) {
      return Response.json({ 
        success: false, 
        error: 'No stake IDs provided' 
      }, { headers });
    }

    let totalClaimed = 0;
    const claimedStakes = [];

    for (const stakeId of stakeIds) {
      const stakes = await base44.entities.Stake.filter({ id: stakeId });
      const stake = stakes[0];

      if (!stake) {
        console.log(`Stake ${stakeId} not found`);
        continue;
      }

      // Verify ownership
      if (stake.user_address !== (user.wallet_address || user.email)) {
        console.log(`User does not own stake ${stakeId}`);
        continue;
      }

      if (stake.pending_rewards <= 0) {
        console.log(`No pending rewards for stake ${stakeId}`);
        continue;
      }

      // Update stake - move pending to earned and reset pending
      await base44.entities.Stake.update(stakeId, {
        rewards_earned: (stake.rewards_earned || 0) + stake.pending_rewards,
        pending_rewards: 0,
        last_claim_date: new Date().toISOString(),
      });

      totalClaimed += stake.pending_rewards;
      claimedStakes.push({
        stakeId: stakeId,
        amount: stake.pending_rewards,
      });
    }

    if (totalClaimed > 0) {
      // Update user's $BLOOM balance
      const currentUser = await base44.asServiceRole.entities.User.filter({
        email: user.email,
      });

      if (currentUser.length > 0) {
        const bloomBalance = currentUser[0].bloom_balance || 0;
        await base44.asServiceRole.entities.User.update(currentUser[0].id, {
          bloom_balance: bloomBalance + totalClaimed,
        });
      }
    }

    return Response.json({
      success: true,
      totalClaimed: totalClaimed,
      claimedStakes: claimedStakes,
    }, { headers });

  } catch (error) {
    console.error('Claim rewards error:', error);
    return Response.json({
      success: false,
      error: error.message || 'Failed to claim rewards',
    }, { status: 500, headers });
  }
});