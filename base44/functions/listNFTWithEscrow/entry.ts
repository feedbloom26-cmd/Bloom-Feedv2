import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { Connection, PublicKey, Transaction, Keypair, sendAndConfirmTransaction } from 'npm:@solana/web3.js@1.95.8';
import {
  getAssociatedTokenAddress,
  createTransferCheckedInstruction,
  createAssociatedTokenAccountInstruction,
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
} from 'npm:@solana/spl-token@0.4.9';

// AES-256-GCM decryption for in-app wallet
async function decryptPrivateKey(encryptedData, password) {
  const encoder = new TextEncoder();
  const combined = Uint8Array.from(atob(encryptedData), c => c.charCodeAt(0));
  
  const salt = combined.slice(0, 32);
  const iv = combined.slice(32, 44);
  const encrypted = combined.slice(44);
  
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  );
  
  const key = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
  
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv },
    key,
    encrypted
  );
  
  return new Uint8Array(decrypted);
}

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

  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Content-Type": "application/json",
  };

  try {
    // Parse body
    const body = await req.json();
    const { nft_id, price, wallet_type, password, owner_wallet, force_owner_update } = body;

    // Wallet address is required - use it to identify user
    if (!owner_wallet) {
      return Response.json({ 
        error: 'Wallet not connected',
        details: 'owner_wallet parameter is required' 
      }, { status: 401, headers: corsHeaders });
    }

    // Create SDK client - use service role for all operations
    const base44 = createClientFromRequest(req);
    
    // Find user by wallet address using service role
    let user = null;
    try {
      const users = await base44.asServiceRole.entities.User.filter({ wallet_address: owner_wallet });
      user = users.length > 0 ? users[0] : null;
      console.log('✅ User found by wallet:', owner_wallet, user ? `(${user.email})` : '(no user record)');
    } catch (e) {
      console.error('❌ Error finding user:', e.message);
      // Continue anyway - we'll use wallet address
    }

    if (!nft_id || !price) {
      return Response.json({ error: 'Missing nft_id or price' }, { status: 400, headers: corsHeaders });
    }

    const userWallet = owner_wallet;

    // Get NFT
    let nft = null;
    try {
      const nftList = await base44.asServiceRole.entities.NFT.filter({ id: nft_id });
      nft = nftList.length > 0 ? nftList[0] : null;
    } catch (e) {
      console.error('Error fetching NFT:', e);
      return Response.json({ success: false, error: 'Failed to fetch NFT' }, { status: 500, headers: corsHeaders });
    }

    if (!nft) {
      return Response.json({ error: 'NFT not found' }, { status: 404, headers: corsHeaders });
    }

    // Log current state
    console.log(`Listing request: DB owner=${nft.owner}, User wallet=${userWallet}, Creator=${nft.creator}`);

    if (!nft.contract_address || nft.contract_address === 'unknown') {
      return Response.json({ 
        success: false, 
        error: 'This NFT was not properly minted on-chain. Please re-mint it first.' 
      }, { status: 400, headers: corsHeaders });
    }

    console.log('Listing NFT with escrow:', {
      nft_id,
      owner: userWallet,
      price,
      contract_address: nft.contract_address,
      wallet_type: wallet_type || 'phantom'
    });

    // Connect to Solana
    const rpcUrl = Deno.env.get('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';
    const connection = new Connection(rpcUrl, 'confirmed');

    // Get platform escrow wallet
    const platformWalletPrivateKey = Deno.env.get('PLATFORM_WALLET_PRIVATE_KEY');
    if (!platformWalletPrivateKey) {
      return Response.json({ success: false, error: 'Platform wallet not configured' }, { status: 500, headers: corsHeaders });
    }

    const secretKey = Uint8Array.from(JSON.parse(platformWalletPrivateKey));
    const escrowWallet = Keypair.fromSecretKey(secretKey);

    const ownerPublicKey = new PublicKey(userWallet);
    const nftMintPublicKey = new PublicKey(nft.contract_address);

    // Get token accounts
    const ownerTokenAccount = await getAssociatedTokenAddress(nftMintPublicKey, ownerPublicKey);
    const escrowTokenAccount = await getAssociatedTokenAddress(nftMintPublicKey, escrowWallet.publicKey);

    // Verify owner has the NFT on-chain (this is the ONLY source of truth)
    // Skip DB ownership check completely - on-chain is what matters
    let onChainBalance = 0;
    try {
      const ownerBalance = await connection.getTokenAccountBalance(ownerTokenAccount);
      onChainBalance = ownerBalance.value.uiAmount || 0;
      console.log(`On-chain NFT balance for ${userWallet}: ${onChainBalance}`);
    } catch (error) {
      // Token account doesn't exist - user doesn't have this NFT
      console.log(`Token account doesn't exist for ${userWallet}: ${error.message}`);
      onChainBalance = 0;
    }
    
    if (onChainBalance !== 1) {
      return Response.json({ 
        success: false,
        error: `NFT not found in your wallet. On-chain balance: ${onChainBalance}. Make sure you own this NFT.` 
      }, { status: 400, headers: corsHeaders });
    }
    
    // User has the NFT on-chain - ALWAYS sync DB owner to match blockchain
    if (nft.owner !== userWallet) {
      console.log(`✅ Syncing NFT owner: DB had ${nft.owner}, blockchain confirms ${userWallet} owns it`);
      await base44.asServiceRole.entities.NFT.update(nft_id, { 
        owner: userWallet,
        owner_name: user?.full_name || "Owner",
        is_listed: false,  // Reset listing status since owner changed
        in_escrow: false,
        status: "not_listed"
      });
      nft.owner = userWallet;
    }

    const isInAppWallet = wallet_type === 'inapp';

    // ============================================
    // IN-APP WALLET: Sign and send directly
    // ============================================
    if (isInAppWallet) {
      if (!password) {
        return Response.json({ success: false, error: 'Password required for in-app wallet' }, { status: 400, headers: corsHeaders });
      }

      // Get user's in-app wallet
      const wallets = await base44.asServiceRole.entities.UserWallet.filter({
        user_email: user.email
      });

      if (wallets.length === 0 || wallets[0].wallet_address !== userWallet) {
        return Response.json({ success: false, error: 'In-app wallet not found or mismatch' }, { status: 400, headers: corsHeaders });
      }

      const wallet = wallets[0];

      // Decrypt private key
      let privateKey;
      try {
        privateKey = await decryptPrivateKey(wallet.encrypted_private_key, password);
      } catch (err) {
        return Response.json({ success: false, error: 'Invalid password' }, { status: 401, headers: corsHeaders });
      }

      const ownerKeypair = Keypair.fromSecretKey(privateKey);

      if (ownerKeypair.publicKey.toBase58() !== userWallet) {
        return Response.json({ success: false, error: 'Wallet key mismatch' }, { status: 400, headers: corsHeaders });
      }

      // Build transaction
      const transaction = new Transaction();

      // Create escrow token account if needed
      const escrowAccountInfo = await connection.getAccountInfo(escrowTokenAccount);
      if (!escrowAccountInfo) {
        transaction.add(
          createAssociatedTokenAccountInstruction(
            ownerKeypair.publicKey,
            escrowTokenAccount,
            escrowWallet.publicKey,
            nftMintPublicKey,
            TOKEN_PROGRAM_ID,
            ASSOCIATED_TOKEN_PROGRAM_ID
          )
        );
      }

      // Transfer NFT to escrow
      transaction.add(
        createTransferCheckedInstruction(
          ownerTokenAccount,
          nftMintPublicKey,
          escrowTokenAccount,
          ownerKeypair.publicKey,
          1,
          0
        )
      );

      // Send transaction
      const signature = await sendAndConfirmTransaction(connection, transaction, [ownerKeypair]);
      console.log('✅ NFT deposited to escrow (in-app):', signature);

      // Update NFT in database
      await base44.asServiceRole.entities.NFT.update(nft_id, {
        price: parseFloat(price),
        is_listed: true,
        in_escrow: true,
        status: "listed",
        escrow_signature: signature,
      });

      return Response.json({
        success: true,
        signature: signature,
        message: 'NFT listed successfully with in-app wallet!',
        nft_id,
        price: parseFloat(price),
      }, { headers: corsHeaders });
    }

    // ============================================
    // PHANTOM WALLET: Return transaction for signing
    // ============================================
    const transaction = new Transaction();

    // Create escrow token account if needed
    const escrowAccountInfo = await connection.getAccountInfo(escrowTokenAccount);
    if (!escrowAccountInfo) {
      transaction.add(
        createAssociatedTokenAccountInstruction(
          ownerPublicKey,
          escrowTokenAccount,
          escrowWallet.publicKey,
          nftMintPublicKey,
          TOKEN_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        )
      );
    }

    // Transfer NFT to escrow
    transaction.add(
      createTransferCheckedInstruction(
        ownerTokenAccount,
        nftMintPublicKey,
        escrowTokenAccount,
        ownerPublicKey,
        1,
        0
      )
    );

    // Get recent blockhash
    const { blockhash } = await connection.getLatestBlockhash('confirmed');
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = ownerPublicKey;

    // Serialize for frontend signing
    const serializedTransaction = transaction.serialize({
      requireAllSignatures: false,
      verifySignatures: false,
    });
    const base64Transaction = btoa(String.fromCharCode(...serializedTransaction));

    return Response.json({
      success: true,
      requires_signature: true,
      transaction: base64Transaction,
      message: 'Please sign this transaction in your wallet',
      nft_id,
      price: parseFloat(price),
    }, { headers: corsHeaders });

  } catch (error) {
    console.error('Error preparing escrow listing:', error);
    return Response.json({ 
      success: false,
      error: 'Failed to prepare escrow listing', 
      details: error.message 
    }, { 
      status: 500,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
    });
  }
});