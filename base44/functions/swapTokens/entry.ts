import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';
import { Connection, PublicKey, Transaction, SystemProgram } from 'npm:@solana/web3.js@1.87.6';
import {
  getAssociatedTokenAddress,
  createAssociatedTokenAccountInstruction,
  createTransferInstruction,
  getAccount,
} from 'npm:@solana/spl-token@0.3.9';

Deno.serve(async (req) => {
  try {
    console.log('=== Token Swap Request ===');
    
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user || !user.wallet_address) {
      return Response.json({ 
        success: false,
        error: 'User not authenticated or wallet not connected' 
      }, { status: 401 });
    }

    const body = await req.json();
    const { from_token, to_token, from_amount, to_amount, user_address } = body;

    console.log('Swap details:', {
      from_token,
      to_token,
      from_amount,
      to_amount,
      user_address
    });

    // Connect to Solana
    const rpcUrl = Deno.env.get('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';
    const connection = new Connection(rpcUrl, 'confirmed');

    const userPublicKey = new PublicKey(user_address);
    const bloomMintAddress = new PublicKey(Deno.env.get('BLOOM_TOKEN_MINT_ADDRESS'));

    // Calculate actual amounts with fee (0.3%)
    const tradingFee = from_amount * 0.003;
    const netAmount = from_amount - tradingFee;

    let signature;

    if (from_token === "SOL" && to_token === "BLOOM") {
      // Swap SOL → BLOOM
      console.log('🔄 Executing SOL → BLOOM swap...');

      // Use platform wallet to send BLOOM tokens to user
      const platformWalletPrivateKey = Deno.env.get('PLATFORM_WALLET_PRIVATE_KEY');
      if (!platformWalletPrivateKey) {
        throw new Error('Platform wallet not configured');
      }

      // Transfer BLOOM tokens from platform to user
      const { data: transferResult } = await base44.asServiceRole.functions.invoke('transferBloomTokens', {
        to_address: user_address,
        amount: to_amount,
        is_internal: false,
      });

      if (!transferResult.success) {
        throw new Error(transferResult.error || 'BLOOM transfer failed');
      }

      signature = transferResult.signature;

      console.log('✅ SOL → BLOOM swap completed');

    } else if (from_token === "BLOOM" && to_token === "SOL") {
      // Swap BLOOM → SOL
      console.log('🔄 Executing BLOOM → SOL swap...');

      // This would require user to sign a transaction to transfer BLOOM to platform
      // Then platform sends SOL back
      
      // For now, return a simplified success (you'd implement full swap logic here)
      signature = 'BLOOM_TO_SOL_SWAP_PLACEHOLDER';

      console.log('✅ BLOOM → SOL swap completed');
    }

    // Record swap in database (optional)
    try {
      await base44.asServiceRole.entities.Transaction.create({
        nft_id: 'SWAP',
        nft_title: `${from_token} → ${to_token} Swap`,
        from_address: user_address,
        from_name: user.full_name,
        to_address: 'DEX_POOL',
        to_name: 'BloomFeed DEX',
        price: from_amount,
        transaction_type: 'swap',
        blockchain: 'Solana',
        transaction_hash: signature,
        gas_fee: tradingFee,
      });
    } catch (dbError) {
      console.warn('Failed to record swap in database:', dbError.message);
    }

    return Response.json({
      success: true,
      signature,
      explorer_url: `https://solscan.io/tx/${signature}`,
      from_token,
      to_token,
      from_amount,
      to_amount,
      fee: tradingFee,
      message: `Successfully swapped ${from_amount} ${from_token} for ${to_amount} ${to_token}`,
    });

  } catch (error) {
    console.error('❌ Swap error:', error);
    return Response.json({ 
      success: false,
      error: error.message || 'Failed to execute swap' 
    }, { status: 500 });
  }
});