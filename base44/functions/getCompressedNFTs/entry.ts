import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const SOLANA_RPC_URL = Deno.env.get("SOLANA_RPC_URL") || "https://api.mainnet-beta.solana.com";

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
    const base44 = createClientFromRequest(req);
    
    const { ownerAddress, treeAddress, page = 1, limit = 50 } = await req.json();

    console.log('Fetching compressed NFTs:', { ownerAddress, treeAddress });

    // Use DAS API to fetch compressed NFTs
    const response = await fetch(SOLANA_RPC_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 'cnft-fetch',
        method: 'getAssetsByOwner',
        params: {
          ownerAddress: ownerAddress,
          page,
          limit,
          ...(treeAddress && { 
            options: { 
              showFungible: false,
              showNativeBalance: false,
            }
          })
        },
      }),
    });

    const data = await response.json();

    if (data.error) {
      console.error('DAS API error:', data.error);
      // Fallback to database if DAS not available
      const nfts = await base44.entities.NFT.filter({
        is_compressed: true,
        ...(ownerAddress && { owner: ownerAddress }),
        ...(treeAddress && { tree_address: treeAddress })
      }, '-created_date', limit);
      
      return Response.json({
        success: true,
        assets: nfts,
        total: nfts.length,
        page,
        fallback: true
      });
    }

    const assets = data.result?.items || [];
    const total = data.result?.total || 0;

    console.log(`Found ${assets.length} compressed NFTs`);

    return Response.json({
      success: true,
      assets,
      total,
      page
    }, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
    });

  } catch (error) {
    console.error('Error fetching compressed NFTs:', error);
    return Response.json({
      success: false,
      error: error.message
    }, {
      status: 500,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
    });
  }
});