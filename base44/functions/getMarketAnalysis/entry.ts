import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      }
    });
  }

  try {
    const base44 = createClientFromRequest(req);
    const { category, collection, nft_id } = await req.json();

    // Get similar NFTs using service role
    let allNFTs = [];
    try {
      allNFTs = await base44.asServiceRole.entities.NFT.list();
    } catch (e) {
      console.log("Could not load NFTs");
    }

    // Filter similar NFTs
    const similarNFTs = allNFTs.filter(n => 
      n.category === category || 
      n.collection === collection
    );

    // Get transactions for the specific NFT
    let transactions = [];
    try {
      transactions = await base44.asServiceRole.entities.Transaction.filter({
        nft_id: nft_id
      });
    } catch (e) {
      console.log("Could not load transactions");
    }

    return Response.json({
      success: true,
      similarNFTs: similarNFTs,
      transactions: transactions,
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
      },
    });

  } catch (error) {
    console.error('Error getting market analysis:', error);
    return Response.json({ 
      success: false, 
      error: error.message || 'Failed to get market data',
      similarNFTs: [],
      transactions: [],
    }, { 
      status: 500,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
      },
    });
  }
});