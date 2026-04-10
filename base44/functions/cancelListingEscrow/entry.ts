import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { Connection, PublicKey, Transaction, Keypair, sendAndConfirmTransaction } from 'npm:@solana/web3.js@1.95.8';
import {
  getAssociatedTokenAddress,
  createTransferInstruction,
  TOKEN_PROGRAM_ID,
} from 'npm:@solana/spl-token@0.4.9';

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    });
  }

  try {
    const base44 = createClientFromRequest(req);
    
    const isAuth = await base44.auth.isAuthenticated();
    if (!isAuth) {
      return Response.json({ error: 'User not authenticated' }, { status: 401 });
    }
    
    let user = null;
    try {
      user = await base44.auth.me();
    } catch (e) {
      console.log('Could not get user details');
    }
    
    if (!user?.wallet_address) {
      return Response.json({ error: 'Wallet not connected' }, { status: 401 });
    }

    const { nft_id } = await req.json();

    if (!nft_id) {
      return Response.json({ error: 'Missing nft_id' }, { status: 400 });
    }

    // Get NFT using list and find to avoid any filter issues
    let nft = null;
    try {
      const nftList = await base44.asServiceRole.entities.NFT.list();
      nft = nftList.find(n => n.id === nft_id);
    } catch (e) {
      console.error('Error fetching NFT:', e);
      return Response.json({ success: false, error: 'Failed to fetch NFT' }, { status: 500 });
    }

    if (!nft) {
      return Response.json({ error: 'NFT not found' }, { status: 404 });
    }

    if (nft.owner !== user.wallet_address) {
      return Response.json({ error: 'You do not own this NFT' }, { status: 403 });
    }

    if (!nft.in_escrow) {
      return Response.json({ error: 'NFT is not in escrow' }, { status: 400 });
    }

    console.log('Canceling listing and returning NFT from escrow:', nft_id);

    // Connect to Solana
    const rpcUrl = Deno.env.get('SOLANA_RPC_URL');
    const connection = new Connection(rpcUrl, 'confirmed');

    // Get platform escrow wallet
    const platformWalletPrivateKey = Deno.env.get('PLATFORM_WALLET_PRIVATE_KEY');
    const secretKey = Uint8Array.from(JSON.parse(platformWalletPrivateKey));
    const escrowWallet = Keypair.fromSecretKey(secretKey);

    const ownerPublicKey = new PublicKey(user.wallet_address);
    const nftMintPublicKey = new PublicKey(nft.contract_address);

    // Get token accounts
    const escrowTokenAccount = await getAssociatedTokenAddress(nftMintPublicKey, escrowWallet.publicKey);
    const ownerTokenAccount = await getAssociatedTokenAddress(nftMintPublicKey, ownerPublicKey);

    // Transfer NFT back from escrow to owner
    const transaction = new Transaction().add(
      createTransferInstruction(
        escrowTokenAccount,
        ownerTokenAccount,
        escrowWallet.publicKey,
        1,
        [],
        TOKEN_PROGRAM_ID
      )
    );

    const signature = await sendAndConfirmTransaction(connection, transaction, [escrowWallet]);
    console.log('✅ NFT returned from escrow:', signature);

    // Update NFT in database
    await base44.asServiceRole.entities.NFT.update(nft_id, {
      is_listed: false,
      in_escrow: false,
      status: "not_listed",
      escrow_signature: null,
    });

    return Response.json({
      success: true,
      signature,
      message: 'NFT returned from escrow and listing canceled',
      explorer_url: `https://solscan.io/tx/${signature}?cluster=devnet`,
    });

  } catch (error) {
    console.error('Error canceling escrow listing:', error);
    return Response.json({ 
      error: 'Failed to cancel escrow listing', 
      details: error.message 
    }, { status: 500 });
  }
});