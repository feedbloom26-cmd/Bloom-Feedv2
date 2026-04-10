import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import * as bip39 from 'npm:bip39@3.1.0';
import { derivePath } from 'npm:ed25519-hd-key@1.3.0';
import { Keypair } from 'npm:@solana/web3.js@1.87.6';

// AES-256-GCM encryption with PBKDF2 key derivation
async function encryptPrivateKey(privateKey, password) {
  const encoder = new TextEncoder();
  
  const salt = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  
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
    ['encrypt']
  );
  
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv },
    key,
    privateKey
  );
  
  const combined = new Uint8Array(salt.length + iv.length + encrypted.byteLength);
  combined.set(salt, 0);
  combined.set(iv, salt.length);
  combined.set(new Uint8Array(encrypted), salt.length + iv.length);
  
  return btoa(String.fromCharCode(...combined));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      }
    });
  }

  try {
    const base44 = createClientFromRequest(req);
    
    // Try to get user, but don't fail if not authenticated
    let user = null;
    try {
      user = await base44.auth.me();
    } catch (e) {
      console.log('User not authenticated, will create wallet without user link');
    }

    const { mnemonic, password } = await req.json();

    if (!mnemonic) {
      return Response.json({ success: false, error: 'Recovery phrase is required' });
    }

    if (!password || password.length < 8) {
      return Response.json({ 
        success: false, 
        error: 'Password must be at least 8 characters' 
      });
    }

    if (!bip39.validateMnemonic(mnemonic.trim())) {
      return Response.json({ 
        success: false, 
        error: 'Invalid recovery phrase' 
      });
    }

    const seed = await bip39.mnemonicToSeed(mnemonic.trim());
    const derivedSeed = derivePath("m/44'/501'/0'/0'", seed.toString('hex')).key;
    const keypair = Keypair.fromSeed(derivedSeed);
    
    const publicKey = keypair.publicKey.toBase58();
    const encryptedKey = await encryptPrivateKey(keypair.secretKey, password);

    // Only save to database if user is authenticated
    if (user && user.email) {
      const existingWallets = await base44.asServiceRole.entities.UserWallet.filter({
        user_email: user.email
      });

      if (existingWallets.length > 0) {
        await base44.asServiceRole.entities.UserWallet.update(existingWallets[0].id, {
          wallet_address: publicKey,
          encrypted_private_key: encryptedKey,
          is_backed_up: true
        });
      } else {
        await base44.asServiceRole.entities.UserWallet.create({
          user_email: user.email,
          wallet_address: publicKey,
          encrypted_private_key: encryptedKey,
          wallet_name: "Imported Wallet",
          is_backed_up: true
        });
      }

      await base44.auth.updateMe({
        wallet_address: publicKey,
        has_in_app_wallet: true
      });
    }

    return Response.json({
      success: true,
      publicKey: publicKey,
      message: 'Wallet imported successfully'
    });

  } catch (error) {
    console.error('Import wallet error:', error);
    return Response.json({ 
      success: false, 
      error: error.message || 'Failed to import wallet' 
    });
  }
});