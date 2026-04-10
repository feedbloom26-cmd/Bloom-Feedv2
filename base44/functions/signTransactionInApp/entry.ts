import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { Keypair, Transaction, VersionedTransaction, Connection } from 'npm:@solana/web3.js@1.87.6';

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
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    });
  }

  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { transactionBase64, password, sendTransaction } = await req.json();

    if (!transactionBase64 || !password) {
      return Response.json({ 
        success: false, 
        error: 'Transaction and password are required' 
      });
    }

    const wallets = await base44.asServiceRole.entities.UserWallet.filter({
      user_email: user.email
    });

    if (wallets.length === 0) {
      return Response.json({ 
        success: false, 
        error: 'No in-app wallet found' 
      });
    }

    const wallet = wallets[0];

    // Decrypt private key with AES-256
    let privateKey;
    try {
      privateKey = await decryptPrivateKey(wallet.encrypted_private_key, password);
    } catch (err) {
      return Response.json({ 
        success: false, 
        error: 'Invalid password' 
      });
    }

    const keypair = Keypair.fromSecretKey(privateKey);

    if (keypair.publicKey.toBase58() !== wallet.wallet_address) {
      return Response.json({ 
        success: false, 
        error: 'Invalid password or corrupted wallet data' 
      });
    }

    const transactionBuffer = Uint8Array.from(atob(transactionBase64), c => c.charCodeAt(0));
    
    let signedTransaction;
    try {
      const versionedTx = VersionedTransaction.deserialize(transactionBuffer);
      versionedTx.sign([keypair]);
      signedTransaction = versionedTx;
    } catch {
      const legacyTx = Transaction.from(transactionBuffer);
      legacyTx.sign(keypair);
      signedTransaction = legacyTx;
    }

    if (sendTransaction) {
      const RPC_URL = Deno.env.get("SOLANA_RPC_URL") || "https://api.mainnet-beta.solana.com";
      const connection = new Connection(RPC_URL, 'confirmed');
      
      const signature = await connection.sendRawTransaction(
        signedTransaction.serialize(),
        { skipPreflight: false, preflightCommitment: 'confirmed' }
      );

      await connection.confirmTransaction(signature, 'confirmed');

      return Response.json({
        success: true,
        signature: signature,
        message: 'Transaction sent successfully'
      });
    }

    const serialized = signedTransaction.serialize();
    const signedBase64 = btoa(String.fromCharCode(...serialized));

    return Response.json({
      success: true,
      signedTransaction: signedBase64,
      message: 'Transaction signed successfully'
    });

  } catch (error) {
    console.error('Sign transaction error:', error);
    return Response.json({ 
      success: false, 
      error: error.message || 'Failed to sign transaction' 
    });
  }
});