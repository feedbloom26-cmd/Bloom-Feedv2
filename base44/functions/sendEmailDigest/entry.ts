import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    const { frequency = 'daily' } = await req.json();

    // Get all users with email enabled
    const allSettings = await base44.asServiceRole.entities.NotificationSettings.list();
    
    const usersToNotify = allSettings.filter(s => 
      s.email_enabled && 
      s.email_digest_frequency === frequency &&
      s.email
    );

    console.log(`Processing ${frequency} digest for ${usersToNotify.length} users`);

    const results = [];

    for (const userSettings of usersToNotify) {
      try {
        // Check if we should send (based on last send time)
        const now = new Date();
        const lastSent = userSettings.last_email_sent ? new Date(userSettings.last_email_sent) : null;
        
        let shouldSend = false;
        if (!lastSent) {
          shouldSend = true;
        } else if (frequency === 'daily') {
          // Send if more than 20 hours ago
          const hoursSince = (now - lastSent) / (1000 * 60 * 60);
          shouldSend = hoursSince >= 20;
        } else if (frequency === 'weekly') {
          // Send if more than 6 days ago
          const daysSince = (now - lastSent) / (1000 * 60 * 60 * 24);
          shouldSend = daysSince >= 6;
        }

        if (!shouldSend) {
          console.log(`Skipping ${userSettings.user_address} - already sent recently`);
          continue;
        }

        // Get unread notifications for this user
        const notifications = await base44.asServiceRole.entities.Notification.filter({
          user_address: userSettings.user_address,
          is_read: false
        }, '-created_date', 50);

        if (notifications.length === 0) {
          console.log(`No notifications for ${userSettings.user_address}`);
          continue;
        }

        // Group notifications by type
        const grouped = {
          tips: notifications.filter(n => n.type === 'tip'),
          sales: notifications.filter(n => n.type === 'nft_sold'),
          offers: notifications.filter(n => n.type === 'nft_offer'),
          follows: notifications.filter(n => n.type === 'follow'),
          achievements: notifications.filter(n => n.type === 'achievement'),
          other: notifications.filter(n => !['tip', 'nft_sold', 'nft_offer', 'follow', 'achievement'].includes(n.type))
        };

        // Build email HTML
        const emailBody = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0A0B0D; color: #fff; padding: 20px;">
            <div style="background: linear-gradient(135deg, #A855F7 0%, #EC4899 100%); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
              <h1 style="margin: 0; color: white;">BloomFeed ${frequency === 'daily' ? 'Daily' : 'Weekly'} Digest</h1>
              <p style="margin: 10px 0 0 0; color: rgba(255,255,255,0.9);">You have ${notifications.length} new notification${notifications.length !== 1 ? 's' : ''}</p>
            </div>

            <div style="background: #15161A; padding: 30px; border-radius: 0 0 12px 12px;">
              ${grouped.tips.length > 0 ? `
                <div style="margin-bottom: 30px;">
                  <h2 style="color: #FBBF24; margin-bottom: 15px;">💰 Tips Received (${grouped.tips.length})</h2>
                  ${grouped.tips.slice(0, 5).map(n => `
                    <div style="background: rgba(251, 191, 36, 0.1); padding: 15px; margin-bottom: 10px; border-radius: 8px; border-left: 3px solid #FBBF24;">
                      <strong style="color: #fff;">${n.title}</strong><br>
                      <span style="color: #9CA3AF; font-size: 14px;">${n.message}</span>
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              ${grouped.sales.length > 0 ? `
                <div style="margin-bottom: 30px;">
                  <h2 style="color: #10B981; margin-bottom: 15px;">🎉 Sales (${grouped.sales.length})</h2>
                  ${grouped.sales.slice(0, 5).map(n => `
                    <div style="background: rgba(16, 185, 129, 0.1); padding: 15px; margin-bottom: 10px; border-radius: 8px; border-left: 3px solid #10B981;">
                      <strong style="color: #fff;">${n.title}</strong><br>
                      <span style="color: #9CA3AF; font-size: 14px;">${n.message}</span>
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              ${grouped.offers.length > 0 ? `
                <div style="margin-bottom: 30px;">
                  <h2 style="color: #F97316; margin-bottom: 15px;">💼 Offers (${grouped.offers.length})</h2>
                  ${grouped.offers.slice(0, 5).map(n => `
                    <div style="background: rgba(249, 115, 22, 0.1); padding: 15px; margin-bottom: 10px; border-radius: 8px; border-left: 3px solid #F97316;">
                      <strong style="color: #fff;">${n.title}</strong><br>
                      <span style="color: #9CA3AF; font-size: 14px;">${n.message}</span>
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              ${grouped.follows.length > 0 ? `
                <div style="margin-bottom: 30px;">
                  <h2 style="color: #A855F7; margin-bottom: 15px;">👥 New Followers (${grouped.follows.length})</h2>
                  <div style="background: rgba(168, 85, 247, 0.1); padding: 15px; border-radius: 8px; border-left: 3px solid #A855F7;">
                    <span style="color: #fff;">${grouped.follows.length} new people started following you!</span>
                  </div>
                </div>
              ` : ''}

              ${grouped.achievements.length > 0 ? `
                <div style="margin-bottom: 30px;">
                  <h2 style="color: #3B82F6; margin-bottom: 15px;">🏆 Achievements (${grouped.achievements.length})</h2>
                  ${grouped.achievements.slice(0, 3).map(n => `
                    <div style="background: rgba(59, 130, 246, 0.1); padding: 15px; margin-bottom: 10px; border-radius: 8px; border-left: 3px solid #3B82F6;">
                      <strong style="color: #fff;">${n.title}</strong><br>
                      <span style="color: #9CA3AF; font-size: 14px;">${n.message}</span>
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              <div style="text-align: center; margin-top: 30px;">
                <a href="${Deno.env.get('APP_URL') || 'https://bloomfeed.app'}/Notifications" style="background: linear-gradient(135deg, #A855F7 0%, #EC4899 100%); color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold;">
                  View All Notifications
                </a>
              </div>

              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid rgba(255,255,255,0.1); text-align: center;">
                <p style="color: #6B7280; font-size: 12px;">
                  You're receiving this ${frequency} digest because you enabled email notifications.<br>
                  <a href="${Deno.env.get('APP_URL') || 'https://bloomfeed.app'}/Analytics" style="color: #A855F7;">Manage your notification preferences</a>
                </p>
              </div>
            </div>
          </div>
        `;

        // Send email
        await base44.asServiceRole.integrations.Core.SendEmail({
          from_name: 'BloomFeed',
          to: userSettings.email,
          subject: `BloomFeed ${frequency === 'daily' ? 'Daily' : 'Weekly'} Digest - ${notifications.length} New Notifications`,
          body: emailBody
        });

        // Update last sent time
        await base44.asServiceRole.entities.NotificationSettings.update(userSettings.id, {
          last_email_sent: now.toISOString()
        });

        results.push({
          user: userSettings.user_address,
          email: userSettings.email,
          notifications_count: notifications.length,
          status: 'sent'
        });

        console.log(`✅ Sent ${frequency} digest to ${userSettings.email}`);

      } catch (userError) {
        console.error(`Error sending digest to ${userSettings.user_address}:`, userError);
        results.push({
          user: userSettings.user_address,
          email: userSettings.email,
          status: 'failed',
          error: userError.message
        });
      }
    }

    return Response.json({
      success: true,
      frequency,
      processed: results.length,
      results
    });

  } catch (error) {
    console.error('Error sending email digests:', error);
    return Response.json({
      error: 'Failed to send email digests',
      details: error.message
    }, { status: 500 });
  }
});