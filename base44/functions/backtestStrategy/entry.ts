import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  // Handle CORS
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
    const user = await base44.auth.me();
    
    if (!user) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { 
      botConfig, 
      startDate,
      endDate,
      startCapital,
      tradingPair
    } = await req.json();
    
    // Use custom start capital if provided
    const initialCapital = startCapital || botConfig.total_budget;

    // Determine timeframe from date range
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();
    const daysDiff = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    const timeframe = daysDiff <= 7 ? '7d' : daysDiff <= 30 ? '30d' : '30d';
    
    // Fetch historical market data
    let candlestickData = [];
    try {
      const marketData = await base44.functions.invoke('getJupiterMarketData', {
        inputMint: tradingPair?.fromToken || botConfig.from_token_address,
        outputMint: tradingPair?.toToken || botConfig.to_token_address,
        timeframe
      });

      if (!marketData?.data?.success) {
        console.log('Market data fetch failed, using mock data');
        candlestickData = generateMockData(daysDiff);
      } else {
        candlestickData = marketData.data.data.candlestickData || [];
      }
    } catch (marketError) {
      console.log('Market data error, using mock data:', marketError.message);
      candlestickData = generateMockData(daysDiff);
    }
    
    if (candlestickData.length === 0) {
      console.log('Generating fallback mock data');
      candlestickData = generateMockData(daysDiff);
    }
    
    console.log(`Backtesting with ${candlestickData.length} candles over ${daysDiff} days`);
    console.log(`Strategy: ${botConfig.strategy_type}, Initial Capital: ${initialCapital}`);
    
    // Simulate trading based on strategy
    const trades = [];
    const capitalHistory = [];
    let capital = initialCapital;
    let position = 0;
    let totalBuys = 0;
    let totalSells = 0;
    let wins = 0;
    let losses = 0;
    let maxCapital = capital;
    let minCapital = capital;
    let lastBuyPrice = 0;
    let totalFees = 0;

    for (let i = 1; i < candlestickData.length; i++) {
      const currentCandle = candlestickData[i];
      const currentPrice = currentCandle.close;
      
      let shouldBuy = false;
      let shouldSell = false;
      let signal = '';

      // DCA Strategy
      if (botConfig.strategy_type === 'dca') {
        const dcaInterval = botConfig.config.dca_interval_hours || 24;
        const intervalCandles = Math.max(6, Math.floor(dcaInterval / 4)); // Every 6 candles minimum
        if (i % intervalCandles === 0 && capital > 0) {
          shouldBuy = true;
          signal = 'DCA scheduled buy';
        }
      }

      // Grid Trading Strategy
      else if (botConfig.strategy_type === 'grid_trading') {
        // Auto-detect price range if not set
        const prices = candlestickData.slice(0, i + 1).map(c => c.close);
        const autoMin = Math.min(...prices) * 0.95;
        const autoMax = Math.max(...prices) * 1.05;
        
        const minPrice = botConfig.config.grid_price_range_min || autoMin;
        const maxPrice = botConfig.config.grid_price_range_max || autoMax;
        const levels = botConfig.config.grid_levels || 10;
        const priceStep = (maxPrice - minPrice) / levels;
        
        if (currentPrice <= minPrice + priceStep * 3 && capital > 0) {
          shouldBuy = true;
          signal = `Grid buy at ${currentPrice.toFixed(2)}`;
        }
        if (position > 0 && currentPrice >= maxPrice - priceStep * 3) {
          shouldSell = true;
          signal = `Grid sell at ${currentPrice.toFixed(2)}`;
        }
      }

      // RSI-Based Strategy
      else if (botConfig.strategy_type === 'rsi_based' || botConfig.strategy_type === 'simple_sol') {
        const rsiPeriod = Math.min(botConfig.config.rsi_period || 14, Math.floor(i / 2));
        if (i > 20) { // Need enough data for RSI
          const rsi = calculateRSI(candlestickData.slice(Math.max(0, i - rsiPeriod - 1), i + 1), rsiPeriod);
          const oversold = botConfig.config.rsi_oversold || 30;
          const overbought = botConfig.config.rsi_overbought || 70;
          
          if (rsi && rsi < oversold && capital > 0) {
            shouldBuy = true;
            signal = `RSI oversold (${rsi.toFixed(2)})`;
          }
          if (rsi && rsi > overbought && position > 0) {
            shouldSell = true;
            signal = `RSI overbought (${rsi.toFixed(2)})`;
          }
        }
      }

      // Trend Following Strategy
      else if (botConfig.strategy_type === 'trend_following') {
        const smaPeriod = botConfig.config.trend_sma_period || 20;
        const sma = calculateSMA(candlestickData.slice(Math.max(0, i - smaPeriod), i + 1), smaPeriod);
        
        if (sma && currentPrice > sma && capital > 0) {
          shouldBuy = true;
          signal = `Price above SMA(${smaPeriod})`;
        }
        if (sma && currentPrice < sma && position > 0) {
          shouldSell = true;
          signal = `Price below SMA(${smaPeriod})`;
        }
      }

      // Mean Reversion Strategy (Bollinger Bands)
      else if (botConfig.strategy_type === 'mean_reversion') {
        const bbPeriod = botConfig.config.bb_period || 20;
        const bbStdDev = botConfig.config.bb_std_dev || 2;
        
        if (i > bbPeriod) {
          const sma = calculateSMA(candlestickData.slice(i - bbPeriod, i + 1), bbPeriod);
          const closes = candlestickData.slice(i - bbPeriod, i + 1).map(d => d.close);
          const variance = closes.reduce((sum, c) => sum + Math.pow(c - sma, 2), 0) / bbPeriod;
          const stdDev = Math.sqrt(variance);
          
          const lowerBand = sma - (stdDev * bbStdDev);
          const upperBand = sma + (stdDev * bbStdDev);
          
          if (currentPrice <= lowerBand && capital > 0) {
            shouldBuy = true;
            signal = `Price at lower BB (${currentPrice.toFixed(4)} <= ${lowerBand.toFixed(4)})`;
          }
          if (currentPrice >= upperBand && position > 0) {
            shouldSell = true;
            signal = `Price at upper BB (${currentPrice.toFixed(4)} >= ${upperBand.toFixed(4)})`;
          }
        }
      }

      // Scalping Strategy
      else if (botConfig.strategy_type === 'scalping') {
        const quickProfit = botConfig.config.quick_profit_percent || 1.5;
        const quickStopLoss = botConfig.config.quick_stop_loss_percent || 0.5;
        
        // Buy on any dip
        if (i > 1) {
          const prevPrice = candlestickData[i - 1].close;
          const priceChange = ((currentPrice - prevPrice) / prevPrice) * 100;
          
          if (priceChange < -1 && capital > 0 && position === 0) {
            shouldBuy = true;
            signal = `Scalp buy on ${priceChange.toFixed(2)}% dip`;
          }
        }
        
        // Quick exit on small profit
        if (position > 0 && lastBuyPrice > 0) {
          const profitPercent = ((currentPrice - lastBuyPrice) / lastBuyPrice) * 100;
          if (profitPercent >= quickProfit) {
            shouldSell = true;
            signal = `Quick profit +${profitPercent.toFixed(2)}%`;
          } else if (profitPercent <= -quickStopLoss) {
            shouldSell = true;
            signal = `Quick stop -${Math.abs(profitPercent).toFixed(2)}%`;
          }
        }
      }

      // Arbitrage Strategy (simulated cross-DEX)
      else if (botConfig.strategy_type === 'arbitrage') {
        const minProfit = botConfig.config.min_profit_margin_percent || 2;
        
        // Simulate price differences between DEXs (random spread)
        const dexSpread = (Math.random() - 0.5) * 0.05; // +/- 2.5% spread
        const dex2Price = currentPrice * (1 + dexSpread);
        const arbProfit = ((dex2Price - currentPrice) / currentPrice) * 100;
        
        if (Math.abs(arbProfit) >= minProfit && capital > 0 && position === 0) {
          shouldBuy = true;
          shouldSell = true; // Instant arb
          signal = `Arbitrage ${arbProfit > 0 ? '+' : ''}${arbProfit.toFixed(2)}%`;
        }
      }

      // Execute trades
      if (shouldBuy && capital > 0.01) { // Minimum $0.01 to trade
        const buyAmount = Math.min(capital * 0.2, capital); // 20% of capital or remaining
        const fee = buyAmount * 0.001; // 0.1% fee
        const tokensReceived = (buyAmount - fee) / currentPrice;
        
        capital -= buyAmount;
        position += tokensReceived;
        lastBuyPrice = currentPrice;
        totalBuys++;
        totalFees += fee;
        
        console.log(`BUY at ${currentPrice}: ${buyAmount.toFixed(2)} (${signal})`);
        
        trades.push({
          day: i,
          date: currentCandle.time,
          type: 'buy',
          price: currentPrice,
          amount: buyAmount,
          tokens: tokensReceived,
          fee,
          signal,
          capital,
          position,
          portfolioValue: capital + (position * currentPrice)
        });
      }
      
      if (shouldSell && position > 0) {
        const sellAmount = position;
        const usdGross = sellAmount * currentPrice;
        const fee = usdGross * 0.001; // 0.1% fee
        const usdReceived = usdGross - fee;
        
        capital += usdReceived;
        totalFees += fee;
        
        // Track win/loss
        const profitLoss = usdReceived - (lastBuyPrice * sellAmount);
        if (currentPrice > lastBuyPrice) wins++;
        else losses++;
        
        console.log(`SELL at ${currentPrice}: ${usdGross.toFixed(2)} (PnL: ${profitLoss > 0 ? '+' : ''}${profitLoss.toFixed(2)})`);
        
        position = 0;
        totalSells++;
        
        trades.push({
          day: i,
          date: currentCandle.time,
          type: 'sell',
          price: currentPrice,
          amount: usdGross,
          tokens: sellAmount,
          fee,
          profitLoss,
          signal,
          capital,
          position,
          portfolioValue: capital
        });
      }

      // Check stop loss
      if (botConfig.risk_management?.stop_loss_percentage && position > 0) {
        const stopLossPrice = lastBuyPrice * (1 - botConfig.risk_management.stop_loss_percentage / 100);
        if (currentPrice <= stopLossPrice) {
          const usdReceived = position * currentPrice;
          capital += usdReceived;
          losses++;
          
          trades.push({
            day: i,
            type: 'sell',
            price: currentPrice,
            amount: usdReceived,
            signal: 'Stop loss triggered',
            capital,
            position: 0
          });
          
          position = 0;
        }
      }

      // Check take profit
      if (botConfig.risk_management?.take_profit_percentage && position > 0) {
        const takeProfitPrice = lastBuyPrice * (1 + botConfig.risk_management.take_profit_percentage / 100);
        if (currentPrice >= takeProfitPrice) {
          const usdReceived = position * currentPrice;
          capital += usdReceived;
          wins++;
          
          trades.push({
            day: i,
            type: 'sell',
            price: currentPrice,
            amount: usdReceived,
            signal: 'Take profit triggered',
            capital,
            position: 0
          });
          
          position = 0;
        }
      }

      // Track capital for max drawdown and history
      const totalValue = capital + (position * currentPrice);
      capitalHistory.push({
        day: i,
        date: currentCandle.time,
        value: totalValue,
        capital,
        position: position * currentPrice
      });
      
      if (totalValue > maxCapital) maxCapital = totalValue;
      if (totalValue < minCapital) minCapital = totalValue;
    }

    // Calculate final metrics
    const finalValue = capital + (position * candlestickData[candlestickData.length - 1].close);
    const totalReturn = ((finalValue - initialCapital) / initialCapital) * 100;
    const totalProfit = finalValue - initialCapital;
    const winRate = totalSells > 0 ? (wins / totalSells) * 100 : 0;
    const maxDrawdown = maxCapital > 0 ? ((maxCapital - minCapital) / maxCapital) * 100 : 0;
    
    console.log(`BACKTEST COMPLETE: ${trades.length} trades, Return: ${totalReturn.toFixed(2)}%, Win Rate: ${winRate.toFixed(1)}%`);
    
    // Calculate drawdown history for visualization
    const drawdownHistory = capitalHistory.map(h => ({
      date: h.date,
      drawdown: maxCapital > 0 ? ((maxCapital - h.value) / maxCapital) * 100 : 0
    }));
    
    // Calculate returns for Sharpe ratio
    const dailyReturns = [];
    for (let i = 1; i < capitalHistory.length; i++) {
      const ret = (capitalHistory[i].value - capitalHistory[i-1].value) / capitalHistory[i-1].value;
      dailyReturns.push(ret);
    }
    
    const avgReturn = dailyReturns.length > 0 
      ? dailyReturns.reduce((a, b) => a + b, 0) / dailyReturns.length 
      : 0;
    const variance = dailyReturns.length > 0
      ? dailyReturns.map(r => Math.pow(r - avgReturn, 2)).reduce((a, b) => a + b, 0) / dailyReturns.length
      : 0;
    const stdDev = Math.sqrt(variance);
    const sharpeRatio = stdDev > 0 ? (avgReturn / stdDev) * Math.sqrt(365) : 0; // Annualized
    
    // Calculate profit factor
    const grossProfit = trades.filter(t => t.profitLoss > 0).reduce((sum, t) => sum + t.profitLoss, 0);
    const grossLoss = Math.abs(trades.filter(t => t.profitLoss < 0).reduce((sum, t) => sum + t.profitLoss, 0));
    const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 999 : 0;
    
    // Calculate average trade metrics
    const avgWin = wins > 0 
      ? trades.filter(t => t.profitLoss > 0).reduce((sum, t) => sum + t.profitLoss, 0) / wins 
      : 0;
    const avgLoss = losses > 0
      ? trades.filter(t => t.profitLoss < 0).reduce((sum, t) => sum + t.profitLoss, 0) / losses
      : 0;

    const results = {
      success: true,
      backtest: {
        // Core metrics
        initial_capital: initialCapital,
        final_value: finalValue,
        total_return: totalReturn,
        total_profit: totalProfit,
        win_rate: winRate,
        max_drawdown: maxDrawdown,
        sharpe_ratio: sharpeRatio,
        profit_factor: profitFactor,
        
        // Trade statistics
        total_trades: trades.length,
        buys: totalBuys,
        sells: totalSells,
        wins,
        losses,
        avg_win: avgWin,
        avg_loss: avgLoss,
        
        // Cost analysis
        total_fees: totalFees,
        
        // Historical data
        capital_history: capitalHistory,
        drawdown_history: drawdownHistory,
        trades: trades,
        
        // Metadata
        start_date: start.toISOString(),
        end_date: end.toISOString(),
        days_tested: daysDiff,
        backtested_at: new Date().toISOString()
      }
    };

    return Response.json(results);

  } catch (error) {
    console.error('❌ Backtest error:', error.message || error);
    return Response.json({
      success: false,
      error: error.message || 'Backtest failed',
      details: error.toString()
    }, { 
      status: 500,
      headers: { 'Access-Control-Allow-Origin': '*' }
    });
  }
});

// Helper functions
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

function calculateSMA(data, period) {
  if (!data || data.length < period) return null;
  
  const closes = data.slice(-period).map(d => d.close);
  const sum = closes.reduce((a, b) => a + b, 0);
  return sum / period;
}

function generateMockData(days) {
  const data = [];
  let price = 0.01; // Start at $0.01 - works with small budgets
  const now = Date.now();
  let trend = 1;
  
  for (let i = 0; i < days * 24; i++) { // Hourly candles
    const volatility = (Math.random() - 0.5) * 0.15; // +/- 7.5% per hour (high volatility)
    const trendForce = trend * 0.03;
    
    if (Math.random() < 0.08) trend *= -1; // Trend switches
    
    const priceChange = volatility + trendForce;
    const open = price;
    price = Math.max(0.001, price * (1 + priceChange)); // Don't go below $0.001
    
    const high = Math.max(open, price) * (1 + Math.random() * 0.03);
    const low = Math.min(open, price) * (1 - Math.random() * 0.03);
    
    data.push({
      time: now - (days * 24 - i) * 3600 * 1000,
      open,
      high,
      low,
      close: price,
      volume: Math.random() * 100000
    });
  }
  
  console.log(`Generated ${data.length} mock candles, price range: $${Math.min(...data.map(d => d.close)).toFixed(4)} - $${Math.max(...data.map(d => d.close)).toFixed(4)}`);
  return data;
}