import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { Connection, PublicKey } from 'npm:@solana/web3.js@1.87.6';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      }
    });
  }

  try {
    const base44 = createClientFromRequest(req);
    
    const isAuth = await base44.auth.isAuthenticated();
    if (!isAuth) {
      return Response.json({ success: false, error: 'Unauthorized', hasWallet: false }, { status: 401 });
    }
    
    let user = null;
    try {
      user = await base44.auth.me();
    } catch (e) {
      console.log('Could not get user details');
      return Response.json({ success: false, error: 'Could not get user', hasWallet: false }, { status: 401 });
    }
    
    if (!user?.email) {
      return Response.json({ success: false, error: 'User email not found', hasWallet: false }, { status: 401 });
    }

    // Get user's wallet
    console.log(`Looking for wallet for user: ${user.email}`);
    const wallets = await base44.asServiceRole.entities.UserWallet.filter({
      user_email: user.email
    });
    
    console.log(`Found ${wallets?.length || 0} wallets for user`);

    if (!wallets || wallets.length === 0) {
      return Response.json({ 
        success: false, 
        error: 'No in-app wallet found',
        hasWallet: false
      });
    }

    const wallet = wallets[0];
    const RPC_URL = Deno.env.get("SOLANA_RPC_URL") || "https://api.mainnet-beta.solana.com";
    const connection = new Connection(RPC_URL, 'confirmed');

    // Get SOL balance
    const publicKey = new PublicKey(wallet.wallet_address);
    const solBalance = await connection.getBalance(publicKey);
    const solBalanceFormatted = solBalance / 1e9;

    // Get BLOOM token balance
    const BLOOM_MINT = Deno.env.get("BLOOM_TOKEN_MINT_ADDRESS");
    let bloomBalance = 0;

    if (BLOOM_MINT) {
      try {
        const tokenAccounts = await connection.getParsedTokenAccountsByOwner(
          publicKey,
          { mint: new PublicKey(BLOOM_MINT) }
        );

        if (tokenAccounts.value.length > 0) {
          const tokenAmount = tokenAccounts.value[0].account.data.parsed.info.tokenAmount;
          bloomBalance = parseFloat(tokenAmount.uiAmount || 0);
        }
      } catch (err) {
        console.error('Error fetching BLOOM balance:', err);
      }
    }

    return Response.json({
      success: true,
      hasWallet: true,
      walletAddress: wallet.wallet_address,
      walletName: wallet.wallet_name,
      isBackedUp: wallet.is_backed_up,
      solBalance: solBalanceFormatted,
      bloomBalance: bloomBalance
    });

  } catch (error) {
    console.error('❌ Get balance error:', error.message || error);
    return Response.json({ 
      success: false, 
      error: error.message || 'Failed to get balance',
      hasWallet: false
    }, {
      status: 500,
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  }
});