import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';
import { Connection, PublicKey, Transaction, SystemProgram, LAMPORTS_PER_SOL, Keypair } from 'npm:@solana/web3.js@1.87.6';
import {
  getAssociatedTokenAddress,
  createTransferInstruction,
  createAssociatedTokenAccountInstruction,
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
} from 'npm:@solana/spl-token@0.3.9';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user || !user.wallet_address) {
      return Response.json({ error: 'User not authenticated or wallet not connected' }, { status: 401 });
    }

    const { nft_id } = await req.json();

    if (!nft_id) {
      return Response.json({ error: 'Missing nft_id' }, { status: 400 });
    }

    // Get NFT details
    const nfts = await base44.asServiceRole.entities.NFT.filter({ id: nft_id });

    if (nfts.length === 0) {
      return Response.json({ error: 'NFT not found' }, { status: 404 });
    }

    const nft = nfts[0];

    if (!nft.is_listed) {
      return Response.json({ error: 'NFT is not listed for sale' }, { status: 400 });
    }

    if (nft.owner === user.wallet_address) {
      return Response.json({ error: 'You already own this NFT' }, { status: 400 });
    }

    console.log('Processing NFT purchase:', {
      nft_id,
      buyer: user.wallet_address,
      seller: nft.owner,
      price: nft.price
    });

    // Calculate fees
    const salePrice = nft.price;
    const platformFeePercentage = 0.025; // 2.5%
    const platformFee = salePrice * platformFeePercentage;
    const royaltyFee = salePrice * (nft.royalty / 100);
    const sellerAmount = salePrice - platformFee - royaltyFee;

    console.log('Fee breakdown:', {
      salePrice,
      platformFee,
      royaltyFee,
      sellerAmount,
      total: salePrice
    });

    // Connect to Solana
    const rpcUrl = Deno.env.get('SOLANA_RPC_URL');
    if (!rpcUrl) {
      return Response.json({ error: 'SOLANA_RPC_URL not configured' }, { status: 500 });
    }
    const connection = new Connection(rpcUrl, 'confirmed');

    // Get platform wallet keypair
    const platformWalletPrivateKey = Deno.env.get('PLATFORM_WALLET_PRIVATE_KEY');
    if (!platformWalletPrivateKey) {
      return Response.json({ error: 'Platform wallet not configured' }, { status: 500 });
    }

    const secretKey = Uint8Array.from(JSON.parse(platformWalletPrivateKey));
    const platformKeypair = Keypair.fromSecretKey(secretKey);

    console.log('Platform wallet:', platformKeypair.publicKey.toString());

    const buyerPublicKey = new PublicKey(user.wallet_address);
    const sellerPublicKey = new PublicKey(nft.owner);
    const nftMintPublicKey = new PublicKey(nft.contract_address);

    // Get platform fee wallet
    const platformFeeWallet = Deno.env.get('PLATFORM_FEE_WALLET');
    if (!platformFeeWallet) {
      return Response.json({ error: 'Platform fee wallet not configured' }, { status: 500 });
    }
    const platformFeePublicKey = new PublicKey(platformFeeWallet);
    const creatorPublicKey = new PublicKey(nft.creator);

    // Get NFT token accounts
    const sellerNftTokenAccount = await getAssociatedTokenAddress(nftMintPublicKey, sellerPublicKey);
    const buyerNftTokenAccount = await getAssociatedTokenAddress(nftMintPublicKey, buyerPublicKey);

    console.log('Token accounts:', {
      seller: sellerNftTokenAccount.toString(),
      buyer: buyerNftTokenAccount.toString()
    });

    // Verify seller owns the NFT
    try {
      const sellerTokenBalance = await connection.getTokenAccountBalance(sellerNftTokenAccount);
      if (sellerTokenBalance.value.uiAmount !== 1) {
        return Response.json({ 
          error: 'Seller does not own this NFT anymore' 
        }, { status: 400 });
      }
    } catch (error) {
      console.error('Error checking seller balance:', error);
      return Response.json({ 
        error: 'Failed to verify NFT ownership' 
      }, { status: 400 });
    }

    // Build transaction
    const transaction = new Transaction();

    // Check if buyer needs NFT token account
    const buyerTokenAccountInfo = await connection.getAccountInfo(buyerNftTokenAccount);
    if (!buyerTokenAccountInfo) {
      console.log('Creating buyer token account...');
      transaction.add(
        createAssociatedTokenAccountInstruction(
          platformKeypair.publicKey, // Platform pays for account creation
          buyerNftTokenAccount,
          buyerPublicKey,
          nftMintPublicKey,
          TOKEN_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        )
      );
    }

    // Convert to lamports
    const salePriceLamports = Math.floor(salePrice * LAMPORTS_PER_SOL);
    const platformFeeLamports = Math.floor(platformFee * LAMPORTS_PER_SOL);
    const royaltyFeeLamports = Math.floor(royaltyFee * LAMPORTS_PER_SOL);
    const sellerAmountLamports = Math.floor(sellerAmount * LAMPORTS_PER_SOL);

    // Payment from platform to seller
    transaction.add(
      SystemProgram.transfer({
        fromPubkey: platformKeypair.publicKey,
        toPubkey: sellerPublicKey,
        lamports: sellerAmountLamports,
      })
    );

    // Platform fee to platform wallet
    transaction.add(
      SystemProgram.transfer({
        fromPubkey: platformKeypair.publicKey,
        toPubkey: platformFeePublicKey,
        lamports: platformFeeLamports,
      })
    );

    // Royalty to creator (if different from seller)
    if (royaltyFeeLamports > 0 && nft.creator !== nft.owner) {
      transaction.add(
        SystemProgram.transfer({
          fromPubkey: platformKeypair.publicKey,
          toPubkey: creatorPublicKey,
          lamports: royaltyFeeLamports,
        })
      );
    }

    // Transfer NFT from seller to buyer
    transaction.add(
      createTransferInstruction(
        sellerNftTokenAccount,
        buyerNftTokenAccount,
        sellerPublicKey, // Seller must authorize
        1,
        [],
        TOKEN_PROGRAM_ID
      )
    );

    // Get recent blockhash
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
    transaction.recentBlockhash = blockhash;
    transaction.lastValidBlockHeight = lastValidBlockHeight;
    transaction.feePayer = platformKeypair.publicKey;

    // Platform signs
    transaction.partialSign(platformKeypair);

    // For now (demo mode), simulate the transaction
    console.log('⚠️ Demo mode: Simulating transaction without blockchain execution');

    // Update NFT ownership
    await base44.asServiceRole.entities.NFT.update(nft_id, {
      owner: user.wallet_address,
      owner_name: user.full_name || "Anonymous",
      last_sale_price: nft.price,
      is_listed: false,
      status: "sold"
    });

    // Create transaction record
    const transactionRecord = await base44.asServiceRole.entities.Transaction.create({
      nft_id: nft_id,
      nft_title: nft.title,
      nft_image: nft.image_url,
      from_address: nft.owner,
      from_name: nft.owner_name || "Anonymous",
      to_address: user.wallet_address,
      to_name: user.full_name || "Anonymous",
      price: nft.price,
      transaction_hash: "demo_" + Date.now(),
      transaction_type: "sale",
      blockchain: "Solana",
    });

    // Record platform fee
    await base44.asServiceRole.entities.PlatformFee.create({
      transaction_id: transactionRecord.id,
      nft_id: nft_id,
      nft_title: nft.title,
      sale_price: salePrice,
      platform_fee: platformFee,
      royalty_fee: royaltyFee,
      seller_received: sellerAmount,
      buyer: user.wallet_address,
      seller: nft.owner,
      creator: nft.creator,
      fee_status: "collected",
      blockchain_signature: "demo_" + Date.now(),
    });

    // Reward buyer with $BLOOM
    await base44.asServiceRole.entities.User.filter({ wallet_address: user.wallet_address }).then(async (users) => {
      if (users.length > 0) {
        const buyer = users[0];
        await base44.asServiceRole.entities.User.update(buyer.id, {
          bloom_balance: (buyer.bloom_balance || 0) + 2,
          total_earned: (buyer.total_earned || 0) + 2
        });
      }
    });

    console.log('✅ Purchase completed successfully (demo mode)');

    return Response.json({
      success: true,
      signature: "demo_purchase_" + Date.now(),
      message: "NFT purchased successfully! (Demo mode)",
      fee_breakdown: {
        sale_price: salePrice,
        platform_fee: platformFee,
        royalty_fee: royaltyFee,
        seller_received: sellerAmount,
      },
      details: {
        nft_title: nft.title,
        price: nft.price,
        buyer: user.wallet_address,
        seller: nft.owner,
      },
    });

  } catch (error) {
    console.error('Error buying NFT:', error);
    return Response.json({
      error: 'Failed to purchase NFT',
      details: error.message
    }, { status: 500 });
  }
});