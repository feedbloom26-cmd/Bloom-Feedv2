import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { payment_signature, expected_amount_sol } = body;

    if (!payment_signature) {
      return Response.json({ success: false, error: 'Payment signature required' }, { status: 400 });
    }

    const rpcUrl = Deno.env.get('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';
    const platformFeeWallet = Deno.env.get('PLATFORM_FEE_WALLET');

    if (!platformFeeWallet) {
      return Response.json({ success: false, error: 'Platform fee wallet not configured' }, { status: 500 });
    }

    // Import Solana
    const web3 = await import('npm:@solana/web3.js@1.95.8');
    const { Connection, PublicKey, LAMPORTS_PER_SOL } = web3;

    const connection = new Connection(rpcUrl, 'confirmed');

    // Fetch transaction
    const tx = await connection.getTransaction(payment_signature, {
      maxSupportedTransactionVersion: 0,
      commitment: 'confirmed'
    });

    if (!tx) {
      return Response.json({ success: false, error: 'Payment transaction not found' }, { status: 400 });
    }

    if (tx.meta?.err) {
      return Response.json({ success: false, error: 'Payment transaction failed' }, { status: 400 });
    }

    // Verify payment went to platform wallet
    const feeWalletPubkey = new PublicKey(platformFeeWallet);
    const postBalances = tx.meta?.postBalances || [];
    const preBalances = tx.meta?.preBalances || [];
    const accountKeys = tx.transaction.message.getAccountKeys().staticAccountKeys;

    let feeWalletIndex = -1;
    for (let i = 0; i < accountKeys.length; i++) {
      if (accountKeys[i].equals(feeWalletPubkey)) {
        feeWalletIndex = i;
        break;
      }
    }

    if (feeWalletIndex === -1) {
      return Response.json({ success: false, error: 'Payment did not go to platform wallet' }, { status: 400 });
    }

    const amountReceived = (postBalances[feeWalletIndex] - preBalances[feeWalletIndex]) / LAMPORTS_PER_SOL;
    const expectedAmount = expected_amount_sol || 0;

    // Allow 1% tolerance for gas fees
    if (amountReceived < expectedAmount * 0.99) {
      return Response.json({ 
        success: false, 
        error: `Insufficient payment. Expected ${expectedAmount} SOL, received ${amountReceived} SOL` 
      }, { status: 400 });
    }

    return Response.json({
      success: true,
      amount_received: amountReceived,
      verified: true
    });

  } catch (error) {
    console.error('Payment verification error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});