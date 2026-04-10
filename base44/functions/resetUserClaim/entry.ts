import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  console.log('🔄 Reset user claim request');
  
  try {
    const base44 = createClientFromRequest(req);
    
    // Get and verify user
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    console.log('Current user state:', {
      email: user.email,
      pending_bloom: user.pending_bloom,
      bloom_balance: user.bloom_balance,
      last_claim_date: user.last_claim_date,
    });

    // For testing: Allow admin to reset any user's claim
    const body = await req.json();
    const { reset_pending, user_email } = body;

    let targetUser = user;
    
    // If admin wants to reset another user
    if (user_email && user.role === 'admin') {
      const users = await base44.asServiceRole.entities.User.filter({ email: user_email });
      if (users.length === 0) {
        return Response.json({ success: false, error: 'User not found' }, { status: 404 });
      }
      targetUser = users[0];
    }

    // Reset options
    const updates = {};
    
    if (reset_pending) {
      // Reset pending_bloom to 0 (useful if stuck)
      updates.pending_bloom = 0;
    }

    // Update user
    if (Object.keys(updates).length > 0) {
      if (user_email && user.role === 'admin') {
        await base44.asServiceRole.entities.User.update(targetUser.id, updates);
      } else {
        await base44.auth.updateMe(updates);
      }
      
      console.log('✅ User claim state reset:', updates);
    }

    return Response.json({
      success: true,
      message: 'Claim state reset successfully',
      previous_state: {
        pending_bloom: targetUser.pending_bloom,
        bloom_balance: targetUser.bloom_balance,
      },
      new_state: updates,
    });

  } catch (error) {
    console.error('💥 Error resetting claim:', error);
    return Response.json({ 
      success: false,
      error: error.message,
    }, { status: 500 });
  }
});