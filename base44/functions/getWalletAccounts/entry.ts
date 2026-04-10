import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    // Get all wallet accounts for this user
    const accounts = await base44.asServiceRole.entities.UserWallet.filter({
      user_email: user.email
    });

    // Sort by account index
    accounts.sort((a, b) => (a.account_index || 0) - (b.account_index || 0));

    return Response.json({
      success: true,
      accounts: accounts
    });

  } catch (error) {
    console.error('Get accounts error:', error);
    return Response.json({ 
      success: false, 
      error: error.message || 'Failed to get accounts' 
    });
  }
});