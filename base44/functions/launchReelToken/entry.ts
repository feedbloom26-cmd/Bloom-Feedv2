import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const BAGS_FM_API_KEY = Deno.env.get("BAGS_FM_API_KEY");
const BAGS_FM_API = "https://public-api-v2.bags.fm/api/v1";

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
      creatorAddress,
      reelId,
      reelUrl,
      imageUrl,
      signedTransaction // For step 2: submitting signed tx
    } = body;

    // Step 2: Submit signed transaction
    if (signedTransaction) {
      console.log('📤 Submitting signed launch transaction...');
      
      const submitResponse = await fetch(`${BAGS_FM_API}/token-launch/submit-launch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': BAGS_FM_API_KEY,
        },
        body: JSON.stringify({
          signedTransaction: signedTransaction,
        }),
      });

      if (!submitResponse.ok) {
        const errorText = await submitResponse.text();
        console.error('❌ Submit transaction error:', errorText);
        throw new Error(`Failed to submit transaction: ${errorText}`);
      }

      const submitData = await submitResponse.json();
      console.log('✅ Transaction submitted:', submitData);

      return Response.json({
        success: true,
        signature: submitData.signature,
        message: 'Token launched on bonding curve!'
      });
    }

    // Validate inputs
    if (!tokenName || !tokenSymbol || !description || !creatorAddress) {
      return Response.json({ 
        success: false, 
        error: 'Missing required fields' 
      }, { status: 400 });
    }

    console.log('🚀 Step 1: Creating token metadata on Bags.fm:', { 
      tokenName, 
      tokenSymbol,
      apiKey: BAGS_FM_API_KEY ? 'Set' : 'Missing'
    });

    // Step 1: Create token metadata using multipart/form-data
    const formData = new FormData();
    formData.append('name', tokenName.slice(0, 32));
    formData.append('symbol', tokenSymbol.toUpperCase().slice(0, 10));
    formData.append('description', `${description}\n\n🎬 Exclusive token for viral reel content!\n\n🔗 Original Reel: ${reelUrl}\n\n💎 Token holders get exclusive access and revenue share from this creator's content.`.slice(0, 1000));
    formData.append('imageUrl', imageUrl || `https://ui-avatars.com/api/?name=${tokenSymbol}&background=random&size=512`);

    const createTokenResponse = await fetch(`${BAGS_FM_API}/token-launch/create-token-info`, {
      method: 'POST',
      headers: {
        'x-api-key': BAGS_FM_API_KEY,
      },
      body: formData,
    });

    console.log('📡 Bags.fm response status:', createTokenResponse.status);

    if (!createTokenResponse.ok) {
      const errorText = await createTokenResponse.text();
      console.error('❌ Bags.fm create-token-info error:', {
        status: createTokenResponse.status,
        statusText: createTokenResponse.statusText,
        body: errorText
      });
      return Response.json({ 
        success: false, 
        error: `Bags.fm API error (${createTokenResponse.status}): ${errorText}` 
      }, { status: 500 });
    }

    const tokenData = await createTokenResponse.json();
    console.log('✅ Token metadata created:', tokenData);

    if (!tokenData.success || !tokenData.response) {
      console.error('❌ Invalid token data response:', tokenData);
      return Response.json({ 
        success: false, 
        error: tokenData.error || 'Failed to create token metadata' 
      }, { status: 500 });
    }

    const { tokenMint, tokenMetadata } = tokenData.response;

    console.log('✅ Token metadata created on Bags.fm');
    console.log('🔗 Token mint address:', tokenMint);

    // Record token in database
    await base44.asServiceRole.entities.Token.create({
      address: tokenMint,
      symbol: tokenSymbol,
      name: tokenName,
      description,
      logo: imageUrl,
      sector: 'Social',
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
      mintAddress: tokenMint,
      tokenSymbol: tokenSymbol,
      metadata: tokenMetadata,
      bagsUrl: `https://bags.fm/token/${tokenMint}`,
      message: 'Token metadata created! Complete launch on Bags.fm',
    });

  } catch (error) {
    console.error('❌ Launch reel token error:', {
      message: error.message,
      stack: error.stack
    });
    return Response.json({ 
      success: false, 
      error: error.message || 'Unknown error occurred' 
    }, { status: 500 });
  }
});