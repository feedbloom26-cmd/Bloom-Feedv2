import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { botId } = await req.json();

    // Fetch bot details
    const bots = await base44.entities.TradingBot.filter({ id: botId });
    if (!bots || bots.length === 0) {
      return Response.json({ success: false, error: 'Bot not found' });
    }
    const bot = bots[0];

    // Fetch bot trades
    const trades = await base44.entities.BotTrade.filter({
      bot_id: botId
    }, '-created_date', 100);

    // Calculate performance metrics
    const totalTrades = trades.length;
    const executedTrades = trades.filter(t => t.status === 'executed');
    const wins = trades.filter(t => t.profit_loss > 0).length;
    const losses = trades.filter(t => t.profit_loss < 0).length;
    const winRate = totalTrades > 0 ? (wins / totalTrades) * 100 : 0;
    const avgProfitLoss = executedTrades.length > 0 
      ? executedTrades.reduce((sum, t) => sum + (t.profit_loss || 0), 0) / executedTrades.length 
      : 0;
    
    const totalProfitLoss = bot.total_profit_loss || 0;
    const budgetUtilization = (bot.budget_spent / bot.total_budget) * 100;
    
    // Prepare analysis prompt for AI
    const analysisPrompt = `Analyze this trading bot performance and provide actionable recommendations:

Bot Details:
- Name: ${bot.bot_name}
- Strategy: ${bot.strategy_type}
- Trading Pair: ${bot.from_token_symbol}/${bot.to_token_symbol}
- Total Budget: $${bot.total_budget}
- Budget Used: $${bot.budget_spent} (${budgetUtilization.toFixed(1)}%)

Performance Metrics:
- Total Trades: ${totalTrades}
- Win Rate: ${winRate.toFixed(1)}%
- Wins: ${wins}, Losses: ${losses}
- Total P&L: $${totalProfitLoss.toFixed(2)}
- Average P&L per Trade: $${avgProfitLoss.toFixed(2)}
- ROI: ${((totalProfitLoss / bot.total_budget) * 100).toFixed(2)}%

Strategy Configuration:
${JSON.stringify(bot.config, null, 2)}

Risk Management:
${JSON.stringify(bot.risk_management || {}, null, 2)}

Backtest Results (if available):
${bot.backtest_results ? JSON.stringify(bot.backtest_results, null, 2) : 'No backtest data'}

Recent Trades (last 5):
${trades.slice(0, 5).map(t => `- ${t.trade_type} at $${t.execution_price?.toFixed(6)}, Signal: ${t.strategy_signal}`).join('\n')}

Please provide:
1. Performance Summary (2-3 sentences)
2. Strengths (bullet points)
3. Areas of Concern (bullet points with severity: low/medium/high)
4. Parameter Optimization Suggestions (specific numbers)
5. Risk Flags (any immediate concerns)
6. Overall Recommendation (continue/pause/optimize)`;

    // Get AI analysis
    const { data: aiResponse } = await base44.functions.invoke('invokeAI', {
      prompt: analysisPrompt,
      response_json_schema: {
        type: "object",
        properties: {
          performance_summary: { type: "string" },
          strengths: { 
            type: "array",
            items: { type: "string" }
          },
          concerns: {
            type: "array",
            items: {
              type: "object",
              properties: {
                issue: { type: "string" },
                severity: { type: "string" },
                recommendation: { type: "string" }
              }
            }
          },
          optimization_suggestions: {
            type: "array",
            items: {
              type: "object",
              properties: {
                parameter: { type: "string" },
                current_value: { type: "string" },
                suggested_value: { type: "string" },
                reasoning: { type: "string" }
              }
            }
          },
          risk_flags: {
            type: "array",
            items: { type: "string" }
          },
          overall_recommendation: { type: "string" },
          confidence_score: { type: "number" }
        }
      }
    });

    if (!aiResponse.success) {
      return Response.json({ 
        success: false, 
        error: 'AI analysis failed' 
      });
    }

    // Update bot with AI insights
    await base44.asServiceRole.entities.TradingBot.update(bot.id, {
      ai_insights: aiResponse.response.performance_summary
    });

    return Response.json({
      success: true,
      analysis: {
        metrics: {
          totalTrades,
          winRate,
          totalProfitLoss,
          avgProfitLoss,
          roi: ((totalProfitLoss / bot.total_budget) * 100),
          budgetUtilization
        },
        ai_analysis: aiResponse.response
      }
    });

  } catch (error) {
    console.error('Bot analysis error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});