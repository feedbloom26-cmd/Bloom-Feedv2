import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { from_wallet, to_wallet, amount_sol } = body;

    if (!from_wallet || !to_wallet || !amount_sol) {
      return Response.json({ success: false, error: 'Missing parameters' }, { status: 400 });
    }

    const rpcUrl = Deno.env.get('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';

    // Import Solana
    const web3 = await import('npm:@solana/web3.js@1.95.8');
    const { Connection, PublicKey, SystemProgram, Transaction, LAMPORTS_PER_SOL } = web3;

    const connection = new Connection(rpcUrl, 'confirmed');
    
    const fromPubkey = new PublicKey(from_wallet);
    const toPubkey = new PublicKey(to_wallet);
    
    const transaction = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey,
        toPubkey,
        lamports: Math.floor(amount_sol * LAMPORTS_PER_SOL),
      })
    );

    const { blockhash } = await connection.getLatestBlockhash('confirmed');
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = fromPubkey;

    // Serialize transaction for frontend to sign
    const serialized = transaction.serialize({ requireAllSignatures: false }).toString('base64');

    return Response.json({
      success: true,
      transaction_data: serialized
    });

  } catch (error) {
    console.error('Error creating payment transaction:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});