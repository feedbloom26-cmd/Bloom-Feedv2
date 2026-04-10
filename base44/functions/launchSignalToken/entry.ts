import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const BAGS_FM_API_KEY = Deno.env.get("BAGS_FM_API_KEY");
const BAGS_FM_API = "https://api.bags.fm/v1";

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

    const body = await req.json();
    const { 
      tokenName, 
      tokenSymbol, 
      description, 
      initialSupply,
      creatorAddress,
      botId,
      botName,
      strategyType,
      signalData,
      performanceMetrics
    } = body;

    // Validate inputs
    if (!tokenName || !tokenSymbol || !description) {
      return Response.json({ 
        success: false, 
        error: 'Missing required fields' 
      }, { status: 400 });
    }

    console.log('🤖 Launching AI signal token on Bags.fm:', { tokenName, tokenSymbol });

    // Build performance description
    const perfDesc = performanceMetrics ? 
      `\n\n📊 Bot Performance:\n` +
      `• Total Trades: ${performanceMetrics.totalTrades}\n` +
      `• P&L: $${performanceMetrics.profitLoss?.toFixed(2) || 0}\n` +
      `• Win Rate: ${performanceMetrics.winRate?.toFixed(1) || 0}%` : '';

    // Launch token on Bags.fm
    const bagsResponse = await fetch(`${BAGS_FM_API}/tokens/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${BAGS_FM_API_KEY}`,
      },
      body: JSON.stringify({
        name: tokenName,
        symbol: tokenSymbol,
        description: `${description}\n\n🤖 AI-Powered Trading Signal Token\n\n` +
                    `Strategy: ${strategyType}\n` +
                    `Bot: ${botName}${perfDesc}\n\n` +
                    `💎 Token holders get:\n` +
                    `• Real-time AI trading signals\n` +
                    `• Automatic copy trading\n` +
                    `• Revenue share from successful trades\n\n` +
                    `Powered by BloomFeed AI Bots + Bags.fm`,
        initialSupply: initialSupply || 1000000000,
        decimals: 9,
        imageUrl: `https://ui-avatars.com/api/?name=${tokenSymbol}&background=4F46E5&color=fff&size=512&bold=true`,
        metadata: {
          botId,
          botName,
          strategyType,
          creatorAddress,
          tokenType: 'signal_token',
          launchedVia: 'BloomFeed_AI',
          signalData,
          performanceMetrics,
        }
      }),
    });

    if (!bagsResponse.ok) {
      const errorText = await bagsResponse.text();
      console.error('❌ Bags.fm API error:', errorText);
      throw new Error(`Bags.fm API error: ${errorText}`);
    }

    const bagsData = await bagsResponse.json();
    console.log('✅ Signal token launched on Bags.fm:', bagsData);

    // Record launch in database
    await base44.asServiceRole.entities.Token.create({
      address: bagsData.mintAddress,
      symbol: tokenSymbol,
      name: tokenName,
      description,
      logo: `https://ui-avatars.com/api/?name=${tokenSymbol}&background=4F46E5&color=fff&size=512`,
      sector: 'DeFi',
      status: 'approved',
      is_featured: true,
      submitted_by: user.email,
      price: 0,
      volume24h: 0,
      marketCap: 0,
      liquidity: 0,
    });

    return Response.json({
      success: true,
      mintAddress: bagsData.mintAddress,
      tokenSymbol: tokenSymbol,
      bagsUrl: `https://bags.fm/token/${bagsData.mintAddress}`,
      transactionSignature: bagsData.signature,
    });

  } catch (error) {
    console.error('❌ Launch signal token error:', error);
    return Response.json({ 
      success: false, 
      error: error.message 
    }, { status: 500 });
  }
});