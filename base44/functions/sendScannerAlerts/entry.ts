import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" } });
  }

  try {
    const base44 = createClientFromRequest(req);
    const { opportunity, userAddress, presetId, triggerReason } = await req.json();

    console.log('📢 Sending scanner alert for:', opportunity.symbol);

    // Get user's alert preferences
    let preset = null;
    if (presetId) {
      const presets = await base44.asServiceRole.entities.ScannerPreset.filter({ id: presetId });
      preset = presets?.[0];
    }

    const alertThresholds = preset?.alert_thresholds || {};
    
    // Create scanner alert record
    const alert = await base44.asServiceRole.entities.ScannerAlert.create({
      user_address: userAddress,
      preset_id: presetId,
      opportunity,
      priority: opportunity.priority || 'medium',
      trigger_reason: triggerReason,
      status: 'new',
      notified_at: new Date().toISOString(),
    });

    // Send in-app notification
    if (alertThresholds.notifyInApp !== false) {
      await base44.asServiceRole.entities.Notification.create({
        user_address: userAddress,
        type: 'scanner_alert',
        title: `🔔 ${opportunity.priority?.toUpperCase()} Priority Trading Opportunity!`,
        message: `${opportunity.symbol}: ${triggerReason}`,
        link: `/trading-bots?tab=scanner`,
        is_read: false,
      });
    }

    // Send email notification
    if (alertThresholds.notifyEmail) {
      try {
        await base44.asServiceRole.integrations.Core.SendEmail({
          to: userAddress, // Assuming email for now
          subject: `🚨 Market Scanner Alert: ${opportunity.symbol}`,
          body: `
            <h2>High Priority Trading Opportunity Detected!</h2>
            <p><strong>Token:</strong> ${opportunity.name} (${opportunity.symbol})</p>
            <p><strong>Reason:</strong> ${triggerReason}</p>
            <p><strong>Liquidity:</strong> $${opportunity.liquidity?.toLocaleString()}</p>
            <p><strong>24h Volume:</strong> $${opportunity.volume24h?.toLocaleString()}</p>
            <p><strong>Signals:</strong></p>
            <ul>
              ${opportunity.signals?.map(s => `<li>${s.label}: ${s.value}</li>`).join('') || ''}
            </ul>
            <p><a href="${Deno.env.get('APP_URL') || 'https://app.bloomfeed.com'}/trading-bots?tab=scanner">View in App</a></p>
          `,
        });
      } catch (emailErr) {
        console.error('Email notification failed:', emailErr);
      }
    }

    // Send Discord webhook
    if (alertThresholds.notifyDiscord && alertThresholds.discordWebhook) {
      try {
        const discordPayload = {
          embeds: [{
            title: `🚨 ${opportunity.priority?.toUpperCase()} Priority Alert: ${opportunity.symbol}`,
            description: triggerReason,
            color: opportunity.priority === 'high' ? 0xff0000 : opportunity.priority === 'medium' ? 0xffaa00 : 0x00aaff,
            fields: [
              { name: 'Token', value: `${opportunity.name} (${opportunity.symbol})`, inline: true },
              { name: 'Liquidity', value: `$${opportunity.liquidity?.toLocaleString() || 'N/A'}`, inline: true },
              { name: '24h Volume', value: `$${opportunity.volume24h?.toLocaleString() || 'N/A'}`, inline: true },
              { name: 'Signals', value: opportunity.signals?.map(s => `• ${s.label}: ${s.value}`).join('\n') || 'N/A' },
            ],
            timestamp: new Date().toISOString(),
            footer: { text: 'BloomFeed Market Scanner' },
          }],
        };

        await fetch(alertThresholds.discordWebhook, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(discordPayload),
        });
      } catch (discordErr) {
        console.error('Discord webhook failed:', discordErr);
      }
    }

    return Response.json({
      success: true,
      alert,
    });

  } catch (error) {
    console.error('❌ Alert sending error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});