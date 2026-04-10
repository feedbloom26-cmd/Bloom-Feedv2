import { Connection, PublicKey } from 'npm:@solana/web3.js@1.87.6';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  try {
    const base44 = createClientFromRequest(req);
    await base44.auth.me(); // Verify auth

    const { wallet_addresses } = await req.json();

    if (!wallet_addresses || !Array.isArray(wallet_addresses)) {
      return Response.json({ error: 'Invalid wallet_addresses' }, { status: 400 });
    }

    const rpcUrl = Deno.env.get('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';
    const connection = new Connection(rpcUrl, 'confirmed');

    const BLOOM_MINT = new PublicKey(Deno.env.get('BLOOM_TOKEN_MINT_ADDRESS'));

    const walletsData = [];
    let totalSOL = 0;
    let totalBLOOM = 0;
    let totalValueUSD = 0;

    for (const address of wallet_addresses) {
      try {
        const pubkey = new PublicKey(address);

        // Get SOL balance
        const solBalance = await connection.getBalance(pubkey) / 1e9;
        totalSOL += solBalance;

        // Get BLOOM balance
        let bloomBalance = 0;
        const tokenAccounts = await connection.getParsedTokenAccountsByOwner(
          pubkey,
          { mint: BLOOM_MINT }
        );

        if (tokenAccounts.value.length > 0) {
          bloomBalance = tokenAccounts.value[0].account.data.parsed.info.tokenAmount.uiAmount || 0;
          totalBLOOM += bloomBalance;
        }

        // Get all token accounts for counting
        const allTokenAccounts = await connection.getParsedTokenAccountsByOwner(
          pubkey,
          { programId: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA') }
        );

        const tokenCount = allTokenAccounts.value.length;

        // Estimate USD value (simplified - SOL at ~$100, BLOOM at ~$0.01)
        const valueUSD = (solBalance * 100) + (bloomBalance * 0.01);
        totalValueUSD += valueUSD;

        walletsData.push({
          address,
          sol_balance: solBalance,
          bloom_balance: bloomBalance,
          token_count: tokenCount,
          total_value_usd: valueUSD
        });

      } catch (error) {
        console.error(`Error fetching wallet ${address}:`, error);
        walletsData.push({
          address,
          error: error.message,
          sol_balance: 0,
          bloom_balance: 0,
          token_count: 0,
          total_value_usd: 0
        });
      }
    }

    return Response.json({
      success: true,
      wallets: walletsData,
      total_sol: totalSOL,
      total_bloom: totalBLOOM,
      total_value_usd: totalValueUSD,
      wallet_count: wallet_addresses.length
    });

  } catch (error) {
    console.error('Get multi-wallet portfolio error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});