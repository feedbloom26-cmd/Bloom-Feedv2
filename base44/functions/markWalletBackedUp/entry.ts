import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    });
  }

  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { walletAddress } = await req.json();

    // Get user's wallet
    const wallets = await base44.asServiceRole.entities.UserWallet.filter({
      user_email: user.email,
      wallet_address: walletAddress
    });

    if (wallets.length === 0) {
      return Response.json({ success: false, error: 'Wallet not found' });
    }

    // Mark as backed up
    await base44.asServiceRole.entities.UserWallet.update(wallets[0].id, {
      is_backed_up: true
    });

    return Response.json({
      success: true,
      message: 'Wallet marked as backed up'
    });

  } catch (error) {
    console.error('Mark backup error:', error);
    return Response.json({ 
      success: false, 
      error: error.message || 'Failed to mark wallet as backed up' 
    });
  }
});