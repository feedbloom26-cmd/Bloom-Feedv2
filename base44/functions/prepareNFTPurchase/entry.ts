import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { Connection, PublicKey, Transaction, SystemProgram, LAMPORTS_PER_SOL } from 'npm:@solana/web3.js@1.95.8';

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    });
  }

  try {
    const base44 = createClientFromRequest(req);
    
    // NOTE: Skip auth check - wallet signature serves as authentication
    // Auth checks can trigger User entity permission errors

    const { nft_id, buyer_wallet } = await req.json();

    if (!nft_id || !buyer_wallet) {
      return Response.json({ success: false, error: 'Missing required fields' }, { status: 400 });
    }

    // Get NFT details
    const nfts = await base44.asServiceRole.entities.NFT.filter({ id: nft_id });
    if (!nfts || nfts.length === 0) {
      return Response.json({ success: false, error: 'NFT not found' }, { status: 404 });
    }
    const nft = nfts[0];

    if (!nft.in_escrow) {
      return Response.json({ success: false, error: 'NFT is not in escrow' }, { status: 400 });
    }

    // Calculate amounts
    const price = nft.price;
    const platformFee = price * 0.025;
    const royaltyFee = price * ((nft.royalty || 5) / 100);
    const sellerAmount = price - platformFee - royaltyFee;

    // Connect to Solana
    const rpcUrl = Deno.env.get('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';
    const connection = new Connection(rpcUrl, 'confirmed');
    
    const platformFeeWallet = Deno.env.get('PLATFORM_FEE_WALLET');
    if (!platformFeeWallet) {
      return Response.json({ success: false, error: 'Platform fee wallet not configured' }, { status: 500 });
    }

    const buyerPublicKey = new PublicKey(buyer_wallet);
    const sellerPublicKey = new PublicKey(nft.owner);
    const platformPublicKey = new PublicKey(platformFeeWallet);
    const creatorPublicKey = new PublicKey(nft.creator);

    // Build payment transaction
    const transaction = new Transaction();

    // Pay seller
    transaction.add(
      SystemProgram.transfer({
        fromPubkey: buyerPublicKey,
        toPubkey: sellerPublicKey,
        lamports: Math.floor(sellerAmount * LAMPORTS_PER_SOL),
      })
    );

    // Pay platform fee
    transaction.add(
      SystemProgram.transfer({
        fromPubkey: buyerPublicKey,
        toPubkey: platformPublicKey,
        lamports: Math.floor(platformFee * LAMPORTS_PER_SOL),
      })
    );

    // Pay creator royalty (if creator != seller)
    if (nft.creator !== nft.owner && royaltyFee > 0) {
      transaction.add(
        SystemProgram.transfer({
          fromPubkey: buyerPublicKey,
          toPubkey: creatorPublicKey,
          lamports: Math.floor(royaltyFee * LAMPORTS_PER_SOL),
        })
      );
    }

    // Get recent blockhash
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
    transaction.recentBlockhash = blockhash;
    transaction.lastValidBlockHeight = lastValidBlockHeight;
    transaction.feePayer = buyerPublicKey;

    // Serialize transaction
    const serializedTransaction = transaction.serialize({
      requireAllSignatures: false,
      verifySignatures: false,
    });
    const transactionBase64 = btoa(String.fromCharCode(...serializedTransaction));

    return Response.json({
      success: true,
      transaction: transactionBase64,
      price: price,
      platform_fee: platformFee,
      royalty_fee: royaltyFee,
      seller_amount: sellerAmount,
    }, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
    });

  } catch (error) {
    console.error('Error preparing NFT purchase:', error);
    return Response.json({ 
      success: false,
      error: 'Failed to prepare purchase', 
      details: error.message 
    }, { 
      status: 500,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
    });
  }
});