import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';
import { Connection, PublicKey } from 'npm:@solana/web3.js@1.87.6';
import { getAssociatedTokenAddress } from 'npm:@solana/spl-token@0.3.9';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user || !user.wallet_address) {
      return Response.json({ error: 'User not authenticated or wallet not connected' }, { status: 401 });
    }

    const { nft_id } = await req.json();

    if (!nft_id) {
      return Response.json({ error: 'Missing nft_id' }, { status: 400 });
    }

    // Get NFT
    const nfts = await base44.asServiceRole.entities.NFT.list();
    const nft = nfts.find(n => n.id === nft_id);

    if (!nft) {
      return Response.json({ error: 'NFT not found' }, { status: 404 });
    }

    // Connect to Solana
    const rpcUrl = Deno.env.get('SOLANA_RPC_URL');
    const connection = new Connection(rpcUrl, 'confirmed');

    const walletPublicKey = new PublicKey(user.wallet_address);
    const mintPublicKey = new PublicKey(nft.contract_address);

    // Get associated token account
    const tokenAccount = await getAssociatedTokenAddress(mintPublicKey, walletPublicKey);
    
    // Get token balance
    const balance = await connection.getTokenAccountBalance(tokenAccount);
    const owns = balance.value.uiAmount > 0;

    // Update database if ownership changed
    if (owns && nft.owner !== user.wallet_address) {
      await base44.asServiceRole.entities.NFT.update(nft_id, {
        owner: user.wallet_address,
        owner_name: user.full_name,
      });
    }

    return Response.json({
      success: true,
      owns,
      balance: balance.value.uiAmount,
      wallet: user.wallet_address,
      mint: nft.contract_address,
    });

  } catch (error) {
    console.error('Error verifying ownership:', error);
    return Response.json({ 
      error: 'Failed to verify ownership', 
      details: error.message 
    }, { status: 500 });
  }
});