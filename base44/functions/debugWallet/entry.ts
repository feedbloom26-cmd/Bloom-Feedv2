import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    // Create authenticated client
    const base44 = createClientFromRequest(req);
    
    // Authenticate user
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ 
        success: false, 
        error: 'You must be logged in' 
      });
    }

    const { action } = await req.json();

    // Check what wallets exist
    const wallets = await base44.asServiceRole.entities.UserWallet.filter({
      user_email: user.email
    });

    console.log('Found wallets for user:', user.email, wallets);

    if (action === 'delete_all') {
      // Delete all wallets for this user
      for (const wallet of wallets) {
        await base44.asServiceRole.entities.UserWallet.delete(wallet.id);
      }

      // Clear wallet address from user profile
      await base44.auth.updateMe({
        wallet_address: null,
        has_in_app_wallet: false
      });

      return Response.json({
        success: true,
        message: `Deleted ${wallets.length} wallet(s)`,
        deletedWallets: wallets.map(w => ({
          id: w.id,
          address: w.wallet_address,
          name: w.wallet_name
        }))
      });
    }

    // Just return info
    return Response.json({
      success: true,
      userEmail: user.email,
      userWalletAddress: user.wallet_address,
      hasInAppWallet: user.has_in_app_wallet,
      walletRecords: wallets.map(w => ({
        id: w.id,
        address: w.wallet_address,
        name: w.wallet_name,
        isActive: w.is_active,
        accountIndex: w.account_index,
        isBackedUp: w.is_backed_up
      }))
    });

  } catch (error) {
    console.error('Debug wallet error:', error);
    return Response.json({ 
      success: false, 
      error: error.message 
    });
  }
});