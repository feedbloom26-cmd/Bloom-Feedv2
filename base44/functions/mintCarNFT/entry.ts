import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { Connection, PublicKey, Keypair, Transaction, SystemProgram } from 'npm:@solana/web3.js@1.95.8';
import { 
  createCreateMetadataAccountV3Instruction,
  PROGRAM_ID as TOKEN_METADATA_PROGRAM_ID 
} from 'npm:@metaplex-foundation/mpl-token-metadata@2.13.0';
import { 
  TOKEN_PROGRAM_ID, 
  createInitializeMintInstruction,
  createAssociatedTokenAccountInstruction,
  createMintToInstruction,
  getMinimumBalanceForRentExemptMint,
  MINT_SIZE,
  getAssociatedTokenAddress
} from 'npm:@solana/spl-token@0.3.8';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { carData, carModel3DUrl } = await req.json();
    
    // Get platform wallet for transaction signing
    const platformPrivateKey = Deno.env.get('PLATFORM_WALLET_PRIVATE_KEY');
    const rpcUrl = Deno.env.get('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';
    
    if (!platformPrivateKey) {
      return Response.json({ error: 'Platform wallet not configured' }, { status: 500 });
    }

    const connection = new Connection(rpcUrl, 'confirmed');
    const platformWallet = Keypair.fromSecretKey(
      new Uint8Array(JSON.parse(platformPrivateKey))
    );
    
    const userPublicKey = new PublicKey(user.wallet_address || carData.owner);
    
    // Create new mint for the car NFT
    const mintKeypair = Keypair.generate();
    const lamports = await getMinimumBalanceForRentExemptMint(connection);
    
    // Create metadata
    const metadata = {
      name: carData.car_name || 'Racing Car',
      symbol: 'BCAR',
      uri: carModel3DUrl || 'https://bloomfeed.com/default-car-metadata.json',
      sellerFeeBasisPoints: 500, // 5% royalty
      creators: [
        {
          address: platformWallet.publicKey,
          verified: true,
          share: 100,
        },
      ],
      collection: null,
      uses: null,
    };

    const metadataPDAAndBump = PublicKey.findProgramAddressSync(
      [
        Buffer.from('metadata'),
        TOKEN_METADATA_PROGRAM_ID.toBuffer(),
        mintKeypair.publicKey.toBuffer(),
      ],
      TOKEN_METADATA_PROGRAM_ID
    );
    const metadataPDA = metadataPDAAndBump[0];
    
    // Get user's token account
    const tokenAddress = await getAssociatedTokenAddress(
      mintKeypair.publicKey,
      userPublicKey
    );

    const transaction = new Transaction();
    
    // Create mint account
    transaction.add(
      SystemProgram.createAccount({
        fromPubkey: platformWallet.publicKey,
        newAccountPubkey: mintKeypair.publicKey,
        space: MINT_SIZE,
        lamports,
        programId: TOKEN_PROGRAM_ID,
      })
    );
    
    // Initialize mint
    transaction.add(
      createInitializeMintInstruction(
        mintKeypair.publicKey,
        0, // 0 decimals for NFT
        platformWallet.publicKey,
        platformWallet.publicKey,
        TOKEN_PROGRAM_ID
      )
    );
    
    // Create associated token account
    transaction.add(
      createAssociatedTokenAccountInstruction(
        platformWallet.publicKey,
        tokenAddress,
        userPublicKey,
        mintKeypair.publicKey
      )
    );
    
    // Mint 1 NFT to user
    transaction.add(
      createMintToInstruction(
        mintKeypair.publicKey,
        tokenAddress,
        platformWallet.publicKey,
        1
      )
    );
    
    // Create metadata account
    transaction.add(
      createCreateMetadataAccountV3Instruction(
        {
          metadata: metadataPDA,
          mint: mintKeypair.publicKey,
          mintAuthority: platformWallet.publicKey,
          payer: platformWallet.publicKey,
          updateAuthority: platformWallet.publicKey,
        },
        {
          createMetadataAccountArgsV3: {
            data: metadata,
            isMutable: true,
            collectionDetails: null,
          },
        }
      )
    );

    transaction.feePayer = platformWallet.publicKey;
    transaction.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
    
    transaction.sign(platformWallet, mintKeypair);
    
    const signature = await connection.sendRawTransaction(transaction.serialize());
    await connection.confirmTransaction(signature);
    
    // Save car with NFT mint address
    const playerCar = await base44.asServiceRole.entities.PlayerCar.create({
      ...carData,
      mint_address: mintKeypair.publicKey.toString(),
      image_url: carModel3DUrl,
    });

    return Response.json({
      success: true,
      mintAddress: mintKeypair.publicKey.toString(),
      signature,
      carId: playerCar.id,
    });
    
  } catch (error) {
    console.error('Mint car NFT error:', error);
    return Response.json({ 
      error: error.message,
      details: error.toString()
    }, { status: 500 });
  }
});