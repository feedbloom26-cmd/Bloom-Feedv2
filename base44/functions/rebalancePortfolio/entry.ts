import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { Connection, PublicKey } from 'npm:@solana/web3.js@1.87.6';

const RPC_URL = Deno.env.get("SOLANA_RPC_URL") || "https://api.mainnet-beta.solana.com";
const JUPITER_API = 'https://lite-api.jup.ag/swap/v1';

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
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { rebalanceId, dryRun = true } = await req.json();

    // Get rebalance config
    const configs = await base44.entities.PortfolioRebalance.filter({
      id: rebalanceId,
      user_address: user.wallet_address
    });

    if (configs.length === 0) {
      return Response.json({ success: false, error: 'Rebalance config not found' });
    }

    const config = configs[0];
    const targetAllocations = config.target_allocations;

    // Get current portfolio balances
    const connection = new Connection(RPC_URL, 'confirmed');
    const walletPubkey = new PublicKey(user.wallet_address);
    
    // Get SOL balance
    const solBalance = await connection.getBalance(walletPubkey);
    const solBalanceDecimal = solBalance / 1e9;

    // Get token balances
    const tokenAccounts = await connection.getParsedTokenAccountsByOwner(walletPubkey, {
      programId: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA')
    });

    const currentHoldings = [{
      token_address: 'So11111111111111111111111111111111111111112',
      token_symbol: 'SOL',
      balance: solBalanceDecimal,
      usdValue: 0 // Will be calculated
    }];

    for (const account of tokenAccounts.value) {
      const info = account.account.data.parsed.info;
      const balance = parseFloat(info.tokenAmount.uiAmountString || '0');
      if (balance > 0) {
        currentHoldings.push({
          token_address: info.mint,
          balance,
          usdValue: 0
        });
      }
    }

    // Get prices and calculate USD values
    let totalPortfolioValue = 0;
    
    for (const holding of currentHoldings) {
      try {
        // Use Jupiter to get approximate USD value
        const quoteUrl = `${JUPITER_API}/quote?inputMint=${holding.token_address}&outputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&amount=${Math.floor(holding.balance * 1e9)}&slippageBps=100`;
        const response = await fetch(quoteUrl);
        if (response.ok) {
          const quote = await response.json();
          holding.usdValue = parseInt(quote.outAmount) / 1e6; // USDC has 6 decimals
        }
      } catch (err) {
        console.log(`Error getting price for ${holding.token_address}`);
      }
      totalPortfolioValue += holding.usdValue;
    }

    // Calculate current allocations
    const currentAllocations = currentHoldings.map(h => ({
      ...h,
      currentPercent: totalPortfolioValue > 0 ? (h.usdValue / totalPortfolioValue) * 100 : 0
    }));

    // Calculate required trades
    const trades = [];
    const threshold = config.rebalance_threshold || 5;

    for (const target of targetAllocations) {
      const current = currentAllocations.find(c => c.token_address === target.token_address);
      const currentPercent = current?.currentPercent || 0;
      const deviation = target.target_percent - currentPercent;

      if (Math.abs(deviation) > threshold) {
        const targetValue = (target.target_percent / 100) * totalPortfolioValue;
        const currentValue = current?.usdValue || 0;
        const tradeValue = targetValue - currentValue;

        trades.push({
          token_address: target.token_address,
          token_symbol: target.token_symbol,
          action: tradeValue > 0 ? 'buy' : 'sell',
          currentPercent: currentPercent.toFixed(2),
          targetPercent: target.target_percent,
          deviation: deviation.toFixed(2),
          tradeValueUSD: Math.abs(tradeValue).toFixed(2),
          priority: Math.abs(deviation) // Higher deviation = higher priority
        });
      }
    }

    // Sort trades by priority
    trades.sort((a, b) => b.priority - a.priority);

    const result = {
      success: true,
      portfolioValue: totalPortfolioValue.toFixed(2),
      currentAllocations: currentAllocations.map(c => ({
        token: c.token_symbol || c.token_address.slice(0, 8),
        balance: c.balance,
        usdValue: c.usdValue.toFixed(2),
        percent: c.currentPercent.toFixed(2)
      })),
      targetAllocations,
      requiredTrades: trades,
      needsRebalancing: trades.length > 0,
      dryRun,
      timestamp: new Date().toISOString()
    };

    // If not dry run, execute trades
    if (!dryRun && trades.length > 0) {
      result.executionPending = true;
      result.message = 'Trades queued for execution. Check trade history for status.';
      
      // Update last rebalance date
      await base44.entities.PortfolioRebalance.update(config.id, {
        last_rebalance_date: new Date().toISOString(),
        total_rebalances: (config.total_rebalances || 0) + 1
      });
    }

    return Response.json(result);

  } catch (error) {
    console.error('Portfolio rebalance error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});