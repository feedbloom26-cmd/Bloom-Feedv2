import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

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
    const base44 = createClientFromRequest(req);
    
    const isAuth = await base44.auth.isAuthenticated();
    if (!isAuth) {
      return Response.json({ success: false, error: 'Not authenticated' }, { status: 401, headers: { "Access-Control-Allow-Origin": "*" } });
    }
    
    const currentUser = await base44.auth.me();
    if (!currentUser) {
      return Response.json({ success: false, error: 'User not found' }, { status: 401, headers: { "Access-Control-Allow-Origin": "*" } });
    }
    
    const { conversation_id, content, message_type, attachment_url } = await req.json();
    
    if (!conversation_id || !content) {
      return Response.json({ success: false, error: 'Missing required fields' }, { status: 400, headers: { "Access-Control-Allow-Origin": "*" } });
    }
    
    const myAddress = currentUser.wallet_address || currentUser.email;
    
    // Get conversation to find other participant
    const conversations = await base44.asServiceRole.entities.Conversation.filter({ id: conversation_id });
    if (!conversations || conversations.length === 0) {
      return Response.json({ success: false, error: 'Conversation not found' }, { status: 404, headers: { "Access-Control-Allow-Origin": "*" } });
    }
    
    const conversation = conversations[0];
    
    // Verify user is participant
    if (!conversation.participants.includes(myAddress)) {
      return Response.json({ success: false, error: 'Not a participant' }, { status: 403, headers: { "Access-Control-Allow-Origin": "*" } });
    }
    
    // Create message
    const newMessage = await base44.asServiceRole.entities.Message.create({
      conversation_id,
      sender: myAddress,
      sender_name: currentUser.full_name || "Anonymous",
      sender_avatar: currentUser.avatar_url || "",
      content,
      message_type: message_type || "text",
      attachment_url: attachment_url || "",
      is_read: false,
      read_by: [myAddress],
    });
    
    // Find other participant
    const otherParticipant = conversation.participants.find(p => p !== myAddress);
    
    // Update unread count for other participant
    const unreadCount = conversation.unread_count || {};
    unreadCount[otherParticipant] = (unreadCount[otherParticipant] || 0) + 1;
    
    // Update conversation
    await base44.asServiceRole.entities.Conversation.update(conversation_id, {
      last_message: content,
      last_message_time: new Date().toISOString(),
      last_message_sender: myAddress,
      unread_count: unreadCount,
    });
    
    // Create notification for other participant
    await base44.asServiceRole.entities.Notification.create({
      user_address: otherParticipant,
      type: 'message',
      title: '💬 New Message',
      message: `${currentUser.full_name || 'Someone'}: ${content.substring(0, 50)}${content.length > 50 ? '...' : ''}`,
      link: '/Messages',
      is_read: false,
      from_user: myAddress,
      from_user_name: currentUser.full_name || 'Anonymous',
      from_user_avatar: currentUser.avatar_url || '',
    });

    return Response.json({
      success: true,
      message: newMessage,
    }, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });

  } catch (error) {
    console.error('Error sending message:', error);
    return Response.json({
      success: false,
      error: error.message
    }, {
      status: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }
});