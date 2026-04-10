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
    const { other_user_address, other_user_name, other_user_avatar } = await req.json();
    
    const base44 = createClientFromRequest(req);
    
    // Get current user
    const currentUser = await base44.auth.me();
    if (!currentUser) {
      return Response.json({ success: false, error: 'Not authenticated' }, { status: 401, headers: { "Access-Control-Allow-Origin": "*" } });
    }
    
    const myAddress = currentUser.wallet_address || currentUser.email;
    
    // Check if conversation exists
    const conversations = await base44.asServiceRole.entities.Conversation.list();
    const existingConvo = conversations.find(c => 
      c.participants.includes(myAddress) &&
      c.participants.includes(other_user_address)
    );

    if (existingConvo) {
      return Response.json({
        success: true,
        conversation: existingConvo,
        existing: true,
      }, {
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    }
    
    // Create new conversation
    const newConvo = await base44.asServiceRole.entities.Conversation.create({
      participants: [myAddress, other_user_address],
      participant_names: [currentUser.full_name || "Anonymous", other_user_name || "Anonymous"],
      participant_avatars: [currentUser.avatar_url || "", other_user_avatar || ""],
      participant_verified: [currentUser.is_verified || false, false],
      unread_count: {},
    });

    return Response.json({
      success: true,
      conversation: newConvo,
      existing: false,
    }, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });

  } catch (error) {
    console.error('Error creating conversation:', error);
    return Response.json({
      success: false,
      error: error.message
    }, {
      status: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }
});