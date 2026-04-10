import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { accountId, newName } = await req.json();

    if (!accountId || !newName) {
      return Response.json({ success: false, error: 'Account ID and name required' });
    }

    // Verify account belongs to user
    const accounts = await base44.asServiceRole.entities.UserWallet.filter({
      user_email: user.email
    });

    const account = accounts.find(a => a.id === accountId);
    if (!account) {
      return Response.json({ success: false, error: 'Account not found' });
    }

    // Update account name
    await base44.asServiceRole.entities.UserWallet.update(accountId, {
      wallet_name: newName.trim()
    });

    return Response.json({
      success: true,
      message: 'Account renamed successfully'
    });

  } catch (error) {
    console.error('Rename account error:', error);
    return Response.json({ 
      success: false, 
      error: error.message || 'Failed to rename account' 
    });
  }
});