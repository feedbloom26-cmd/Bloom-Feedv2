import { Connection, PublicKey } from 'npm:@solana/web3.js@1.87.6';

Deno.serve(async (req) => {
  // Handle CORS preflight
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
    const { wallet_address, token_address } = await req.json();

    if (!wallet_address || !token_address) {
      return Response.json({ 
        error: 'Missing wallet_address or token_address' 
      }, { status: 400 });
    }

    const rpcUrl = Deno.env.get('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';
    const connection = new Connection(rpcUrl, 'confirmed');

    const walletPubkey = new PublicKey(wallet_address);
    const tokenMintPubkey = new PublicKey(token_address);

    // Get all token accounts for this wallet
    const tokenAccounts = await connection.getParsedTokenAccountsByOwner(
      walletPubkey,
      { mint: tokenMintPubkey }
    );

    let balance = 0;
    let decimals = 9;

    if (tokenAccounts.value.length > 0) {
      const accountInfo = tokenAccounts.value[0].account.data.parsed.info;
      balance = accountInfo.tokenAmount.uiAmount || 0;
      decimals = accountInfo.tokenAmount.decimals;
    }

    return Response.json({
      success: true,
      balance,
      decimals,
      raw_balance: tokenAccounts.value.length > 0 
        ? tokenAccounts.value[0].account.data.parsed.info.tokenAmount.amount 
        : '0'
    });

  } catch (error) {
    console.error('Get wallet token balance error:', error);
    return Response.json({ 
      success: false,
      error: error.message || 'Failed to get token balance',
      balance: 0
    }, { status: 500 });
  }
});