import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { Connection, PublicKey, Keypair, Transaction, sendAndConfirmTransaction } from 'npm:@solana/web3.js@1.87.6';
import { getAssociatedTokenAddress, createAssociatedTokenAccountInstruction, createTransferInstruction, getAccount } from 'npm:@solana/spl-token@0.3.9';
import bs58 from 'npm:bs58@5.0.0';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { investment_id } = await req.json();

    if (!investment_id) {
      return Response.json({ error: 'investment_id is required' }, { status: 400 });
    }

    // Fetch investment record
    const investments = await base44.asServiceRole.entities.Investment.filter({ id: investment_id });
    if (investments.length === 0) {
      return Response.json({ error: 'Investment not found' }, { status: 404 });
    }

    const investment = investments[0];

    // Calculate claimable tokens
    const now = new Date();
    const vestingStart = new Date(investment.vesting_start_date);
    const monthsElapsed = Math.floor((now - vestingStart) / (30 * 24 * 60 * 60 * 1000));
    
    if (monthsElapsed < 0) {
      return Response.json({ error: 'Vesting has not started yet' }, { status: 400 });
    }

    // Calculate tokens unlocked
    const tokensUnlockedByVesting = Math.min(
      investment.vesting_amount,
      (investment.vesting_amount / investment.vesting_duration_months) * monthsElapsed
    );
    
    const totalUnlocked = investment.tge_amount + tokensUnlockedByVesting;
    const claimableTokens = totalUnlocked - (investment.tokens_claimed || 0);

    if (claimableTokens <= 0) {
      return Response.json({ 
        error: 'No tokens available to claim',
        claimable: 0,
        already_claimed: investment.tokens_claimed,
        total_unlocked: totalUnlocked
      }, { status: 400 });
    }

    console.log(`💰 Claiming ${claimableTokens} tokens for ${investment.investor_name}`);

    // Get Solana configuration
    const RPC_URL = Deno.env.get('SOLANA_RPC_URL');
    const PLATFORM_WALLET_KEY = Deno.env.get('PLATFORM_WALLET_PRIVATE_KEY');
    const BLOOM_TOKEN_MINT = Deno.env.get('BLOOM_TOKEN_MINT_ADDRESS');
    const BLOOM_DECIMALS = parseInt(Deno.env.get('BLOOM_TOKEN_DECIMALS') || '6');

    if (!RPC_URL || !PLATFORM_WALLET_KEY || !BLOOM_TOKEN_MINT) {
      return Response.json({ error: 'Solana configuration missing' }, { status: 500 });
    }

    // Connect to Solana
    const connection = new Connection(RPC_URL, 'confirmed');
    const platformWalletKeypair = Keypair.fromSecretKey(bs58.decode(PLATFORM_WALLET_KEY));
    const mintPublicKey = new PublicKey(BLOOM_TOKEN_MINT);
    const recipientPublicKey = new PublicKey(investment.investor_address);

    console.log('🔗 Connected to Solana');

    // Get token accounts
    const platformTokenAccount = await getAssociatedTokenAddress(
      mintPublicKey,
      platformWalletKeypair.publicKey
    );

    const recipientTokenAccount = await getAssociatedTokenAddress(
      mintPublicKey,
      recipientPublicKey
    );

    // Check if recipient token account exists, create if not
    const transaction = new Transaction();
    
    try {
      await getAccount(connection, recipientTokenAccount);
      console.log('✅ Recipient token account exists');
    } catch (error) {
      console.log('⚠️ Creating recipient token account...');
      transaction.add(
        createAssociatedTokenAccountInstruction(
          platformWalletKeypair.publicKey,
          recipientTokenAccount,
          recipientPublicKey,
          mintPublicKey
        )
      );
    }

    // Add transfer instruction
    const amountWithDecimals = Math.floor(claimableTokens * Math.pow(10, BLOOM_DECIMALS));
    
    transaction.add(
      createTransferInstruction(
        platformTokenAccount,
        recipientTokenAccount,
        platformWalletKeypair.publicKey,
        amountWithDecimals
      )
    );

    // Send transaction with retry logic
    let signature;
    let retries = 3;
    
    while (retries > 0) {
      try {
        signature = await sendAndConfirmTransaction(
          connection,
          transaction,
          [platformWalletKeypair],
          {
            commitment: 'confirmed',
            maxRetries: 3
          }
        );
        console.log('✅ Transaction confirmed:', signature);
        break;
      } catch (error) {
        retries--;
        console.log(`❌ Transaction failed, retries left: ${retries}`, error.message);
        if (retries === 0) throw error;
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }

    // Update investment record
    await base44.asServiceRole.entities.Investment.update(investment.id, {
      tokens_claimed: (investment.tokens_claimed || 0) + claimableTokens,
      last_claim_date: now.toISOString(),
      last_claim_signature: signature
    });

    console.log('✅ Investment record updated');

    // Log activity
    await base44.asServiceRole.entities.DealActivity.create({
      deal_id: investment.round_id || 'system',
      deal_company_name: investment.investor_name,
      activity_type: 'Note',
      content: `Claimed ${(claimableTokens / 1000000).toFixed(2)}M vesting tokens`,
      user_email: user.email,
      user_name: user.full_name
    });

    return Response.json({
      success: true,
      claimed_tokens: claimableTokens,
      signature: signature,
      explorer_url: `https://solscan.io/tx/${signature}`,
      total_claimed: (investment.tokens_claimed || 0) + claimableTokens,
      remaining_locked: investment.tokens_allocated - ((investment.tokens_claimed || 0) + claimableTokens)
    });

  } catch (error) {
    console.error('❌ Claim error:', error);
    return Response.json({ 
      error: error.message || 'Failed to claim vesting tokens',
      details: error.toString()
    }, { status: 500 });
  }
});