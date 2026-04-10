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
    
    const currentUser = await base44.auth.me();
    if (!currentUser) {
      return Response.json({ success: false, error: 'Not authenticated' }, { status: 401, headers: { "Access-Control-Allow-Origin": "*" } });
    }
    
    const { conversation_id } = await req.json();
    
    if (!conversation_id) {
      return Response.json({ success: false, error: 'Missing conversation_id' }, { status: 400, headers: { "Access-Control-Allow-Origin": "*" } });
    }
    
    const myAddress = currentUser.wallet_address || currentUser.email;
    
    // Get conversation
    const conversations = await base44.asServiceRole.entities.Conversation.filter({ id: conversation_id });
    if (!conversations || conversations.length === 0) {
      return Response.json({ success: false, error: 'Conversation not found' }, { status: 404, headers: { "Access-Control-Allow-Origin": "*" } });
    }
    
    const conversation = conversations[0];
    
    // Verify user is participant
    if (!conversation.participants.includes(myAddress)) {
      return Response.json({ success: false, error: 'Not a participant' }, { status: 403, headers: { "Access-Control-Allow-Origin": "*" } });
    }
    
    // Reset unread count for this user
    const unreadCount = conversation.unread_count || {};
    unreadCount[myAddress] = 0;
    
    await base44.asServiceRole.entities.Conversation.update(conversation_id, {
      unread_count: unreadCount,
    });
    
    // Mark all unread messages as read
    const messages = await base44.asServiceRole.entities.Message.filter({ 
      conversation_id,
      is_read: false 
    });
    
    for (const message of messages) {
      if (message.sender !== myAddress) {
        const readBy = message.read_by || [];
        if (!readBy.includes(myAddress)) {
          readBy.push(myAddress);
          await base44.asServiceRole.entities.Message.update(message.id, {
            is_read: true,
            read_by: readBy,
          });
        }
      }
    }

    return Response.json({
      success: true,
      marked_read: messages.length,
    }, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });

  } catch (error) {
    console.error('Error marking messages read:', error);
    return Response.json({
      success: false,
      error: error.message
    }, {
      status: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }
});