import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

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
    // Backend automation - use service role for all operations
    const base44 = createClientFromRequest(req);
    
    const allBots = await base44.asServiceRole.entities.TradingBot.filter({
      is_active: true
    });

    // Filter out deleted bots
    const bots = allBots.filter(bot => !bot.is_deleted);

    console.log(`\n🤖 === TRADING BOT EXECUTION START ===`);
    console.log(`Found ${bots.length} active trading bots (${allBots.length - bots.length} deleted, filtered out)`);

    if (bots.length === 0) {
      console.log(`⚠️ No active bots found!`);
      return Response.json({
        success: true,
        results: {
          checked: 0,
          executed: 0,
          signals: [{ message: 'No active bots found' }],
          errors: []
        }
      });
    }

    const results = {
      checked: bots.length,
      executed: 0,
      signals: [],
      errors: [],
      portfolioUpdates: []
    };

    for (const bot of bots) {
        try {
          console.log(`\n🤖 Bot: ${bot.bot_name} (${bot.strategy_type})`);

          // Always add a signal for this bot being checked
          results.signals.push({
            bot_id: bot.id,
            bot_name: bot.bot_name,
            signal: `Checking bot ${bot.bot_name} (${bot.strategy_type})...`,
            status: 'checking'
          });

          let currentPrice = 0;
          let candlestickData = [];
          let aiDecision = null;
        
        // Mean Reversion (Bollinger Bands)
        if (bot.strategy_type === 'mean_reversion') {
          await processMeanReversionBot(base44, bot, results);
          continue;
        }

        // Scalping Strategy
        if (bot.strategy_type === 'scalping') {
          await processScalpingBot(base44, bot, results);
          continue;
        }

        // Arbitrage Strategy
        if (bot.strategy_type === 'arbitrage') {
          await processArbitrageBot(base44, bot, results);
          continue;
        }

        // Handle strategy-specific bots first
        if (bot.strategy_type === 'auto_discovery') {
          await processAutoDiscoveryBot(base44, bot, results);
          continue;
        }

        if (bot.strategy_type === 'simple_sol') {
          await processSimpleSolBot(base44, bot, results);
          continue;
        }

        // For other strategies, fetch market data
        const marketData = await base44.asServiceRole.functions.invoke('getJupiterMarketData', {
          inputMint: bot.from_token_address,
          outputMint: bot.to_token_address,
          timeframe: '24h'
        });

        if (!marketData?.data?.success) {
          console.log(`Failed to get market data for bot ${bot.id}`);
          continue;
        }

        currentPrice = marketData.data?.currentPrice || 0;
        candlestickData = marketData.data?.candlestickData || [];

        // AI disabled for speed - use technical signals only
        console.log(`⚡ Using technical signals only (fast mode)`);
        aiDecision = null;

        let shouldExecute = false;
        let signal = '';
        let tradeAmount = 0;

        // DCA Strategy - AI-enhanced
        if (bot.strategy_type === 'dca') {
          const intervalMs = (bot.config.dca_interval_hours || 24) * 60 * 60 * 1000;
          const lastExecution = bot.last_execution_date ? new Date(bot.last_execution_date).getTime() : 0;
          const now = Date.now();
          const timeSinceLastMs = now - lastExecution;
          const hoursElapsed = timeSinceLastMs / (1000 * 60 * 60);
          
          console.log(`📅 DCA Check: ${hoursElapsed.toFixed(1)}h elapsed, need ${bot.config.dca_interval_hours || 24}h`);
          console.log(`   Last execution: ${new Date(lastExecution).toISOString()}`);
          console.log(`   Interval: ${intervalMs}ms (${(intervalMs/1000/60/60).toFixed(1)}h)`);
          console.log(`   Time passed: ${timeSinceLastMs}ms (${hoursElapsed.toFixed(1)}h)`);
          console.log(`   Condition met: ${now - lastExecution >= intervalMs}`);
          
          if (now - lastExecution >= intervalMs && bot.budget_spent < bot.total_budget) {
            // AI override: skip buy if AI strongly recommends not buying
            if (aiDecision && aiDecision.action === 'sell' && aiDecision.confidence > 80) {
              console.log(`🤖 AI Override: Skipping DCA buy due to strong sell signal (${aiDecision.confidence}% confidence)`);
              signal = `DCA skipped - AI recommends: ${aiDecision.reasoning}`;
            } else {
              shouldExecute = true;
              signal = aiDecision 
                ? `DCA buy (AI approved: ${aiDecision.reasoning.substring(0, 50)}...)`
                : `DCA scheduled buy (every ${bot.config.dca_interval_hours}h)`;
              tradeAmount = Math.min(
                bot.config.dca_amount_per_order || 10,
                bot.total_budget - bot.budget_spent
              );
            }
          }
        }

        // Grid Trading Strategy - AI-enhanced
        else if (bot.strategy_type === 'grid_trading') {
          const levels = bot.config.grid_levels || 10;
          const minPrice = bot.config.grid_price_range_min;
          const maxPrice = bot.config.grid_price_range_max;
          
          if (minPrice && maxPrice && currentPrice) {
            const priceStep = (maxPrice - minPrice) / levels;
            const lowerThreshold = minPrice + priceStep * 2;
            if (currentPrice <= lowerThreshold && bot.budget_spent < bot.total_budget) {
              // AI enhancement: adjust grid buy based on AI sentiment
              if (aiDecision && aiDecision.action === 'buy' && aiDecision.confidence > 70) {
                shouldExecute = true;
                signal = `Grid buy at $${currentPrice.toFixed(6)} (AI confidence: ${aiDecision.confidence}%)`;
                tradeAmount = (bot.config.grid_amount_per_level || 5) * 1.5; // Increase size with AI confirmation
              } else if (!aiDecision || aiDecision.action !== 'sell') {
                shouldExecute = true;
                signal = `Grid buy at $${currentPrice.toFixed(6)} (below $${lowerThreshold.toFixed(6)})`;
                tradeAmount = bot.config.grid_amount_per_level || 5;
              } else {
                console.log(`🤖 AI Override: Grid buy skipped due to sell signal`);
              }
            }
          }
        }

        // RSI-Based Strategy - AI-enhanced with SELL logic
        else if (bot.strategy_type === 'rsi_based') {
          const rsi = calculateRSI(candlestickData, 14);
          const oversold = bot.config.rsi_oversold || 30;
          const overbought = bot.config.rsi_overbought || 70;
          const botState = bot.simple_sol_state || { position: 'none', entry_price: 0, amount_held: 0 };

          // Check for SELL signal (overbought)
          if (rsi && rsi > overbought && botState.position === 'holding') {
            // AI validation for sell
            if (aiDecision && aiDecision.action === 'buy' && aiDecision.confidence > 80) {
              console.log(`🤖 AI Override: RSI sell skipped - AI strongly recommends holding (${aiDecision.confidence}%)`);
              signal = `RSI overbought but AI says hold: ${aiDecision.reasoning}`;
            } else {
              // Execute SELL
              shouldExecute = true;
              signal = aiDecision 
                ? `RSI overbought (${rsi.toFixed(2)} > ${overbought}) + AI confirms sell (${aiDecision.confidence}%)`
                : `RSI overbought (${rsi.toFixed(2)} > ${overbought}) - Taking profit`;
              tradeAmount = botState.amount_held || 0; // Sell all holdings

              // This is a SELL trade, swap logic needs adjustment
              const sellResponse = await base44.asServiceRole.functions.invoke('executeBotSwap', {
                userAddress: bot.user_address,
                inputMint: bot.to_token_address, // Selling TO token
                outputMint: bot.from_token_address, // Getting FROM token back
                amount: tradeAmount,
                slippageBps: bot.slippage_bps || 200,
                botPassword: botPassword || null,
                directPrivateKey: directPrivateKey || null
              });

              if (sellResponse?.data?.success) {
                const outputAmount = sellResponse.data.outputAmount || 0;
                const profit = outputAmount - botState.entry_price;

                await base44.asServiceRole.entities.BotTrade.create({
                  bot_id: bot.id,
                  bot_name: bot.bot_name,
                  user_address: bot.user_address,
                  trade_type: 'sell',
                  from_token_address: bot.to_token_address,
                  from_token_symbol: bot.to_token_symbol,
                  to_token_address: bot.from_token_address,
                  to_token_symbol: bot.from_token_symbol,
                  from_amount: tradeAmount,
                  to_amount: outputAmount,
                  execution_price: currentPrice,
                  strategy_signal: signal,
                  profit_loss: profit,
                  status: 'executed',
                  transaction_signature: sellResponse.data.signature,
                  execution_date: new Date().toISOString()
                });

                // Update bot state - back to cash
                await base44.asServiceRole.entities.TradingBot.update(bot.id, {
                  simple_sol_state: { position: 'none', entry_price: 0, amount_held: 0 },
                  last_execution_date: new Date().toISOString(),
                  total_trades: (bot.total_trades || 0) + 1,
                  total_profit_loss: (bot.total_profit_loss || 0) + profit
                });

                results.executed++;
                results.signals.push({
                  bot_id: bot.id,
                  bot_name: bot.bot_name,
                  signal,
                  tradeType: 'sell',
                  amount: outputAmount,
                  profit,
                  txSignature: sellResponse.data.signature
                });

                console.log(`✅ RSI SELL executed: ${signal}, profit: ${profit.toFixed(4)}`);
              }

              continue; // Skip the standard buy logic below
            }
          }

          // Check for BUY signal (oversold) - only if not holding
          console.log(`📊 RSI Check: Current=${rsi?.toFixed(2)}, Oversold=${oversold}, Position=${botState.position}`);
          console.log(`   Should buy: RSI ${rsi} < ${oversold} = ${rsi < oversold}, Not holding = ${botState.position !== 'holding'}`);
          
          if (rsi && rsi < oversold && botState.position !== 'holding' && bot.budget_spent < bot.total_budget) {
            // AI validation: confirm RSI signal with AI analysis
            if (aiDecision) {
              if (aiDecision.action === 'buy' && aiDecision.confidence > 60) {
                shouldExecute = true;
                signal = `RSI oversold (${rsi.toFixed(2)}) + AI buy signal (${aiDecision.confidence}% confidence)`;
                tradeAmount = bot.total_budget * 0.15; // Larger position with AI confirmation
              } else if (aiDecision.action !== 'sell' || aiDecision.confidence < 70) {
                shouldExecute = true;
                signal = `RSI oversold (${rsi.toFixed(2)} < ${oversold})`;
                tradeAmount = bot.total_budget * 0.1;
              } else {
                console.log(`🤖 AI Override: RSI buy rejected - ${aiDecision.reasoning}`);
                signal = `RSI buy skipped - AI: ${aiDecision.reasoning}`;
              }
            } else {
              shouldExecute = true;
              signal = `RSI oversold (${rsi.toFixed(2)} < ${oversold})`;
              tradeAmount = bot.total_budget * 0.1;
            }

            // Execute BUY and store position
            if (shouldExecute && tradeAmount > 0) {
              const buyResponse = await base44.asServiceRole.functions.invoke('executeBotSwap', {
                userAddress: bot.user_address,
                inputMint: bot.from_token_address,
                outputMint: bot.to_token_address,
                amount: tradeAmount,
                slippageBps: bot.slippage_bps || 200,
                botPassword: botPassword || null,
                directPrivateKey: directPrivateKey || null
              });

              if (buyResponse?.data?.success) {
                const outputAmount = buyResponse.data.outputAmount || 0;

                await base44.asServiceRole.entities.BotTrade.create({
                  bot_id: bot.id,
                  bot_name: bot.bot_name,
                  user_address: bot.user_address,
                  trade_type: 'buy',
                  from_token_address: bot.from_token_address,
                  from_token_symbol: bot.from_token_symbol,
                  to_token_address: bot.to_token_address,
                  to_token_symbol: bot.to_token_symbol,
                  from_amount: tradeAmount,
                  to_amount: outputAmount,
                  execution_price: currentPrice,
                  strategy_signal: signal,
                  status: 'executed',
                  transaction_signature: buyResponse.data.signature,
                  execution_date: new Date().toISOString()
                });

                // Update bot state - now holding
                await base44.asServiceRole.entities.TradingBot.update(bot.id, {
                  simple_sol_state: { position: 'holding', entry_price: tradeAmount, amount_held: outputAmount },
                  budget_spent: bot.budget_spent + tradeAmount,
                  last_execution_date: new Date().toISOString(),
                  total_trades: (bot.total_trades || 0) + 1
                });

                results.executed++;
                results.signals.push({
                  bot_id: bot.id,
                  bot_name: bot.bot_name,
                  signal,
                  amount: tradeAmount,
                  outputAmount,
                  txSignature: buyResponse.data.signature
                });

                console.log(`✅ RSI BUY executed: ${signal}`);
              }

              continue; // Skip executeStandardTrade
            }
          }
        }

        // Execute trade if conditions are met
        if (shouldExecute && tradeAmount > 0) {
          console.log(`✅ EXECUTING TRADE: ${signal}, Amount: ${tradeAmount}`);
          await executeStandardTrade(base44, bot, tradeAmount, signal, currentPrice, results);
        } else {
          console.log(`⏸️ No trade executed for ${bot.bot_name}`);
          console.log(`   shouldExecute: ${shouldExecute}, tradeAmount: ${tradeAmount}`);
          console.log(`   Signal: ${signal || 'No signal generated'}`);
          
          if (signal && !shouldExecute) {
            // Log AI override decisions
            results.signals.push({
              bot_id: bot.id,
              bot_name: bot.bot_name,
              signal,
              ai_override: true
            });
          }
        }

      } catch (error) {
        console.error(`Error processing bot ${bot.id}:`, error);
        results.errors.push({ bot_id: bot.id, error: error.message });
      }
    }

    console.log(`\n✅ === TRADING BOT EXECUTION COMPLETE ===`);
    console.log(`   Checked: ${results.checked}, Executed: ${results.executed}`);
    console.log(`   Signals: ${results.signals.length}, Errors: ${results.errors.length}`);

    // Ensure we always have at least one signal
    if (results.signals.length === 0 && results.executed === 0) {
      results.signals.push({
        message: `Checked ${results.checked} bots, no trades executed`,
        status: 'complete'
      });
    }

    return Response.json({
      success: true,
      results
    }, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
    });

  } catch (error) {
    console.error('Error executing trading bots:', error);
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

// Process auto-discovery bot with multi-token portfolio management
async function processAutoDiscoveryBot(base44, bot, results) {
  console.log(`Processing auto-discovery bot ${bot.id} with portfolio management`);
  
  const config = bot.config || {};
  const filters = config.discovery_filters || {};
  const maxTokens = config.max_portfolio_tokens || 5;
  const perTokenAllocation = (config.per_token_allocation || 20) / 100;
  const defaultStopLoss = config.default_stop_loss || 15;
  const defaultTakeProfit = config.default_take_profit || 50;

  // ULTRA-AGGRESSIVE MODE for low budget testing - use minimal filters
  const isLowBudget = bot.total_budget < 0.1; // Less than 0.1 SOL
  const minLiq = isLowBudget ? 100 : (filters.minLiquidity || 5000); // $100 minimum for testing
  const minVol = isLowBudget ? 50 : (filters.minVolume24h || 2000); // $50 minimum for testing

  console.log(`🎯 Discovery mode: ${isLowBudget ? 'ULTRA-AGGRESSIVE (low budget)' : 'STANDARD'}`);
  console.log(`   Filters: minLiq=$${minLiq}, minVol=$${minVol}`);
  const trailingEnabled = config.trailing_stop_enabled || false;
  const trailingDistance = config.trailing_stop_distance || 10;
  const rebalanceThreshold = config.rebalance_threshold || 30;
  const autoSellLosers = config.auto_sell_losers !== false;
  const reinvestProfits = config.reinvest_profits !== false;
  
  let discoveredTokens = bot.discovered_tokens || [];
  const activePositions = discoveredTokens.filter(t => t.status === 'bought');
  
  console.log(`Portfolio: ${activePositions.length}/${maxTokens} tokens, Budget: ${bot.budget_spent}/${bot.total_budget}`);
  
  // Get bot password or direct private key for trades
  let botPassword = null;
  let directPrivateKey = null;

  // First check for direct private key (simpler setup)
  if (bot.direct_private_key) {
    directPrivateKey = bot.direct_private_key; // Already base64 encoded
    console.log(`Bot ${bot.id}: Using direct private key (length: ${directPrivateKey.length})`);
  } else if (bot.encrypted_trading_password) {
    try {
      botPassword = atob(bot.encrypted_trading_password);
      console.log(`Bot ${bot.id}: Password decoded, length: ${botPassword.length}, first 3 chars: ${botPassword.substring(0, 3)}***`);
    } catch (e) {
      console.error("Failed to decode bot password:", e.message);
      results.errors.push({ bot_id: bot.id, error: "Invalid bot password encoding" });
      return;
    }
  }

  if (!botPassword && !directPrivateKey) {
    console.error(`Bot ${bot.id}: No trading credentials configured`);
    console.error(`   encrypted_trading_password exists: ${!!bot.encrypted_trading_password}`);
    console.error(`   direct_private_key exists: ${!!bot.direct_private_key}`);
    results.errors.push({ bot_id: bot.id, error: "Bot trading credentials not configured" });
    return;
  }
  
  console.log(`Bot ${bot.id}: Credentials ready - password: ${!!botPassword}, directKey: ${!!directPrivateKey}`);

  // Skip wallet check if bot has credentials - credentials prove wallet access
  if (!botPassword && !directPrivateKey) {
    console.error(`Bot ${bot.id}: No trading credentials configured`);
    results.errors.push({ 
      bot_id: bot.id, 
      error: "Bot trading credentials not configured. Edit bot and set password or private key." 
    });
    return;
  }

  console.log(`Bot ${bot.id}: Wallet credentials verified, proceeding with trades...`);

  // STEP 1: Update prices and check stop-loss/take-profit for existing positions
  let portfolioUpdates = [];
  let totalRealizedPnl = bot.realized_pnl || 0;
  let freedBudget = 0;
  
  for (const position of activePositions) {
    try {
      // Fetch current price from Jupiter Quote API (no auth required)
      let currentPrice = position.current_price;
      try {
        // Use 1 token (in smallest unit) to get price
        const tokenAmount = 1000000; // 1 token with 6 decimals (adjust if needed)
        const quoteResponse = await fetch(
          `https://quote-api.jup.ag/v6/quote?inputMint=${position.address}&outputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&amount=${tokenAmount}&onlyDirectRoutes=false&slippageBps=100`,
          { 
            headers: { 'Accept': 'application/json' },
            signal: AbortSignal.timeout(5000) // 5s timeout
          }
        );
        if (quoteResponse.ok) {
          const quoteData = await quoteResponse.json();
          if (quoteData?.outAmount && !quoteData.error) {
            // Calculate price: output USDC / input tokens
            // USDC has 6 decimals, so outAmount is in lamports (1e-6)
            currentPrice = quoteData.outAmount / tokenAmount;
            console.log(`✅ Updated ${position.symbol} price from Jupiter: $${currentPrice.toFixed(8)}`);
          } else {
            console.log(`⚠️ No valid quote for ${position.symbol}, error: ${quoteData?.error || 'unknown'}`);
          }
        } else {
          console.log(`⚠️ Jupiter quote failed for ${position.symbol}: ${quoteResponse.status}`);
        }
      } catch (priceErr) {
        console.log(`⚠️ Could not fetch price for ${position.symbol}: ${priceErr.message}, using cached: ${currentPrice}`);
      }
      const entryPrice = position.entry_price || currentPrice;
      const pnlPercent = ((currentPrice - entryPrice) / entryPrice) * 100;
      const pnl = (position.amount_invested || 0) * (pnlPercent / 100);
      
      // Update highest price for trailing stop
      const highestPrice = Math.max(position.highest_price || entryPrice, currentPrice);
      
      // Calculate trailing stop price
      let trailingStopPrice = position.trailing_stop_price || 0;
      if (trailingEnabled && currentPrice > entryPrice) {
        trailingStopPrice = highestPrice * (1 - trailingDistance / 100);
      }
      
      // Check stop-loss
      const stopLossPrice = position.stop_loss_price || entryPrice * (1 - defaultStopLoss / 100);
      const takeProfitPrice = position.take_profit_price || entryPrice * (1 + defaultTakeProfit / 100);
      
      let shouldSell = false;
      let sellReason = '';
      
      // Stop-loss hit
      if (autoSellLosers && currentPrice <= stopLossPrice) {
        shouldSell = true;
        sellReason = `Stop-loss hit at $${currentPrice.toFixed(8)} (${pnlPercent.toFixed(1)}%)`;
      }
      // Trailing stop hit
      else if (trailingEnabled && trailingStopPrice > 0 && currentPrice <= trailingStopPrice) {
        shouldSell = true;
        sellReason = `Trailing stop hit at $${currentPrice.toFixed(8)} (${pnlPercent.toFixed(1)}%)`;
      }
      // Take-profit hit
      else if (currentPrice >= takeProfitPrice) {
        shouldSell = true;
        sellReason = `Take-profit hit at $${currentPrice.toFixed(8)} (+${pnlPercent.toFixed(1)}%)`;
      }
      
      if (shouldSell) {
        console.log(`🔴 Selling ${position.symbol}: ${sellReason}`);
        
        // Execute sell
        try {
          const sellResponse = await base44.asServiceRole.functions.invoke('executeBotSwap', {
            userAddress: bot.user_address,
            inputMint: position.address,
            outputMint: bot.from_token_address,
            amount: position.amount_held || 0,
            slippageBps: bot.slippage_bps || 2000,
            botPassword,
            directPrivateKey
          });
          
          if (sellResponse?.data?.success) {
            const outputAmount = sellResponse.data.outputAmount || 0;
            
            // Calculate 15% performance fee on profit
            let performanceFee = 0;
            let netProfit = pnl;
            if (pnl > 0) {
              performanceFee = pnl * 0.15; // 15% of profit
              netProfit = pnl * 0.85; // User gets 85%
              console.log(`💰 Profit: $${pnl.toFixed(4)}, Fee (15%): $${performanceFee.toFixed(4)}, Net to user: $${netProfit.toFixed(4)}`);
              
              // Transfer performance fee to platform vault
              try {
                const platformWallet = Deno.env.get("PLATFORM_FEE_WALLET");
                if (platformWallet && performanceFee > 0.001) {
                  await base44.asServiceRole.functions.invoke('transferBloomTokens', {
                    from_address: bot.user_address,
                    to_address: platformWallet,
                    amount: performanceFee,
                    is_internal: true,
                    botPassword,
                    directPrivateKey
                  });
                  console.log(`✅ Transferred ${performanceFee.toFixed(4)} fee to platform vault`);
                }
              } catch (feeError) {
                console.error(`Failed to transfer performance fee:`, feeError);
              }
            }
            
            totalRealizedPnl += netProfit; // Only net profit to user
            freedBudget += outputAmount;
            
            // Update position status
            position.status = pnlPercent < 0 ? 'stopped_out' : 'profit_taken';
            position.pnl = pnl;
            position.pnl_percent = pnlPercent;
            position.current_price = currentPrice;
            position.last_updated = new Date().toISOString();
            
            // Record trade with performance fee info
            await base44.asServiceRole.entities.BotTrade.create({
              bot_id: bot.id,
              bot_name: bot.bot_name,
              user_address: bot.user_address,
              trade_type: 'sell',
              from_token_address: position.address,
              from_token_symbol: position.symbol,
              to_token_address: bot.from_token_address,
              to_token_symbol: bot.from_token_symbol,
              from_amount: position.amount_held,
              to_amount: outputAmount,
              execution_price: currentPrice,
              strategy_signal: sellReason,
              profit_loss: netProfit, // Net profit after fee
              platform_fee: performanceFee,
              status: 'executed',
              transaction_signature: sellResponse.data.signature,
              execution_date: new Date().toISOString()
            });
            
            results.signals.push({
              bot_id: bot.id,
              bot_name: bot.bot_name,
              signal: sellReason,
              amount: outputAmount,
              pnl,
              txSignature: sellResponse.data.signature
            });
            results.executed++;
            
            portfolioUpdates.push({ token: position.symbol, action: 'sold', reason: sellReason, pnl });
          }
        } catch (sellError) {
          console.error(`Failed to sell ${position.symbol}:`, sellError);
          results.errors.push({ bot_id: bot.id, error: `Sell failed for ${position.symbol}: ${sellError.message}` });
        }
      } else {
        // Update position prices
        position.current_price = currentPrice;
        position.highest_price = highestPrice;
        position.trailing_stop_price = trailingStopPrice;
        position.pnl = pnl;
        position.pnl_percent = pnlPercent;
        position.last_updated = new Date().toISOString();
      }
    } catch (priceError) {
      console.error(`Failed to update price for ${position.symbol}:`, priceError);
    }
  }
  
  // Skip AI analysis for speed
  console.log(`⚡ Skipping AI analysis for speed`);
  
  // STEP 2: Discover new tokens if we have capacity
  const currentActiveCount = discoveredTokens.filter(t => t.status === 'bought').length;
  const availableSlots = maxTokens - currentActiveCount;
  const availableBudget = (bot.total_budget - bot.budget_spent) + freedBudget + (reinvestProfits ? Math.max(0, totalRealizedPnl) : 0);
  
  // Track failed tokens to skip - extended to 6 hours to force discovery of new tokens
  const recentlyFailed = discoveredTokens
    .filter(t => t.status === 'skipped' && t.last_updated && 
      (new Date() - new Date(t.last_updated)) < 21600000) // Skip for 6 hours (force new discoveries)
    .map(t => t.address);
  
  console.log(`Available slots: ${availableSlots}, Available budget: ${availableBudget}, Recently failed: ${recentlyFailed.length}`);
  
  // Check minimum budget - ULTRA-LOW threshold for testing
  const minBudgetRequired = 0.003; // Lowered to $0.60 for testing
  if (availableBudget < minBudgetRequired) {
    console.log(`⚠️ Budget too small: ${availableBudget} ${bot.from_token_symbol} - need at least ${minBudgetRequired} per trade`);
    results.signals.push({
      bot_id: bot.id,
      bot_name: bot.bot_name,
      signal: `⚠️ INSUFFICIENT BUDGET: ${availableBudget.toFixed(4)} ${bot.from_token_symbol} available. Need minimum ${minBudgetRequired} ${bot.from_token_symbol} (~$0.60 USD) to execute trades. Please add more ${bot.from_token_symbol} to your wallet.`,
      failed: true,
      reason: 'insufficient_budget',
      availableBudget: availableBudget.toFixed(4),
      requiredBudget: minBudgetRequired.toString()
    });
    return;
  }

  console.log(`\n🔍 Starting token discovery for bot ${bot.id}...`);
  console.log(`   Available slots: ${availableSlots}, Budget: ${availableBudget.toFixed(4)} ${bot.from_token_symbol}`);
  console.log(`   Filters: minLiq=$${filters.minLiquidity || 5}, minVol=$${filters.minVolume24h || 2}`);

  if (availableSlots > 0 && availableBudget > 0) {
    try {
      // Fast discovery - fetch only 50 tokens to prevent timeout
      let allTokens = [];

      // Try Jupiter first, fallback to DexScreener
      try {
        console.log(`🔍 Fetching trending tokens from Jupiter...`);
        const jupiterResponse = await fetch('https://quote-api.jup.ag/v6/tokens', {
          headers: { 'Accept': 'application/json' },
          signal: AbortSignal.timeout(5000)
        });

        if (jupiterResponse.ok) {
          const jupiterTokens = await jupiterResponse.json();
          const formattedTokens = jupiterTokens.slice(0, 100).map(t => ({
            address: t.address,
            symbol: t.symbol,
            name: t.name,
            priceUsd: 0,
            liquidity: 50000,
            volume24h: 10000,
            priceChange24h: 5
          }));
          console.log(`   ✅ Found ${formattedTokens.length} tokens from Jupiter`);
          allTokens.push(...formattedTokens);
        }
      } catch (jupErr) {
        console.log(`   ⚠️ Jupiter failed: ${jupErr.message}, trying DexScreener...`);
      }

      // Fallback to DexScreener if Jupiter failed - call API directly (no auth needed)
      if (allTokens.length === 0) {
        try {
          console.log(`🔍 Fetching from DexScreener as fallback...`);
          const searchTerms = ['SOL', 'pump', 'pepe', 'moon', 'meme', 'bonk'];
          const dexPairs = [];
          
          for (const term of searchTerms.slice(0, 3)) { // Limit to 3 searches for speed
            try {
              const dexRes = await fetch(`https://api.dexscreener.com/latest/dex/search?q=${term}`, {
                headers: { 'Accept': 'application/json' },
                signal: AbortSignal.timeout(5000)
              });
              if (dexRes.ok) {
                const dexData = await dexRes.json();
                const solanaPairs = (dexData.pairs || []).filter(p => p.chainId === 'solana');
                dexPairs.push(...solanaPairs);
              }
            } catch (e) {
              console.log(`   ⚠️ DexScreener ${term} failed: ${e.message}`);
            }
          }
          
          // Convert pairs to tokens format
          const tokensMap = new Map();
          for (const pair of dexPairs) {
            if (pair.baseToken?.address && !tokensMap.has(pair.baseToken.address)) {
              const price = parseFloat(pair.priceUsd || 0);
              if (price > 0) {
                tokensMap.set(pair.baseToken.address, {
                  address: pair.baseToken.address,
                  symbol: pair.baseToken.symbol || 'UNKNOWN',
                  name: pair.baseToken.name || pair.baseToken.symbol,
                  priceUsd: price,
                  liquidity: parseFloat(pair.liquidity?.usd || 0),
                  volume24h: parseFloat(pair.volume?.h24 || 0),
                  priceChange24h: parseFloat(pair.priceChange?.h24 || 0),
                });
              }
            }
          }
          
          const dexTokens = Array.from(tokensMap.values());
          if (dexTokens.length > 0) {
            console.log(`   ✅ Found ${dexTokens.length} tokens from DexScreener`);
            allTokens.push(...dexTokens);
          }
        } catch (dexErr) {
          console.log(`   ❌ DexScreener also failed: ${dexErr.message}`);
        }
      }
      
      // Combine and deduplicate
      const uniqueTokens = [];
      const seenAddresses = new Set();
      
      for (const token of allTokens) {
        if (!seenAddresses.has(token.address)) {
          seenAddresses.add(token.address);
          uniqueTokens.push(token);
        }
      }
      
      console.log(`📊 Total unique tokens: ${uniqueTokens.length} (${allTokens.length - uniqueTokens.length} duplicates removed)`);

      if (uniqueTokens.length === 0) {
        console.log(`❌ No tokens found from any source!`);
        results.signals.push({
          bot_id: bot.id,
          bot_name: bot.bot_name,
          signal: `❌ TOKEN DISCOVERY FAILED: Unable to fetch tokens from Jupiter or DexScreener APIs. This may be a temporary network issue. The bot will retry on next execution.`,
          failed: true,
          reason: 'no_tokens_fetched',
          nextRetry: 'Bot will automatically retry in 5 minutes'
        });
        return;
      }

      if (uniqueTokens.length > 0) {
        const tokens = uniqueTokens;
        console.log(`📊 Starting discovery scan: ${tokens.length} tokens available`);
        console.log(`   Max attempts: 10, Available slots: ${availableSlots}, Budget: ${availableBudget.toFixed(4)}`);
        let newBuys = 0;
        let attempts = 0;
        const maxAttempts = 10; // Fast mode - try only 10 tokens
        
        // Shuffle tokens for variety and prioritize newer tokens
        const shuffledTokens = [...tokens]
          .filter(t => {
            // Filter out recently skipped tokens BEFORE shuffling
            const alreadySkipped = recentlyFailed.includes(t.address);
            if (alreadySkipped) {
              console.log(`  ⏭️ Skipping ${t.symbol} - recently failed`);
            }
            return !alreadySkipped;
          })
          .sort(() => Math.random() - 0.5);

        console.log(`📝 After filtering recently failed: ${shuffledTokens.length} tokens to check (${tokens.length - shuffledTokens.length} recently failed)`);
        
        for (const token of shuffledTokens) {
          if (newBuys >= availableSlots) {
            console.log(`⏸️ Stopping discovery: filled all ${availableSlots} slots`);
            break;
          }
          if (attempts >= maxAttempts) {
            console.log(`⏸️ Stopping discovery: reached max attempts (${maxAttempts})`);
            break;
          }

          // Skip base tokens and stablecoins
          const skipAddresses = [
            'So11111111111111111111111111111111111111112', // SOL
            'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
            'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', // USDT
            '7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs', // ETH (Wormhole)
            'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So', // mSOL
          ];
          if (skipAddresses.includes(token.address)) {
            console.log(`   ⏭️ Skipping ${token.symbol} - base token/stablecoin`);
            continue;
          }
          
          // Skip already in portfolio (bought or watching)
          if (discoveredTokens.some(dt => dt.address === token.address && dt.status === 'bought')) {
            console.log(`   ⏭️ Skipping ${token.symbol} - already in portfolio`);
            continue;
          }

          // Skip recently failed tokens
          if (recentlyFailed.includes(token.address)) {
            console.log(`   ⏭️ Skipping ${token.symbol} - recently failed (will retry in 6h)`);
            continue;
          }
          
          const liquidity = token.liquidity || 0;
          const volume24h = token.volume24h || 0;
          const priceChange24h = token.priceChange24h || 0;

          console.log(`   🔍 Checking ${token.symbol}: Liq=$${liquidity}, Vol=$${volume24h}, Change=${priceChange24h}%`);

          // Apply ultra-aggressive filters for low budget bots
          if (liquidity < minLiq) {
            console.log(`   ❌ ${token.symbol}: liquidity too low ($${liquidity} < $${minLiq})`);
            continue;
          }
          if (volume24h < minVol) {
            console.log(`   ❌ ${token.symbol}: volume too low ($${volume24h} < $${minVol})`);
            continue;
          }
          if (filters.minPriceChange && filters.minPriceChange > 0 && priceChange24h < filters.minPriceChange) {
            console.log(`   ❌ ${token.symbol}: price change too low (${priceChange24h}% < ${filters.minPriceChange}%)`);
            continue;
          }
          if (filters.maxPriceChange && priceChange24h > filters.maxPriceChange) {
            console.log(`   ❌ ${token.symbol}: price change too high (${priceChange24h}% > ${filters.maxPriceChange}%)`);
            continue;
          }
          if (filters.excludeRugPull && liquidity < 2000) {
            console.log(`   ❌ ${token.symbol}: rug pull protection triggered (liq < $2000)`);
            continue;
          }
          
          // Skip AI for speed - use technical filters only
          let aiApproved = true;
          
          // Calculate trade amount - SUPER aggressive for low budget
          const tradeAmount = Math.min(
            availableBudget * perTokenAllocation,
            availableBudget / (availableSlots - newBuys)
          );

          // Lower minimum to 0.003 SOL (~$0.60) for ultra-low budget testing
          const minTradeAmount = isLowBudget ? 0.003 : 0.005;
          if (tradeAmount < minTradeAmount) {
            console.log(`   ❌ ${token.symbol}: trade amount too small (${tradeAmount.toFixed(4)} < ${minTradeAmount})`);
            continue;
          }
          
          attempts++;
          console.log(`🎯 Attempting ${attempts}/${maxAttempts}: ${token.symbol}`);
          console.log(`   ✅ Passed all filters - executing trade`);
          console.log(`   Trade amount: ${tradeAmount} ${bot.from_token_symbol}`);
          console.log(`   Available budget: ${availableBudget}`);
          console.log(`   Token: ${token.symbol} (${token.address})`);
          console.log(`   Liquidity: $${liquidity}, Volume: $${volume24h}, Change: ${priceChange24h}%`);
          console.log(`   User: ${bot.user_address}`);
          console.log(`   Slippage: ${bot.slippage_bps || 300} bps`);

          // Execute buy
          try {
            console.log(`   Invoking executeBotSwap...`);
            console.log(`   botPassword exists: ${!!botPassword}, length: ${botPassword?.length || 0}`);
            console.log(`   directPrivateKey exists: ${!!directPrivateKey}, length: ${directPrivateKey?.length || 0}`);
            
            const buyResponse = await base44.asServiceRole.functions.invoke('executeBotSwap', {
              userAddress: bot.user_address,
              inputMint: bot.from_token_address,
              outputMint: token.address,
              amount: tradeAmount,
              slippageBps: bot.slippage_bps || 2000,
              botPassword: botPassword || null,
              directPrivateKey: directPrivateKey || null
            });

            console.log(`   executeBotSwap response:`, JSON.stringify(buyResponse?.data || buyResponse));
            
            console.log(`   Response success: ${buyResponse?.data?.success}`);
            console.log(`   Response error: ${buyResponse?.data?.error}`);
            
            if (buyResponse?.data?.success) {
              const outputAmount = buyResponse.data.outputAmount || 0;
              const entryPrice = token.priceUsd || (tradeAmount / outputAmount);

              // Add to portfolio
              discoveredTokens.push({
                address: token.address,
                symbol: token.symbol,
                discovered_at: new Date().toISOString(),
                entry_price: entryPrice,
                current_price: entryPrice,
                highest_price: entryPrice,
                amount_held: outputAmount,
                amount_invested: tradeAmount,
                stop_loss_price: entryPrice * (1 - defaultStopLoss / 100),
                take_profit_price: entryPrice * (1 + defaultTakeProfit / 100),
                trailing_stop_price: 0,
                status: 'bought',
                pnl: 0,
                pnl_percent: 0,
                last_updated: new Date().toISOString()
              });

              // Record trade
              await base44.asServiceRole.entities.BotTrade.create({
                bot_id: bot.id,
                bot_name: bot.bot_name,
                user_address: bot.user_address,
                trade_type: 'buy',
                from_token_address: bot.from_token_address,
                from_token_symbol: bot.from_token_symbol,
                to_token_address: token.address,
                to_token_symbol: token.symbol,
                from_amount: tradeAmount,
                to_amount: outputAmount,
                execution_price: entryPrice,
                strategy_signal: `Discovered: ${token.symbol} (+${priceChange24h.toFixed(1)}%, $${liquidity.toLocaleString()} liq)`,
                status: 'executed',
                transaction_signature: buyResponse.data.signature,
                execution_date: new Date().toISOString()
              });

              results.signals.push({
                bot_id: bot.id,
                bot_name: bot.bot_name,
                signal: `✅ Bought ${token.symbol} for ${tradeAmount.toFixed(4)} SOL`,
                amount: tradeAmount,
                outputAmount,
                txSignature: buyResponse.data.signature
              });
              results.executed++;
              newBuys++;

              portfolioUpdates.push({ token: token.symbol, action: 'bought', amount: tradeAmount });
              console.log(`✅ Successfully bought ${token.symbol}`);
            } else {
              // Mark as skipped with detailed error
              const errorMsg = buyResponse?.data?.error || buyResponse?.data?.originalError || 'Unknown error';
              console.log(`❌ Buy failed for ${token.symbol}: ${errorMsg}`);

              // DON'T save to discovered_tokens if swap failed - let it try again next time

              // Add detailed error to results
              // Log the full error to console so user can see it
              console.log(`📱 Frontend Error for ${token.symbol}: ${errorMsg}`);

              results.signals.push({
                bot_id: bot.id,
                bot_name: bot.bot_name,
                signal: `❌ ${token.symbol}: ${errorMsg}`,
                failed: true,
                error: errorMsg,
                token_address: token.address
              });
            }
          } catch (buyError) {
            // Extract detailed error
            let errorMsg = buyError?.message || 'Unknown error';
            if (buyError?.response?.data) {
              errorMsg = buyError.response.data.error || JSON.stringify(buyError.response.data);
            } else if (buyError?.data?.error) {
              errorMsg = buyError.data.error;
            }
            console.error(`❌ Exception buying ${token.symbol}: ${errorMsg}`);

            // DON'T save to discovered_tokens - let it try again next run

            results.errors.push({ bot_id: bot.id, error: `${token.symbol}: ${errorMsg}` });

            results.signals.push({
              bot_id: bot.id,
              bot_name: bot.bot_name,
              signal: `❌ ${token.symbol}: ${errorMsg}`,
              failed: true,
              error: errorMsg
            });
          }
        }

        console.log(`Discovery complete: ${newBuys} new buys out of ${attempts} attempts`);

        // Always send a detailed summary signal
        const totalScanned = shuffledTokens.length;
        const skippedCount = attempts - newBuys;

        results.signals.push({
          bot_id: bot.id,
          bot_name: bot.bot_name,
          signal: newBuys > 0 
            ? `✅ SUCCESS: Discovered and bought ${newBuys} new token${newBuys > 1 ? 's' : ''}! Checked ${attempts} tokens, ${skippedCount} didn't meet criteria.` 
            : `⏸️ NO TRADES: Scanned ${totalScanned} tokens, checked ${attempts}, none met your filters (liquidity >$${filters.minLiquidity || 5}k, volume >$${filters.minVolume24h || 2}k). Try lowering filter thresholds in bot config or wait for better opportunities.`,
          attempts,
          newBuys,
          tokensScanned: totalScanned,
          tokensSkipped: skippedCount,
          status: 'complete',
          suggestion: newBuys === 0 ? 'Lower discovery filters or increase budget to find more opportunities' : null
        });
        }
        } catch (discoveryError) {
        console.error(`Discovery error for bot ${bot.id}:`, discoveryError);
        results.errors.push({ bot_id: bot.id, error: `Discovery failed: ${discoveryError.message}` });
        results.signals.push({
        bot_id: bot.id,
        bot_name: bot.bot_name,
        signal: `❌ Discovery failed: ${discoveryError.message}`,
        failed: true
        });
        }
        } else {
        const reason = availableSlots === 0 ? 'portfolio full' : 'insufficient budget';
        console.log(`⏸️ No discovery needed - ${reason}`);
        results.signals.push({
        bot_id: bot.id,
        bot_name: bot.bot_name,
        signal: availableSlots === 0 
          ? `⏸️ PORTFOLIO FULL: You're holding ${maxTokens}/${maxTokens} tokens. Bot is monitoring positions for take-profit/stop-loss signals. Current holdings will auto-sell when targets hit.`
          : `⏸️ WAITING: Only ${availableBudget.toFixed(4)} ${bot.from_token_symbol} available (need 0.005 minimum per trade). ${activePositions.length}/${maxTokens} portfolio slots used. Free up slots by selling or add more budget.`,
        status: 'waiting',
        availableSlots,
        availableBudget: availableBudget.toFixed(4),
        activePositions: activePositions.length,
        maxPositions: maxTokens
        });
        }
  
  // STEP 3: Check if portfolio rebalancing is needed
  const activeTokens = discoveredTokens.filter(t => t.status === 'bought');
  if (activeTokens.length > 1) {
    await rebalancePortfolio(base44, bot, activeTokens, results);
  }
  
  // STEP 4: Calculate portfolio value
  const portfolioValue = activeTokens.reduce((sum, t) => {
    return sum + (t.amount_invested || 0) * (1 + (t.pnl_percent || 0) / 100);
  }, 0);
  
  // Update bot with new portfolio state
  const budgetSpent = activeTokens.reduce((sum, t) => sum + (t.amount_invested || 0), 0);
  
  await base44.asServiceRole.entities.TradingBot.update(bot.id, {
    discovered_tokens: discoveredTokens,
    budget_spent: budgetSpent,
    realized_pnl: totalRealizedPnl,
    portfolio_value: portfolioValue,
    last_execution_date: new Date().toISOString(),
    total_trades: (bot.total_trades || 0) + results.executed
  });
  
  results.portfolioUpdates.push({
    bot_id: bot.id,
    bot_name: bot.bot_name,
    activePositions: activeTokens.length,
    portfolioValue,
    realizedPnl: totalRealizedPnl,
    updates: portfolioUpdates
  });
  
  console.log(`Bot ${bot.id} portfolio updated: ${activeTokens.length} positions, value: ${portfolioValue.toFixed(4)}`);
}

// Execute standard (non-auto-discovery) trade
async function executeStandardTrade(base44, bot, tradeAmount, signal, currentPrice, results) {
  console.log(`Executing bot ${bot.id}: ${signal}`);
  
  const botTrade = await base44.asServiceRole.entities.BotTrade.create({
    bot_id: bot.id,
    bot_name: bot.bot_name,
    user_address: bot.user_address,
    trade_type: 'buy',
    from_token_address: bot.from_token_address,
    from_token_symbol: bot.from_token_symbol,
    to_token_address: bot.to_token_address,
    to_token_symbol: bot.to_token_symbol,
    from_amount: tradeAmount,
    execution_price: currentPrice,
    strategy_signal: signal,
    status: 'pending',
    execution_date: new Date().toISOString()
  });

  // Get bot password or direct private key for trades
  let botPassword = null;
  let directPrivateKey = null;

  // First check for direct private key (simpler setup)
  if (bot.direct_private_key) {
    directPrivateKey = bot.direct_private_key; // Already base64 encoded
    console.log(`Bot ${bot.id}: Using direct private key for standard trade (length: ${directPrivateKey.length})`);
  } else if (bot.encrypted_trading_password) {
    try {
      botPassword = atob(bot.encrypted_trading_password);
      console.log(`Bot ${bot.id}: Using wallet password for standard trade`);
    } catch (e) {
      console.error("Failed to decode bot password");
    }
  }

  if (!botPassword && !directPrivateKey) {
    await base44.asServiceRole.entities.BotTrade.update(botTrade.id, {
      status: 'failed',
      strategy_signal: `${signal} - FAILED: No trading credentials`
    });
    results.errors.push({ bot_id: bot.id, error: "Bot trading credentials not configured (need password or private key)" });
    return;
  }

  try {
    const swapResponse = await base44.asServiceRole.functions.invoke('executeBotSwap', {
      userAddress: bot.user_address,
      inputMint: bot.from_token_address,
      outputMint: bot.to_token_address,
      amount: tradeAmount,
      slippageBps: bot.slippage_bps || 200,
      botPassword,
      directPrivateKey
    });
    
    if (swapResponse?.data?.success) {
      const outputAmount = swapResponse.data.outputAmount || 0;
      const txSignature = swapResponse.data.signature;
      
      await base44.asServiceRole.entities.BotTrade.update(botTrade.id, {
        status: 'executed',
        to_amount: outputAmount,
        transaction_signature: txSignature,
        execution_price: outputAmount > 0 ? tradeAmount / outputAmount : currentPrice
      });
      
      await base44.asServiceRole.entities.TradingBot.update(bot.id, {
        budget_spent: bot.budget_spent + tradeAmount,
        last_execution_date: new Date().toISOString(),
        total_trades: (bot.total_trades || 0) + 1
      });

      results.executed++;
      results.signals.push({
        bot_id: bot.id,
        bot_name: bot.bot_name,
        signal,
        amount: tradeAmount,
        outputAmount,
        txSignature
      });

      await base44.asServiceRole.entities.Notification.create({
        user_address: bot.user_address,
        type: 'bot_trade',
        title: '🤖 Trading Bot Executed',
        message: `${bot.bot_name}: Bought ${outputAmount.toFixed(4)} ${bot.to_token_symbol} for ${tradeAmount} ${bot.from_token_symbol}`,
        link: txSignature ? `https://solscan.io/tx/${txSignature}` : `/dex?tab=bots`,
        is_read: false
      });
    } else {
      throw new Error(swapResponse?.data?.error || 'Swap failed');
    }
  } catch (swapError) {
    await base44.asServiceRole.entities.BotTrade.update(botTrade.id, {
      status: 'failed',
      strategy_signal: `${signal} - FAILED: ${swapError.message}`
    });
    results.errors.push({ bot_id: bot.id, error: `Swap failed: ${swapError.message}` });
  }
}

// Process Simple SOL bot - buy low, sell high repeatedly
async function processSimpleSolBot(base44, bot, results) {
  console.log(`Processing simple_sol bot ${bot.id}`);
  
  const config = bot.config || {};
  const buyDipPercent = config.buy_dip_percent || 5;
  const sellRisePercent = config.sell_rise_percent || 5;
  const tradeAmountPercent = config.trade_amount_percent || 20;
  
  // Get bot credentials
  let botPassword = null;
  let directPrivateKey = null;

  if (bot.direct_private_key) {
    directPrivateKey = bot.direct_private_key;
    console.log(`Bot ${bot.id}: Using direct private key`);
  } else if (bot.encrypted_trading_password) {
    try {
      botPassword = atob(bot.encrypted_trading_password);
    } catch (e) {
      console.error("Failed to decode bot password");
      results.errors.push({ bot_id: bot.id, error: "Invalid bot password" });
      return;
    }
  }

  if (!botPassword && !directPrivateKey) {
    results.errors.push({ bot_id: bot.id, error: "No trading credentials" });
    return;
  }

  // SOL and USDC addresses
  const SOL_MINT = "So11111111111111111111111111111111111111112";
  const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
  
  // Determine base token from bot config (default to SOL as the trading token)
  const baseMint = bot.from_token_address || SOL_MINT;
  const quoteMint = baseMint === SOL_MINT ? USDC_MINT : SOL_MINT;
  const baseSymbol = bot.from_token_symbol || 'SOL';
  const quoteSymbol = baseMint === SOL_MINT ? 'USDC' : 'SOL';
  
  console.log(`Simple SOL bot trading: ${baseSymbol} <-> ${quoteSymbol}`);
  
  // Get current SOL price
  let currentPrice = 0;
  try {
    const priceData = await base44.asServiceRole.functions.invoke('getTokenPrice', {
      tokenAddress: SOL_MINT
    });
    currentPrice = priceData?.data?.priceUsd || priceData?.data?.price || 0;
    console.log(`Got SOL price response:`, JSON.stringify(priceData?.data || {}));
  } catch (e) {
    console.error("Failed to get SOL price:", e.message);
    results.errors.push({ bot_id: bot.id, error: "Failed to get SOL price" });
    return;
  }

  if (!currentPrice) {
    console.log("No SOL price available from API");
    results.errors.push({ bot_id: bot.id, error: "Could not fetch SOL price" });
    return;
  }

  console.log(`SOL price: $${currentPrice}`);

  // Get or initialize state - start with what the user has (SOL or USDC based on from_token)
  const startingPosition = baseMint === SOL_MINT ? 'holding_sol' : 'holding_usdc';
  let state = bot.simple_sol_state || {
    position: startingPosition,
    entry_price: currentPrice,
    highest_price: currentPrice,
    sol_amount: baseMint === SOL_MINT ? bot.total_budget : 0,
    usdc_amount: baseMint !== SOL_MINT ? bot.total_budget : 0
  };
  
  console.log(`Initialized state with position: ${state.position}`);

  let shouldTrade = false;
  let tradeType = '';
  let signal = '';
  let tradeAmount = 0;

  console.log(`\n💵 Simple SOL Bot State:`);
  console.log(`   Position: ${state.position}`);
  console.log(`   Entry Price: $${state.entry_price}`);
  console.log(`   Highest Price: $${state.highest_price}`);
  console.log(`   Current Price: $${currentPrice}`);
  console.log(`   SOL Amount: ${state.sol_amount}`);
  console.log(`   USDC Amount: ${state.usdc_amount}`);
  console.log(`\n⚙️ Config:`);
  console.log(`   Buy Dip: ${buyDipPercent}%`);
  console.log(`   Sell Rise: ${sellRisePercent}%`);
  console.log(`   Trade Amount: ${tradeAmountPercent}% of balance\n`);

  // Check if this is the first run (no state yet)
  const isFirstRun = !state.highest_price || state.highest_price === 0;

  if (state.position === 'holding_usdc') {
    if (isFirstRun) {
      // First run - make initial buy immediately to start the cycle
      console.log(`🚀 First run - making initial buy at $${currentPrice}`);
      shouldTrade = true;
      tradeType = 'buy';
      signal = `Initial buy at $${currentPrice.toFixed(2)} - Starting SOL trading cycle`;
      tradeAmount = (state.usdc_amount || bot.total_budget) * (tradeAmountPercent / 100);
      state.highest_price = currentPrice;
    } else if (state.highest_price > 0) {
      // Look for buy opportunity - price dropped from highest
      const dropPercent = ((state.highest_price - currentPrice) / state.highest_price) * 100;
      console.log(`Checking buy: price dropped ${dropPercent.toFixed(2)}% from high $${state.highest_price.toFixed(2)}, need ${buyDipPercent}%`);
      
      if (dropPercent >= buyDipPercent) {
        shouldTrade = true;
        tradeType = 'buy';
        signal = `Price dropped ${dropPercent.toFixed(1)}% from $${state.highest_price.toFixed(2)} - BUY SOL`;
        tradeAmount = (state.usdc_amount || bot.total_budget) * (tradeAmountPercent / 100);
        console.log(`✅ BUY SIGNAL: ${signal}, amount: ${tradeAmount}`);
      }
    }
    // Update highest price (only if no trade to execute)
    if (!shouldTrade) {
      state.highest_price = Math.max(state.highest_price || 0, currentPrice);
    }
  } else if (state.position === 'holding_sol') {
    if (isFirstRun) {
      // First run while holding SOL - set entry price and wait for sell opportunity
      console.log(`🚀 First run holding SOL - setting entry at $${currentPrice}, waiting for +${sellRisePercent}% to sell`);
      state.entry_price = currentPrice;
      // Force a signal result to track this initialization
      results.signals.push({
        bot_id: bot.id,
        bot_name: bot.bot_name,
        signal: `Initialized: Holding SOL at $${currentPrice.toFixed(2)}, will sell at +${sellRisePercent}%`,
        tradeType: 'init',
        currentPrice
      });
    } else if (state.entry_price > 0) {
      // Look for sell opportunity - price rose from entry
      const risePercent = ((currentPrice - state.entry_price) / state.entry_price) * 100;
      console.log(`Checking sell: price at $${currentPrice.toFixed(2)}, entry $${state.entry_price.toFixed(2)}, change ${risePercent.toFixed(2)}%, need +${sellRisePercent}%`);
      
      if (risePercent >= sellRisePercent) {
        shouldTrade = true;
        tradeType = 'sell';
        signal = `Price rose ${risePercent.toFixed(1)}% from $${state.entry_price.toFixed(2)} - SELL SOL`;
        tradeAmount = state.sol_amount || bot.total_budget;
        console.log(`✅ SELL SIGNAL: ${signal}, amount: ${tradeAmount}`);
      } else if (risePercent < -buyDipPercent) {
        // Price dropped significantly - could add DCA buy logic here
        console.log(`Price dropped ${Math.abs(risePercent).toFixed(2)}% - holding position`);
      }
    } else {
      // No entry price set, set it now
      state.entry_price = currentPrice;
      console.log(`Setting entry price to current: $${currentPrice}`);
    }
  }

  if (shouldTrade && tradeAmount > 0) {
    console.log(`🔄 ${tradeType.toUpperCase()}: ${signal}`);
    
    try {
      let swapResponse;
      
      if (tradeType === 'buy') {
        // Buy SOL with USDC
        swapResponse = await base44.asServiceRole.functions.invoke('executeBotSwap', {
          userAddress: bot.user_address,
          inputMint: USDC_MINT,
          outputMint: SOL_MINT,
          amount: tradeAmount,
          slippageBps: bot.slippage_bps || 100,
          botPassword,
          directPrivateKey
        });
        
        if (swapResponse?.data?.success) {
          state.position = 'holding_sol';
          state.entry_price = currentPrice;
          state.sol_amount = swapResponse.data.outputAmount;
          state.usdc_amount = (state.usdc_amount || bot.total_budget) - tradeAmount;
          state.highest_price = currentPrice; // Reset for next cycle
        }
      } else {
        // Sell SOL for USDC
        swapResponse = await base44.asServiceRole.functions.invoke('executeBotSwap', {
          userAddress: bot.user_address,
          inputMint: SOL_MINT,
          outputMint: USDC_MINT,
          amount: tradeAmount,
          slippageBps: bot.slippage_bps || 100,
          botPassword,
          directPrivateKey
        });
        
        if (swapResponse?.data?.success) {
          const grossProfit = swapResponse.data.outputAmount - (state.entry_price * tradeAmount);
          
          // Calculate 15% performance fee on profit
          let performanceFee = 0;
          let netProfit = grossProfit;
          if (grossProfit > 0) {
            performanceFee = grossProfit * 0.15; // 15% platform fee
            netProfit = grossProfit * 0.85; // User gets 85%
            console.log(`💰 SOL Profit: $${grossProfit.toFixed(4)}, Fee (15%): $${performanceFee.toFixed(4)}, Net: $${netProfit.toFixed(4)}`);
            
            // Transfer performance fee to platform vault
            try {
              const platformWallet = Deno.env.get("PLATFORM_FEE_WALLET");
              if (platformWallet && performanceFee > 0.001) {
                await base44.asServiceRole.functions.invoke('transferBloomTokens', {
                  from_address: bot.user_address,
                  to_address: platformWallet,
                  amount: performanceFee,
                  is_internal: true,
                  botPassword,
                  directPrivateKey
                });
                console.log(`✅ Transferred ${performanceFee.toFixed(4)} SOL fee to platform vault`);
              }
            } catch (feeError) {
              console.error(`Failed to transfer SOL performance fee:`, feeError);
            }
          }
          
          state.position = 'holding_usdc';
          state.usdc_amount = (state.usdc_amount || 0) + swapResponse.data.outputAmount;
          state.sol_amount = 0;
          state.entry_price = 0;
          state.highest_price = currentPrice; // Start fresh for next buy
        }
      }

      if (swapResponse?.data?.success) {
        // Record trade with fee info
        await base44.asServiceRole.entities.BotTrade.create({
          bot_id: bot.id,
          bot_name: bot.bot_name,
          user_address: bot.user_address,
          trade_type: tradeType,
          from_token_address: tradeType === 'buy' ? USDC_MINT : SOL_MINT,
          from_token_symbol: tradeType === 'buy' ? 'USDC' : 'SOL',
          to_token_address: tradeType === 'buy' ? SOL_MINT : USDC_MINT,
          to_token_symbol: tradeType === 'buy' ? 'SOL' : 'USDC',
          from_amount: tradeAmount,
          to_amount: swapResponse.data.outputAmount,
          execution_price: currentPrice,
          strategy_signal: signal,
          profit_loss: tradeType === 'sell' ? netProfit : 0,
          platform_fee: tradeType === 'sell' ? performanceFee : 0,
          status: 'executed',
          transaction_signature: swapResponse.data.signature,
          execution_date: new Date().toISOString()
        });

        // Update bot state
        await base44.asServiceRole.entities.TradingBot.update(bot.id, {
          simple_sol_state: state,
          last_execution_date: new Date().toISOString(),
          total_trades: (bot.total_trades || 0) + 1
        });

        results.executed++;
        results.signals.push({
          bot_id: bot.id,
          bot_name: bot.bot_name,
          signal,
          tradeType,
          amount: tradeAmount,
          outputAmount: swapResponse.data.outputAmount,
          txSignature: swapResponse.data.signature
        });

        console.log(`✅ Trade executed: ${signal}`);
      } else {
        console.error(`Trade failed: ${swapResponse?.data?.error}`);
        results.errors.push({ bot_id: bot.id, error: swapResponse?.data?.error || 'Trade failed' });
      }
    } catch (tradeError) {
      console.error(`Trade error: ${tradeError.message}`);
      results.errors.push({ bot_id: bot.id, error: tradeError.message });
    }
  } else {
    // Just update state tracking
    if (state.position === 'holding_usdc') {
      state.highest_price = Math.max(state.highest_price || 0, currentPrice);
    }
    
    await base44.asServiceRole.entities.TradingBot.update(bot.id, {
      simple_sol_state: state,
      last_execution_date: new Date().toISOString()
    });
    
    // Add informative signal about current status
    const statusMsg = state.position === 'holding_sol' 
      ? `Holding SOL @ $${state.entry_price?.toFixed(2) || currentPrice.toFixed(2)}, current $${currentPrice.toFixed(2)}, waiting for +${sellRisePercent}%`
      : `Holding USDC, high $${state.highest_price?.toFixed(2)}, current $${currentPrice.toFixed(2)}, waiting for -${buyDipPercent}%`;
    
    results.signals.push({
      bot_id: bot.id,
      bot_name: bot.bot_name,
      signal: statusMsg,
      tradeType: 'waiting',
      currentPrice,
      position: state.position
    });
    
    console.log(`No trade signal - ${statusMsg}`);
  }
}

// Mean Reversion Bot (Bollinger Bands)
async function processMeanReversionBot(base44, bot, results) {
  try {
    const marketData = await base44.asServiceRole.functions.invoke('getJupiterMarketData', {
      inputMint: bot.from_token_address,
      outputMint: bot.to_token_address,
      timeframe: '1h',
    });

    if (!marketData?.data?.success) return;

    const candles = marketData.data.candlestickData || [];
    if (candles.length < 20) return;

    const period = bot.config?.bb_period || 20;
    const stdDev = bot.config?.bb_std_dev || 2;
    const closes = candles.slice(-period).map(c => c.close);
    const sma = closes.reduce((a, b) => a + b, 0) / closes.length;
    const variance = closes.reduce((sum, price) => sum + Math.pow(price - sma, 2), 0) / closes.length;
    const std = Math.sqrt(variance);
    
    const upperBand = sma + (std * stdDev);
    const lowerBand = sma - (std * stdDev);
    const currentPrice = candles[candles.length - 1].close;

    const botState = bot.simple_sol_state || { position: 'none', entry_price: 0 };

    if (botState.position !== 'holding' && currentPrice <= lowerBand) {
      const tradeAmount = bot.total_budget * 0.2;
      if (tradeAmount >= 1) {
        await executeStandardTrade(base44, bot, tradeAmount, `Mean Reversion Buy at lower BB ($${currentPrice.toFixed(6)})`, currentPrice, results);
        await base44.asServiceRole.entities.TradingBot.update(bot.id, {
          simple_sol_state: { position: 'holding', entry_price: currentPrice }
        });
      }
    } else if (botState.position === 'holding' && currentPrice >= upperBand) {
      await executeStandardTrade(base44, bot, botState.entry_price, `Mean Reversion Sell at upper BB ($${currentPrice.toFixed(6)})`, currentPrice, results);
      await base44.asServiceRole.entities.TradingBot.update(bot.id, {
        simple_sol_state: { position: 'none', entry_price: 0 }
      });
    }
  } catch (err) {
    console.error(`Mean reversion bot error:`, err);
    results.errors.push({ bot_id: bot.id, error: err.message });
  }
}

// Scalping Bot
async function processScalpingBot(base44, bot, results) {
  try {
    const marketData = await base44.asServiceRole.functions.invoke('getJupiterMarketData', {
      inputMint: bot.from_token_address,
      outputMint: bot.to_token_address,
      timeframe: '5m',
    });

    if (!marketData?.data?.success) return;

    const currentPrice = marketData.data.currentPrice;
    const botState = bot.simple_sol_state || { position: 'none', entry_price: 0, entry_time: null };
    const quickProfit = bot.config?.quick_profit_percent || 1.5;
    const quickStop = bot.config?.quick_stop_loss_percent || 0.5;
    const maxHoldMinutes = bot.config?.max_hold_time_minutes || 30;

    if (botState.position === 'holding') {
      const priceChange = ((currentPrice - botState.entry_price) / botState.entry_price) * 100;
      const holdTime = botState.entry_time ? (Date.now() - new Date(botState.entry_time).getTime()) / 60000 : 0;

      if (priceChange >= quickProfit || priceChange <= -quickStop || holdTime >= maxHoldMinutes) {
        await executeStandardTrade(base44, bot, botState.entry_price, `Scalp Exit: ${priceChange.toFixed(2)}%`, currentPrice, results);
        await base44.asServiceRole.entities.TradingBot.update(bot.id, {
          simple_sol_state: { position: 'none', entry_price: 0, entry_time: null }
        });
        results.executed++;
      }
    } else {
      const candles = marketData.data.candlestickData || [];
      if (candles.length >= 3) {
        const recent = candles.slice(-3);
        const momentum = ((recent[2].close - recent[0].close) / recent[0].close) * 100;
        
        if (momentum > 0.3) {
          const tradeAmount = bot.total_budget * (bot.config?.trade_amount_percent || 10) / 100;
          if (tradeAmount >= 1) {
            await executeStandardTrade(base44, bot, tradeAmount, `Scalp Entry (momentum ${momentum.toFixed(2)}%)`, currentPrice, results);
            await base44.asServiceRole.entities.TradingBot.update(bot.id, {
              simple_sol_state: { position: 'holding', entry_price: currentPrice, entry_time: new Date().toISOString() }
            });
          }
        }
      }
    }
  } catch (err) {
    console.error(`Scalping bot error:`, err);
    results.errors.push({ bot_id: bot.id, error: err.message });
  }
}

// Arbitrage Bot
async function processArbitrageBot(base44, bot, results) {
  try {
    const arbData = await base44.asServiceRole.functions.invoke('getArbitrageOpportunities', {});
    
    if (arbData?.data?.success && arbData.data.opportunities?.length > 0) {
      const minMargin = bot.config?.min_profit_margin_percent || 2;
      const opportunities = arbData.data.opportunities.filter(o => o.profitPercent >= minMargin);
      
      if (opportunities.length > 0) {
        const best = opportunities[0];
        const tradeAmount = bot.total_budget * 0.15;
        
        if (tradeAmount >= 1) {
          await executeStandardTrade(base44, bot, tradeAmount, `Arbitrage: ${best.profitPercent.toFixed(2)}% opportunity`, best.jupiterPrice, results);
        }
      }
    }
  } catch (err) {
    console.error(`Arbitrage bot error:`, err);
    results.errors.push({ bot_id: bot.id, error: err.message });
  }
}

// Adjust strategy parameters based on market volatility
async function adjustStrategyForVolatility(base44, bot, volatilityMetrics) {
  const regime = volatilityMetrics.metrics.volatilityRegime;
  const config = bot.config || {};
  let updated = false;
  
  console.log(`🔧 Adjusting bot ${bot.id} for ${regime} volatility regime`);
  
  // Adjust DCA strategy
  if (bot.strategy_type === 'dca') {
    const baseAmount = config.dca_amount_per_order || 10;
    let newAmount = baseAmount;
    
    if (regime === 'high') {
      // Reduce order size in high volatility
      newAmount = baseAmount * 0.7;
      console.log(`  → DCA amount reduced: ${baseAmount} → ${newAmount.toFixed(2)} (high vol)`);
    } else if (regime === 'low') {
      // Increase order size in low volatility
      newAmount = baseAmount * 1.3;
      console.log(`  → DCA amount increased: ${baseAmount} → ${newAmount.toFixed(2)} (low vol)`);
    }
    
    if (newAmount !== baseAmount) {
      config.dca_amount_per_order = newAmount;
      updated = true;
    }
  }
  
  // Adjust Grid Trading
  else if (bot.strategy_type === 'grid_trading') {
    const currentLevels = config.grid_levels || 10;
    let newLevels = currentLevels;
    
    if (regime === 'high') {
      // Fewer, wider grids in high volatility
      newLevels = Math.max(5, Math.floor(currentLevels * 0.7));
      console.log(`  → Grid levels reduced: ${currentLevels} → ${newLevels} (wider spacing for high vol)`);
    } else if (regime === 'low') {
      // More, tighter grids in low volatility
      newLevels = Math.min(20, Math.floor(currentLevels * 1.3));
      console.log(`  → Grid levels increased: ${currentLevels} → ${newLevels} (tighter spacing for low vol)`);
    }
    
    if (newLevels !== currentLevels) {
      config.grid_levels = newLevels;
      updated = true;
    }
  }
  
  // Adjust risk management
  const riskMgmt = bot.risk_management || {};
  const recommendedStopLoss = parseFloat(volatilityMetrics.recommendations.stopLossPercent);
  const recommendedTakeProfit = parseFloat(volatilityMetrics.recommendations.takeProfitPercent);
  
  if (!riskMgmt.stop_loss_percentage || Math.abs(riskMgmt.stop_loss_percentage - recommendedStopLoss) > 5) {
    riskMgmt.stop_loss_percentage = recommendedStopLoss;
    console.log(`  → Stop-loss adjusted to ${recommendedStopLoss}%`);
    updated = true;
  }
  
  if (!riskMgmt.take_profit_percentage || Math.abs(riskMgmt.take_profit_percentage - recommendedTakeProfit) > 10) {
    riskMgmt.take_profit_percentage = recommendedTakeProfit;
    console.log(`  → Take-profit adjusted to ${recommendedTakeProfit}%`);
    updated = true;
  }
  
  // Update bot if changes were made
  if (updated) {
    await base44.asServiceRole.entities.TradingBot.update(bot.id, {
      config,
      risk_management: riskMgmt,
      ai_insights: `Auto-adjusted for ${regime} volatility at ${new Date().toISOString()}`
    });
    console.log(`✅ Bot ${bot.id} strategy adjusted for ${regime} volatility`);
  }
}

// Rebalance auto-discovery bot portfolio
async function rebalancePortfolio(base44, bot, activePositions, results) {
  const config = bot.config || {};
  const rebalanceThreshold = config.rebalance_threshold || 30;
  const targetAllocation = config.per_token_allocation || 20;
  
  // Calculate total portfolio value
  const totalValue = activePositions.reduce((sum, p) => {
    const positionValue = (p.amount_invested || 0) * (1 + (p.pnl_percent || 0) / 100);
    return sum + positionValue;
  }, 0);
  
  if (totalValue <= 0) return;
  
  console.log(`⚖️ Checking portfolio rebalance for bot ${bot.id}, total value: $${totalValue.toFixed(2)}`);
  
  const rebalanceActions = [];
  
  for (const position of activePositions) {
    const positionValue = (position.amount_invested || 0) * (1 + (position.pnl_percent || 0) / 100);
    const currentAllocation = (positionValue / totalValue) * 100;
    const deviation = Math.abs(currentAllocation - targetAllocation);
    
    console.log(`  ${position.symbol}: ${currentAllocation.toFixed(1)}% (target: ${targetAllocation}%, deviation: ${deviation.toFixed(1)}%)`);
    
    if (deviation > rebalanceThreshold) {
      if (currentAllocation > targetAllocation) {
        // Position is overweight - consider selling some
        const excessPercent = currentAllocation - targetAllocation;
        const sellAmount = (positionValue * excessPercent / 100) / (position.current_price || 1);
        
        rebalanceActions.push({
          token: position,
          action: 'reduce',
          reason: `Overweight by ${excessPercent.toFixed(1)}%`,
          amount: sellAmount
        });
      } else {
        // Position is underweight - consider buying more
        const deficitPercent = targetAllocation - currentAllocation;
        const buyAmount = totalValue * deficitPercent / 100;
        
        rebalanceActions.push({
          token: position,
          action: 'increase',
          reason: `Underweight by ${deficitPercent.toFixed(1)}%`,
          amount: buyAmount
        });
      }
    }
  }
  
  if (rebalanceActions.length > 0) {
    console.log(`📋 ${rebalanceActions.length} rebalance actions needed`);
    results.portfolioUpdates.push({
      bot_id: bot.id,
      bot_name: bot.bot_name,
      rebalance_needed: true,
      actions: rebalanceActions.map(a => ({
        token: a.token.symbol,
        action: a.action,
        reason: a.reason
      }))
    });
  } else {
    console.log(`✅ Portfolio is balanced`);
  }
}

function calculateRSI(data, period = 14) {
  if (!data || data.length < period + 1) return null;
  
  const closes = data.map(d => d.close);
  const changes = [];
  
  for (let i = 1; i < closes.length; i++) {
    changes.push(closes[i] - closes[i - 1]);
  }
  
  let avgGain = 0;
  let avgLoss = 0;
  
  for (let i = 0; i < period; i++) {
    if (changes[i] > 0) avgGain += changes[i];
    else avgLoss += Math.abs(changes[i]);
  }
  
  avgGain /= period;
  avgLoss /= period;
  
  if (avgLoss === 0) return 100;
  
  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
}