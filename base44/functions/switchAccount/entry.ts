import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { accountId } = await req.json();

    if (!accountId) {
      return Response.json({ success: false, error: 'Account ID required' });
    }

    // Get all user accounts
    const accounts = await base44.asServiceRole.entities.UserWallet.filter({
      user_email: user.email
    });

    // Find the target account
    const targetAccount = accounts.find(a => a.id === accountId);
    if (!targetAccount) {
      return Response.json({ success: false, error: 'Account not found' });
    }

    // Set all accounts to inactive
    for (const account of accounts) {
      if (account.is_active) {
        await base44.asServiceRole.entities.UserWallet.update(account.id, {
          is_active: false
        });
      }
    }

    // Set target account to active
    await base44.asServiceRole.entities.UserWallet.update(accountId, {
      is_active: true
    });

    // Update user's wallet address
    await base44.auth.updateMe({
      wallet_address: targetAccount.wallet_address
    });

    return Response.json({
      success: true,
      walletAddress: targetAccount.wallet_address,
      message: 'Account switched successfully'
    });

  } catch (error) {
    console.error('Switch account error:', error);
    return Response.json({ 
      success: false, 
      error: error.message || 'Failed to switch account' 
    });
  }
});