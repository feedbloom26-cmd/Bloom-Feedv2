import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { Connection, Transaction, Keypair, PublicKey } from 'npm:@solana/web3.js@1.95.8';
import * as crypto from 'node:crypto';

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: { "Access-Control-Allow-Origin": "*" } });
  }

  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user || !user.wallet_address) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { mint, amount, slippageBps = 500, action = 'buy', botPassword = null, directPrivateKey = null } = await req.json();

    if (!mint || !amount) {
      return Response.json({
        success: false,
        error: 'Missing required parameters'
      }, { status: 400, headers: { "Access-Control-Allow-Origin": "*" } });
    }

    const pumpFunEnabled = Deno.env.get("PUMP_FUN_API_ENABLED") === 'true';
    
    if (!pumpFunEnabled) {
      return Response.json({
        success: false,
        error: 'Pump Fun API not enabled'
      }, { status: 400, headers: { "Access-Control-Allow-Origin": "*" } });
    }

    // Get user's private key
    let privateKeyBytes;
    
    if (directPrivateKey) {
      // Direct private key (base64 encoded)
      privateKeyBytes = Uint8Array.from(Buffer.from(directPrivateKey, 'base64'));
    } else if (botPassword) {
      // Decrypt from wallet
      const walletData = await base44.asServiceRole.entities.UserWallet.filter({
        user_address: user.wallet_address
      });
      
      if (!walletData || walletData.length === 0) {
        throw new Error('Wallet not found');
      }
      
      const wallet = walletData[0];
      
      if (!wallet.encrypted_private_key) {
        throw new Error('No encrypted private key found');
      }

      // Decrypt private key
      const [ivHex, authTagHex, encryptedHex] = wallet.encrypted_private_key.split(':');
      const iv = Buffer.from(ivHex, 'hex');
      const authTag = Buffer.from(authTagHex, 'hex');
      const encrypted = Buffer.from(encryptedHex, 'hex');

      const key = crypto.pbkdf2Sync(botPassword, iv, 100000, 32, 'sha256');
      const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
      decipher.setAuthTag(authTag);

      let decrypted = decipher.update(encrypted);
      decrypted = Buffer.concat([decrypted, decipher.final()]);
      privateKeyBytes = new Uint8Array(decrypted);
    } else {
      throw new Error('No credentials provided');
    }

    const connection = new Connection(Deno.env.get("SOLANA_RPC_URL"), 'confirmed');
    const wallet = Keypair.fromSecretKey(privateKeyBytes);

    // Get swap transaction from Pump.fun
    const swapResponse = await fetch(Deno.env.get("SOLANA_RPC_URL"), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'pump-fun/swap',
        params: {
          mint,
          amount: amount.toString(),
          slippageBps,
          action,
          userPublicKey: user.wallet_address
        }
      })
    });

    if (!swapResponse.ok) {
      throw new Error(`Pump Fun swap error: ${swapResponse.status}`);
    }

    const swapData = await swapResponse.json();
    
    if (swapData.error) {
      throw new Error(swapData.error.message || 'Failed to get swap transaction');
    }

    // Deserialize and sign transaction
    const txBuffer = Buffer.from(swapData.result.transaction, 'base64');
    const tx = Transaction.from(txBuffer);
    
    tx.sign(wallet);

    // Send transaction
    const signature = await connection.sendRawTransaction(tx.serialize(), {
      skipPreflight: false,
      preflightCommitment: 'confirmed'
    });

    await connection.confirmTransaction(signature, 'confirmed');

    // Record swap in history
    await base44.asServiceRole.entities.SwapHistory.create({
      user_address: user.wallet_address,
      from_token: action === 'buy' ? 'SOL' : mint,
      to_token: action === 'buy' ? mint : 'SOL',
      from_amount: amount,
      to_amount: swapData.result.outAmount || 0,
      transaction_signature: signature,
      platform: 'pump.fun',
      status: 'completed'
    });

    return Response.json({
      success: true,
      signature,
      outputAmount: swapData.result.outAmount || 0,
      explorerUrl: `https://solscan.io/tx/${signature}`
    }, { headers: { "Access-Control-Allow-Origin": "*" } });

  } catch (error) {
    console.error('Error swapping Pump Fun token:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500, headers: { "Access-Control-Allow-Origin": "*" } });
  }
});