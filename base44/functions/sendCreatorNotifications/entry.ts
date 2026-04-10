import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    const { notification_type, user_address, data } = await req.json();

    if (!notification_type || !user_address) {
      return Response.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    // Get user's notification settings
    const settings = await base44.asServiceRole.entities.NotificationSettings.filter({
      user_address: user_address
    });

    const userSettings = settings.length > 0 ? settings[0] : {
      in_app_enabled: true,
      email_enabled: false,
      notify_stream_tips: true,
      notify_stream_milestones: true,
      notify_sponsorships: true,
      notify_nft_sales: true,
      notify_nft_offers: true,
      notify_price_drops: true,
      stream_tips_threshold: 10,
      stream_viewer_milestone: 100,
      price_drop_threshold: 10,
    };

    let shouldNotify = userSettings.in_app_enabled;
    let notificationData = {};

    // Check if user wants this type of notification
    switch (notification_type) {
      case 'significant_tip':
        if (!userSettings.notify_stream_tips || 
            data.amount < userSettings.stream_tips_threshold) {
          shouldNotify = false;
        }
        notificationData = {
          type: 'tip',
          title: `🎉 ${data.amount} $BLOOM Tip!`,
          message: `${data.tipper_name} sent you a ${data.amount} $BLOOM tip during your stream!`,
          from_user: data.tipper_address,
          from_user_name: data.tipper_name,
          from_user_avatar: data.tipper_avatar || '',
          action_url: '/Live',
          metadata: {
            stream_id: data.stream_id,
            amount: data.amount
          }
        };
        break;

      case 'viewer_milestone':
        if (!userSettings.notify_stream_milestones || 
            data.viewer_count < userSettings.stream_viewer_milestone) {
          shouldNotify = false;
        }
        notificationData = {
          type: 'achievement',
          title: `🔥 ${data.viewer_count} Viewers!`,
          message: `Your stream just hit ${data.viewer_count} concurrent viewers! Keep it up!`,
          from_user: 'system',
          from_user_name: 'BloomFeed',
          action_url: '/Live',
          metadata: {
            stream_id: data.stream_id,
            viewer_count: data.viewer_count
          }
        };
        break;

      case 'sponsorship_opportunity':
        if (!userSettings.notify_sponsorships) {
          shouldNotify = false;
        }
        notificationData = {
          type: 'achievement',
          title: `💼 Sponsorship Opportunity!`,
          message: `${data.company} might be interested in sponsoring your streams. Estimated value: ${data.estimated_value}`,
          from_user: 'system',
          from_user_name: 'BloomFeed AI',
          action_url: '/Analytics',
          metadata: {
            company: data.company,
            estimated_value: data.estimated_value
          }
        };
        break;

      case 'nft_sold':
        if (!userSettings.notify_nft_sales) {
          shouldNotify = false;
        }
        notificationData = {
          type: 'nft_sold',
          title: `🎉 NFT Sold!`,
          message: `"${data.nft_title}" sold for ${data.price} SOL to ${data.buyer_name}!`,
          from_user: data.buyer_address,
          from_user_name: data.buyer_name,
          from_user_avatar: data.buyer_avatar || '',
          action_url: `/NFTDetail?id=${data.nft_id}`,
          metadata: {
            nft_id: data.nft_id,
            price: data.price
          }
        };
        break;

      case 'price_drop_alert':
        if (!userSettings.notify_price_drops) {
          shouldNotify = false;
        }
        const priceChangePercent = Math.abs(((data.new_price - data.old_price) / data.old_price) * 100);
        if (priceChangePercent < userSettings.price_drop_threshold) {
          shouldNotify = false;
        }
        notificationData = {
          type: 'nft_offer',
          title: `📉 Price Alert: ${data.nft_title}`,
          message: `Price dropped from ${data.old_price} SOL to ${data.new_price} SOL (${priceChangePercent.toFixed(1)}% decrease)`,
          from_user: 'system',
          from_user_name: 'Price Alert',
          action_url: `/NFTDetail?id=${data.nft_id}`,
          metadata: {
            nft_id: data.nft_id,
            old_price: data.old_price,
            new_price: data.new_price
          }
        };
        break;

      case 'new_follower':
        if (!userSettings.notify_follows) {
          shouldNotify = false;
        }
        notificationData = {
          type: 'follow',
          title: 'New Follower!',
          message: `${data.follower_name} started following you`,
          from_user: data.follower_address,
          from_user_name: data.follower_name,
          from_user_avatar: data.follower_avatar || '',
          action_url: `/Profile?user=${data.follower_address}`,
        };
        break;

      default:
        return Response.json({ error: 'Unknown notification type' }, { status: 400 });
    }

    // Send in-app notification
    if (shouldNotify) {
      await base44.asServiceRole.entities.Notification.create({
        user_address: user_address,
        ...notificationData,
        is_read: false,
      });
    }

    // Send email if enabled and real-time
    if (userSettings.email_enabled && 
        userSettings.email_digest_frequency === 'realtime' && 
        shouldNotify &&
        userSettings.email) {
      
      try {
        await base44.asServiceRole.integrations.Core.SendEmail({
          to: userSettings.email,
          subject: notificationData.title,
          body: `
            <h2>${notificationData.title}</h2>
            <p>${notificationData.message}</p>
            <br>
            <p><a href="${Deno.env.get('APP_URL') || 'https://bloomfeed.app'}${notificationData.action_url}" style="background: linear-gradient(135deg, #A855F7 0%, #EC4899 100%); color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block;">View Now</a></p>
            <br>
            <p style="color: #666; font-size: 12px;">You're receiving this because you enabled real-time email notifications. <a href="${Deno.env.get('APP_URL') || 'https://bloomfeed.app'}/Analytics">Manage preferences</a></p>
          `
        });
      } catch (emailError) {
        console.error('Error sending email:', emailError);
        // Don't fail the whole request if email fails
      }
    }

    return Response.json({
      success: true,
      notification_sent: shouldNotify,
      notification_type,
    });

  } catch (error) {
    console.error('Error sending creator notification:', error);
    return Response.json({
      error: 'Failed to send notification',
      details: error.message
    }, { status: 500 });
  }
});