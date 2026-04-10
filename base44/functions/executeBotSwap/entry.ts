import { createClient } from 'npm:@base44/sdk@0.8.6';
import { Connection, PublicKey, VersionedTransaction, Keypair } from 'npm:@solana/web3.js@1.95.8';
import bs58 from 'npm:bs58@5.0.0';

const SOLANA_RPC_URL = Deno.env.get("SOLANA_RPC_URL") || "https://api.mainnet-beta.solana.com";

// Initialize Base44 client with app ID only (service role for backend operations)
function getBase44Client() {
  return createClient({
    appId: Deno.env.get('BASE44_APP_ID')
  });
}

// AES-256-GCM decryption with PBKDF2 key derivation (same as signTransactionInApp)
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
    const { userAddress, inputMint, outputMint, amount, slippageBps = 500, botPassword, directPrivateKey } = await req.json();
    
    // Backend-only function - use app-level client (no user auth required)
    // This function is called from other backend functions, so we can't rely on user auth
    const base44 = getBase44Client();
    
    console.log(`🤖 executeBotSwap called with:`);
    console.log(`   userAddress: ${userAddress}`);
    console.log(`   inputMint: ${inputMint}`);
    console.log(`   outputMint: ${outputMint}`);
    console.log(`   amount: ${amount}`);
    console.log(`   botPassword provided: ${!!botPassword}`);
    console.log(`   directPrivateKey provided: ${!!directPrivateKey}`);
    
    // Keep effectiveBotPassword for backwards compatibility but log what we're using
    const effectiveBotPassword = directPrivateKey || botPassword;

    if (!userAddress || !inputMint || !outputMint || !amount) {
      return Response.json({ success: false, error: "Missing required parameters" }, { status: 400 });
    }

    console.log(`🤖 Bot swap: ${amount} from ${inputMint} to ${outputMint} for ${userAddress}`);

    // If directPrivateKey is provided, skip wallet lookup - user is using direct key
    let userWallet = null;
    
    if (!directPrivateKey) {
      // Only look up wallet if we need to get encrypted key from database
      console.log(`🔍 Looking for wallet with address: ${userAddress}`);
      const wallets = await base44.entities.UserWallet.filter({
        wallet_address: userAddress
      });
      
      console.log(`🔍 Found ${wallets?.length || 0} wallets`);
      if (wallets && wallets.length > 0) {
        userWallet = wallets[0];
        console.log(`   First wallet: ${wallets[0].wallet_address}`);
        console.log(`   Has encrypted key: ${!!wallets[0].encrypted_private_key}`);
        console.log(`   Key length: ${wallets[0].encrypted_private_key?.length || 0}`);
      } else {
        console.log(`❌ No wallet found for ${userAddress}, but continuing with directPrivateKey if provided`);
      }
    } else {
      console.log(`✅ Using directPrivateKey - skipping wallet lookup`);
    }

    const encryptedKey = userWallet?.encrypted_private_key;

    // Decode the private key - try multiple formats
    let privateKeyBytes;
    
    console.log(`🔑 Attempting key decode...`);
    console.log(`   directPrivateKey provided: ${!!directPrivateKey}, length: ${directPrivateKey?.length || 0}`);
    console.log(`   botPassword provided: ${!!botPassword}, length: ${botPassword?.length || 0}`);
    console.log(`   encryptedKey from wallet exists: ${!!encryptedKey}`);
    console.log(`   encryptedKey length: ${encryptedKey?.length || 0}`);
    console.log(`   encryptedKey first 50 chars: ${encryptedKey?.substring(0, 50)}...`);
    
    // FIRST: Check if directPrivateKey is provided (separate parameter - preferred method)
    if (directPrivateKey && directPrivateKey.length > 50) {
      console.log("🔑 Trying directPrivateKey parameter...");
      try {
        // Try to decode as base64-encoded base58 private key
        const decodedKey = atob(directPrivateKey);
        console.log(`📝 Base64 decoded key length: ${decodedKey.length} chars`);
        privateKeyBytes = bs58.decode(decodedKey);
        console.log(`✅ Using direct private key (base64-encoded), ${privateKeyBytes.length} bytes`);
      } catch (e) {
        console.log("Base64+Base58 decode failed:", e.message);
        // Try as raw base58 (if user pasted the key directly without base64 encoding)
        try {
          privateKeyBytes = bs58.decode(directPrivateKey);
          console.log(`✅ Using direct private key (raw base58), ${privateKeyBytes.length} bytes`);
        } catch (e2) {
          console.log("Raw base58 decode also failed:", e2.message);
        }
      }
    }
    
    // SECOND: Try using the encrypted key from wallet with password
    if (!privateKeyBytes && encryptedKey) {
      console.log("🔐 Trying to decode wallet encrypted key...");
      // First, try base58 (unencrypted format - unlikely but check)
      try {
        privateKeyBytes = bs58.decode(encryptedKey);
        console.log(`✅ Key decoded as base58 from wallet, ${privateKeyBytes.length} bytes`);
      } catch {
        // Try JSON array format
        try {
          privateKeyBytes = new Uint8Array(JSON.parse(encryptedKey));
          console.log(`✅ Key decoded as JSON array from wallet, ${privateKeyBytes.length} bytes`);
        } catch {
          // Try AES-256 encrypted format (requires password)
          if (!botPassword) {
            console.log("❌ No botPassword provided for encrypted wallet");
            return Response.json({ 
              success: false, 
              error: "Bot password required for encrypted wallet. Please set a bot trading password or use direct private key option." 
            }, { status: 400 });
          }
          
          console.log(`🔓 Attempting AES-256 decryption with password...`);
          console.log(`   Password length: ${botPassword.length}`);
          console.log(`   Password first 2 chars: ${botPassword.substring(0, 2)}***`);
          console.log(`   Encrypted key length: ${encryptedKey.length}`);
          try {
            privateKeyBytes = await decryptPrivateKey(encryptedKey, botPassword);
            console.log(`✅ Key decrypted with AES-256 using password, ${privateKeyBytes.length} bytes`);
          } catch (decryptError) {
            console.error("❌ Decryption failed:", decryptError.message);
            console.error("   This usually means the bot password doesn't match the wallet encryption password");
            return Response.json({ 
              success: false, 
              error: `Failed to decrypt wallet key: ${decryptError.message}. Check your bot trading password.` 
            }, { status: 400 });
          }
        }
      }
    }
    
    if (!privateKeyBytes) {
      console.error("❌ Could not obtain private key after all attempts");
      return Response.json({ 
        success: false, 
        error: "Could not obtain private key. Please check your bot configuration." 
      }, { status: 400 });
    }
    
    console.log(`✅ Private key obtained: ${privateKeyBytes.length} bytes`);

    const connection = new Connection(SOLANA_RPC_URL, 'confirmed');

    // Calculate amount in lamports/smallest unit
    let amountInSmallestUnit;
    let inputDecimals = 9; // default for SOL
    
    if (inputMint === "So11111111111111111111111111111111111111112") {
      // SOL - 9 decimals
      inputDecimals = 9;
      amountInSmallestUnit = Math.floor(amount * 1e9);
    } else if (inputMint === "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v") {
      // USDC - 6 decimals
      inputDecimals = 6;
      amountInSmallestUnit = Math.floor(amount * 1e6);
    } else {
      // For other SPL tokens, try to get decimals from token account info
      try {
        const tokenInfo = await connection.getParsedAccountInfo(new PublicKey(inputMint));
        if (tokenInfo?.value?.data?.parsed?.info?.decimals !== undefined) {
          inputDecimals = tokenInfo.value.data.parsed.info.decimals;
        }
      } catch (e) {
        console.log("Could not fetch token decimals, using default 6:", e.message);
        inputDecimals = 6;
      }
      amountInSmallestUnit = Math.floor(amount * Math.pow(10, inputDecimals));
    }

    console.log(`📊 Input: ${amount} (${amountInSmallestUnit} smallest units, ${inputDecimals} decimals)`);

    // Get Jupiter quote with retry logic - try multiple endpoints
    const jupiterEndpoints = [
      'https://quote-api.jup.ag',
      'https://api.jup.ag',  // Alternative endpoint
    ];
    
    console.log("📊 Getting quote from Jupiter...");
    console.log(`   Input: ${inputMint}`);
    console.log(`   Output: ${outputMint}`);
    console.log(`   Amount: ${amountInSmallestUnit} (${amount} with ${inputDecimals} decimals)`);
    console.log(`   Slippage: ${slippageBps} bps`);
    
    let quoteData = null;
    let quoteError = null;
    
    for (const baseUrl of jupiterEndpoints) {
      if (quoteData) break;
      
      const quoteUrl = `${baseUrl}/v6/quote?inputMint=${inputMint}&outputMint=${outputMint}&amount=${amountInSmallestUnit}&slippageBps=${slippageBps}&onlyDirectRoutes=false&maxAccounts=64`;
      
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          console.log(`📊 Quote attempt ${attempt}/3 via ${baseUrl}...`);
          
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout
          
          const quoteResponse = await fetch(quoteUrl, {
            signal: controller.signal,
            headers: {
              'Accept': 'application/json',
              'User-Agent': 'BloomFeed/1.0',
            }
          });
          clearTimeout(timeoutId);
          
          const responseText = await quoteResponse.text();
          
          if (!quoteResponse.ok) {
            console.error(`Quote HTTP error (attempt ${attempt}): ${quoteResponse.status}`);
            console.error(`Response: ${responseText.substring(0, 500)}`);
            quoteError = responseText || `HTTP ${quoteResponse.status}`;
            console.error(`❌ QUOTE FAILED: ${quoteError}`);
            if (attempt < 3) {
              await new Promise(r => setTimeout(r, 1500 * attempt)); // exponential backoff
              continue;
            }
          } else {
            try {
              quoteData = JSON.parse(responseText);
            } catch (parseErr) {
              console.error(`Quote parse error: ${parseErr.message}`);
              console.error(`Raw response: ${responseText.substring(0, 500)}`);
              quoteError = "Invalid JSON response from Jupiter";
              continue;
            }
            
            if (quoteData && !quoteData.error) {
              console.log(`✅ Quote received: ${quoteData.outAmount} output`);
              break; // Success
            }
            quoteError = quoteData?.error || quoteData?.message || "No route found";
            console.error(`Quote API error: ${quoteError}`);
            quoteData = null; // Reset so we try again
          }
        } catch (e) {
          console.error(`Quote fetch error (attempt ${attempt}): ${e.message}`);
          quoteError = e.message;
          
          // If it's a DNS error, wait longer before retry
          const waitTime = e.message.includes('dns') ? 3000 * attempt : 1500 * attempt;
          if (attempt < 3) {
            await new Promise(r => setTimeout(r, waitTime));
          }
        }
      }
    }
    
    if (!quoteData || quoteData.error) {
      // Extract human-readable error
      let userError = quoteError;
      if (quoteError.includes('No routes')) {
        userError = `No liquidity route for this token pair`;
      } else if (quoteError.includes('insufficient')) {
        userError = `Insufficient balance or liquidity`;
      } else if (quoteError.includes('slippage')) {
        userError = `Price moved too much (try higher slippage)`;
      }

      console.error(`❌ QUOTE FAILED for swap ${inputMint} → ${outputMint}:`);
      console.error(`   Error: ${quoteError}`);
      console.error(`   User Error: ${userError}`);
      console.error(`   Amount: ${amountInSmallestUnit} (${amount} ${inputDecimals} decimals)`);
      console.error(`   Slippage: ${slippageBps} bps`);
      return Response.json({ 
        success: false, 
        error: userError,
        originalError: quoteError,
        debug: { inputMint, outputMint, amount, slippageBps }
      }, { status: 400 });
    }

    console.log("📈 Quote received:", {
      inAmount: quoteData.inAmount,
      outAmount: quoteData.outAmount,
      priceImpactPct: quoteData.priceImpactPct
    });

    // Get swap transaction from Jupiter with retry - try multiple endpoints
    const swapEndpoints = [
      'https://quote-api.jup.ag/v6/swap',
      'https://api.jup.ag/v6/swap',
    ];
    
    let swapData = null;
    let swapError = null;
    
    for (const swapUrl of swapEndpoints) {
      if (swapData?.swapTransaction) break;
      
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          console.log(`📤 Swap request attempt ${attempt}/3 via ${swapUrl}...`);
          
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 20000); // 20s timeout
          
          const swapResponse = await fetch(swapUrl, {
            method: 'POST',
            headers: { 
              'Content-Type': 'application/json',
              'Accept': 'application/json',
              'User-Agent': 'BloomFeed/1.0',
            },
            body: JSON.stringify({
              quoteResponse: quoteData,
              userPublicKey: userAddress,
              wrapAndUnwrapSol: true,
              dynamicComputeUnitLimit: true,
              prioritizationFeeLamports: 'auto',
              asLegacyTransaction: false
            }),
            signal: controller.signal
          });
          clearTimeout(timeoutId);

          if (!swapResponse.ok) {
            const errorText = await swapResponse.text();
            console.error(`Swap request error (attempt ${attempt}):`, errorText);
            swapError = errorText;
            if (attempt < 3) {
              await new Promise(r => setTimeout(r, 1500 * attempt));
              continue;
            }
          } else {
            swapData = await swapResponse.json();
            if (swapData?.swapTransaction) {
              console.log(`✅ Swap transaction received`);
              break; // Success
            }
            swapError = swapData?.error || "No swap transaction returned";
          }
        } catch (e) {
          console.error(`Swap fetch error (attempt ${attempt}): ${e.message}`);
          swapError = e.message;
          if (attempt < 3) {
            const waitTime = e.message.includes('dns') ? 3000 * attempt : 1500 * attempt;
            await new Promise(r => setTimeout(r, waitTime));
          }
        }
      }
    }
    
    if (!swapData?.swapTransaction) {
      console.error(`❌ SWAP TRANSACTION FAILED:`);
      console.error(`   Error: ${swapError}`);
      console.error(`   Quote had: ${quoteData.outAmount} output`);
      return Response.json({ 
        success: false, 
        error: `Swap creation failed: ${swapError}`,
        debug: { hasQuote: !!quoteData, quoteAmount: quoteData?.outAmount }
      }, { status: 400 });
    }

    // Deserialize and sign the transaction
    const swapTransactionBuf = Buffer.from(swapData.swapTransaction, 'base64');
    const transaction = VersionedTransaction.deserialize(swapTransactionBuf);
    
    // Create keypair from private key bytes
    const keypair = Keypair.fromSecretKey(privateKeyBytes);
    
    // Verify the keypair matches the expected address
    if (keypair.publicKey.toBase58() !== userAddress) {
      console.error(`Key mismatch: expected ${userAddress}, got ${keypair.publicKey.toBase58()}`);
      return Response.json({ 
        success: false, 
        error: "Wallet key mismatch. The decrypted key does not match the wallet address." 
      }, { status: 400 });
    }
    
    console.log("✅ Keypair verified for address:", userAddress);
    
    // Sign the transaction
    transaction.sign([keypair]);

    // Send the transaction
    console.log("📤 Sending transaction...");
    
    const rawTransaction = transaction.serialize();
    const signature = await connection.sendRawTransaction(rawTransaction, {
      skipPreflight: true,
      maxRetries: 3
    });

    console.log("⏳ Confirming transaction:", signature);

    // Wait for confirmation with timeout
    const confirmation = await Promise.race([
      connection.confirmTransaction(signature, 'confirmed'),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Confirmation timeout')), 60000))
    ]);

    if (confirmation?.value?.err) {
      console.error("Transaction error:", confirmation.value.err);
      return Response.json({ 
        success: false, 
        error: `Transaction failed: ${JSON.stringify(confirmation.value.err)}`,
        signature 
      }, { status: 400 });
    }

    // Calculate output amount with proper decimals
    const outputAmount = parseInt(quoteData.outAmount);
    let outputAmountDecimal;
    let outputDecimals = 6; // default
    
    // Determine output token decimals
    if (outputMint === "So11111111111111111111111111111111111111112") {
      outputDecimals = 9;
    } else if (outputMint === "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v") {
      outputDecimals = 6; // USDC
    } else {
      // Try to get decimals from token info
      try {
        const tokenInfo = await connection.getParsedAccountInfo(new PublicKey(outputMint));
        if (tokenInfo?.value?.data?.parsed?.info?.decimals !== undefined) {
          outputDecimals = tokenInfo.value.data.parsed.info.decimals;
        }
      } catch (e) {
        console.log("Could not fetch output token decimals, using default 6:", e.message);
      }
    }
    
    outputAmountDecimal = outputAmount / Math.pow(10, outputDecimals);

    console.log(`✅ Swap successful! Output: ${outputAmountDecimal}, Signature: ${signature}`);

    // Record swap in history
    await base44.entities.SwapHistory.create({
      user_address: userAddress,
      from_token_address: inputMint,
      from_token_symbol: quoteData.inputMint?.symbol || 'Unknown',
      to_token_address: outputMint,
      to_token_symbol: quoteData.outputMint?.symbol || 'Unknown',
      from_amount: amount,
      to_amount: outputAmountDecimal,
      platform_fee: 0,
      transaction_signature: signature,
      status: 'confirmed'
    });

    return Response.json({
      success: true,
      signature,
      inputAmount: amount,
      outputAmount: outputAmountDecimal,
      priceImpact: parseFloat(quoteData.priceImpactPct || 0),
      explorerUrl: `https://solscan.io/tx/${signature}`
    }, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
    });

  } catch (error) {
    console.error("❌ Bot swap error:", error.message || error);
    console.error("Error name:", error.name);
    console.error("Error stack:", error.stack?.substring(0, 500));
    
    // Provide more detailed error info
    let errorMessage = error.message || "Swap execution failed";
    
    // Check for common Solana errors
    if (errorMessage.includes("insufficient funds") || errorMessage.includes("0x1")) {
      errorMessage = "Insufficient SOL balance for swap + fees";
    } else if (errorMessage.includes("slippage") || errorMessage.includes("0x1771")) {
      errorMessage = "Slippage exceeded - price moved too much";
    } else if (errorMessage.includes("route") || errorMessage.includes("No route")) {
      errorMessage = "No swap route available for this token pair";
    } else if (errorMessage.includes("blockhash")) {
      errorMessage = "Transaction expired - try again";
    }
    
    return Response.json({
      success: false,
      error: errorMessage,
      originalError: error.message
    }, {
      status: 500,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
    });
  }
});