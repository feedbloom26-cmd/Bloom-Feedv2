import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { Connection, PublicKey } from 'npm:@solana/web3.js@1.87.6';

const RPC_URL = Deno.env.get("SOLANA_RPC_URL") || "https://api.mainnet-beta.solana.com";

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    });
  }

  try {
    const base44 = createClientFromRequest(req);
    const { tokenAddress, minAmountUSD = 10000 } = await req.json();

    const connection = new Connection(RPC_URL, 'confirmed');

    // Get recent signatures for the token
    let signatures = [];
    try {
      const tokenPubkey = new PublicKey(tokenAddress);
      signatures = await connection.getSignaturesForAddress(tokenPubkey, { limit: 50 });
    } catch (err) {
      console.log('Error fetching signatures:', err.message);
    }

    // Analyze transactions for whale activity
    const whaleTransactions = [];
    const walletActivity = {};

    for (const sig of signatures.slice(0, 20)) {
      try {
        const tx = await connection.getTransaction(sig.signature, {
          maxSupportedTransactionVersion: 0
        });
        
        if (tx && tx.meta) {
          const preBalances = tx.meta.preBalances || [];
          const postBalances = tx.meta.postBalances || [];
          
          // Calculate balance changes
          for (let i = 0; i < preBalances.length; i++) {
            const change = Math.abs(postBalances[i] - preBalances[i]) / 1e9; // Convert to SOL
            
            if (change > 10) { // Significant transaction (>10 SOL)
              const accountKey = tx.transaction.message.staticAccountKeys?.[i]?.toBase58() || 
                                tx.transaction.message.accountKeys?.[i]?.toBase58();
              
              if (accountKey) {
                whaleTransactions.push({
                  signature: sig.signature,
                  wallet: accountKey,
                  amount: change,
                  type: postBalances[i] > preBalances[i] ? 'buy' : 'sell',
                  timestamp: sig.blockTime ? new Date(sig.blockTime * 1000).toISOString() : null
                });

                // Track wallet activity
                if (!walletActivity[accountKey]) {
                  walletActivity[accountKey] = { buys: 0, sells: 0, volume: 0 };
                }
                if (postBalances[i] > preBalances[i]) {
                  walletActivity[accountKey].buys++;
                } else {
                  walletActivity[accountKey].sells++;
                }
                walletActivity[accountKey].volume += change;
              }
            }
          }
        }
      } catch (err) {
        // Skip failed transaction parsing
      }
    }

    // Identify top whales
    const topWhales = Object.entries(walletActivity)
      .map(([wallet, activity]) => ({
        wallet,
        ...activity,
        netAction: activity.buys > activity.sells ? 'accumulating' : 
                   activity.sells > activity.buys ? 'distributing' : 'neutral'
      }))
      .sort((a, b) => b.volume - a.volume)
      .slice(0, 10);

    // Calculate overall whale sentiment
    const totalBuys = topWhales.reduce((sum, w) => sum + w.buys, 0);
    const totalSells = topWhales.reduce((sum, w) => sum + w.sells, 0);
    const whaleSentiment = totalBuys > totalSells ? 'bullish' : 
                          totalSells > totalBuys ? 'bearish' : 'neutral';

    return Response.json({
      success: true,
      tokenAddress,
      whaleActivity: {
        recentTransactions: whaleTransactions.slice(0, 20),
        topWhales,
        sentiment: whaleSentiment,
        totalBuyPressure: totalBuys,
        totalSellPressure: totalSells,
        netFlow: totalBuys - totalSells
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Whale activity error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});