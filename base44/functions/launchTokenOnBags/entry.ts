import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();

    // IMPORTANT: Bags.fm does NOT have a REST API for token launches
    // They require using their TypeScript SDK: @bagsfm/bags-sdk
    // 
    // The SDK requires:
    // 1. Private key signing
    // 2. Multiple transaction steps (metadata, config, launch)
    // 3. Jito bundle submission
    //
    // This is too complex for a simple backend function.
    // 
    // Alternative: Direct users to bags.fm website to launch tokens manually

    return Response.json({
      success: false,
      error: 'Bags.fm token launch requires using their TypeScript SDK with direct wallet signing. This cannot be automated through a backend function. Please visit bags.fm directly to launch your token.',
      alternative: 'Use the built-in CreateToken page instead, which creates SPL tokens on Solana mainnet.',
      bags_url: 'https://bags.fm'
    }, { status: 400 });

  } catch (error) {
    console.error('Bags.fm launch error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});