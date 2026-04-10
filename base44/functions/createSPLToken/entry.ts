import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  console.log('🚀 Token creation request received');
  
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      console.error('❌ No authenticated user');
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    console.log('✅ User authenticated:', user.email);

    const body = await req.json();
    console.log('📦 Request body:', JSON.stringify(body, null, 2));

    const {
      token_name,
      token_symbol,
      decimals = 9,
      initial_supply,
      description,
      logo_uri,
      disable_mint_authority = false,
      creator_wallet,
      payment_signature
    } = body;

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

    // Validation
    if (!token_name || !token_symbol || !initial_supply || !creator_wallet) {
      const error = 'Missing required fields: token_name, token_symbol, initial_supply, creator_wallet';
      console.error('❌', error);
      return Response.json({ success: false, error }, { status: 400 });
    }

    if (initial_supply <= 0) {
      const error = 'Initial supply must be greater than 0';
      console.error('❌', error);
      return Response.json({ success: false, error }, { status: 400 });
    }

    if (decimals < 0 || decimals > 9) {
      const error = 'Decimals must be between 0 and 9';
      console.error('❌', error);
      return Response.json({ success: false, error }, { status: 400 });
    }

    console.log('✅ Validation passed');

    // Check environment variables
    const platformWalletPrivateKey = Deno.env.get('PLATFORM_WALLET_PRIVATE_KEY');
    const rpcUrl = Deno.env.get('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';

    console.log('🔑 RPC URL:', rpcUrl);
    console.log('🔑 Platform wallet key exists:', !!platformWalletPrivateKey);

    if (!platformWalletPrivateKey) {
      const error = 'Platform wallet not configured.';
      console.error('❌', error);
      return Response.json({ success: false, error }, { status: 500 });
    }

    // Import Solana libraries
    console.log('📚 Importing Solana libraries...');
    const web3 = await import('npm:@solana/web3.js@1.95.8');
    const {
      Connection,
      Keypair,
      PublicKey,
      SystemProgram,
      Transaction,
      LAMPORTS_PER_SOL,
      TransactionInstruction
    } = web3;
    
    const splToken = await import('npm:@solana/spl-token@0.4.9');
    const {
      TOKEN_PROGRAM_ID,
      createInitializeMintInstruction,
      getMintLen,
      getAssociatedTokenAddressSync,
      createAssociatedTokenAccountInstruction,
      createMintToInstruction,
      createSetAuthorityInstruction,
      AuthorityType,
      ASSOCIATED_TOKEN_PROGRAM_ID
    } = splToken;

    // Import Metaplex UMI for metadata
    const umiModule = await import('npm:@metaplex-foundation/umi@0.9.2');
    const { createSignerFromKeypair, publicKey: umiPublicKey } = umiModule;

    const umiBundleDefaults = await import('npm:@metaplex-foundation/umi-bundle-defaults@0.9.2');
    const { createUmi } = umiBundleDefaults;

    const mplTokenMetadata = await import('npm:@metaplex-foundation/mpl-token-metadata@3.2.1');
    const { createMetadataAccountV3, findMetadataPda } = mplTokenMetadata;
    
    console.log('✅ Solana libraries imported successfully');

    // Initialize connection
    console.log('🌐 Connecting to Solana...');
    const connection = new Connection(rpcUrl, 'confirmed');
    
    const version = await connection.getVersion();
    console.log('✅ Connected to Solana. Version:', version);

    // Parse platform wallet keypair
    console.log('🔐 Parsing platform wallet...');
    const secretKey = Uint8Array.from(JSON.parse(platformWalletPrivateKey));
    const payer = Keypair.fromSecretKey(secretKey);
    console.log('✅ Platform wallet loaded:', payer.publicKey.toBase58());
    
    // Check balance
    const balance = await connection.getBalance(payer.publicKey);
    console.log('💰 Platform wallet balance:', balance / LAMPORTS_PER_SOL, 'SOL');
    
    if (balance < 10000000) { // 0.01 SOL
      const error = 'Insufficient balance in platform wallet.';
      console.error('❌', error);
      return Response.json({ success: false, error }, { status: 500 });
    }

    // Upload metadata to IPFS FIRST (before creating mint)
    console.log('📝 Step 0: Uploading metadata to IPFS...');
    let metadataUri = '';
    try {
      const pinataApiKey = Deno.env.get('PINATA_API_KEY');
      const pinataSecretKey = Deno.env.get('PINATA_API_SECRET');

      if (pinataApiKey && pinataSecretKey && (description || logo_uri)) {
        const metadata = {
          name: token_name,
          symbol: token_symbol,
          description: description || `${token_name} (${token_symbol})`,
          image: logo_uri || '',
          decimals: decimals,
          properties: {
            category: 'token',
            creators: [{
              address: creator_wallet,
              share: 100
            }]
          }
        };

        const pinataResponse = await fetch('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'pinata_api_key': pinataApiKey,
            'pinata_secret_api_key': pinataSecretKey
          },
          body: JSON.stringify({
            pinataContent: metadata,
            pinataMetadata: {
              name: `${token_symbol}_metadata.json`
            }
          })
        });

        if (pinataResponse.ok) {
          const pinataData = await pinataResponse.json();
          metadataUri = `https://gateway.pinata.cloud/ipfs/${pinataData.IpfsHash}`;
          console.log('✅ Metadata uploaded to IPFS:', metadataUri);
        }
      }
    } catch (metadataError) {
      console.warn('⚠️ Failed to upload metadata (non-critical):', metadataError.message);
    }

    // Generate new mint keypair
    console.log('🎲 Generating mint keypair...');
    const mintKeypair = Keypair.generate();
    const mintPublicKey = mintKeypair.publicKey;
    console.log('✅ Mint address:', mintPublicKey.toBase58());

    // Creator's public key
    const creatorPublicKey = new PublicKey(creator_wallet);
    console.log('✅ Creator wallet:', creatorPublicKey.toBase58());

    // Helper function to send and confirm transaction with polling
    const sendAndConfirmWithPolling = async (transaction, signers, description) => {
      console.log(`📝 ${description}...`);
      
      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('finalized');
      transaction.recentBlockhash = blockhash;
      transaction.lastValidBlockHeight = lastValidBlockHeight;
      transaction.feePayer = payer.publicKey;
      
      transaction.sign(...signers);
      const rawTransaction = transaction.serialize();
      
      const signature = await connection.sendRawTransaction(rawTransaction, {
        skipPreflight: false,
        preflightCommitment: 'confirmed',
      });
      
      console.log(`📤 Transaction sent: ${signature}`);
      console.log(`⏳ Confirming transaction (max 60 seconds)...`);
      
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

      return signature;
    };

    // Step 1: Create and initialize mint account
    const lamports = await connection.getMinimumBalanceForRentExemption(getMintLen([]));
    console.log('💵 Rent required:', lamports / LAMPORTS_PER_SOL, 'SOL');

    const createMintTransaction = new Transaction().add(
      SystemProgram.createAccount({
        fromPubkey: payer.publicKey,
        newAccountPubkey: mintPublicKey,
        space: getMintLen([]),
        lamports,
        programId: TOKEN_PROGRAM_ID,
      }),
      createInitializeMintInstruction(
        mintPublicKey,
        decimals,
        payer.publicKey,
        payer.publicKey,
        TOKEN_PROGRAM_ID
      )
    );

    const createSignature = await sendAndConfirmWithPolling(
      createMintTransaction,
      [payer, mintKeypair],
      'Step 1: Creating mint account'
    );

    // Step 2: Create associated token account for creator
    const associatedTokenAddress = getAssociatedTokenAddressSync(
      mintPublicKey,
      creatorPublicKey,
      false,
      TOKEN_PROGRAM_ID,
      ASSOCIATED_TOKEN_PROGRAM_ID
    );
    
    console.log('✅ Associated token address:', associatedTokenAddress.toBase58());

    const createTokenAccountTransaction = new Transaction().add(
      createAssociatedTokenAccountInstruction(
        payer.publicKey,
        associatedTokenAddress,
        creatorPublicKey,
        mintPublicKey,
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID
      )
    );

    const tokenAccountSignature = await sendAndConfirmWithPolling(
      createTokenAccountTransaction,
      [payer],
      'Step 2: Creating token account'
    );

    // Step 3: Mint initial supply
    console.log('📝 Step 3: Minting initial supply...');
    const mintAmount = BigInt(initial_supply * Math.pow(10, decimals));
    console.log('🪙 Minting amount:', mintAmount.toString(), 'raw units');
    
    const mintToTransaction = new Transaction().add(
      createMintToInstruction(
        mintPublicKey,
        associatedTokenAddress,
        payer.publicKey,
        mintAmount,
        [],
        TOKEN_PROGRAM_ID
      )
    );

    const mintSignature = await sendAndConfirmWithPolling(
      mintToTransaction,
      [payer],
      'Step 3: Minting initial supply'
    );

    // Step 4: Metadata handling
    let metadataSignature = null;

    // ONLY create metadata for mintable tokens (with active authority)
    // For fixed supply tokens, skip metadata creation - user must add it later via updateTokenMetadata
    if (!disable_mint_authority) {
      console.log('📝 Step 4: Creating on-chain metadata (mintable token)...');

      try {
        // Wait for mint account to propagate
        console.log('⏳ Waiting for mint account to propagate...');
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Import Metaplex UMI
        const umiModule = await import('npm:@metaplex-foundation/umi@0.9.2');
        const { createSignerFromKeypair: createUmiSigner, publicKey: umiPublicKey } = umiModule;

        const umiBundleDefaults = await import('npm:@metaplex-foundation/umi-bundle-defaults@0.9.2');
        const { createUmi } = umiBundleDefaults;

        const mplTokenMetadata = await import('npm:@metaplex-foundation/mpl-token-metadata@3.2.1');
        const { createMetadataAccountV3 } = mplTokenMetadata;

        const umi = createUmi(rpcUrl);
        const umiKeypair = umi.eddsa.createKeypairFromSecretKey(secretKey);
        const signer = createUmiSigner(umi, umiKeypair);
        umi.use({ install: (umi) => { umi.identity = signer; umi.payer = signer; } });

        const mint = umiPublicKey(mintPublicKey.toBase58());
        const createMetadataIx = createMetadataAccountV3(umi, {
          mint,
          mintAuthority: signer,
          payer: signer,
          updateAuthority: signer.publicKey,
          data: {
            name: token_name,
            symbol: token_symbol,
            uri: metadataUri,
            sellerFeeBasisPoints: 0,
            creators: null,
            collection: null,
            uses: null,
          },
          isMutable: true,
          collectionDetails: null,
        });

        const result = await createMetadataIx.sendAndConfirm(umi);
        metadataSignature = result.signature.toString();
        console.log('✅ Metadata created! Signature:', metadataSignature);
      } catch (metadataError) {
        console.error('⚠️ Metadata creation failed:', metadataError.message);
      }
    } else {
      console.log('⏭️ Step 4: Skipping metadata creation (fixed supply token - add metadata later via updateTokenMetadata)');
    }

    // Step 6: Handle mint authority
    let authoritySignature = null;

    if (disable_mint_authority) {
      console.log('📝 Step 5: ⚠️ DISABLING MINT AUTHORITY (IRREVERSIBLE)...');
      
      const disableAuthorityTransaction = new Transaction().add(
        createSetAuthorityInstruction(
          mintPublicKey,
          payer.publicKey,
          AuthorityType.MintTokens,
          null,
          [],
          TOKEN_PROGRAM_ID
        )
      );

      authoritySignature = await sendAndConfirmWithPolling(
        disableAuthorityTransaction,
        [payer],
        'Step 5: Disabling mint authority permanently'
      );
      
      console.log('✅ Mint authority PERMANENTLY DISABLED!');
      } else {
      console.log('📝 Step 5: Transferring mint authority to creator...');
      
      const transferAuthorityTransaction = new Transaction().add(
        createSetAuthorityInstruction(
          mintPublicKey,
          payer.publicKey,
          AuthorityType.MintTokens,
          creatorPublicKey,
          [],
          TOKEN_PROGRAM_ID
        )
      );

      authoritySignature = await sendAndConfirmWithPolling(
        transferAuthorityTransaction,
        [payer],
        'Step 5: Transferring mint authority to creator'
      );
      
      console.log('✅ Mint authority transferred to creator!');
    }

    console.log('🎉 TOKEN CREATION COMPLETED SUCCESSFULLY!');

    const response = {
      success: true,
      mint_address: mintPublicKey.toBase58(),
      token_account: associatedTokenAddress.toBase58(),
      signature: createSignature,
      mint_signature: mintSignature,
      metadata_signature: metadataSignature,
      authority_signature: authoritySignature,
      token_name: token_name,
      token_symbol: token_symbol,
      decimals: decimals,
      initial_supply: initial_supply,
      total_supply_with_decimals: mintAmount.toString(),
      mint_authority_disabled: disable_mint_authority,
      metadata_uri: metadataUri,
      explorer_url: `https://solscan.io/token/${mintPublicKey.toBase58()}?cluster=mainnet-beta`,
      message: disable_mint_authority 
        ? `✅ Token created with FIXED SUPPLY. Mint authority permanently disabled.`
        : `✅ Token created successfully. Mint authority transferred to creator.`
    };

    console.log('📤 Sending response:', JSON.stringify(response, null, 2));
    return Response.json(response);

  } catch (error) {
    console.error('💥 CRITICAL ERROR:', error);
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    
    return Response.json({
      success: false,
      error: error.message || 'Unknown error occurred',
      error_name: error.name,
      details: error.toString(),
      stack: error.stack
    }, { status: 500 });
  }
});