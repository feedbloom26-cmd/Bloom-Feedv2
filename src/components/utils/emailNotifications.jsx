import { backendProxy as base44 } from "@/hooks/useBackend";

export const EmailNotifications = {
  async sendFeaturedApproval({ recipientEmail, nftTitle, nftUrl }) {
    try {
      await base44.integrations.Core.SendEmail({
        from_name: "BloomFeed",
        to: recipientEmail,
        subject: "🎉 Your NFT Has Been Featured!",
        body: `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #A855F7 0%, #EC4899 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
    .button { display: inline-block; background: linear-gradient(135deg, #A855F7 0%, #EC4899 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
    .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎉 Congratulations!</h1>
    </div>
    <div class="content">
      <h2>Your NFT Has Been Featured!</h2>
      <p>Great news! Your NFT "<strong>${nftTitle}</strong>" has been approved and is now featured on the BloomFeed marketplace!</p>
      
      <p><strong>What this means:</strong></p>
      <ul>
        <li>✨ Your NFT appears at the top of the marketplace</li>
        <li>👀 Maximum visibility to all users</li>
        <li>🚀 Priority placement in search results</li>
        <li>⭐ Featured badge on your NFT</li>
      </ul>
      
      <p>Your NFT will remain featured for 30 days.</p>
      
      <a href="${nftUrl}" class="button">View Your Featured NFT</a>
      
      <p>Keep creating amazing content!</p>
      <p>- The BloomFeed Team</p>
    </div>
    <div class="footer">
      <p>BloomFeed - The Web3 Creator Platform</p>
    </div>
  </div>
</body>
</html>
        `.trim()
      });
    } catch (error) {
      console.error('Failed to send featured approval email:', error);
    }
  },

  async sendFeaturedRejection({ recipientEmail, nftTitle, reason }) {
    try {
      await base44.integrations.Core.SendEmail({
        from_name: "BloomFeed",
        to: recipientEmail,
        subject: "Featured Request Update",
        body: `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
    .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Featured Request Update</h1>
    </div>
    <div class="content">
      <h2>About Your Featured Request</h2>
      <p>Thank you for your featured request for "<strong>${nftTitle}</strong>".</p>
      
      <p>After careful review, we're unable to feature this NFT at this time.</p>
      
      <p><strong>Reason:</strong> ${reason}</p>
      
      <p><strong>What you can do:</strong></p>
      <ul>
        <li>Continue creating amazing content</li>
        <li>Build engagement with your community</li>
        <li>Apply again in the future</li>
      </ul>
      
      <p>Don't be discouraged! Keep creating!</p>
      <p>- The BloomFeed Team</p>
    </div>
    <div class="footer">
      <p>BloomFeed - The Web3 Creator Platform</p>
    </div>
  </div>
</body>
</html>
        `.trim()
      });
    } catch (error) {
      console.error('Failed to send featured rejection email:', error);
    }
  },

  async sendNFTPurchaseConfirmation({ buyerEmail, sellerEmail, nftTitle, price, nftUrl, txSignature }) {
    try {
      await base44.integrations.Core.SendEmail({
        from_name: "BloomFeed",
        to: buyerEmail,
        subject: "✅ NFT Purchase Successful!",
        body: `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #10B981 0%, #059669 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
    .transaction { background: white; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #10B981; }
    .button { display: inline-block; background: linear-gradient(135deg, #10B981 0%, #059669 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>✅ Purchase Successful!</h1>
    </div>
    <div class="content">
      <h2>Congratulations on Your New NFT!</h2>
      
      <div class="transaction">
        <h3>${nftTitle}</h3>
        <p><strong>Price:</strong> ${price} SOL</p>
        <p><strong>Transaction:</strong> ${txSignature.substring(0, 20)}...</p>
        <p><strong>Rewards:</strong> 2 $BLOOM tokens</p>
      </div>
      
      <a href="${nftUrl}" class="button">View Your NFT</a>
      
      <p>- The BloomFeed Team</p>
    </div>
  </div>
</body>
</html>
        `.trim()
      });

      await base44.integrations.Core.SendEmail({
        from_name: "BloomFeed",
        to: sellerEmail,
        subject: "💰 Your NFT Has Been Sold!",
        body: `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #F59E0B 0%, #D97706 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
    .transaction { background: white; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #F59E0B; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>💰 NFT Sold!</h1>
    </div>
    <div class="content">
      <h2>Congratulations on Your Sale!</h2>
      
      <div class="transaction">
        <h3>${nftTitle}</h3>
        <p><strong>Sale Price:</strong> ${price} SOL</p>
        <p><strong>You Received:</strong> ${(price * 0.975).toFixed(3)} SOL</p>
      </div>
      
      <p>- The BloomFeed Team</p>
    </div>
  </div>
</body>
</html>
        `.trim()
      });
    } catch (error) {
      console.error('Failed to send purchase emails:', error);
    }
  },

  async sendPostLikeNotification({ recipientEmail, likerName, postCaption, postUrl }) {
    try {
      await base44.integrations.Core.SendEmail({
        from_name: "BloomFeed",
        to: recipientEmail,
        subject: `❤️ ${likerName} liked your post`,
        body: `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #EC4899 0%, #BE185D 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
    .post-preview { background: white; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #EC4899; }
    .button { display: inline-block; background: linear-gradient(135deg, #EC4899 0%, #BE185D 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>❤️ New Like!</h1>
    </div>
    <div class="content">
      <h2>${likerName} liked your post</h2>
      
      <div class="post-preview">
        <p>${postCaption.substring(0, 100)}${postCaption.length > 100 ? '...' : ''}</p>
      </div>
      
      <a href="${postUrl}" class="button">View Post</a>
      
      <p>- The BloomFeed Team</p>
    </div>
  </div>
</body>
</html>
        `.trim()
      });
    } catch (error) {
      console.error('Failed to send like email:', error);
    }
  },

  async sendCommentNotification({ recipientEmail, commenterName, commentText, postCaption, postUrl }) {
    try {
      await base44.integrations.Core.SendEmail({
        from_name: "BloomFeed",
        to: recipientEmail,
        subject: `💬 ${commenterName} commented on your post`,
        body: `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
    .comment-box { background: white; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #3B82F6; }
    .button { display: inline-block; background: linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>💬 New Comment!</h1>
    </div>
    <div class="content">
      <h2>${commenterName} commented</h2>
      
      <div class="comment-box">
        <p><strong>${commenterName}:</strong></p>
        <p>${commentText}</p>
      </div>
      
      <p><strong>On:</strong> ${postCaption.substring(0, 100)}...</p>
      
      <a href="${postUrl}" class="button">View & Reply</a>
      
      <p>- The BloomFeed Team</p>
    </div>
  </div>
</body>
</html>
        `.trim()
      });
    } catch (error) {
      console.error('Failed to send comment email:', error);
    }
  },

  async sendFollowerNotification({ recipientEmail, followerName, followerProfile }) {
    try {
      await base44.integrations.Core.SendEmail({
        from_name: "BloomFeed",
        to: recipientEmail,
        subject: `👥 ${followerName} started following you`,
        body: `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #A855F7 0%, #6366F1 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
    .button { display: inline-block; background: linear-gradient(135deg, #A855F7 0%, #6366F1 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>👥 New Follower!</h1>
    </div>
    <div class="content">
      <h2>${followerName} started following you</h2>
      
      <a href="${followerProfile}" class="button">View Profile</a>
      
      <p>- The BloomFeed Team</p>
    </div>
  </div>
</body>
</html>
        `.trim()
      });
    } catch (error) {
      console.error('Failed to send follower email:', error);
    }
  },

  async shouldSendEmail(userAddress, notificationType) {
    // Default to allowing common notification types
    // Settings check removed to avoid permission issues - do NOT query User entity
    // Never call User.filter() or User.list() from frontend
    return ['nft_sold', 'nft_offer', 'comment', 'follow'].includes(notificationType);
  }
};