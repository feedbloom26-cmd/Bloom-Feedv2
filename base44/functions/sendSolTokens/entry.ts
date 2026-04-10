import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { Connection, PublicKey, Transaction, SystemProgram, LAMPORTS_PER_SOL, Keypair } from 'npm:@solana/web3.js@1.95.8';
import bs58 from 'npm:bs58@5.0.0';

const SOLANA_RPC_URL = Deno.env.get("SOLANA_RPC_URL") || "https://api.mainnet-beta.solana.com";

// AES-256-GCM decryption with PBKDF2 key derivation
async function decryptPrivateKey(encryptedData, password) {
  const encoder = new TextEncoder();
  const combined = Uint8Array.from(atob(encryptedData), c => c.charCodeAt(0));
  
  // Extract salt, iv, and encrypted content
  const salt = combined.slice(0, 32);
  const iv = combined.slice(32, 44);
  const encrypted = combined.slice(44);
  
  // Derive key using PBKDF2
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
  
  // Decrypt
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

  try {
    const base44 = createClientFromRequest(req);
    
    let user;
    try {
      user = await base44.auth.me();
    } catch (authError) {
      console.error("Auth error:", authError.message);
      return Response.json({ 
        success: false, 
        error: "You must be logged in to access this app" 
      }, { 
        status: 401,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Content-Type": "application/json",
        },
      });
    }

    if (!user || !user.email) {
      return Response.json({ 
        success: false, 
        error: "You must be logged in to access this app" 
      }, { 
        status: 401,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Content-Type": "application/json",
        },
      });
    }
    
    console.log("User authenticated:", user.email);

    const { toAddress, amount, password, fromAddress } = await req.json();

    if (!toAddress || !amount) {
      return Response.json({ success: false, error: "Missing required parameters" }, { status: 400 });
    }

    if (!password) {
      return Response.json({ success: false, error: "Wallet password is required" }, { status: 400 });
    }

    // Validate recipient address
    let recipientPubkey;
    try {
      recipientPubkey = new PublicKey(toAddress);
    } catch {
      return Response.json({ success: false, error: "Invalid recipient address" }, { status: 400 });
    }

    // Get user's in-app wallet (prefer the exact fromAddress if provided)
    let userWallet = null;
    let wallets = await base44.asServiceRole.entities.UserWallet.filter({
      user_email: user.email
    });

    if (fromAddress) {
      const byAddress = await base44.asServiceRole.entities.UserWallet.filter({ wallet_address: fromAddress });
      if (byAddress && byAddress.length > 0) {
        userWallet = byAddress[0];
      }
    }

    if (!userWallet) {
      userWallet = wallets && wallets.length > 0 ? wallets[0] : null;
    }

    if (!userWallet) {
      return Response.json({ 
        success: false, 
        error: "No in-app wallet found for this account. Please create or import it first." 
      }, { status: 400 });
    }
    const encryptedKey = userWallet.encrypted_private_key;

    if (!encryptedKey) {
      return Response.json({ 
        success: false, 
        error: "Wallet key not found" 
      }, { status: 400 });
    }

    // Decode private key - try multiple formats
    let privateKeyBytes;
    
    // First try: AES-256 encrypted format (requires password)
    try {
      privateKeyBytes = await decryptPrivateKey(encryptedKey, password);
      console.log("Key decrypted with AES-256");
    } catch (decryptError) {
      console.log("AES decryption failed, trying other formats:", decryptError.message);
      
      // Second try: base58 format
      try {
        privateKeyBytes = bs58.decode(encryptedKey);
        console.log("Key decoded as base58");
      } catch {
        // Third try: JSON array format
        try {
          privateKeyBytes = new Uint8Array(JSON.parse(encryptedKey));
          console.log("Key decoded as JSON array");
        } catch {
          return Response.json({ 
            success: false, 
            error: "Failed to decrypt wallet. Please check your password." 
          }, { status: 400 });
        }
      }
    }

    const keypair = Keypair.fromSecretKey(privateKeyBytes);
    const connection = new Connection(SOLANA_RPC_URL, 'confirmed');

    // Convert amount to lamports
    const lamports = Math.floor(amount * LAMPORTS_PER_SOL);

    // Check balance
    const balance = await connection.getBalance(keypair.publicKey);
    if (balance < lamports + 5000) { // 5000 lamports for fees
      return Response.json({ 
        success: false, 
        error: `Insufficient balance. You have ${(balance / LAMPORTS_PER_SOL).toFixed(6)} SOL` 
      }, { status: 400 });
    }

    // Create transfer transaction
    const transaction = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: keypair.publicKey,
        toPubkey: recipientPubkey,
        lamports: lamports,
      })
    );

    // Get recent blockhash
    const { blockhash } = await connection.getLatestBlockhash('confirmed');
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = keypair.publicKey;

    // Sign transaction
    transaction.sign(keypair);

    // Send transaction
    const signature = await connection.sendRawTransaction(transaction.serialize(), {
      skipPreflight: false,
      maxRetries: 3
    });

    console.log("Transaction sent:", signature);

    // Wait for confirmation
    const confirmation = await connection.confirmTransaction(signature, 'confirmed');

    if (confirmation?.value?.err) {
      return Response.json({ 
        success: false, 
        error: `Transaction failed: ${JSON.stringify(confirmation.value.err)}`,
        signature 
      }, { status: 400 });
    }

    console.log("Transaction confirmed:", signature);

    return Response.json({
      success: true,
      signature,
      amount,
      to: toAddress,
      explorerUrl: `https://solscan.io/tx/${signature}`
    }, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
    });

  } catch (error) {
    console.error("Send SOL error:", error);
    return Response.json({
      success: false,
      error: error.message || "Transaction failed"
    }, {
      status: 500,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
    });
  }
});