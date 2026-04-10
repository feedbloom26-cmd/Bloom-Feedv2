import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';
import { Connection } from 'npm:@solana/web3.js@1.87.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user || !user.wallet_address) {
      return Response.json({ error: 'User not authenticated' }, { status: 401 });
    }

    const { signed_transaction, nft_id } = await req.json();

    if (!signed_transaction) {
      return Response.json({ error: 'Missing signed_transaction' }, { status: 400 });
    }

    // Connect to Solana
    const rpcUrl = Deno.env.get('SOLANA_RPC_URL');
    const connection = new Connection(rpcUrl, 'confirmed');

    console.log('Sending signed transaction to Solana...');

    // Convert array back to Uint8Array
    const transactionBuffer = new Uint8Array(signed_transaction);

    // Send the signed transaction
    const signature = await connection.sendRawTransaction(transactionBuffer, {
      skipPreflight: false,
      preflightCommitment: 'confirmed',
    });

    console.log('Transaction sent! Signature:', signature);

    // Wait for confirmation
    const confirmation = await connection.confirmTransaction(signature, 'confirmed');

    if (confirmation.value.err) {
      throw new Error('Transaction failed: ' + JSON.stringify(confirmation.value.err));
    }

    console.log('Transaction confirmed!');

    return Response.json({
      success: true,
      signature,
      message: 'Transaction sent and confirmed successfully',
    });

  } catch (error) {
    console.error('Error sending transaction:', error);
    return Response.json({ 
      error: 'Failed to send transaction', 
      details: error.message 
    }, { status: 500 });
  }
});