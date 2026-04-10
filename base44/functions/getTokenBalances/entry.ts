import { Connection, PublicKey } from 'npm:@solana/web3.js@1.95.8';
import { TOKEN_PROGRAM_ID } from 'npm:@solana/spl-token@0.4.9';

Deno.serve(async (req) => {
  try {
    const { walletAddress } = await req.json();

    if (!walletAddress) {
      return Response.json({ success: false, error: 'Wallet address required' });
    }

    const rpcUrl = Deno.env.get('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';
    const connection = new Connection(rpcUrl, 'confirmed');
    const publicKey = new PublicKey(walletAddress);

    // Get all token accounts for this wallet
    const tokenAccounts = await connection.getParsedTokenAccountsByOwner(
      publicKey,
      { programId: TOKEN_PROGRAM_ID }
    );

    const tokens = tokenAccounts.value
      .map(account => {
        const info = account.account.data.parsed.info;
        return {
          mint: info.mint,
          balance: info.tokenAmount.uiAmount || 0,
          decimals: info.tokenAmount.decimals,
          symbol: info.mint.slice(0, 4) + '...' + info.mint.slice(-4), // Will be replaced with actual metadata
        };
      })
      .filter(token => token.balance > 0); // Only show tokens with balance

    return Response.json({
      success: true,
      tokens: tokens
    });

  } catch (error) {
    console.error('Get token balances error:', error);
    return Response.json({ 
      success: false, 
      error: error.message || 'Failed to get token balances' 
    });
  }
});