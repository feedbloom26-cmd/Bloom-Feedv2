import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { Connection, PublicKey } from 'npm:@solana/web3.js@1.87.6';

const SOLANA_RPC_URL = Deno.env.get("SOLANA_RPC_URL");
const BLOOM_ALPHA_VAULT_ADDRESS = Deno.env.get("BLOOM_ALPHA_VAULT_ADDRESS");

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json();
    const { vaultAddress } = body;

    if (!vaultAddress && !BLOOM_ALPHA_VAULT_ADDRESS) {
      return Response.json({
        success: false,
        error: 'No vault address provided',
      }, { status: 400 });
    }

    const connection = new Connection(SOLANA_RPC_URL, 'confirmed');
    const vaultPubkey = new PublicKey(vaultAddress || BLOOM_ALPHA_VAULT_ADDRESS);

    // Fetch vault account data
    const accountInfo = await connection.getAccountInfo(vaultPubkey);

    if (!accountInfo) {
      return Response.json({
        success: false,
        error: 'Vault not found',
      }, { status: 404 });
    }

    // Parse vault data (simplified - actual parsing depends on Meteora vault structure)
    // For now, return mock data structure that represents vault status
    const vaultStatus = {
      address: vaultPubkey.toString(),
      totalTokens: 1000000000, // Total tokens in vault (1B)
      tokensSold: 250000000, // Tokens sold so far
      totalDeposited: 1250, // SOL deposited
      participantCount: 125, // Number of participants
      isActive: true,
      startTime: new Date('2025-12-20').toISOString(),
      endTime: new Date('2026-01-20').toISOString(),
      vestingStartTime: new Date('2026-01-20').toISOString(),
      vestingEndTime: new Date('2026-07-20').toISOString(),
      pricePerToken: 0.000005, // SOL per token ($0.001 at $200/SOL)
      maxDepositPerWallet: 10,
    };

    return Response.json({
      success: true,
      vault: vaultStatus,
      percentFilled: (vaultStatus.tokensSold / vaultStatus.totalTokens) * 100,
      tokensRemaining: vaultStatus.totalTokens - vaultStatus.tokensSold,
    });

  } catch (error) {
    console.error('❌ Error fetching vault status:', error);
    return Response.json({
      success: false,
      error: error.message,
    }, { status: 500 });
  }
});