import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const BLOOM_TOKEN_MINT = Deno.env.get("BLOOM_TOKEN_MINT_ADDRESS");

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ 
        success: false, 
        error: 'Unauthorized' 
      }, { status: 401 });
    }

    // Only admin can launch
    if (user.role !== 'admin') {
      return Response.json({ 
        success: false, 
        error: 'Only admins can launch $BLOOM liquidity' 
      }, { status: 403 });
    }

    const body = await req.json();
    const {
      totalTokensToSell, // e.g., 50_000_000 (50M)
      pricePerTokenUSD, // e.g., 0.01 USD per BLOOM
      maxDepositPerWallet, // e.g., 10 SOL
      vestingPeriodDays, // e.g., 30 days
      mode, // "pro-rata" or "fcfs"
    } = body;

    // Fetch current SOL price (simplified - use Jupiter price API in production)
    const SOL_PRICE_USD = 200; // Placeholder - fetch from Jupiter/Pyth in production
    const pricePerTokenSOL = pricePerTokenUSD / SOL_PRICE_USD;

    console.log('🚀 Launching $BLOOM on Meteora:', {
      totalTokensToSell,
      pricePerTokenUSD,
      pricePerTokenSOL,
      maxDepositPerWallet,
      vestingPeriodDays,
      mode,
    });

    // Step 1: Create Alpha Vault configuration
    const alphaVaultConfig = {
      tokenMint: BLOOM_TOKEN_MINT,
      totalTokens: totalTokensToSell,
      totalRaise: (totalTokensToSell * pricePerTokenUSD).toLocaleString('en-US', {
        style: 'currency',
        currency: 'USD',
      }),
      totalRaiseSOL: (totalTokensToSell * pricePerTokenSOL).toFixed(2),
      priceUSD: pricePerTokenUSD,
      priceSOL: pricePerTokenSOL,
      maxDepositPerWallet: maxDepositPerWallet,
      vestingPeriod: vestingPeriodDays ? vestingPeriodDays * 24 * 3600 : 0,
      mode: mode || 'pro-rata',
      participantsNeeded: Math.ceil((totalTokensToSell * pricePerTokenSOL) / maxDepositPerWallet),
    };

    console.log('📋 Alpha Vault Config:', alphaVaultConfig);

    // Step 2: Create DLMM pool with Meteora SDK
    // This creates a Dynamic Liquidity Market Maker pool
    
    // For now, we'll return the configuration and guide user to complete via Meteora CLI
    // Full integration requires:
    // 1. @meteora-ag/alpha-vault SDK (not available as stable npm package yet)
    // 2. Complex vault initialization transactions
    // 3. Permission management

    // Generate Meteora Invent CLI configuration
    const meteoraConfig = {
      rpcUrl: "https://api.mainnet-beta.solana.com",
      dryRun: false,
      quoteMint: "So11111111111111111111111111111111111111112", // SOL
      baseMint: BLOOM_TOKEN_MINT,
      dlmmConfig: {
        binStep: 25,
        feeBps: 100, // 1% fee
        initialPrice: pricePerTokenSOL,
        activationType: 1, // timestamp
        activationPoint: null, // immediate
        priceRounding: "up",
        creatorPoolOnOffControl: true,
        hasAlphaVault: true
      },
      alphaVaultConfig: {
        depositingPoint: null, // immediate
        startVestingPoint: null, // after pool activation
        vestingDuration: vestingPeriodDays * 86400, // convert days to seconds
        maxBuyingCap: totalTokensToSell * pricePerTokenSOL,
        individualDepositingCap: maxDepositPerWallet,
        escrowFee: 0,
        whitelistMode: "permissionless",
        mode: mode === "pro-rata" ? 0 : 1
      }
    };

    return Response.json({
      success: true,
      message: 'CLI setup instructions ready',
      config: alphaVaultConfig,
      meteoraConfig,
      setupSteps: [
        '1. Clone Meteora Invent: git clone https://github.com/MeteoraAg/meteora-invent.git',
        '2. Install dependencies: cd meteora-invent && pnpm install',
        '3. Setup keypair: pnpm studio generate-keypair --network mainnet',
        '4. Configure dlmm_config.jsonc with provided settings',
        '5. Run: pnpm studio dlmm-create-pool --baseMint ' + BLOOM_TOKEN_MINT,
        '6. Seed liquidity: pnpm studio dlmm-seed-liquidity-lfg',
        '7. Promote Alpha Vault to community',
        '8. Pool activates after vault fills'
      ],
      configFile: JSON.stringify(meteoraConfig, null, 2),
      quickCommand: `# Setup Meteora Invent
    git clone https://github.com/MeteoraAg/meteora-invent.git
    cd meteora-invent
    pnpm install
    pnpm studio generate-keypair --network mainnet

    # Then update studio/config/dlmm_config.jsonc with:
    ${JSON.stringify(meteoraConfig, null, 2)}

    # Create pool with Alpha Vault
    pnpm studio dlmm-create-pool --baseMint ${BLOOM_TOKEN_MINT}

    # Seed liquidity
    pnpm studio dlmm-seed-liquidity-lfg`
    });

  } catch (error) {
    console.error('❌ Launch error:', error);
    return Response.json({ 
      success: false, 
      error: error.message 
    }, { status: 500 });
  }
});