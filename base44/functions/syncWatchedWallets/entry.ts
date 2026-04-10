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

  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    const { wallet_addresses } = await req.json();

    // Get portfolio data
    const portfolioResponse = await base44.functions.invoke('getMultiWalletPortfolio', {
      wallet_addresses
    });

    if (!portfolioResponse?.data?.success) {
      throw new Error('Failed to fetch portfolio data');
    }

    const portfolioData = portfolioResponse.data;

    // Update each watched wallet with latest data
    const wallets = await base44.entities.WatchedWallet.filter({
      user_address: user.wallet_address
    });

    for (const wallet of wallets) {
      const walletData = portfolioData.wallets.find(
        w => w.address === wallet.watched_wallet_address
      );

      if (walletData) {
        await base44.entities.WatchedWallet.update(wallet.id, {
          last_synced: new Date().toISOString(),
          cached_sol_balance: walletData.sol_balance,
          cached_total_value_usd: walletData.total_value_usd
        });
      }
    }

    return Response.json({
      success: true,
      synced: wallets.length,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Sync watched wallets error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});