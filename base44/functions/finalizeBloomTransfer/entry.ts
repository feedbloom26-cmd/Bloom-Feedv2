import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { Connection, Keypair, Transaction } from 'npm:@solana/web3.js@1.95.8';

Deno.serve(async (req) => {
  console.log('🎯 Finalize BLOOM transfer - adding platform signature');
  
  try {
    const body = await req.json();
    
    const { userSignedTransactionBase64 } = body;

    if (!userSignedTransactionBase64) {
      return Response.json({ success: false, error: 'Missing user-signed transaction' }, { status: 400 });
    }

    // Get platform wallet
    const platformWalletPrivateKey = Deno.env.get('PLATFORM_WALLET_PRIVATE_KEY');
    const rpcUrl = Deno.env.get('SOLANA_RPC_URL');
    
    if (!platformWalletPrivateKey || !rpcUrl) {
      return Response.json({ success: false, error: 'Server not configured' }, { status: 500 });
    }

    const privateKeyArray = JSON.parse(platformWalletPrivateKey);
    const platformWallet = Keypair.fromSecretKey(new Uint8Array(privateKeyArray));

    // Deserialize user-signed transaction
    const transactionBuffer = Uint8Array.from(atob(userSignedTransactionBase64), c => c.charCodeAt(0));
    const transaction = Transaction.from(transactionBuffer);
    
    console.log('📝 User signature received, adding platform signature...');

    // Add platform signature (as token authority)
    transaction.partialSign(platformWallet);
    console.log('✅ Platform signature added');

    // Broadcast transaction
    const connection = new Connection(rpcUrl, 'confirmed');

    const signature = await connection.sendRawTransaction(transaction.serialize(), {
      skipPreflight: false,
      preflightCommitment: 'confirmed'
    });

    console.log('📤 Transaction broadcast:', signature);

    // Wait for confirmation
    const confirmation = await connection.confirmTransaction(signature, 'confirmed');

    if (confirmation.value.err) {
      throw new Error('Transaction failed: ' + JSON.stringify(confirmation.value.err));
    }

    console.log('✅ Transaction confirmed');

    return Response.json({
      success: true,
      signature: signature,
      explorer_url: `https://solscan.io/tx/${signature}`,
      network: 'mainnet-beta'
    });

  } catch (error) {
    console.error('💥 Error finalizing transfer:', error);
    return Response.json({ 
      success: false,
      error: error.message,
    }, { status: 500 });
  }
});