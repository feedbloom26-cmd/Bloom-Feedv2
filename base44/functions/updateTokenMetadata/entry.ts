import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  console.log('🔄 Token metadata update request received');
  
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
      mint_address,
      token_name,
      token_symbol,
      description,
      logo_uri,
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
    if (!mint_address || !token_name || !token_symbol) {
      const error = 'Missing required fields: mint_address, token_name, token_symbol';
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
    const { Connection, Keypair, PublicKey } = web3;
    
    // Import Metaplex UMI for metadata
    const umiModule = await import('npm:@metaplex-foundation/umi@0.9.2');
    const { createSignerFromKeypair, publicKey: umiPublicKey } = umiModule;

    const umiBundleDefaults = await import('npm:@metaplex-foundation/umi-bundle-defaults@0.9.2');
    const { createUmi } = umiBundleDefaults;

    const mplTokenMetadata = await import('npm:@metaplex-foundation/mpl-token-metadata@3.2.1');
    const { createMetadataAccountV3, findMetadataPda, updateV1 } = mplTokenMetadata;
    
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

    // Parse mint address
    const mintPublicKey = new PublicKey(mint_address);
    console.log('✅ Mint address:', mintPublicKey.toBase58());

    // Upload metadata to IPFS first
    console.log('📝 Step 1: Uploading metadata to IPFS...');
    let metadataUri = '';
    try {
      const pinataApiKey = Deno.env.get('PINATA_API_KEY');
      const pinataSecretKey = Deno.env.get('PINATA_API_SECRET');

      if (pinataApiKey && pinataSecretKey) {
        const metadata = {
          name: token_name,
          symbol: token_symbol,
          description: description || `${token_name} (${token_symbol})`,
          image: logo_uri || '',
          properties: {
            category: 'token',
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
      console.error('❌ Failed to upload metadata:', metadataError.message);
      return Response.json({ 
        success: false, 
        error: 'Failed to upload metadata to IPFS'
      }, { status: 500 });
    }

    if (!metadataUri) {
      return Response.json({ 
        success: false, 
        error: 'Metadata URI is required but upload failed'
      }, { status: 500 });
    }

    // Step 2: Check mint authority status first
    console.log('📝 Step 2: Checking mint authority...');

    const mintInfo = await connection.getParsedAccountInfo(mintPublicKey);
    const mintAuthority = mintInfo?.value?.data?.parsed?.info?.mintAuthority;
    console.log('🔍 Current mint authority:', mintAuthority || 'DISABLED (null)');

    if (!mintAuthority) {
      console.error('❌ Mint authority is disabled - cannot create metadata');
      return Response.json({
        success: false,
        error: 'Cannot add metadata to fixed supply tokens',
        details: 'This token has mint authority disabled (fixed supply). Metadata must be created BEFORE disabling mint authority. Unfortunately, metadata cannot be added after the fact for fixed supply tokens.',
        solution: 'Create a new token with metadata enabled from the start, or use a mintable token if you need to add metadata later.'
      }, { status: 400 });
    }

    // Step 3: Create/Update metadata using Metaplex UMI
    console.log('📝 Step 3: Creating/updating metadata account...');

    try {
      // Initialize UMI
      const umi = createUmi(rpcUrl);

      // Create UMI keypair from platform wallet
      const umiKeypair = umi.eddsa.createKeypairFromSecretKey(secretKey);
      const signer = createSignerFromKeypair(umi, umiKeypair);
      umi.use({ install: (umi) => { umi.identity = signer; umi.payer = signer; } });

      // Find metadata PDA
      const mint = umiPublicKey(mint_address);
      const metadataPda = findMetadataPda(umi, { mint });

      console.log('✅ Metadata PDA:', metadataPda[0]);

      // Check if metadata already exists
      const accountInfo = await connection.getAccountInfo(new PublicKey(metadataPda[0]));

      if (accountInfo) {
        console.log('⚠️ Metadata account already exists, updating...');

        // Update existing metadata
        const updateIx = updateV1(umi, {
          mint,
          authority: signer,
          data: {
            name: token_name,
            symbol: token_symbol,
            uri: metadataUri,
            sellerFeeBasisPoints: 0,
            creators: null,
            collection: null,
            uses: null,
          },
        });

        const result = await updateIx.sendAndConfirm(umi);
        const signature = result.signature.toString();

        console.log('✅ Metadata updated! Signature:', signature);

        return Response.json({
          success: true,
          mint_address: mint_address,
          metadata_pda: metadataPda[0],
          signature: signature,
          metadata_uri: metadataUri,
          explorer_url: `https://solscan.io/token/${mint_address}?cluster=mainnet-beta`,
          message: '✅ Token metadata updated successfully!'
        });

      } else {
        console.log('Creating new metadata account...');

        const createIx = createMetadataAccountV3(umi, {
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

        const result = await createIx.sendAndConfirm(umi);
        const signature = result.signature.toString();

        console.log('✅ Metadata created! Signature:', signature);

        return Response.json({
          success: true,
          mint_address: mint_address,
          metadata_pda: metadataPda[0],
          signature: signature,
          metadata_uri: metadataUri,
          explorer_url: `https://solscan.io/token/${mint_address}?cluster=mainnet-beta`,
          message: '✅ Token metadata created successfully!'
        });
      }

    } catch (error) {
      console.error('❌ Metadata creation failed:', error);
      return Response.json({
        success: false,
        error: error.message,
        details: error.toString(),
        stack: error.stack
      }, { status: 500 });
    }

  } catch (error) {
    console.error('💥 CRITICAL ERROR:', error);
    console.error('Error stack:', error.stack);
    
    return Response.json({
      success: false,
      error: error.message || 'Unknown error occurred',
      details: error.toString(),
      stack: error.stack
    }, { status: 500 });
  }
});