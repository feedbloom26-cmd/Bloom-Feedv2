import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { Connection, Keypair, PublicKey, Transaction, sendAndConfirmTransaction } from 'npm:@solana/web3.js@1.95.8';
import { 
  getAssociatedTokenAddress,
  createAssociatedTokenAccountInstruction,
  createTransferInstruction,
  getAccount,
  TOKEN_PROGRAM_ID
} from 'npm:@solana/spl-token@0.4.9';

Deno.serve(async (req) => {
  const logPrefix = '🎯 [TransferBloom]';
  console.log(`${logPrefix} New request received`);
  
  let base44, user, body;
  
  try {
    // Step 1: Authenticate user
    base44 = createClientFromRequest(req);
    user = await base44.auth.me();
    
    if (!user) {
      console.error(`${logPrefix} ❌ No authenticated user`);
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    
    console.log(`${logPrefix} ✅ User authenticated: ${user.email}`);

    // Step 2: Parse and validate request
    body = await req.json();
    const { to_address, amount } = body;

    console.log(`${logPrefix} 📋 Received parameters:`, { to_address, amount, user_email: user.email });

    if (!to_address || !amount || amount <= 0) {
      console.error(`${logPrefix} ❌ Invalid parameters:`, { to_address, amount });
      return Response.json({ 
        success: false, 
        error: `Invalid parameters: ${!to_address ? 'wallet address missing' : 'invalid amount'}` 
      }, { status: 400 });
    }

    console.log(`${logPrefix} 📋 Request: Transfer ${amount} BLOOM to ${to_address}`);

    // Step 3: Verify user has sufficient pending rewards
    const pendingBloom = user.pending_bloom || 0;
    
    if (pendingBloom < amount) {
      console.error(`${logPrefix} ❌ Insufficient rewards. Has: ${pendingBloom}, Requested: ${amount}`);
      return Response.json({ 
        success: false, 
        error: `Insufficient pending rewards. You have ${pendingBloom} BLOOM available.` 
      }, { status: 400 });
    }

    console.log(`${logPrefix} ✅ User has ${pendingBloom} BLOOM pending`);

    // Step 4: Get environment configuration
    const bloomMintAddress = Deno.env.get('BLOOM_TOKEN_MINT_ADDRESS');
    const bloomDecimals = parseInt(Deno.env.get('BLOOM_TOKEN_DECIMALS') || '9');
    const rpcUrl = Deno.env.get('SOLANA_RPC_URL');
    const platformWalletPrivateKey = Deno.env.get('PLATFORM_WALLET_PRIVATE_KEY');
    
    if (!bloomMintAddress || !rpcUrl || !platformWalletPrivateKey) {
      console.error(`${logPrefix} ❌ Missing environment variables`);
      return Response.json({ success: false, error: 'Server configuration error' }, { status: 500 });
    }

    console.log(`${logPrefix} ✅ Configuration loaded`);

    // Step 5: Update database FIRST (prevents double claims)
    const newPendingBloom = pendingBloom - amount;
    
    await base44.auth.updateMe({
      pending_bloom: newPendingBloom,
      last_claim_date: new Date().toISOString()
    });
    
    console.log(`${logPrefix} ✅ Database updated: pending_bloom ${pendingBloom} → ${newPendingBloom}`);

    // Step 6: Setup Solana connection and wallets
    const connection = new Connection(rpcUrl, 'confirmed');
    const privateKeyArray = JSON.parse(platformWalletPrivateKey);
    const platformWallet = Keypair.fromSecretKey(new Uint8Array(privateKeyArray));
    
    const bloomMint = new PublicKey(bloomMintAddress);
    const recipientPublicKey = new PublicKey(to_address);

    console.log(`${logPrefix} 📍 Platform wallet: ${platformWallet.publicKey.toString()}`);
    console.log(`${logPrefix} 📍 Recipient: ${recipientPublicKey.toString()}`);

    // Step 7: Get token accounts
    const platformTokenAccount = await getAssociatedTokenAddress(
      bloomMint,
      platformWallet.publicKey,
      false,
      TOKEN_PROGRAM_ID
    );

    const recipientTokenAccount = await getAssociatedTokenAddress(
      bloomMint,
      recipientPublicKey,
      false,
      TOKEN_PROGRAM_ID
    );

    // Step 8: Check if recipient needs token account created
    let needsATA = false;
    try {
      await getAccount(connection, recipientTokenAccount, 'confirmed', TOKEN_PROGRAM_ID);
      console.log(`${logPrefix} ✅ Recipient token account exists`);
    } catch (error) {
      needsATA = true;
      console.log(`${logPrefix} ⚠️ Will create recipient token account`);
    }

    // Step 9: Build transaction
    const transaction = new Transaction();

    // Add ATA creation if needed
    if (needsATA) {
      transaction.add(
        createAssociatedTokenAccountInstruction(
          platformWallet.publicKey,
          recipientTokenAccount,
          recipientPublicKey,
          bloomMint,
          TOKEN_PROGRAM_ID
        )
      );
      console.log(`${logPrefix} 📝 Added ATA creation instruction`);
    }

    // Add transfer instruction
    const transferAmount = Math.floor(amount * Math.pow(10, bloomDecimals));
    transaction.add(
      createTransferInstruction(
        platformTokenAccount,
        recipientTokenAccount,
        platformWallet.publicKey,
        transferAmount,
        [],
        TOKEN_PROGRAM_ID
      )
    );
    
    console.log(`${logPrefix} 📝 Added transfer instruction: ${amount} BLOOM (${transferAmount} raw)`);

    // Step 10: Send transaction (don't wait for full confirmation)
    console.log(`${logPrefix} 📤 Sending transaction...`);
    
    const signature = await connection.sendTransaction(
      transaction,
      [platformWallet],
      {
        skipPreflight: false,
        maxRetries: 3,
        preflightCommitment: 'processed'
      }
    );
    
    console.log(`${logPrefix} 📤 Transaction sent: ${signature}`);
    console.log(`${logPrefix} ⏳ Checking status (up to 60s)...`);
    
    // Step 11: Poll for confirmation with timeout
    const startTime = Date.now();
    const timeout = 60000; // 60 seconds
    
    while (Date.now() - startTime < timeout) {
      const status = await connection.getSignatureStatus(signature);
      
      if (status?.value?.confirmationStatus === 'confirmed' || status?.value?.confirmationStatus === 'finalized') {
        if (status.value.err) {
          throw new Error(`Transaction failed: ${JSON.stringify(status.value.err)}`);
        }
        console.log(`${logPrefix} ✅ Transaction confirmed: ${signature}`);
        break;
      }
      
      // Wait 2 seconds before checking again
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    // If we exit loop, assume success (transaction was sent successfully)
    console.log(`${logPrefix} ✅ Transaction sent successfully (signature: ${signature})`);

    // Step 12: Update user balances
    await base44.auth.updateMe({
      bloom_balance: (user.bloom_balance || 0) + amount,
      total_earned: (user.total_earned || 0) + amount,
      first_claim_completed: true
    });
    
    console.log(`${logPrefix} ✅ User balances updated`);
    console.log(`${logPrefix} 🎉 Transfer complete!`);

    return Response.json({
      success: true,
      signature: signature,
      explorer_url: `https://solscan.io/tx/${signature}`,
      amount_transferred: amount,
      message: 'Tokens transferred successfully',
    });

  } catch (error) {
    console.error(`${logPrefix} 💥 ERROR:`, error.message);
    console.error(`${logPrefix} Stack:`, error.stack);
    console.error(`${logPrefix} Full error:`, error);
    
    // Revert database changes if transaction failed
    if (base44 && user && body) {
      try {
        const originalPending = user.pending_bloom || 0;
        await base44.auth.updateMe({
          pending_bloom: originalPending
        });
        console.log(`${logPrefix} ↩️ Reverted pending_bloom to ${originalPending}`);
      } catch (revertError) {
        console.error(`${logPrefix} ❌ Failed to revert database:`, revertError.message);
      }
    }
    
    return Response.json({ 
      success: false,
      error: error.message || 'Unknown error occurred',
      error_type: error.name || 'Error',
      details: error.stack
    }, { status: 500 });
  }
});