import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  console.log('🔒 Revoke mint authority request received');
  
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      console.error('❌ No authenticated user');
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { mint_address, payment_signature } = body;

    if (!mint_address) {
      return Response.json({ success: false, error: 'mint_address is required' }, { status: 400 });
    }

    // Verify payment ($3 in SOL)
    if (!payment_signature) {
      return Response.json({ success: false, error: 'Payment required. Service fee: $3 in SOL' }, { status: 400 });
    }

    console.log('💰 Verifying payment...');
    const paymentVerification = await base44.functions.invoke('verifyPayment', {
      payment_signature,
      expected_amount_sol: 0.01 // Will be calculated dynamically on frontend
    });

    if (!paymentVerification.data.success) {
      return Response.json({ 
        success: false, 
        error: `Payment verification failed: ${paymentVerification.data.error}` 
      }, { status: 400 });
    }

    console.log('✅ Payment verified:', paymentVerification.data.amount_received, 'SOL');

    console.log('🔑 Mint address:', mint_address);

    const platformWalletPrivateKey = Deno.env.get('PLATFORM_WALLET_PRIVATE_KEY');
    const rpcUrl = Deno.env.get('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';

    if (!platformWalletPrivateKey) {
      return Response.json({ success: false, error: 'Platform wallet not configured' }, { status: 500 });
    }

    // Import Solana libraries
    const web3 = await import('npm:@solana/web3.js@1.95.8');
    const { Connection, Keypair, PublicKey, Transaction } = web3;
    
    const splToken = await import('npm:@solana/spl-token@0.4.9');
    const { createSetAuthorityInstruction, AuthorityType, TOKEN_PROGRAM_ID } = splToken;

    // Connect to Solana
    const connection = new Connection(rpcUrl, 'confirmed');
    
    // Parse platform wallet (current mint authority)
    const secretKey = Uint8Array.from(JSON.parse(platformWalletPrivateKey));
    const payer = Keypair.fromSecretKey(secretKey);
    console.log('✅ Platform wallet (current mint authority):', payer.publicKey.toBase58());

    // Parse mint address
    const mintPublicKey = new PublicKey(mint_address);

    // Check current mint authority
    const mintInfo = await connection.getParsedAccountInfo(mintPublicKey);
    if (!mintInfo.value) {
      return Response.json({ success: false, error: 'Invalid mint address' }, { status: 400 });
    }

    const currentAuthority = mintInfo.value.data.parsed.info.mintAuthority;
    console.log('Current mint authority:', currentAuthority);

    if (!currentAuthority) {
      return Response.json({ 
        success: false, 
        error: 'Mint authority already disabled!' 
      }, { status: 400 });
    }

    if (currentAuthority !== payer.publicKey.toBase58()) {
      return Response.json({ 
        success: false, 
        error: 'Platform wallet is not the mint authority. Cannot revoke.' 
      }, { status: 400 });
    }

    console.log('🔒 Disabling mint authority permanently...');

    // Create instruction to set authority to null (disable)
    const disableAuthorityIx = createSetAuthorityInstruction(
      mintPublicKey,
      payer.publicKey,
      AuthorityType.MintTokens,
      null, // Set to null = permanently disable
      [],
      TOKEN_PROGRAM_ID
    );

    const transaction = new Transaction().add(disableAuthorityIx);
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('finalized');
    transaction.recentBlockhash = blockhash;
    transaction.lastValidBlockHeight = lastValidBlockHeight;
    transaction.feePayer = payer.publicKey;
    transaction.sign(payer);

    const signature = await connection.sendRawTransaction(transaction.serialize(), {
      skipPreflight: false,
      preflightCommitment: 'confirmed',
    });

    console.log('📤 Transaction sent:', signature);

    // Wait for confirmation with polling
    let confirmed = false;
    let attempts = 0;
    const maxAttempts = 60;
    
    while (!confirmed && attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      attempts++;
      
      try {
        const status = await connection.getSignatureStatus(signature);
        if (status?.value?.confirmationStatus === 'confirmed' || 
            status?.value?.confirmationStatus === 'finalized') {
          confirmed = true;
          console.log(`✅ Transaction confirmed after ${attempts} seconds`);
        } else if (status?.value?.err) {
          throw new Error(`Transaction failed: ${JSON.stringify(status.value.err)}`);
        }
      } catch (e) {
        if (e.message.includes('Transaction failed')) throw e;
        console.log(`⏳ Still waiting... (${attempts}s)`);
      }
    }

    if (!confirmed) {
      throw new Error(`Transaction confirmation timeout after ${maxAttempts}s. Signature: ${signature}`);
    }

    console.log('✅ Mint authority permanently disabled!');

    return Response.json({
      success: true,
      mint_address: mint_address,
      signature: signature,
      explorer_url: `https://solscan.io/token/${mint_address}?cluster=mainnet-beta`,
      message: '✅ Mint authority permanently disabled. Supply is now FIXED FOREVER.'
    });

  } catch (error) {
    console.error('💥 Error:', error);
    console.error('Error name:', error.name);
    console.error('Error stack:', error.stack);
    return Response.json({
      success: false,
      error: error.message || 'Unknown error occurred',
      details: error.toString(),
      stack: error.stack
    }, { status: 500 });
  }
});