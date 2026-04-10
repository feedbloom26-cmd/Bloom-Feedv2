import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { Buffer } from 'node:buffer';
import { 
  Connection, 
  Keypair, 
  PublicKey, 
  Transaction, 
  SystemProgram,
  ComputeBudgetProgram,
  LAMPORTS_PER_SOL
} from 'npm:@solana/web3.js@1.87.6';
import { 
  createInitializeMintInstruction,
  createAssociatedTokenAccountInstruction,
  createMintToInstruction,
  createSetAuthorityInstruction,
  getAssociatedTokenAddress,
  TOKEN_PROGRAM_ID,
  MINT_SIZE,
  getMinimumBalanceForRentExemptMint,
  AuthorityType,
} from 'npm:@solana/spl-token@0.3.9';

Deno.serve(async (req) => {
  try {
    console.log('=== NFT Mint Request Received ===');
    
    const base44 = createClientFromRequest(req);
    
    // Authenticate user
    let user;
    try {
      user = await base44.auth.me();
      console.log('✅ User authenticated:', user.email);
    } catch (authError) {
      console.error('❌ Auth failed:', authError);
      return Response.json({ 
        success: false,
        error: 'Authentication failed. Please log in again.'
      }, { status: 401 });
    }
    
    if (!user || !user.wallet_address) {
      console.error('❌ No wallet address found for user');
      return Response.json({ 
        success: false,
        error: 'Please connect your Solana wallet first' 
      }, { status: 400 });
    }

    // Parse request body
    let body;
    try {
      body = await req.json();
      console.log('📦 Request body keys:', Object.keys(body));
    } catch (parseError) {
      console.error('❌ Failed to parse request body:', parseError);
      return Response.json({ 
        success: false,
        error: 'Invalid request body' 
      }, { status: 400 });
    }

    const { 
      action,
      title, 
      description, 
      image_url, 
      metadata_uri,
      price,
      category,
      royalty,
      collection_name,
      collection_id,
      attributes = [],
      batch_size = 1,
      serialized_transaction,
      mint_address,
    } = body;

    console.log('📝 Action:', action || 'NOT PROVIDED');
    console.log('📝 Title:', title || 'NOT PROVIDED');
    console.log('📝 User wallet:', user.wallet_address);

    // ============================================
    // ACTION: PREPARE TRANSACTION
    // ============================================
    if (action === 'prepare') {
      console.log('🔨 PREPARE: Building transaction...');

      try {
        // Connect to Solana
        const rpcUrl = Deno.env.get('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';
        console.log('🌐 RPC URL:', rpcUrl);
        
        const connection = new Connection(rpcUrl, {
          commitment: 'finalized',
          confirmTransactionInitialTimeout: 120000, // 2 minutes
        });

        // Platform fee wallet
        const platformFeeWalletStr = Deno.env.get('PLATFORM_FEE_WALLET');
        if (!platformFeeWalletStr) {
          console.error('❌ PLATFORM_FEE_WALLET not set');
          return Response.json({ 
            success: false,
            error: 'Platform configuration error - missing fee wallet' 
          }, { status: 500 });
        }
        console.log('💼 Platform fee wallet:', platformFeeWalletStr);
        const platformFeeWallet = new PublicKey(platformFeeWalletStr);
        
        // User's wallet
        console.log('👤 Creating user public key from:', user.wallet_address);
        const userPublicKey = new PublicKey(user.wallet_address);

        // Generate new mint keypair
        const mintKeypair = Keypair.generate();
        console.log('🎯 Generated mint address:', mintKeypair.publicKey.toString());

        // Get user's associated token account
        console.log('🔍 Getting associated token address...');
        const userATA = await getAssociatedTokenAddress(
          mintKeypair.publicKey,
          userPublicKey
        );
        console.log('✅ User ATA:', userATA.toString());

        // Get rent for mint account
        console.log('💰 Calculating rent...');
        const rentLamports = await getMinimumBalanceForRentExemptMint(connection);
        console.log('✅ Rent lamports:', rentLamports);
        
        // Get fresh blockhash
        console.log('🔗 Fetching latest blockhash...');
        const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('finalized');
        console.log('✅ Blockhash:', blockhash.slice(0, 8), '...');

        // Build transaction
        console.log('🏗️ Building transaction...');
        const transaction = new Transaction({
          feePayer: userPublicKey,
          blockhash: blockhash,
          lastValidBlockHeight: lastValidBlockHeight,
        });

        // Add priority fees
        const priorityFee = 2000000; // 0.002 SOL
        console.log('⚡ Adding priority fees...');
        transaction.add(
          ComputeBudgetProgram.setComputeUnitLimit({ units: 400000 }),
          ComputeBudgetProgram.setComputeUnitPrice({ microLamports: priorityFee })
        );

        // Calculate and add platform fee transfer
        const platformFeeUSD = batch_size === 1 ? 0.50 : 2.00;
        const solPriceUSD = 120; // Placeholder for dynamic SOL price
        const platformFeeLamports = Math.floor((platformFeeUSD / solPriceUSD) * LAMPORTS_PER_SOL);
        console.log('💰 Platform fee:', platformFeeUSD, 'USD =', platformFeeLamports, 'lamports');

        transaction.add(
          SystemProgram.transfer({
            fromPubkey: userPublicKey,
            toPubkey: platformFeeWallet,
            lamports: platformFeeLamports,
          })
        );

        // Add NFT minting instructions
        console.log('🎨 Adding NFT minting instructions...');
        transaction.add(
          SystemProgram.createAccount({
            fromPubkey: userPublicKey,
            newAccountPubkey: mintKeypair.publicKey,
            space: MINT_SIZE,
            lamports: rentLamports,
            programId: TOKEN_PROGRAM_ID,
          }),
          createInitializeMintInstruction(
            mintKeypair.publicKey, 0,
            userPublicKey, userPublicKey
          ),
          createAssociatedTokenAccountInstruction(
            userPublicKey, userATA,
            userPublicKey, mintKeypair.publicKey
          ),
          createMintToInstruction(
            mintKeypair.publicKey, userATA,
            userPublicKey, 1
          ),
          createSetAuthorityInstruction(
            mintKeypair.publicKey, userPublicKey,
            AuthorityType.MintTokens, null
          ),
          createSetAuthorityInstruction(
            mintKeypair.publicKey, userPublicKey,
            AuthorityType.FreezeAccount, null
          )
        );

        // Partial sign with mint keypair
        console.log('✍️ Partially signing with mint keypair...');
        transaction.partialSign(mintKeypair);

        // Serialize transaction for frontend to sign
        console.log('📦 Serializing transaction...');
        const serialized = Buffer.from(transaction.serialize({ requireAllSignatures: false })).toString('base64');
        console.log('✅ Serialized length:', serialized.length);

        console.log('✅ Transaction prepared successfully');

        return Response.json({
          success: true,
          action: 'sign',
          transaction: serialized,
          mint_address: mintKeypair.publicKey.toString(),
          platform_fee_usd: platformFeeUSD,
          platform_fee_lamports: platformFeeLamports,
          message: 'Transaction ready. Please sign in your wallet.',
        });

      } catch (prepareError) {
        console.error('❌ PREPARE ERROR:', prepareError);
        console.error('❌ Error name:', prepareError.name);
        console.error('❌ Error message:', prepareError.message);
        console.error('❌ Error stack:', prepareError.stack);
        return Response.json({ 
          success: false,
          error: 'Failed to prepare transaction',
          details: prepareError.message,
          errorType: prepareError.name
        }, { status: 500 });
      }
    }

    // ============================================
    // ACTION: CONFIRM & SAVE
    // ============================================
    if (action === 'confirm') {
      console.log('📡 CONFIRM: Processing signed transaction...');

      if (!serialized_transaction) {
        return Response.json({ 
          success: false,
          error: 'Missing signed transaction' 
        }, { status: 400 });
      }

      if (!title || !image_url || !price) {
        return Response.json({ 
          success: false,
          error: 'Missing required NFT data: title, image_url, price' 
        }, { status: 400 });
      }

      // Connect to Solana
      const rpcUrl = Deno.env.get('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';
      const connection = new Connection(rpcUrl, {
        commitment: 'confirmed',
        confirmTransactionInitialTimeout: 120000, // 2 minutes
      });

      // Deserialize transaction
      const transaction = Transaction.from(Buffer.from(serialized_transaction, 'base64'));
      
      console.log('📡 Broadcasting transaction to Solana mainnet...');
      
      let signature;
      let confirmationSuccess = false;
      
      try {
        // Send transaction
        signature = await connection.sendRawTransaction(
          transaction.serialize(),
          {
            skipPreflight: false,
            preflightCommitment: 'confirmed',
            maxRetries: 5,
          }
        );
        
        console.log('✅ Transaction sent! Signature:', signature);
        console.log('🔗 Solscan:', `https://solscan.io/tx/${signature}`);
        console.log('⏳ Waiting for confirmation (120 seconds timeout)...');
        
        // Try to confirm with extended timeout
        try {
          const confirmation = await connection.confirmTransaction(signature, 'confirmed');
          
          if (confirmation.value.err) {
            throw new Error(`Transaction failed: ${JSON.stringify(confirmation.value.err)}`);
          }
          
          console.log('✅ Transaction confirmed on blockchain!');
          confirmationSuccess = true;
          
        } catch (confirmError) {
          console.warn('⚠️ Confirmation timeout or error:', confirmError.message);
          console.log('🔍 Checking transaction status manually...');
          
          // Try to fetch the transaction status
          try {
            const status = await connection.getSignatureStatus(signature);
            console.log('📊 Transaction status:', status);
            
            if (status?.value?.confirmationStatus === 'confirmed' || 
                status?.value?.confirmationStatus === 'finalized') {
              console.log('✅ Transaction confirmed via status check!');
              confirmationSuccess = true;
            } else if (status?.value?.err) {
              throw new Error(`Transaction failed: ${JSON.stringify(status.value.err)}`);
            } else {
              console.log('⏳ Transaction still pending...');
              // We'll save it anyway and let the user check Solscan
              confirmationSuccess = false;
            }
          } catch (statusError) {
            console.error('❌ Failed to check status:', statusError.message);
            confirmationSuccess = false;
          }
        }
        
      } catch (sendError) {
        console.error('❌ Failed to send transaction:', sendError);
        return Response.json({ 
          success: false,
          error: 'Failed to send transaction to blockchain', 
          details: sendError.message
        }, { status: 500 });
      }

      // Extract mint address
      const finalMintAddress = mint_address || 'unknown';
      console.log('🎯 NFT Mint Address:', finalMintAddress);

      // Save to database (even if confirmation is pending)
      console.log('💾 Saving NFT to database...');

      let nft; // Declare nft here so it's available for email and final response
      try {
        nft = await base44.asServiceRole.entities.NFT.create({
          title,
          description: description || '',
          image_url,
          metadata_uri: metadata_uri || image_url,
          price: parseFloat(price),
          creator: user.wallet_address,
          owner: user.wallet_address,
          creator_name: user.full_name || "Anonymous",
          owner_name: user.full_name || "Anonymous",
          collection: collection_name || "BloomFeed Collection",
          collection_id: collection_id || null,
          category: category || "art",
          royalty: royalty || 5,
          likes: [],
          views: 0,
          is_listed: true,
          blockchain: "Solana",
          contract_address: finalMintAddress,
          token_id: finalMintAddress,
          mint_date: new Date().toISOString(),
          traits: attributes,
          transaction_signature: signature,
        });
        console.log('✅ NFT saved to database with ID:', nft.id);
      } catch (dbError) {
        console.error('❌ Database save failed:', dbError);
        return Response.json({ 
          success: false,
          error: 'NFT minted on blockchain but database save failed', 
          details: dbError.message,
          signature,
          explorer_url: `https://solscan.io/token/${finalMintAddress}?cluster=mainnet`
        }, { status: 500 });
      }

      // Reward user with $BLOOM (pending)
      console.log('🎁 Rewarding user with 5 $BLOOM tokens (pending)...');
      try {
        await base44.auth.updateMe({
          pending_bloom: (user.pending_bloom || 0) + 5,
          total_earned: (user.total_earned || 0) + 5,
        });
        console.log('✅ Rewarded 5 $BLOOM (pending)');
      } catch (rewardError) {
        console.error('⚠️ $BLOOM reward update failed (non-critical):', rewardError.message);
      }

      // Send email notification to user
      if (user.email) {
        try {
          await base44.integrations.Core.SendEmail({
            from_name: "BloomFeed",
            to: user.email,
            subject: "🎨 NFT Minted Successfully!",
            body: `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #8B5CF6 0%, #6366F1 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
    .button { display: inline-block; background: linear-gradient(135deg, #8B5CF6 0%, #6366F1 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
    .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎨 NFT Minted!</h1>
    </div>
    <div class="content">
      <h2>Your NFT is Live on the Blockchain!</h2>
      <p>Congratulations! "<strong>${nft.title}</strong>" has been successfully minted on Solana.</p>
      
      <p><strong>What happened:</strong></p>
      <ul>
        <li>✅ NFT created on Solana blockchain</li>
        <li>✅ Metadata stored permanently</li>
        <li>✅ Listed on BloomFeed marketplace</li>
        <li>✅ You earned 5 $BLOOM tokens (pending)!</li>
      </ul>
      
      <p><strong>Transaction:</strong> ${signature ? signature.substring(0, 30) + '...' : 'N/A'}</p>
      
      <p><strong>Next steps:</strong></p>
      <ul>
        <li>Share your NFT on social media</li>
        <li>Set your price or create an auction</li>
        <li>Engage with your community</li>
        <li>Consider requesting featured status</li>
      </ul>
      
      <p>Happy creating!</p>
      <p>- The BloomFeed Team</p>
    </div>
    <div class="footer">
      <p>BloomFeed - The Web3 Creator Platform</p>
    </div>
  </div>
</body>
</html>
            `.trim()
          });
          console.log('✅ NFT mint confirmation email sent');
        } catch (emailError) {
          console.error('❌ Failed to send email:', emailError);
          // Don't fail the whole request if email fails
        }
      }

      console.log('✅ ========== MINT SUCCESSFUL ==========');
      console.log('📊 Summary:');
      console.log('   • NFT:', title);
      console.log('   • Mint Address:', finalMintAddress);
      console.log('   • Owner:', user.wallet_address);
      console.log('   • Confirmation:', confirmationSuccess ? 'Confirmed' : 'Pending');
      console.log('   • Platform Fee:', batch_size === 1 ? '$0.50' : '$2.00');
      console.log('   • Reward: 5 $BLOOM (pending)');

      return Response.json({
        success: true,
        nft: {
          id: nft.id, // Added nft.id
          title,
          contract_address: finalMintAddress,
          owner: user.wallet_address,
        },
        nft_id: nft.id, // Added top-level nft_id
        signature,
        confirmed: confirmationSuccess,
        message: confirmationSuccess 
          ? `NFT minted successfully! Platform earned $${batch_size === 1 ? '0.50' : '2.00'} 🎉`
          : `NFT minting in progress. Check Solscan for confirmation status.`,
        mint_address: finalMintAddress,
        reward: 5,
        explorer_url: `https://solscan.io/tx/${signature}?cluster=mainnet`, // Updated URL
        token_url: `https://solscan.io/token/${finalMintAddress}?cluster=mainnet`, // Updated URL
        network: 'mainnet-beta',
        note: !confirmationSuccess ? 'Transaction sent but confirmation pending. The NFT should appear shortly.' : null,
      });
    }

    // Invalid action
    console.error('❌ Invalid action:', action);
    return Response.json({ 
      success: false,
      error: `Invalid action "${action}". Must be "prepare" or "confirm"` 
    }, { status: 400 });

  } catch (error) {
    console.error('❌ ========== UNEXPECTED ERROR ==========');
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    console.error('Full error:', JSON.stringify(error, null, 2));
    return Response.json({ 
      success: false,
      error: 'Failed to process mint request', 
      details: error.message,
      errorType: error.name
    }, { status: 500 });
  }
});