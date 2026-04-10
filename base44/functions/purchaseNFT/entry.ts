import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { 
  Connection, 
  PublicKey, 
  Transaction, 
  VersionedTransaction, 
  SystemProgram, 
  LAMPORTS_PER_SOL, 
  Keypair, 
  sendAndConfirmTransaction 
} from 'npm:@solana/web3.js@1.95.8';
import {
  getAssociatedTokenAddress,
  createTransferInstruction,
  createAssociatedTokenAccountInstruction,
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
} from 'npm:@solana/spl-token@0.4.9';

// AES-256-GCM decryption for in-app wallet
async function decryptPrivateKey(encryptedData, password) {
  const encoder = new TextEncoder();
  const combined = Uint8Array.from(atob(encryptedData), c => c.charCodeAt(0));
  
  const salt = combined.slice(0, 32);
  const iv = combined.slice(32, 44);
  const encrypted = combined.slice(44);
  
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  );
  
  const key = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
  
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv },
    key,
    encrypted
  );
  
  return new Uint8Array(decrypted);
}

Deno.serve(async (req) => {
  // Handle CORS
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    });
  }

  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Content-Type": "application/json",
  };

  try {
    const base44 = createClientFromRequest(req);
    
    const { 
      action, 
      nft_id, 
      buyer_wallet, 
      signed_payment_transaction, 
      wallet_type,
      password // For in-app wallet
    } = await req.json();

    if (!nft_id || !buyer_wallet) {
      return Response.json({ success: false, error: 'Missing required fields' }, { status: 400, headers: corsHeaders });
    }

    // Get NFT details using service role - use filter instead of list for efficiency
    let nft = null;
    try {
      const nftList = await base44.asServiceRole.entities.NFT.filter({ id: nft_id });
      nft = nftList.length > 0 ? nftList[0] : null;
    } catch (e) {
      console.error('Error fetching NFT:', e);
      return Response.json({ success: false, error: 'Failed to fetch NFT data' }, { status: 500, headers: corsHeaders });
    }
    
    if (!nft) {
      return Response.json({ success: false, error: 'NFT not found' }, { status: 404, headers: corsHeaders });
    }

    // Connect to Solana
    const rpcUrl = Deno.env.get('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';
    const connection = new Connection(rpcUrl, 'confirmed');
    
    const platformFeeWallet = Deno.env.get('PLATFORM_FEE_WALLET');
    const platformWalletPrivateKey = Deno.env.get('PLATFORM_WALLET_PRIVATE_KEY');
    
    if (!platformFeeWallet || !platformWalletPrivateKey) {
      return Response.json({ success: false, error: 'Platform wallets not configured' }, { status: 500, headers: corsHeaders });
    }

    const secretKey = Uint8Array.from(JSON.parse(platformWalletPrivateKey));
    const escrowWallet = Keypair.fromSecretKey(secretKey);

    // ============================================
    // ACTION: PREPARE - Return price info only (transaction built at execute time)
    // ============================================
    if (action === 'prepare') {
      if (!nft.in_escrow) {
        return Response.json({ success: false, error: 'NFT is not in escrow' }, { status: 400, headers: corsHeaders });
      }

      // Calculate amounts
      const nftPrice = nft.price;
      const platformFee = nftPrice * 0.025;
      const royaltyFee = nftPrice * ((nft.royalty || 5) / 100);
      const sellerAmount = nftPrice - platformFee - royaltyFee;

      return Response.json({
        success: true,
        price: nftPrice,
        platform_fee: platformFee,
        royalty_fee: royaltyFee,
        seller_amount: sellerAmount,
        seller_wallet: nft.owner,
        creator_wallet: nft.creator,
        platform_wallet: platformFeeWallet,
      }, { headers: corsHeaders });
    }

    // ============================================
    // ACTION: EXECUTE - Process payment and transfer NFT
    // ============================================
    if (action === 'execute') {
      console.log('EXECUTE action started - checking NFT state...');
      
      if (!nft.is_listed || !nft.in_escrow) {
        return Response.json({ success: false, error: 'NFT is not in escrow or not listed' }, { status: 400, headers: corsHeaders });
      }

      if (nft.owner === buyer_wallet) {
        return Response.json({ success: false, error: 'You already own this NFT' }, { status: 400, headers: corsHeaders });
      }

      const isInAppWallet = wallet_type === 'inapp';

      console.log('Processing escrow purchase:', {
        nft_id,
        buyer: buyer_wallet,
        seller: nft.owner,
        price: nft.price,
        wallet_type: isInAppWallet ? 'in-app' : 'phantom'
      });

      let paymentSignature = null;

      // ============================================
      // HANDLE PAYMENT BASED ON WALLET TYPE
      // ============================================
      if (isInAppWallet) {
        // IN-APP WALLET: Sign and send payment transaction server-side
        console.log('Processing in-app wallet payment...');
        
        if (!password) {
          return Response.json({ success: false, error: 'Password required for in-app wallet' }, { status: 400, headers: corsHeaders });
        }

        // Get user's email from auth - ONLY auth.me(), no User entity queries
        let userEmail = null;
        try {
          const authUser = await base44.auth.me();
          userEmail = authUser.email;
          console.log('Got user email from auth:', userEmail);
        } catch (e) {
          console.error('Auth error:', e);
          return Response.json({ success: false, error: 'Not authenticated' }, { status: 401, headers: corsHeaders });
        }

        // Use service role to query UserWallet entity (not User entity)
        console.log('Querying UserWallet entity (not User)...');
        const wallets = await base44.asServiceRole.entities.UserWallet.filter({
          user_email: userEmail
        });

        console.log('Found wallets:', wallets.length);
        if (wallets.length === 0 || wallets[0].wallet_address !== buyer_wallet) {
          return Response.json({ success: false, error: 'In-app wallet not found or mismatch' }, { status: 400, headers: corsHeaders });
        }

        const wallet = wallets[0];
        console.log('Using in-app wallet:', wallet.wallet_address);

        // Decrypt private key
        let privateKey;
        try {
          privateKey = await decryptPrivateKey(wallet.encrypted_private_key, password);
        } catch (err) {
          return Response.json({ success: false, error: 'Invalid password' }, { status: 401, headers: corsHeaders });
        }

        const buyerKeypair = Keypair.fromSecretKey(privateKey);

        if (buyerKeypair.publicKey.toBase58() !== buyer_wallet) {
          return Response.json({ success: false, error: 'Wallet key mismatch' }, { status: 400, headers: corsHeaders });
        }

        // Build and sign payment transaction
        const nftPrice = nft.price;
        const platformFee = nftPrice * 0.025;
        const royaltyFee = nftPrice * ((nft.royalty || 5) / 100);
        const sellerAmount = nftPrice - platformFee - royaltyFee;

        const buyerPublicKey = buyerKeypair.publicKey;
        const sellerPublicKey = new PublicKey(nft.owner);
        const platformPublicKey = new PublicKey(platformFeeWallet);
        const creatorPublicKey = new PublicKey(nft.creator);

        const paymentTransaction = new Transaction();

        paymentTransaction.add(
          SystemProgram.transfer({
            fromPubkey: buyerPublicKey,
            toPubkey: sellerPublicKey,
            lamports: Math.floor(sellerAmount * LAMPORTS_PER_SOL),
          })
        );

        paymentTransaction.add(
          SystemProgram.transfer({
            fromPubkey: buyerPublicKey,
            toPubkey: platformPublicKey,
            lamports: Math.floor(platformFee * LAMPORTS_PER_SOL),
          })
        );

        if (nft.creator !== nft.owner && royaltyFee > 0) {
          paymentTransaction.add(
            SystemProgram.transfer({
              fromPubkey: buyerPublicKey,
              toPubkey: creatorPublicKey,
              lamports: Math.floor(royaltyFee * LAMPORTS_PER_SOL),
            })
          );
        }

        // Send payment transaction
        paymentSignature = await sendAndConfirmTransaction(connection, paymentTransaction, [buyerKeypair]);
        console.log('✅ In-app wallet payment confirmed:', paymentSignature);

      } else if (signed_payment_transaction) {
        // PHANTOM WALLET: Send pre-signed transaction
        console.log('Processing Phantom wallet payment...');
        
        const binaryString = atob(signed_payment_transaction);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        
        try {
          const versionedTx = VersionedTransaction.deserialize(bytes);
          paymentSignature = await connection.sendRawTransaction(versionedTx.serialize(), {
            skipPreflight: true,
            maxRetries: 5,
          });
        } catch (e) {
          const paymentTransaction = Transaction.from(bytes);
          paymentSignature = await connection.sendRawTransaction(paymentTransaction.serialize(), {
            skipPreflight: true,
            maxRetries: 5,
          });
        }
        
        console.log('Payment sent, awaiting confirmation:', paymentSignature);
        
        // Use longer timeout and handle confirmation more gracefully
        const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
        
        try {
          const confirmation = await connection.confirmTransaction({
            signature: paymentSignature,
            blockhash,
            lastValidBlockHeight,
          }, 'confirmed');
          
          if (confirmation.value.err) {
            throw new Error(`Transaction failed: ${JSON.stringify(confirmation.value.err)}`);
          }
          console.log('✅ Phantom payment confirmed:', paymentSignature);
        } catch (confirmError) {
          // Check if transaction actually succeeded despite timeout
          console.log('Confirmation timed out, checking transaction status...');
          const status = await connection.getSignatureStatus(paymentSignature);
          
          if (status?.value?.confirmationStatus === 'confirmed' || status?.value?.confirmationStatus === 'finalized') {
            console.log('✅ Transaction confirmed (verified via status check):', paymentSignature);
          } else if (status?.value?.err) {
            throw new Error(`Transaction failed: ${JSON.stringify(status.value.err)}`);
          } else {
            // Transaction might still be processing - proceed cautiously
            console.log('⚠️ Transaction status unclear, proceeding with status:', status?.value);
          }
        }
      } else {
        return Response.json({ success: false, error: 'No payment method provided' }, { status: 400, headers: corsHeaders });
      }

      // ============================================
      // TRANSFER NFT FROM ESCROW TO BUYER
      // ============================================
      console.log('Transferring NFT from escrow to buyer...');
      
      const buyerPublicKey = new PublicKey(buyer_wallet);
      const nftMintPublicKey = new PublicKey(nft.contract_address);

      const escrowTokenAccount = await getAssociatedTokenAddress(nftMintPublicKey, escrowWallet.publicKey);
      const buyerTokenAccount = await getAssociatedTokenAddress(nftMintPublicKey, buyerPublicKey);

      // CRITICAL: Verify escrow actually holds the NFT before attempting transfer
      console.log('Checking escrow token account:', escrowTokenAccount.toBase58());
      const escrowAccountInfo = await connection.getAccountInfo(escrowTokenAccount);
      
      if (!escrowAccountInfo) {
        console.error('Escrow token account does not exist - NFT was never deposited to escrow');
        // Update NFT record to reflect it's not actually in escrow
        await base44.asServiceRole.entities.NFT.update(nft_id, {
          in_escrow: false,
          escrow_signature: null,
        });
        return Response.json({ 
          success: false, 
          error: 'NFT is not in escrow. The seller needs to deposit it first.',
          details: 'Escrow token account not found on blockchain'
        }, { status: 400, headers: corsHeaders });
      }

      // Parse token account to check balance
      // Token account data: first 32 bytes = mint, next 32 = owner, next 8 = amount
      const escrowData = escrowAccountInfo.data;
      const escrowBalance = escrowData.readBigUInt64LE(64); // Amount is at offset 64
      console.log('Escrow NFT balance:', escrowBalance.toString());
      
      if (escrowBalance < 1n) {
        console.error('Escrow account has 0 NFT balance');
        await base44.asServiceRole.entities.NFT.update(nft_id, {
          in_escrow: false,
          escrow_signature: null,
        });
        return Response.json({ 
          success: false, 
          error: 'NFT is no longer in escrow (already transferred or withdrawn)',
          details: 'Escrow balance is 0'
        }, { status: 400, headers: corsHeaders });
      }

      const nftTransferTx = new Transaction();

      // Create buyer token account if needed
      const buyerAccountInfo = await connection.getAccountInfo(buyerTokenAccount);
      if (!buyerAccountInfo) {
        nftTransferTx.add(
          createAssociatedTokenAccountInstruction(
            escrowWallet.publicKey,
            buyerTokenAccount,
            buyerPublicKey,
            nftMintPublicKey,
            TOKEN_PROGRAM_ID,
            ASSOCIATED_TOKEN_PROGRAM_ID
          )
        );
      }

      // Transfer NFT from escrow to buyer
      nftTransferTx.add(
        createTransferInstruction(
          escrowTokenAccount,
          buyerTokenAccount,
          escrowWallet.publicKey,
          1,
          [],
          TOKEN_PROGRAM_ID
        )
      );

      // Get fresh blockhash for the transfer
      const { blockhash: transferBlockhash, lastValidBlockHeight: transferLastValid } = await connection.getLatestBlockhash('confirmed');
      nftTransferTx.recentBlockhash = transferBlockhash;
      nftTransferTx.feePayer = escrowWallet.publicKey;

      // Send with skipPreflight to avoid RPC simulation issues
      const nftTxSignature = await connection.sendTransaction(nftTransferTx, [escrowWallet], {
        skipPreflight: true,
        preflightCommitment: 'confirmed',
      });
      console.log('NFT transfer sent:', nftTxSignature);
      
      // Wait for confirmation
      try {
        await connection.confirmTransaction({
          signature: nftTxSignature,
          blockhash: transferBlockhash,
          lastValidBlockHeight: transferLastValid,
        }, 'confirmed');
        console.log('✅ NFT transferred:', nftTxSignature);
      } catch (confirmErr) {
        // Check status even if confirmation times out
        const status = await connection.getSignatureStatus(nftTxSignature);
        if (status?.value?.err) {
          throw new Error(`NFT transfer failed: ${JSON.stringify(status.value.err)}`);
        }
        console.log('NFT transfer status:', status?.value?.confirmationStatus || 'pending');
      }
      const nftSignature = nftTxSignature;

      // ============================================
      // UPDATE DATABASE - use service role to avoid permission issues
      // NEVER query User entity - it causes 403 errors
      // ============================================
      console.log('Updating NFT database record...');
      await base44.asServiceRole.entities.NFT.update(nft_id, {
        owner: buyer_wallet,
        owner_name: "New Owner",
        last_sale_price: nft.price,
        last_sale_date: new Date().toISOString(),
        is_listed: false,
        in_escrow: false,
        status: "sold",
        escrow_signature: null,
      });
      console.log('NFT record updated');

      // Create transaction record
      console.log('Creating transaction record...');
      await base44.asServiceRole.entities.Transaction.create({
        nft_id: nft_id,
        nft_title: nft.title,
        nft_image: nft.image_url,
        from_address: nft.owner,
        from_name: nft.owner_name || "Seller",
        to_address: buyer_wallet,
        to_name: "Buyer",
        price: nft.price,
        transaction_hash: nftSignature,
        transaction_type: "sale",
        blockchain: "Solana",
      });
      console.log('Transaction record created');

      console.log('✅ Purchase completed successfully');

      return Response.json({
        success: true,
        signature: nftSignature,
        payment_signature: paymentSignature,
        nft_signature: nftSignature,
        message: "NFT purchased successfully!",
        explorer_urls: {
          payment: `https://solscan.io/tx/${paymentSignature}`,
          nft_transfer: `https://solscan.io/tx/${nftSignature}`,
        },
      }, { headers: corsHeaders });
    }

    return Response.json({ success: false, error: 'Invalid action' }, { status: 400, headers: corsHeaders });

  } catch (error) {
    console.error('Error in purchaseNFT:', error);
    return Response.json({
      success: false,
      error: 'Failed to process NFT purchase',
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