import { Keypair } from 'npm:@solana/web3.js@1.87.6';
import bs58 from 'npm:bs58@5.0.0';

Deno.serve(async (req) => {
  try {
    const { private_key_base58 } = await req.json();
    
    if (!private_key_base58) {
      return Response.json({ 
        error: 'Missing private_key_base58 parameter' 
      }, { status: 400 });
    }

    // Decode base58 to byte array
    const secretKey = bs58.decode(private_key_base58);
    
    // Convert to array
    const secretKeyArray = Array.from(secretKey);
    
    // Verify it's valid by creating a keypair
    const keypair = Keypair.fromSecretKey(secretKey);
    
    return Response.json({
      success: true,
      secret_key_array: secretKeyArray,
      public_key: keypair.publicKey.toString(),
      instructions: "Copy the 'secret_key_array' value and paste it into the PLATFORM_WALLET_PRIVATE_KEY secret (without quotes, just the array itself)"
    });
    
  } catch (error) {
    return Response.json({ 
      error: 'Invalid private key format: ' + error.message 
    }, { status: 400 });
  }
});