import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { Connection, PublicKey, Transaction, SystemProgram } from 'npm:@solana/web3.js@1.95.8';
import { 
  getAssociatedTokenAddress,
  createAssociatedTokenAccountInstruction,
  createTransferInstruction,
  getAccount,
  TOKEN_PROGRAM_ID
} from 'npm:@solana/spl-token@0.4.9';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { toAddress, amount, tokenMint, password } = await req.json();

    if (!toAddress || !amount || !tokenMint) {
      return Response.json({ success: false, error: 'Missing required parameters' });
    }

    const rpcUrl = Deno.env.get('SOLANA_RPC_URL');
    const connection = new Connection(rpcUrl, 'confirmed');

    // Get user's wallet
    const wallets = await base44.asServiceRole.entities.UserWallet.filter({
      user_email: user.email,
      is_active: true
    });

    if (!wallets || wallets.length === 0) {
      return Response.json({ success: false, error: 'No active wallet found' });
    }

    const wallet = wallets[0];
    const fromPubkey = new PublicKey(wallet.wallet_address);
    const toPubkey = new PublicKey(toAddress);
    const mintPubkey = new PublicKey(tokenMint);

    // Get token accounts
    const fromTokenAccount = await getAssociatedTokenAddress(mintPubkey, fromPubkey);
    const toTokenAccount = await getAssociatedTokenAddress(mintPubkey, toPubkey);

    // Check if recipient token account exists
    let needsTokenAccount = false;
    try {
      await getAccount(connection, toTokenAccount);
    } catch (e) {
      needsTokenAccount = true;
    }

    // Build transaction
    const transaction = new Transaction();

    if (needsTokenAccount) {
      transaction.add(
        createAssociatedTokenAccountInstruction(
          fromPubkey,
          toTokenAccount,
          toPubkey,
          mintPubkey
        )
      );
    }

    // Add transfer instruction
    const decimals = 9; // Default, should be fetched from token metadata
    const transferAmount = Math.floor(amount * Math.pow(10, decimals));

    transaction.add(
      createTransferInstruction(
        fromTokenAccount,
        toTokenAccount,
        fromPubkey,
        transferAmount
      )
    );

    // Get recent blockhash
    const { blockhash } = await connection.getLatestBlockhash('confirmed');
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = fromPubkey;

    // Sign and send transaction (using signTransactionInApp for in-app wallet)
    const serialized = transaction.serialize({ requireAllSignatures: false });
    const base64Tx = btoa(String.fromCharCode(...serialized));

    const signResult = await base44.functions.invoke('signTransactionInApp', {
      transactionBase64: base64Tx,
      password: password,
      sendTransaction: true
    });

    if (!signResult.success) {
      throw new Error(signResult.error || 'Failed to sign transaction');
    }

    return Response.json({
      success: true,
      signature: signResult.signature,
      message: 'SPL token sent successfully'
    });

  } catch (error) {
    console.error('Send SPL token error:', error);
    return Response.json({ 
      success: false, 
      error: error.message || 'Failed to send SPL token' 
    });
  }
});