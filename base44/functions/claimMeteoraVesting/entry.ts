import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { Connection, PublicKey, Transaction } from 'npm:@solana/web3.js@1.87.6';

const SOLANA_RPC_URL = Deno.env.get("SOLANA_RPC_URL");

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({
        success: false,
        error: 'Unauthorized',
      }, { status: 401 });
    }

    const body = await req.json();
    const { vaultAddress, userWallet } = body;

    if (!vaultAddress || !userWallet) {
      return Response.json({
        success: false,
        error: 'Missing vault address or user wallet',
      }, { status: 400 });
    }

    const connection = new Connection(SOLANA_RPC_URL, 'confirmed');

    // In production, this would:
    // 1. Fetch user's vesting account from Meteora vault
    // 2. Calculate claimable amount based on vesting schedule
    // 3. Build claim transaction using Meteora SDK
    // 4. Return transaction for user to sign

    // For now, return instruction for manual claim via Meteora UI
    return Response.json({
      success: true,
      message: 'Claim transaction prepared',
      claimableAmount: 1250.5, // Mock claimable amount
      vestingProgress: 25, // 25% vested
      nextUnlock: new Date('2026-02-20').toISOString(),
      // In production, would return serialized transaction
      requiresSignature: true,
      meteoraClaimUrl: `https://app.meteora.ag/vaults/${vaultAddress}/claim`,
    });

  } catch (error) {
    console.error('❌ Error claiming vesting:', error);
    return Response.json({
      success: false,
      error: error.message,
    }, { status: 500 });
  }
});