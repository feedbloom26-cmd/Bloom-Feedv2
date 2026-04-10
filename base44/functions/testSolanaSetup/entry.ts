import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  console.log('🧪 Testing Solana setup...');
  
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ success: false, error: 'Not authenticated' }, { status: 401 });
    }

    const results = {
      success: true,
      tests: [],
      environment: {}
    };

    // Test 1: Check environment variables
    console.log('Test 1: Checking environment variables...');
    const platformKey = Deno.env.get('PLATFORM_WALLET_PRIVATE_KEY');
    const rpcUrl = Deno.env.get('SOLANA_RPC_URL');
    const pinataKey = Deno.env.get('PINATA_API_KEY');
    const pinataSecret = Deno.env.get('PINATA_API_SECRET');

    results.environment = {
      PLATFORM_WALLET_PRIVATE_KEY: platformKey ? '✅ Set (length: ' + platformKey.length + ')' : '❌ Not set',
      SOLANA_RPC_URL: rpcUrl ? '✅ Set: ' + rpcUrl : '❌ Not set',
      PINATA_API_KEY: pinataKey ? '✅ Set' : '❌ Not set',
      PINATA_API_SECRET: pinataSecret ? '✅ Set' : '❌ Not set',
    };

    if (!platformKey) {
      results.tests.push({
        name: 'Platform Wallet Key',
        status: 'FAIL',
        message: 'PLATFORM_WALLET_PRIVATE_KEY not set'
      });
    } else {
      results.tests.push({
        name: 'Platform Wallet Key',
        status: 'PASS',
        message: 'Environment variable exists'
      });
    }

    // Test 2: Parse platform wallet
    console.log('Test 2: Parsing platform wallet...');
    try {
      const { Keypair } = await import('npm:@solana/web3.js@1.95.8');
      const secretKey = Uint8Array.from(JSON.parse(platformKey));
      const payer = Keypair.fromSecretKey(secretKey);
      const address = payer.publicKey.toBase58();
      
      results.tests.push({
        name: 'Platform Wallet Parse',
        status: 'PASS',
        message: 'Successfully parsed wallet: ' + address
      });
      results.environment.platform_wallet_address = address;
    } catch (error) {
      results.tests.push({
        name: 'Platform Wallet Parse',
        status: 'FAIL',
        message: 'Failed to parse: ' + error.message
      });
    }

    // Test 3: Connect to Solana
    console.log('Test 3: Connecting to Solana RPC...');
    try {
      const { Connection } = await import('npm:@solana/web3.js@1.95.8');
      const connection = new Connection(rpcUrl || 'https://api.mainnet-beta.solana.com', 'confirmed');
      const version = await connection.getVersion();
      
      results.tests.push({
        name: 'Solana RPC Connection',
        status: 'PASS',
        message: 'Connected successfully. Solana version: ' + JSON.stringify(version)
      });
    } catch (error) {
      results.tests.push({
        name: 'Solana RPC Connection',
        status: 'FAIL',
        message: 'Failed to connect: ' + error.message
      });
    }

    // Test 4: Check platform wallet balance
    console.log('Test 4: Checking platform wallet balance...');
    try {
      const { Connection, Keypair, PublicKey } = await import('npm:@solana/web3.js@1.95.8');
      const secretKey = Uint8Array.from(JSON.parse(platformKey));
      const payer = Keypair.fromSecretKey(secretKey);
      const connection = new Connection(rpcUrl || 'https://api.mainnet-beta.solana.com', 'confirmed');
      const balance = await connection.getBalance(payer.publicKey);
      const balanceSOL = balance / 1e9;
      
      if (balanceSOL < 0.01) {
        results.tests.push({
          name: 'Platform Wallet Balance',
          status: 'FAIL',
          message: `Insufficient balance: ${balanceSOL} SOL (need at least 0.01 SOL)`
        });
      } else {
        results.tests.push({
          name: 'Platform Wallet Balance',
          status: 'PASS',
          message: `Balance: ${balanceSOL} SOL`
        });
      }
      results.environment.platform_wallet_balance = balanceSOL + ' SOL';
    } catch (error) {
      results.tests.push({
        name: 'Platform Wallet Balance',
        status: 'FAIL',
        message: 'Failed to check balance: ' + error.message
      });
    }

    // Test 5: Import SPL Token library
    console.log('Test 5: Testing SPL Token library...');
    try {
      const splToken = await import('npm:@solana/spl-token@0.4.9');
      results.tests.push({
        name: 'SPL Token Library',
        status: 'PASS',
        message: 'SPL Token library imported successfully'
      });
    } catch (error) {
      results.tests.push({
        name: 'SPL Token Library',
        status: 'FAIL',
        message: 'Failed to import: ' + error.message
      });
    }

    // Summary
    const passed = results.tests.filter(t => t.status === 'PASS').length;
    const failed = results.tests.filter(t => t.status === 'FAIL').length;
    
    results.summary = {
      total: results.tests.length,
      passed: passed,
      failed: failed,
      ready: failed === 0
    };

    console.log('✅ Test completed:', results.summary);
    return Response.json(results);

  } catch (error) {
    console.error('❌ Test failed:', error);
    return Response.json({
      success: false,
      error: error.message,
      stack: error.stack
    }, { status: 500 });
  }
});