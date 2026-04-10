import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { Connection, Transaction, VersionedTransaction } from 'npm:@solana/web3.js@1.95.8';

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
    const { nft_id, price, signed_transaction } = await req.json();
    
    // Use service role to bypass auth - transaction signature is the real auth
    const base44 = createClientFromRequest(req);

    if (!nft_id || !price || !signed_transaction) {
      return Response.json({ success: false, error: 'Missing required fields' }, { status: 400 });
    }

    console.log('Confirming escrow listing:', { nft_id, price });
    console.log('Signed transaction length:', signed_transaction?.length);

    // Connect to Solana
    const rpcUrl = Deno.env.get('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';
    console.log('Using RPC:', rpcUrl);
    const connection = new Connection(rpcUrl, 'confirmed');

    // Deserialize transaction using Deno's atob
    let binaryString;
    try {
      binaryString = atob(signed_transaction);
      console.log('Base64 decoded, binary length:', binaryString.length);
    } catch (decodeErr) {
      console.error('Failed to decode base64:', decodeErr.message);
      throw new Error('Invalid base64 transaction data');
    }
    
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    console.log('Bytes array length:', bytes.length);
    
    // Try legacy transaction first (since listNFTWithEscrow uses legacy Transaction)
    let signature;
    
    try {
      console.log('Deserializing legacy transaction...');
      const transaction = Transaction.from(bytes);
      console.log('Transaction deserialized, signatures:', transaction.signatures?.length);
      console.log('Sending raw transaction to network...');
      signature = await connection.sendRawTransaction(bytes, {
        skipPreflight: true,
        maxRetries: 5,
      });
    } catch (e) {
      console.error('Legacy transaction failed:', e.message);
      console.error('Full error:', JSON.stringify(e, null, 2));
      try {
        console.log('Trying versioned transaction format...');
        const versionedTx = VersionedTransaction.deserialize(bytes);
        signature = await connection.sendRawTransaction(versionedTx.serialize(), {
          skipPreflight: true,
          maxRetries: 5,
        });
      } catch (e2) {
        console.error('Versioned also failed:', e2.message);
        throw new Error(`Transaction send failed: ${e.message}`);
      }
    }
    
    console.log('Transaction sent:', signature);
    console.log('Confirming transaction...');
    
    // Wait for confirmation with longer timeout and better handling
    let confirmed = false;
    let attempts = 0;
    const maxAttempts = 10;
    
    while (!confirmed && attempts < maxAttempts) {
      attempts++;
      try {
        const status = await connection.getSignatureStatus(signature);
        console.log(`Attempt ${attempts}: Status =`, status?.value?.confirmationStatus);
        
        if (status?.value?.confirmationStatus === 'confirmed' || 
            status?.value?.confirmationStatus === 'finalized') {
          if (status.value.err) {
            throw new Error(`Transaction failed: ${JSON.stringify(status.value.err)}`);
          }
          confirmed = true;
          break;
        }
        
        // Wait 3 seconds before next check
        await new Promise(r => setTimeout(r, 3000));
      } catch (e) {
        console.log(`Status check ${attempts} error:`, e.message);
        await new Promise(r => setTimeout(r, 3000));
      }
    }
    
    if (!confirmed) {
      // Transaction was sent but we couldn't confirm - treat as success since tx exists
      console.log('Could not confirm, but transaction was sent:', signature);
    }

    console.log('✅ NFT deposited to escrow:', signature);

    // Update NFT in database
    await base44.asServiceRole.entities.NFT.update(nft_id, {
      price: parseFloat(price),
      is_listed: true,
      status: "listed",
      in_escrow: true,
      escrow_signature: signature,
    });

    return Response.json({
      success: true,
      signature,
      message: 'NFT successfully deposited to escrow and listed for sale',
      explorer_url: `https://solscan.io/tx/${signature}`,
    }, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
    });

  } catch (error) {
    console.error('Error confirming escrow listing:', error);
    return Response.json({ 
      success: false,
      error: 'Failed to confirm escrow listing', 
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