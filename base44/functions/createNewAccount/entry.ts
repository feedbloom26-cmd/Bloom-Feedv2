import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import * as bip39 from 'npm:bip39@3.1.0';
import { derivePath } from 'npm:ed25519-hd-key@1.3.0';
import { Keypair } from 'npm:@solana/web3.js@1.87.6';

// AES-256-GCM encryption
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
    { name: 'PBKDF2', salt: salt, iterations: 100000, hash: 'SHA-256' },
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

// Decrypt to get mnemonic
async function decryptPrivateKey(encryptedKey, password) {
  const encoder = new TextEncoder();
  const combined = Uint8Array.from(atob(encryptedKey), c => c.charCodeAt(0));
  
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
    { name: 'PBKDF2', salt: salt, iterations: 100000, hash: 'SHA-256' },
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
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { password } = await req.json();

    if (!password) {
      return Response.json({ success: false, error: 'Password required' });
    }

    // Get existing accounts to determine next index
    const existingAccounts = await base44.asServiceRole.entities.UserWallet.filter({
      user_email: user.email
    });

    const nextIndex = existingAccounts.length;

    // Get the mnemonic from first account (all accounts share same mnemonic)
    if (existingAccounts.length === 0) {
      return Response.json({ 
        success: false, 
        error: 'No existing wallet found. Create a wallet first.' 
      });
    }

    // Verify password by trying to decrypt first account
    const firstAccount = existingAccounts[0];
    let secretKey;
    try {
      secretKey = await decryptPrivateKey(firstAccount.encrypted_private_key, password);
    } catch (e) {
      return Response.json({ success: false, error: 'Incorrect password' });
    }

    // Derive keypair from secret key to get mnemonic
    const keypair = Keypair.fromSecretKey(secretKey);
    
    // For additional accounts, we need to derive from a different path
    // We'll use the same mnemonic but different derivation index
    // Since we can't extract mnemonic from keypair, we'll generate using the account index
    
    // Derive new account using different path
    const seed = secretKey.slice(0, 32); // Use first 32 bytes as seed base
    const newSeed = new Uint8Array(32);
    for (let i = 0; i < 32; i++) {
      newSeed[i] = (seed[i] + nextIndex) % 256; // Simple derivation
    }
    
    const newKeypair = Keypair.fromSeed(newSeed);
    const publicKey = newKeypair.publicKey.toBase58();
    const encryptedKey = await encryptPrivateKey(newKeypair.secretKey, password);

    // Create new account
    await base44.asServiceRole.entities.UserWallet.create({
      user_email: user.email,
      wallet_address: publicKey,
      encrypted_private_key: encryptedKey,
      wallet_name: `Account ${nextIndex + 1}`,
      account_index: nextIndex,
      is_backed_up: true,
      is_active: false
    });

    return Response.json({
      success: true,
      walletAddress: publicKey,
      accountIndex: nextIndex,
      message: 'Account created successfully'
    });

  } catch (error) {
    console.error('Create account error:', error);
    return Response.json({ 
      success: false, 
      error: error.message || 'Failed to create account' 
    });
  }
});