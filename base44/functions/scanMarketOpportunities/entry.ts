import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" } });
  }

  try {
    const base44 = createClientFromRequest(req);
    const { criteria, userAddress, presetId, alertThresholds } = await req.json();

    console.log('🔍 Scanning market opportunities with criteria:', criteria);

    // Fetch trending tokens from DexScreener
    const dexScreenerUrl = 'https://api.dexscreener.com/latest/dex/tokens/So11111111111111111111111111111111111111112';
    const dexResponse = await fetch(dexScreenerUrl);
    const dexData = await dexResponse.json();

    console.log('📊 DexScreener response:', dexData?.pairs?.length || 0, 'pairs found');

    if (!dexData.pairs || dexData.pairs.length === 0) {
      return Response.json({
        success: true,
        opportunities: [],
        message: 'No trading pairs found'
      });
    }

    const opportunities = [];
    const now = Date.now();
    const maxAgeMs = (criteria.maxTokenAge || 7) * 24 * 60 * 60 * 1000;

    for (const pair of dexData.pairs.slice(0, 50)) {
      try {
        const liquidity = parseFloat(pair.liquidity?.usd || 0);
        const volume24h = parseFloat(pair.volume?.h24 || 0);
        const priceChange24h = parseFloat(pair.priceChange?.h24 || 0);
        const priceChange1h = parseFloat(pair.priceChange?.h1 || 0);
        
        // Check token age
        const pairCreatedAt = pair.pairCreatedAt ? new Date(pair.pairCreatedAt).getTime() : null;
        const tokenAge = pairCreatedAt ? (now - pairCreatedAt) / (24 * 60 * 60 * 1000) : null;
        
        // Skip if too old or filters don't match
        if (tokenAge && tokenAge > criteria.maxTokenAge) continue;
        if (liquidity < criteria.minLiquidity) continue;
        if (volume24h < criteria.minVolume24h) continue;

        // Calculate volume spike (comparing to expected volume based on liquidity)
        const expectedVolume = liquidity * 0.5; // Rough baseline
        const volumeSpike = expectedVolume > 0 ? ((volume24h - expectedVolume) / expectedVolume) * 100 : 0;

        // Check if meets any opportunity criteria
        const signals = [];
        let priority = 'low';
        let matchesCriteria = false;

        // Volume spike detection
        if (volumeSpike > criteria.minVolumeSpike) {
          signals.push({
            label: 'Volume Spike',
            value: `+${volumeSpike.toFixed(0)}%`,
            positive: true
          });
          priority = 'high';
          matchesCriteria = true;
        }

        // Price movement detection
        if (Math.abs(priceChange24h) > criteria.minPriceChange) {
          signals.push({
            label: '24h Change',
            value: `${priceChange24h > 0 ? '+' : ''}${priceChange24h.toFixed(1)}%`,
            positive: priceChange24h > 0
          });
          if (Math.abs(priceChange24h) > 50) priority = 'high';
          else if (priority !== 'high') priority = 'medium';
          matchesCriteria = true;
        }

        // Short-term momentum
        if (Math.abs(priceChange1h) > 5) {
          signals.push({
            label: '1h Change',
            value: `${priceChange1h > 0 ? '+' : ''}${priceChange1h.toFixed(1)}%`,
            positive: priceChange1h > 0
          });
          matchesCriteria = true;
        }

        // New listing detection
        if (criteria.includeNewListings && tokenAge && tokenAge < 1) {
          signals.push({
            label: 'New Listing',
            value: `${tokenAge.toFixed(1)}d old`,
            positive: true
          });
          priority = priority === 'low' ? 'medium' : priority;
          matchesCriteria = true;
        }

        // Trending detection (high volume relative to liquidity)
        const volumeToLiquidityRatio = volume24h / liquidity;
        if (criteria.includeTrending && volumeToLiquidityRatio > 1) {
          signals.push({
            label: 'High Activity',
            value: `${volumeToLiquidityRatio.toFixed(1)}x`,
            positive: true
          });
          matchesCriteria = true;
        }

        if (!matchesCriteria || signals.length === 0) continue;

        // Liquidity signal
        signals.push({
          label: 'Liquidity',
          value: `$${(liquidity / 1000).toFixed(1)}K`,
          positive: liquidity > 50000
        });

        // Construct opportunity object
        const opportunity = {
          address: pair.baseToken?.address,
          symbol: pair.baseToken?.symbol || 'UNKNOWN',
          name: pair.baseToken?.name || 'Unknown Token',
          logo: pair.info?.imageUrl,
          priority,
          liquidity,
          volume24h,
          priceChange24h,
          priceChange1h,
          currentPrice: parseFloat(pair.priceUsd || 0),
          signals,
          age: tokenAge ? `${tokenAge.toFixed(1)}d old` : null,
          dexUrl: pair.url,
          warning: null
        };

        // Add warnings for risky tokens
        if (criteria.excludeRugPull) {
          if (liquidity < 20000) {
            opportunity.warning = 'Low liquidity - higher risk';
          } else if (tokenAge && tokenAge < 0.1) {
            opportunity.warning = 'Very new token - verify authenticity';
          }
        }

        opportunities.push(opportunity);
      } catch (err) {
        console.error('Error processing pair:', err.message);
        continue;
      }
    }

    // Sort by priority then by volume
    opportunities.sort((a, b) => {
      const priorityOrder = { high: 0, medium: 1, low: 2 };
      if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      }
      return b.volume24h - a.volume24h;
    });

    console.log(`✅ Found ${opportunities.length} opportunities`);

    // Check for high-priority opportunities and send alerts if configured
    if (userAddress && alertThresholds?.enableAlerts) {
      const alertCandidates = opportunities.filter(opp => {
        if (alertThresholds.highPriorityOnly && opp.priority !== 'high') return false;
        
        // Check if opportunity exceeds alert thresholds
        const volumeSpike = opp.signals.find(s => s.label === 'Volume Spike');
        const priceChange = opp.signals.find(s => s.label === '24h Change');
        
        if (alertThresholds.minVolumeSpikeAlert && volumeSpike) {
          const spikeValue = parseFloat(volumeSpike.value.replace(/[^0-9.-]/g, ''));
          if (spikeValue >= alertThresholds.minVolumeSpikeAlert) return true;
        }
        
        if (alertThresholds.minPriceChangeAlert && priceChange) {
          const changeValue = Math.abs(parseFloat(priceChange.value.replace(/[^0-9.-]/g, '')));
          if (changeValue >= alertThresholds.minPriceChangeAlert) return true;
        }
        
        return false;
      });

      // Send alerts for qualifying opportunities
      for (const opp of alertCandidates.slice(0, 3)) { // Max 3 alerts per scan
        try {
          await base44.asServiceRole.functions.invoke('sendScannerAlerts', {
            opportunity: opp,
            userAddress,
            presetId,
            triggerReason: opp.signals.map(s => s.label).join(', '),
          });
        } catch (alertErr) {
          console.error('Failed to send alert:', alertErr);
        }
      }
    }

    return Response.json({
      success: true,
      opportunities: opportunities.slice(0, 20), // Top 20
      scannedPairs: dexData.pairs.length,
      timestamp: new Date().toISOString(),
      alertsSent: userAddress && alertThresholds?.enableAlerts ? true : false,
    });

  } catch (error) {
    console.error('❌ Scanner error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});