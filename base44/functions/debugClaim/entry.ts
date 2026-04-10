import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { Connection, PublicKey } from 'npm:@solana/web3.js@1.95.8';
import { getAssociatedTokenAddress, getAccount, TOKEN_PROGRAM_ID } from 'npm:@solana/spl-token@0.4.9';

Deno.serve(async (req) => {
  console.log('🔍 Debug claim setup');
  
  try {
    const base44 = createClientFromRequest(req);
    
    // Get and verify user
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    // Get configuration
    const bloomMintAddress = Deno.env.get('BLOOM_TOKEN_MINT_ADDRESS');
    const bloomDecimals = parseInt(Deno.env.get('BLOOM_TOKEN_DECIMALS') || '9');
    const rpcUrl = Deno.env.get('SOLANA_RPC_URL');
    const platformWalletPrivateKey = Deno.env.get('PLATFORM_WALLET_PRIVATE_KEY');
    
    const configStatus = {
      bloomMintAddress: bloomMintAddress ? '✅ Set' : '❌ Missing',
      bloomDecimals: bloomDecimals,
      rpcUrl: rpcUrl ? '✅ Set' : '❌ Missing',
      platformWalletPrivateKey: platformWalletPrivateKey ? '✅ Set' : '❌ Missing',
    };

    console.log('Config status:', configStatus);

    if (!bloomMintAddress || !rpcUrl || !platformWalletPrivateKey) {
      return Response.json({ 
        success: false, 
        error: 'Missing configuration',
        config: configStatus,
      }, { status: 500 });
    }

    // Parse platform wallet
    const privateKeyArray = JSON.parse(platformWalletPrivateKey);
    const connection = new Connection(rpcUrl, 'confirmed');
    
    // Get platform wallet public key
    const platformPublicKey = new PublicKey(
      // Derive public key from first 32 bytes of private key
      Array.from(new Uint8Array(privateKeyArray).slice(32, 64))
    );

    const bloomMint = new PublicKey(bloomMintAddress);
    
    // Check platform token account
    const platformTokenAccount = await getAssociatedTokenAddress(
      bloomMint,
      platformPublicKey,
      false,
      TOKEN_PROGRAM_ID
    );

    let platformBalance = null;
    let platformAccountExists = false;
    
    try {
      const accountInfo = await getAccount(connection, platformTokenAccount, 'confirmed', TOKEN_PROGRAM_ID);
      platformBalance = Number(accountInfo.amount) / Math.pow(10, bloomDecimals);
      platformAccountExists = true;
    } catch (error) {
      console.error('Platform token account error:', error.message);
    }

    // Check user wallet if provided
    let userTokenAccountExists = false;
    let userTokenBalance = null;

    if (user.wallet_address) {
      try {
        const recipientPublicKey = new PublicKey(user.wallet_address);
        const recipientTokenAccount = await getAssociatedTokenAddress(
          bloomMint,
          recipientPublicKey,
          false,
          TOKEN_PROGRAM_ID
        );

        const accountInfo = await getAccount(connection, recipientTokenAccount, 'confirmed', TOKEN_PROGRAM_ID);
        userTokenBalance = Number(accountInfo.amount) / Math.pow(10, bloomDecimals);
        userTokenAccountExists = true;
      } catch (error) {
        console.log('User token account not found (will be created on first claim)');
      }
    }

    // Check RPC health
    let rpcHealth = 'Unknown';
    try {
      const slot = await connection.getSlot();
      rpcHealth = slot > 0 ? '✅ Healthy' : '⚠️ Stale';
    } catch (error) {
      rpcHealth = '❌ Failed: ' + error.message;
    }

    return Response.json({
      success: true,
      debug_info: {
        config: configStatus,
        rpc_health: rpcHealth,
        platform_wallet: {
          address: platformPublicKey.toString(),
          token_account: platformTokenAccount.toString(),
          token_account_exists: platformAccountExists,
          bloom_balance: platformBalance,
        },
        user_wallet: {
          address: user.wallet_address || 'Not set',
          token_account_exists: userTokenAccountExists,
          bloom_balance: userTokenBalance,
          pending_bloom: user.pending_bloom || 0,
          bloom_balance_db: user.bloom_balance || 0,
        },
        bloom_token: {
          mint: bloomMintAddress,
          decimals: bloomDecimals,
        },
      },
    });

  } catch (error) {
    console.error('💥 Debug error:', error);
    return Response.json({ 
      success: false,
      error: error.message,
      stack: error.stack,
    }, { status: 500 });
  }
});